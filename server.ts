import express from 'express';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';
import { ensureTrainedModel, SerializedForest } from './server/ml/randomForest.ts';
import {
  adviseFertilizer,
  analyzeSoilHealth,
  runCropRecommendation,
  validateCropInput,
} from './server/agronomy/engine.ts';
import { SOIL_TYPES, SUPPORTED_CROPS } from './server/agronomy/knowledge.ts';
import {
  deleteRecommendationRecord,
  deleteSoilAnalysisRecord,
  getAllCropKnowledge,
  getMarketFilters,
  getRecommendationHistory,
  getSoilAnalysisHistory,
  initDatabase,
  queryMarketPrices,
  saveRecommendationRecord,
  saveSoilAnalysisRecord,
} from './server/db.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // Initialize SQLite database
  initDatabase();

  // Load or train Random Forest classifier from crop_recommendation.csv
  let forest: SerializedForest | null = null;
  let modelLoadError: string | null = null;
  try {
    forest = ensureTrainedModel();
  } catch (err) {
    modelLoadError = err instanceof Error ? err.message : 'Failed to load Random Forest model.';
    console.error('ML Model initialization error:', modelLoadError);
  }

  // Health & Model Evaluation Metrics API
  app.get('/api/model-metrics', (_req, res) => {
    if (!forest) {
      return res.status(503).json({
        ok: false,
        error: modelLoadError || 'Machine learning model is unavailable.',
      });
    }
    return res.json({ ok: true, metrics: forest.metrics });
  });

  // Module 1: Smart Crop Recommendation (ML + Rule Engine)
  app.post('/api/recommend', (req, res) => {
    try {
      if (!forest) {
        return res.status(503).json({
          ok: false,
          error:
            modelLoadError ||
            'Trained crop recommendation model is not loaded. Verify crop_recommendation.csv exists.',
        });
      }

      const validation = validateCropInput((req.body || {}) as Record<string, unknown>);
      if (!validation.valid || !validation.data) {
        return res.status(400).json({ ok: false, error: validation.error });
      }

      const result = runCropRecommendation(forest, validation.data);
      const top = result.topRecommendations[0];
      const alts = result.topRecommendations.slice(1).map((c) => c.crop);

      const savedId = saveRecommendationRecord({
        nitrogen: result.inputs.nitrogen,
        phosphorus: result.inputs.phosphorus,
        potassium: result.inputs.potassium,
        ph: result.inputs.ph,
        temperature: result.inputs.temperature,
        rainfall: result.inputs.rainfall,
        humidity: result.inputs.humidityUsed,
        soilType: result.inputs.soilType,
        waterAvailability: result.inputs.waterAvailability,
        season: result.inputs.season,
        farmingType: result.inputs.farmingType,
        state: result.inputs.state,
        mlPredictedCrop: result.mlPredictedCrop,
        topRecommendedCrop: top.crop,
        suitabilityScore: top.suitabilityScore,
        alternativeCrops: alts,
        detailsJson: JSON.stringify(result),
      });

      return res.json({ ok: true, recordId: savedId, recommendation: result });
    } catch (err) {
      console.error('Recommendation error:', err);
      return res.status(500).json({
        ok: false,
        error: 'Unable to compute crop recommendation due to an internal server error.',
      });
    }
  });

  // Module 2: Soil Health Analysis
  app.post('/api/soil-analysis', (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const knowsSoilValues = body.knowsSoilValues !== false;
      const fertilityRaw = String(body.fertilityLevel || 'Average');
      const fertilityLevel =
        fertilityRaw === 'Low' || fertilityRaw === 'Rich' ? fertilityRaw : 'Average';
      const soilType = String(body.soilType || '');

      if (!SOIL_TYPES.includes(soilType as (typeof SOIL_TYPES)[number])) {
        return res.status(400).json({ ok: false, error: 'Please select a valid Soil Type.' });
      }

      let nitrogen = 0;
      let phosphorus = 0;
      let potassium = 0;
      let ph = 7.0;

      if (knowsSoilValues) {
        nitrogen = Number(body.nitrogen);
        phosphorus = Number(body.phosphorus);
        potassium = Number(body.potassium);
        ph = Number(body.ph);

        if ([nitrogen, phosphorus, potassium, ph].some((v) => Number.isNaN(v) || !Number.isFinite(v))) {
          return res.status(400).json({
            ok: false,
            error: 'Enter valid numeric N, P, K, and pH values, or switch to Soil-Type estimation mode.',
          });
        }
        if (nitrogen < 0 || nitrogen > 250) {
          return res.status(400).json({ ok: false, error: 'Nitrogen must be between 0 and 250 kg/ha.' });
        }
        if (phosphorus < 0 || phosphorus > 200) {
          return res.status(400).json({ ok: false, error: 'Phosphorus must be between 0 and 200 kg/ha.' });
        }
        if (potassium < 0 || potassium > 250) {
          return res.status(400).json({ ok: false, error: 'Potassium must be between 0 and 250 kg/ha.' });
        }
        if (ph < 3.5 || ph > 9.5) {
          return res.status(400).json({ ok: false, error: 'Soil pH must be between 3.5 and 9.5.' });
        }
      }

      const analysis = analyzeSoilHealth({
        knowsSoilValues,
        fertilityLevel,
        nitrogen,
        phosphorus,
        potassium,
        ph,
        soilType: soilType as (typeof SOIL_TYPES)[number],
      });

      const savedId = saveSoilAnalysisRecord({
        nitrogen: analysis.inputs.nitrogen,
        phosphorus: analysis.inputs.phosphorus,
        potassium: analysis.inputs.potassium,
        ph: analysis.inputs.ph,
        soilType,
        overallStatus: analysis.overallStatus,
        summary: analysis.summary,
        detailsJson: JSON.stringify(analysis),
      });

      return res.json({ ok: true, recordId: savedId, analysis });
    } catch (err) {
      console.error('Soil analysis error:', err);
      return res.status(500).json({ ok: false, error: 'Failed to analyze soil parameters.' });
    }
  });

  // Module 3: Fertilizer Advisory
  app.post('/api/fertilizer', (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const knowsNutrientLevels = body.knowsNutrientLevels !== false;
      const fertilityRaw = String(body.fertilityLevel || 'Average');
      const fertilityLevel =
        fertilityRaw === 'Low' || fertilityRaw === 'Rich' ? fertilityRaw : 'Average';
      const crop = String(body.crop || '');
      const soilType = String(body.soilType || '');

      if (!SUPPORTED_CROPS.includes(crop)) {
        return res.status(400).json({ ok: false, error: 'Please select a supported crop.' });
      }
      if (!SOIL_TYPES.includes(soilType as (typeof SOIL_TYPES)[number])) {
        return res.status(400).json({ ok: false, error: 'Please select a valid soil type.' });
      }

      let nitrogen = 0;
      let phosphorus = 0;
      let potassium = 0;

      if (knowsNutrientLevels) {
        nitrogen = Number(body.nitrogen);
        phosphorus = Number(body.phosphorus);
        potassium = Number(body.potassium);
        if ([nitrogen, phosphorus, potassium].some((v) => Number.isNaN(v) || !Number.isFinite(v))) {
          return res.status(400).json({
            ok: false,
            error: 'Enter valid N, P, K levels, or select "I don\'t know my N-P-K levels".',
          });
        }
        if (nitrogen < 0 || nitrogen > 250 || phosphorus < 0 || phosphorus > 200 || potassium < 0 || potassium > 250) {
          return res.status(400).json({ ok: false, error: 'N/K must be 0–250 and P must be 0–200.' });
        }
      }

      const advisory = adviseFertilizer({
        knowsNutrientLevels,
        fertilityLevel,
        crop,
        soilType: soilType as (typeof SOIL_TYPES)[number],
        nitrogen,
        phosphorus,
        potassium,
      });

      return res.json({ ok: true, advisory });
    } catch (err) {
      console.error('Fertilizer advisory error:', err);
      return res.status(500).json({ ok: false, error: 'Failed to generate fertilizer guidance.' });
    }
  });

  // Module 4: Crop Care Knowledge Base
  app.get('/api/crops', (_req, res) => {
    try {
      const rows = getAllCropKnowledge();
      const crops = rows.map((row) => JSON.parse(row.profile_json));
      return res.json({ ok: true, crops });
    } catch (err) {
      console.error('Crop knowledge error:', err);
      return res.status(500).json({ ok: false, error: 'Unable to load crop care guide.' });
    }
  });

  // Module 5: Market Price Information (Sample Historical Data)
  app.get('/api/market', (req, res) => {
    try {
      const commodity = typeof req.query.commodity === 'string' ? req.query.commodity : 'All';
      const state = typeof req.query.state === 'string' ? req.query.state : 'All';
      const market = typeof req.query.market === 'string' ? req.query.market : 'All';

      const records = queryMarketPrices({ commodity, state, market });
      const filters = getMarketFilters();

      return res.json({
        ok: true,
        notice: 'Sample Historical Reference Data — Not Live Mandi Prices',
        filters,
        records,
      });
    } catch (err) {
      console.error('Market query error:', err);
      return res.status(500).json({ ok: false, error: 'Unable to retrieve sample market prices.' });
    }
  });

  // Module 6: Farming History
  app.get('/api/history', (_req, res) => {
    try {
      const recommendations = getRecommendationHistory();
      const soilAnalyses = getSoilAnalysisHistory();
      return res.json({ ok: true, recommendations, soilAnalyses });
    } catch (err) {
      console.error('History fetch error:', err);
      return res.status(500).json({ ok: false, error: 'Unable to load farming history from database.' });
    }
  });

  app.delete('/api/history/recommendations/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid record ID.' });
    }
    const deleted = deleteRecommendationRecord(id);
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Recommendation record not found.' });
    }
    return res.json({ ok: true });
  });

  app.delete('/api/history/soil/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid record ID.' });
    }
    const deleted = deleteSoilAnalysisRecord(id);
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Soil analysis record not found.' });
    }
    return res.json({ ok: true });
  });

  // Documentation Viewer Endpoint (safe file allowlist)
  app.get('/api/docs/:name', (req, res) => {
    const allowed: Record<string, string> = {
      report: 'PROJECT_REPORT.md',
      viva: 'viva_questions.md',
      readme: 'README.md',
    };
    const fileName = allowed[req.params.name];
    if (!fileName) {
      return res.status(404).json({ ok: false, error: 'Document not found.' });
    }
    const baseDir = path.resolve(process.cwd(), 'SmartFarm');
    const targetPath = path.resolve(baseDir, fileName);
    if (!targetPath.startsWith(baseDir + path.sep) || !fs.existsSync(targetPath)) {
      return res.status(404).json({ ok: false, error: 'Document file not generated yet.' });
    }
    return res.json({ ok: true, title: fileName, content: fs.readFileSync(targetPath, 'utf-8') });
  });

  // Download Complete SmartFarm Python/Flask Mini-Project as ZIP
  app.get('/api/download-project-zip', async (_req, res) => {
    try {
      const smartFarmDir = path.resolve(process.cwd(), 'SmartFarm');
      if (!fs.existsSync(smartFarmDir)) {
        return res.status(404).json({ ok: false, error: 'SmartFarm project folder not found.' });
      }

      const zip = new JSZip();
      const rootFolder = zip.folder('SmartFarm')!;

      function addDirToZip(currentDir: string, zipFolder: JSZip) {
        const entries = fs.readdirSync(currentDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.name === '__pycache__' || entry.name.endsWith('.pyc') || entry.name.endsWith('.db')) {
            continue;
          }
          const fullPath = path.resolve(currentDir, entry.name);
          if (!fullPath.startsWith(smartFarmDir + path.sep)) continue;
          if (entry.isDirectory()) {
            addDirToZip(fullPath, zipFolder.folder(entry.name)!);
          } else {
            zipFolder.file(entry.name, fs.readFileSync(fullPath));
          }
        }
      }

      addDirToZip(smartFarmDir, rootFolder);

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="SmartFarm_College_Mini_Project.zip"');
      return res.send(buffer);
    } catch (err) {
      console.error('ZIP export error:', err);
      return res.status(500).json({ ok: false, error: 'Failed to generate project ZIP archive.' });
    }
  });

  // Mount Vite middleware in development or serve dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartFarm server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
