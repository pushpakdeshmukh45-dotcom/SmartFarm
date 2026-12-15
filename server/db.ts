import Database from 'better-sqlite3';
import path from 'path';
import { CROP_PROFILES } from './agronomy/knowledge.ts';
import { SAMPLE_MARKET_DATA } from './agronomy/engine.ts';

const dbPath = path.resolve(process.cwd(), 'smartfarm.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS crop_knowledge (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_name TEXT UNIQUE NOT NULL,
      botanical_name TEXT NOT NULL,
      category TEXT NOT NULL,
      seasons TEXT NOT NULL,
      soil_compatibility TEXT NOT NULL,
      water_requirement TEXT NOT NULL,
      duration_days TEXT NOT NULL,
      profile_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendation_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nitrogen REAL NOT NULL,
      phosphorus REAL NOT NULL,
      potassium REAL NOT NULL,
      ph REAL NOT NULL,
      temperature REAL NOT NULL,
      rainfall REAL NOT NULL,
      humidity REAL NOT NULL,
      soil_type TEXT NOT NULL,
      water_availability TEXT NOT NULL,
      season TEXT NOT NULL,
      farming_type TEXT NOT NULL,
      state TEXT NOT NULL,
      ml_predicted_crop TEXT NOT NULL,
      top_recommended_crop TEXT NOT NULL,
      suitability_score INTEGER NOT NULL,
      alternative_crops TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS soil_analysis_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nitrogen REAL NOT NULL,
      phosphorus REAL NOT NULL,
      potassium REAL NOT NULL,
      ph REAL NOT NULL,
      soil_type TEXT NOT NULL,
      overall_status TEXT NOT NULL,
      summary TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commodity TEXT NOT NULL,
      state TEXT NOT NULL,
      market TEXT NOT NULL,
      month TEXT NOT NULL,
      min_price REAL NOT NULL,
      max_price REAL NOT NULL,
      modal_price REAL NOT NULL,
      is_sample INTEGER NOT NULL DEFAULT 1
    );
  `);

  // Sync crop_knowledge records with current agronomy profiles
  const upsertCrop = db.prepare(`
    INSERT INTO crop_knowledge (
      crop_name, botanical_name, category, seasons, soil_compatibility, water_requirement, duration_days, profile_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(crop_name) DO UPDATE SET
      botanical_name = excluded.botanical_name,
      category = excluded.category,
      seasons = excluded.seasons,
      soil_compatibility = excluded.soil_compatibility,
      water_requirement = excluded.water_requirement,
      duration_days = excluded.duration_days,
      profile_json = excluded.profile_json
  `);
  const syncCropsTx = db.transaction(() => {
    for (const profile of Object.values(CROP_PROFILES)) {
      upsertCrop.run(
        profile.name,
        profile.botanicalName,
        profile.category,
        profile.seasons.join(', '),
        profile.soilCompatibility.join(', '),
        profile.waterRequirement,
        profile.durationDays,
        JSON.stringify(profile)
      );
    }
  });
  syncCropsTx();

  // Seed market_prices if empty
  const marketCount = db.prepare('SELECT COUNT(*) as cnt FROM market_prices').get() as { cnt: number };
  if (marketCount.cnt === 0) {
    const insertMarket = db.prepare(`
      INSERT INTO market_prices (commodity, state, market, month, min_price, max_price, modal_price, is_sample)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const tx = db.transaction(() => {
      for (const row of SAMPLE_MARKET_DATA) {
        insertMarket.run(
          row.commodity,
          row.state,
          row.market,
          row.month,
          row.minPrice,
          row.maxPrice,
          row.modalPrice
        );
      }
    });
    tx();
  }
}

export function saveRecommendationRecord(payload: {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  temperature: number;
  rainfall: number;
  humidity: number;
  soilType: string;
  waterAvailability: string;
  season: string;
  farmingType: string;
  state: string;
  mlPredictedCrop: string;
  topRecommendedCrop: string;
  suitabilityScore: number;
  alternativeCrops: string[];
  detailsJson: string;
}): number {
  const stmt = db.prepare(`
    INSERT INTO recommendation_history (
      nitrogen, phosphorus, potassium, ph, temperature, rainfall, humidity,
      soil_type, water_availability, season, farming_type, state,
      ml_predicted_crop, top_recommended_crop, suitability_score, alternative_crops, details_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    payload.nitrogen,
    payload.phosphorus,
    payload.potassium,
    payload.ph,
    payload.temperature,
    payload.rainfall,
    payload.humidity,
    payload.soilType,
    payload.waterAvailability,
    payload.season,
    payload.farmingType,
    payload.state,
    payload.mlPredictedCrop,
    payload.topRecommendedCrop,
    payload.suitabilityScore,
    payload.alternativeCrops.join(', '),
    payload.detailsJson
  );
  return Number(info.lastInsertRowid);
}

export function saveSoilAnalysisRecord(payload: {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  soilType: string;
  overallStatus: string;
  summary: string;
  detailsJson: string;
}): number {
  const stmt = db.prepare(`
    INSERT INTO soil_analysis_history (
      nitrogen, phosphorus, potassium, ph, soil_type, overall_status, summary, details_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    payload.nitrogen,
    payload.phosphorus,
    payload.potassium,
    payload.ph,
    payload.soilType,
    payload.overallStatus,
    payload.summary,
    payload.detailsJson
  );
  return Number(info.lastInsertRowid);
}

export function getRecommendationHistory() {
  return db
    .prepare('SELECT * FROM recommendation_history ORDER BY datetime(created_at) DESC, id DESC')
    .all();
}

export function getSoilAnalysisHistory() {
  return db
    .prepare('SELECT * FROM soil_analysis_history ORDER BY datetime(created_at) DESC, id DESC')
    .all();
}

export function deleteRecommendationRecord(id: number): boolean {
  const info = db.prepare('DELETE FROM recommendation_history WHERE id = ?').run(id);
  return info.changes > 0;
}

export function deleteSoilAnalysisRecord(id: number): boolean {
  const info = db.prepare('DELETE FROM soil_analysis_history WHERE id = ?').run(id);
  return info.changes > 0;
}

export function queryMarketPrices(filters: {
  commodity?: string;
  state?: string;
  market?: string;
}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.commodity && filters.commodity !== 'All') {
    conditions.push('commodity = ?');
    params.push(filters.commodity);
  }
  if (filters.state && filters.state !== 'All') {
    conditions.push('state = ?');
    params.push(filters.state);
  }
  if (filters.market && filters.market !== 'All') {
    conditions.push('market = ?');
    params.push(filters.market);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.prepare(`SELECT * FROM market_prices ${where} ORDER BY id ASC`).all(...params);
}

export function getMarketFilters() {
  const commodities = db.prepare('SELECT DISTINCT commodity FROM market_prices ORDER BY commodity').all() as Array<{ commodity: string }>;
  const states = db.prepare('SELECT DISTINCT state FROM market_prices ORDER BY state').all() as Array<{ state: string }>;
  const markets = db.prepare('SELECT DISTINCT market, state, commodity FROM market_prices ORDER BY market').all() as Array<{
    market: string;
    state: string;
    commodity: string;
  }>;
  return {
    commodities: commodities.map((c) => c.commodity),
    states: states.map((s) => s.state),
    markets,
  };
}

export function getAllCropKnowledge() {
  return db.prepare('SELECT * FROM crop_knowledge ORDER BY crop_name ASC').all() as Array<{
    id: number;
    crop_name: string;
    botanical_name: string;
    category: string;
    seasons: string;
    soil_compatibility: string;
    water_requirement: string;
    duration_days: string;
    profile_json: string;
  }>;
}

export default db;
