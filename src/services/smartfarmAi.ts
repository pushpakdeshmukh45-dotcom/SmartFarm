import { GoogleGenAI } from '@google/genai';
import {
  CROP_PROFILES,
  FERTILITY_LEVELS,
  SOIL_TYPES,
  SUPPORTED_CROPS,
  estimateFieldNutrients,
} from '../data/smartfarmData';
import {
  FertilizerAdvisoryResult,
  RankedCrop,
  RecommendationResponse,
  SoilAnalysisResult,
} from '../types';

const PRIMARY_GEMINI_MODEL = 'gemini-2.5-flash';
const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Gemini API key is not configured. Set VITE_GEMINI_API_KEY (Vercel) or GEMINI_API_KEY (AI Studio Secrets).'
    );
  }
  return new GoogleGenAI({ apiKey });
}

function isModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return status === 404 || msg.includes('404') || msg.toLowerCase().includes('no longer available');
}

async function runGeminiJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = getGeminiClient();

  const executeWithModel = async (model: string): Promise<T> => {
    const interaction = await ai.interactions.create({
      model,
      input: params.prompt,
      system_instruction: params.systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: params.schema,
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }
    return JSON.parse(raw) as T;
  };

  try {
    return await executeWithModel(PRIMARY_GEMINI_MODEL);
  } catch (err) {
    if (isModelNotFoundError(err)) {
      return await executeWithModel(FALLBACK_GEMINI_MODEL);
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Gemini prediction failed: ${msg}`);
  }
}

export function estimateTemperature(season: string): number {
  if (season === 'Rabi') return 19;
  if (season === 'Zaid') return 33;
  return 27;
}

export function estimateRainfall(season: string, waterAvailability: string): number {
  if (season === 'Kharif') {
    if (waterAvailability === 'High') return 165;
    if (waterAvailability === 'Low') return 55;
    return 95;
  }
  if (season === 'Rabi') {
    if (waterAvailability === 'High') return 65;
    if (waterAvailability === 'Low') return 35;
    return 50;
  }
  return waterAvailability === 'High' ? 60 : 35;
}

export function estimateHumidity(season: string, rainfall: number): number {
  let base = 58;
  if (season === 'Kharif') base = 74;
  else if (season === 'Rabi') base = 52;
  else if (season === 'Zaid') base = 40;

  if (rainfall > 150) base += 12;
  else if (rainfall > 90) base += 5;
  else if (rainfall < 40) base -= 8;

  return Math.max(15, Math.min(92, base));
}

export interface PredictCropsInput {
  knowsSoilValues: boolean;
  fertilityLevel: string;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  ph?: number;
  temperature?: number;
  rainfall?: number;
  humidity?: number;
  soilType: string;
  waterAvailability: string;
  season: string;
  farmingType: string;
  state: string;
}

interface GeminiCropRankItem {
  crop: string;
  suitabilityScore: number;
  mlProbability: number;
  ruleScore: number;
  reasons: string[];
  limitations: string[];
}

interface GeminiCropPayload {
  mlPredictedCrop: string;
  ruleEngineNote: string;
  topRecommendations: GeminiCropRankItem[];
  alternativeCrops: GeminiCropRankItem[];
  generalLimitations: string[];
}

function hydrateRankedCrop(item: GeminiCropRankItem): RankedCrop {
  const matchedName =
    SUPPORTED_CROPS.find((c) => c.toLowerCase() === item.crop.trim().toLowerCase()) ||
    'Soybean';
  const profile = CROP_PROFILES[matchedName];
  return {
    crop: profile.name,
    botanicalName: profile.botanicalName,
    category: profile.category,
    suitabilityScore: Math.max(5, Math.min(99, Math.round(item.suitabilityScore))),
    mlProbability: Math.max(0, Math.min(100, Number(item.mlProbability.toFixed(1)))),
    ruleScore: Math.max(0, Math.min(100, Math.round(item.ruleScore))),
    seasons: profile.seasons,
    waterRequirement: profile.waterRequirement,
    soilCompatibility: profile.soilCompatibility,
    durationDays: profile.durationDays,
    cultivationSummary: profile.cultivationSummary,
    bestFertilizers: profile.bestFertilizers,
    keyMedicines: [
      ...profile.commonDiseases.map((d) => ({
        target: `Disease: ${d.name}`,
        medicine: d.recommendedMedicine,
      })),
      ...profile.commonPests.map((p) => ({
        target: `Pest: ${p.name}`,
        medicine: p.recommendedMedicine,
      })),
    ],
    reasons: item.reasons.slice(0, 4),
    limitations: item.limitations || [],
  };
}

export async function predictCropsWithGemini(
  raw: PredictCropsInput
): Promise<RecommendationResponse> {
  const fertilityLevel = (
    FERTILITY_LEVELS.includes(raw.fertilityLevel as (typeof FERTILITY_LEVELS)[number])
      ? raw.fertilityLevel
      : 'Average'
  ) as (typeof FERTILITY_LEVELS)[number];

  const soilType = (
    SOIL_TYPES.includes(raw.soilType as (typeof SOIL_TYPES)[number])
      ? raw.soilType
      : 'Loamy Soil'
  ) as (typeof SOIL_TYPES)[number];

  const estSoil = estimateFieldNutrients(soilType, fertilityLevel);
  const nitrogen = raw.knowsSoilValues && raw.nitrogen !== undefined ? raw.nitrogen : estSoil.nitrogen;
  const phosphorus =
    raw.knowsSoilValues && raw.phosphorus !== undefined ? raw.phosphorus : estSoil.phosphorus;
  const potassium =
    raw.knowsSoilValues && raw.potassium !== undefined ? raw.potassium : estSoil.potassium;
  const ph = raw.knowsSoilValues && raw.ph !== undefined ? raw.ph : estSoil.ph;

  const temperature =
    raw.temperature !== undefined ? raw.temperature : estimateTemperature(raw.season);
  const rainfall =
    raw.rainfall !== undefined
      ? raw.rainfall
      : estimateRainfall(raw.season, raw.waterAvailability);
  const humidityEstimated = raw.humidity === undefined;
  const humidityUsed =
    raw.humidity !== undefined ? raw.humidity : estimateHumidity(raw.season, rainfall);

  const cropCatalogSummary = SUPPORTED_CROPS.map((name) => {
    const p = CROP_PROFILES[name];
    return `${name}: seasons=${p.seasons.join('/')}, soils=${p.soilCompatibility.join('/')}, water=${p.waterRequirement}, farming=${p.farmingTypes.join('/')}, pH=${p.phRange[0]}-${p.phRange[1]}, temp=${p.tempRange[0]}-${p.tempRange[1]}C, N=${p.targetNPK.N[0]}-${p.targetNPK.N[1]}, P=${p.targetNPK.P[0]}-${p.targetNPK.P[1]}, K=${p.targetNPK.K[0]}-${p.targetNPK.K[1]}`;
  }).join('\n');

  const prompt = `Evaluate field conditions and recommend the top 3 + 2 alternative crops strictly from the 12 supported crops below.

FARMER FIELD CONDITIONS:
- Nutrients source: ${raw.knowsSoilValues ? 'Entered Lab Soil Test' : `Estimated from ${soilType} (${fertilityLevel} fertility)`}
- Nitrogen (N): ${nitrogen} kg/ha
- Phosphorus (P): ${phosphorus} kg/ha
- Potassium (K): ${potassium} kg/ha
- Soil pH: ${ph}
- Temperature: ${temperature} °C
- Rainfall: ${rainfall} mm
- Relative Humidity: ${humidityUsed}% (${humidityEstimated ? 'estimated from season & rainfall' : 'entered'})
- Soil Type: ${soilType}
- Water Availability: ${raw.waterAvailability}
- Season: ${raw.season}
- Farming Type: ${raw.farmingType}
- State / Region: ${raw.state}

SUPPORTED CROPS (choose ONLY exact names from this list):
${cropCatalogSummary}

Rules:
1. Rank crops specifically matching ${raw.season}, ${soilType}, ${raw.waterAvailability} water, ${raw.farmingType}, and N-P-K/pH/climate.
2. Provide 3 items in topRecommendations (highest suitabilityScore first) and 2 different items in alternativeCrops.
3. Explain clearly in reasons why each crop fits, and note any mismatches or risks in limitations.`;

  const cropItemSchema = {
    type: 'object',
    properties: {
      crop: { type: 'string', enum: [...SUPPORTED_CROPS] },
      suitabilityScore: { type: 'number' },
      mlProbability: { type: 'number' },
      ruleScore: { type: 'number' },
      reasons: { type: 'array', items: { type: 'string' } },
      limitations: { type: 'array', items: { type: 'string' } },
    },
    required: ['crop', 'suitabilityScore', 'mlProbability', 'ruleScore', 'reasons', 'limitations'],
  };

  const payload = await runGeminiJson<GeminiCropPayload>({
    systemInstruction:
      'You are SmartFarm, an agricultural decision-support AI. Always choose exact crop names from the provided 12-crop list and output valid JSON matching the schema.',
    prompt,
    schema: {
      type: 'object',
      properties: {
        mlPredictedCrop: { type: 'string', enum: [...SUPPORTED_CROPS] },
        ruleEngineNote: { type: 'string' },
        topRecommendations: { type: 'array', items: cropItemSchema },
        alternativeCrops: { type: 'array', items: cropItemSchema },
        generalLimitations: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'mlPredictedCrop',
        'ruleEngineNote',
        'topRecommendations',
        'alternativeCrops',
        'generalLimitations',
      ],
    },
  });

  const seen = new Set<string>();
  const topRecommendations: RankedCrop[] = [];
  for (const item of payload.topRecommendations || []) {
    const hydrated = hydrateRankedCrop(item);
    if (!seen.has(hydrated.crop)) {
      seen.add(hydrated.crop);
      topRecommendations.push(hydrated);
    }
    if (topRecommendations.length === 3) break;
  }

  const alternativeCrops: RankedCrop[] = [];
  for (const item of payload.alternativeCrops || []) {
    const hydrated = hydrateRankedCrop(item);
    if (!seen.has(hydrated.crop)) {
      seen.add(hydrated.crop);
      alternativeCrops.push(hydrated);
    }
    if (alternativeCrops.length === 2) break;
  }

  const matchedTop =
    SUPPORTED_CROPS.find(
      (c) => c.toLowerCase() === (payload.mlPredictedCrop || '').trim().toLowerCase()
    ) ||
    topRecommendations[0]?.crop ||
    'Soybean';

  return {
    inputs: {
      knowsSoilValues: raw.knowsSoilValues,
      fertilityLevel,
      nitrogen,
      phosphorus,
      potassium,
      ph,
      temperature,
      rainfall,
      humidity: raw.humidity,
      humidityUsed,
      humidityEstimated,
      nutrientsEstimated: !raw.knowsSoilValues,
      estimationNote: !raw.knowsSoilValues ? estSoil.explanation : undefined,
      soilType,
      waterAvailability: raw.waterAvailability,
      season: raw.season,
      farmingType: raw.farmingType,
      state: raw.state,
    },
    mlPredictedCrop: matchedTop,
    mlTopPredictions: topRecommendations.map((c) => ({
      crop: c.crop,
      probability: c.mlProbability,
    })),
    topRecommendations,
    alternativeCrops,
    ruleEngineNote:
      payload.ruleEngineNote ||
      `Predictions evaluated with Gemini AI (${PRIMARY_GEMINI_MODEL}) across agronomic N-P-K, pH, climate, soil type, season, and water availability rules.`,
    generalLimitations:
      payload.generalLimitations?.length > 0
        ? payload.generalLimitations
        : [
            'Recommendations cover SmartFarm’s 12 core field crops; verify local cultivar maturity with your district KVK.',
            !raw.knowsSoilValues
              ? 'Soil N, P, K, and pH were estimated from Soil Type and field condition rather than a laboratory Soil Health Card.'
              : 'Laboratory Soil Health Card values do not include micronutrient (Zn, B, Fe, S) or EC measurements.',
          ],
  };
}

export interface AnalyzeSoilInput {
  knowsSoilValues: boolean;
  fertilityLevel: string;
  soilType: string;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  ph?: number;
}

interface GeminiSoilPayload {
  overallStatus: 'Good' | 'Moderate' | 'Needs Attention';
  summary: string;
  nutrients: Array<{
    nutrient: string;
    value: string;
    status: string;
    referenceRange: string;
    interpretation: string;
  }>;
  deficiencies: string[];
  improvementSuggestions: string[];
  soilTypeCharacteristics: string;
}

export async function analyzeSoilWithGemini(
  raw: AnalyzeSoilInput
): Promise<SoilAnalysisResult> {
  const fertilityLevel = (
    FERTILITY_LEVELS.includes(raw.fertilityLevel as (typeof FERTILITY_LEVELS)[number])
      ? raw.fertilityLevel
      : 'Average'
  ) as (typeof FERTILITY_LEVELS)[number];

  const soilType = (
    SOIL_TYPES.includes(raw.soilType as (typeof SOIL_TYPES)[number])
      ? raw.soilType
      : 'Loamy Soil'
  ) as (typeof SOIL_TYPES)[number];

  const est = estimateFieldNutrients(soilType, fertilityLevel);
  const nitrogen = raw.knowsSoilValues && raw.nitrogen !== undefined ? raw.nitrogen : est.nitrogen;
  const phosphorus =
    raw.knowsSoilValues && raw.phosphorus !== undefined ? raw.phosphorus : est.phosphorus;
  const potassium =
    raw.knowsSoilValues && raw.potassium !== undefined ? raw.potassium : est.potassium;
  const ph = raw.knowsSoilValues && raw.ph !== undefined ? raw.ph : est.ph;

  const prompt = `Analyze this agricultural soil profile and return structured agronomic guidance:
- Soil Type: ${soilType}
- Source: ${raw.knowsSoilValues ? 'Farmer-entered Lab Values' : `Estimated from ${soilType} with ${fertilityLevel} observed fertility`}
- Nitrogen (N): ${nitrogen} kg/ha (Medium reference: 40–90 kg/ha)
- Phosphorus (P): ${phosphorus} kg/ha (Medium reference: 30–60 kg/ha)
- Potassium (K): ${potassium} kg/ha (Medium reference: 30–65 kg/ha)
- Soil pH: ${ph} (Optimal Neutral: 6.0–7.5)

Return exactly 4 items in nutrients array (Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH), clear deficiencies list, practical improvementSuggestions (compost/FYM, biofertilizers, lime/gypsum if needed, drainage/split application), and soilTypeCharacteristics.`;

  const payload = await runGeminiJson<GeminiSoilPayload>({
    systemInstruction:
      'You are SmartFarm Soil Health Advisor. Evaluate N, P, K, Soil pH, and Soil Type accurately and return JSON matching the schema.',
    prompt,
    schema: {
      type: 'object',
      properties: {
        overallStatus: { type: 'string', enum: ['Good', 'Moderate', 'Needs Attention'] },
        summary: { type: 'string' },
        nutrients: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nutrient: { type: 'string' },
              value: { type: 'string' },
              status: { type: 'string' },
              referenceRange: { type: 'string' },
              interpretation: { type: 'string' },
            },
            required: ['nutrient', 'value', 'status', 'referenceRange', 'interpretation'],
          },
        },
        deficiencies: { type: 'array', items: { type: 'string' } },
        improvementSuggestions: { type: 'array', items: { type: 'string' } },
        soilTypeCharacteristics: { type: 'string' },
      },
      required: [
        'overallStatus',
        'summary',
        'nutrients',
        'deficiencies',
        'improvementSuggestions',
        'soilTypeCharacteristics',
      ],
    },
  });

  return {
    inputs: {
      knowsSoilValues: raw.knowsSoilValues,
      fertilityLevel,
      estimatedFromSoilType: !raw.knowsSoilValues,
      nitrogen,
      phosphorus,
      potassium,
      ph,
      soilType,
    },
    overallStatus: payload.overallStatus,
    summary: payload.summary,
    nutrients: payload.nutrients,
    deficiencies: payload.deficiencies || [],
    improvementSuggestions: payload.improvementSuggestions || [],
    soilTypeCharacteristics: payload.soilTypeCharacteristics,
    disclaimer: !raw.knowsSoilValues
      ? 'Important Limitation: Since lab values were not available, baseline N-P-K and pH were estimated from Soil Type and field condition. Confirm exact micronutrients (Zn, B, Fe, S) with a certified Soil Health Card test.'
      : 'Important Limitation: Indicative N-P-K and pH interpretation does not replace laboratory Soil Health Card testing for organic carbon, electrical conductivity, or micronutrients.',
  };
}

export interface AdviseFertilizerInput {
  knowsNutrientLevels: boolean;
  fertilityLevel: string;
  crop: string;
  soilType: string;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
}

interface GeminiFertilizerPayload {
  primaryFertilizers: string[];
  bioAndOrganic: string[];
  indicativeSchedule: string;
  whyBest: string;
  deficiencies: Array<{
    nutrient: string;
    status: 'Deficient' | 'Adequate' | 'Sufficient/High';
    detail: string;
  }>;
  suitableCategories: Array<{
    category: string;
    examples: string;
    purpose: string;
  }>;
  managementSuggestions: string[];
  explanation: string;
}

export async function adviseFertilizerWithGemini(
  raw: AdviseFertilizerInput
): Promise<FertilizerAdvisoryResult> {
  const matchedCrop =
    SUPPORTED_CROPS.find((c) => c.toLowerCase() === raw.crop.trim().toLowerCase()) || 'Soybean';
  const profile = CROP_PROFILES[matchedCrop];

  const fertilityLevel = (
    FERTILITY_LEVELS.includes(raw.fertilityLevel as (typeof FERTILITY_LEVELS)[number])
      ? raw.fertilityLevel
      : 'Average'
  ) as (typeof FERTILITY_LEVELS)[number];

  const soilType = (
    SOIL_TYPES.includes(raw.soilType as (typeof SOIL_TYPES)[number])
      ? raw.soilType
      : 'Loamy Soil'
  ) as (typeof SOIL_TYPES)[number];

  const est = estimateFieldNutrients(soilType, fertilityLevel);
  const nitrogen =
    raw.knowsNutrientLevels && raw.nitrogen !== undefined ? raw.nitrogen : est.nitrogen;
  const phosphorus =
    raw.knowsNutrientLevels && raw.phosphorus !== undefined ? raw.phosphorus : est.phosphorus;
  const potassium =
    raw.knowsNutrientLevels && raw.potassium !== undefined ? raw.potassium : est.potassium;

  const { N, P, K } = profile.targetNPK;

  const prompt = `Provide the best practical fertilizer advisory for ${profile.name} grown in ${soilType}.
- Nutrient source: ${raw.knowsNutrientLevels ? 'Farmer-entered N-P-K' : `Estimated from ${soilType} (${fertilityLevel} fertility)`}
- Available N=${nitrogen}, P=${phosphorus}, K=${potassium} kg/ha
- Crop reference NPK window: N=${N[0]}-${N[1]}, P=${P[0]}-${P[1]}, K=${K[0]}-${K[1]}
- Crop nutrient notes: ${profile.nutrientNotes}
- Proven baseline plan: Primary=${profile.bestFertilizers.primaryFertilizers.join('; ')}; Bio/Organic=${profile.bestFertilizers.bioAndOrganic.join('; ')}; Schedule=${profile.bestFertilizers.indicativeSchedule}

Tailor primaryFertilizers, bioAndOrganic, indicativeSchedule, whyBest, 3 deficiencies items (Nitrogen (N), Phosphorus (P), Potassium (K)), suitableCategories, managementSuggestions, and explanation specifically to this crop and soil condition.`;

  const payload = await runGeminiJson<GeminiFertilizerPayload>({
    systemInstruction:
      'You are SmartFarm Fertilizer Advisor. Recommend specific, practical Indian agricultural fertilizers (e.g., Neem-Coated Urea, DAP, SSP, MOP, Gypsum, Zinc Sulphate, Rhizobium/PSB, FYM) with clear timing and rationale in valid JSON.',
    prompt,
    schema: {
      type: 'object',
      properties: {
        primaryFertilizers: { type: 'array', items: { type: 'string' } },
        bioAndOrganic: { type: 'array', items: { type: 'string' } },
        indicativeSchedule: { type: 'string' },
        whyBest: { type: 'string' },
        deficiencies: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nutrient: { type: 'string' },
              status: { type: 'string', enum: ['Deficient', 'Adequate', 'Sufficient/High'] },
              detail: { type: 'string' },
            },
            required: ['nutrient', 'status', 'detail'],
          },
        },
        suitableCategories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              examples: { type: 'string' },
              purpose: { type: 'string' },
            },
            required: ['category', 'examples', 'purpose'],
          },
        },
        managementSuggestions: { type: 'array', items: { type: 'string' } },
        explanation: { type: 'string' },
      },
      required: [
        'primaryFertilizers',
        'bioAndOrganic',
        'indicativeSchedule',
        'whyBest',
        'deficiencies',
        'suitableCategories',
        'managementSuggestions',
        'explanation',
      ],
    },
  });

  return {
    inputs: {
      knowsNutrientLevels: raw.knowsNutrientLevels,
      fertilityLevel,
      estimatedFromSoilType: !raw.knowsNutrientLevels,
      crop: profile.name,
      soilType,
      nitrogen,
      phosphorus,
      potassium,
    },
    bestFertilizers: {
      primaryFertilizers:
        payload.primaryFertilizers?.length > 0
          ? payload.primaryFertilizers
          : profile.bestFertilizers.primaryFertilizers,
      bioAndOrganic:
        payload.bioAndOrganic?.length > 0
          ? payload.bioAndOrganic
          : profile.bestFertilizers.bioAndOrganic,
      indicativeSchedule:
        payload.indicativeSchedule || profile.bestFertilizers.indicativeSchedule,
      whyBest: payload.whyBest || profile.bestFertilizers.whyBest,
    },
    cropRequirements: {
      N,
      P,
      K,
      nutrientNotes: profile.nutrientNotes,
    },
    deficiencies: payload.deficiencies,
    suitableCategories: payload.suitableCategories,
    managementSuggestions: payload.managementSuggestions,
    explanation: payload.explanation,
    disclaimer:
      'Extension Guidance Note: Recommended fertilizers and schedules follow standard ICAR/KVK crop benchmarks. Adjust final bag quantities per acre based on a local Soil Health Card test if available.',
  };
}
