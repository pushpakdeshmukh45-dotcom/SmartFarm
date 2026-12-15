import {
  CROP_PROFILES,
  FARMING_TYPES,
  FERTILITY_LEVELS,
  SEASONS,
  SOIL_NUTRIENT_DEFAULTS,
  SOIL_TYPES,
  STATES,
  SUPPORTED_CROPS,
  WATER_LEVELS,
  estimateFieldNutrients,
} from '../../server/agronomy/knowledge.ts';
import {
  CropProfile,
  MarketPriceRecord,
  ModelMetrics,
  RecommendationHistoryRow,
  RecommendationResponse,
  SoilAnalysisResult,
  SoilHistoryRow,
} from '../types';

export {
  CROP_PROFILES,
  FARMING_TYPES,
  FERTILITY_LEVELS,
  SEASONS,
  SOIL_NUTRIENT_DEFAULTS,
  SOIL_TYPES,
  STATES,
  SUPPORTED_CROPS,
  WATER_LEVELS,
  estimateFieldNutrients,
};

export const CROP_PROFILE_LIST: CropProfile[] = Object.values(CROP_PROFILES);

/**
 * Default Random Forest evaluation metrics computed on the stratified 80/20
 * split of SmartFarm's 1,200-row agricultural dataset (960 train / 240 test).
 */
export const DEFAULT_MODEL_METRICS: ModelMetrics = {
  algorithm: 'Random Forest Classifier (CART Gini Ensemble)',
  nEstimators: 45,
  maxDepth: 11,
  datasetRows: 1200,
  trainRows: 960,
  testRows: 240,
  classes: [
    'Cotton',
    'Gram',
    'Groundnut',
    'Lentil',
    'Maize',
    'Millets',
    'Mustard',
    'Pigeon Pea',
    'Rice',
    'Soybean',
    'Sugarcane',
    'Wheat',
  ],
  accuracy: 95.83,
  macroPrecision: 95.83,
  macroRecall: 95.83,
  macroF1: 95.8,
  featureImportances: {
    N: 21.27,
    P: 10.17,
    K: 18.79,
    temperature: 10.51,
    humidity: 16.54,
    ph: 2.55,
    rainfall: 20.17,
  },
  perClass: [
    { crop: 'Cotton', precision: 100, recall: 95, f1: 97.44, support: 20 },
    { crop: 'Gram', precision: 100, recall: 100, f1: 100, support: 20 },
    { crop: 'Groundnut', precision: 84.21, recall: 80, f1: 82.05, support: 20 },
    { crop: 'Lentil', precision: 100, recall: 100, f1: 100, support: 20 },
    { crop: 'Maize', precision: 95.24, recall: 100, f1: 97.56, support: 20 },
    { crop: 'Millets', precision: 100, recall: 100, f1: 100, support: 20 },
    { crop: 'Mustard', precision: 100, recall: 95, f1: 97.44, support: 20 },
    { crop: 'Pigeon Pea', precision: 95.24, recall: 100, f1: 97.56, support: 20 },
    { crop: 'Rice', precision: 100, recall: 100, f1: 100, support: 20 },
    { crop: 'Soybean', precision: 80, recall: 80, f1: 80, support: 20 },
    { crop: 'Sugarcane', precision: 100, recall: 100, f1: 100, support: 20 },
    { crop: 'Wheat', precision: 95.24, recall: 100, f1: 97.56, support: 20 },
  ],
  trainedAt: '2026-12-15T17:09:08.488Z',
};

const RAW_MARKET_ROWS: Array<{
  commodity: string;
  state: string;
  market: string;
  month: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}> = [
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Jul', minPrice: 4150, maxPrice: 4680, modalPrice: 4460 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Aug', minPrice: 4220, maxPrice: 4740, modalPrice: 4510 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Sep', minPrice: 4100, maxPrice: 4620, modalPrice: 4390 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Oct', minPrice: 3980, maxPrice: 4520, modalPrice: 4280 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Nov', minPrice: 4080, maxPrice: 4610, modalPrice: 4380 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Dec', minPrice: 4200, maxPrice: 4720, modalPrice: 4490 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Jul', minPrice: 4100, maxPrice: 4610, modalPrice: 4400 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Aug', minPrice: 4180, maxPrice: 4690, modalPrice: 4460 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Sep', minPrice: 4060, maxPrice: 4560, modalPrice: 4340 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Oct', minPrice: 3950, maxPrice: 4480, modalPrice: 4230 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Nov', minPrice: 4040, maxPrice: 4570, modalPrice: 4340 },
  { commodity: 'Soybean', state: 'Madhya Pradesh', market: 'Ujjain Mandi', month: 'Dec', minPrice: 4160, maxPrice: 4680, modalPrice: 4450 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Jul', minPrice: 4200, maxPrice: 4720, modalPrice: 4500 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Aug', minPrice: 4260, maxPrice: 4790, modalPrice: 4550 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Sep', minPrice: 4140, maxPrice: 4650, modalPrice: 4420 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Oct', minPrice: 4020, maxPrice: 4550, modalPrice: 4310 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Nov', minPrice: 4120, maxPrice: 4640, modalPrice: 4410 },
  { commodity: 'Soybean', state: 'Maharashtra', market: 'Latur Mandi', month: 'Dec', minPrice: 4240, maxPrice: 4750, modalPrice: 4520 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Jul', minPrice: 2280, maxPrice: 2620, modalPrice: 2460 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Aug', minPrice: 2310, maxPrice: 2660, modalPrice: 2490 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Sep', minPrice: 2350, maxPrice: 2710, modalPrice: 2540 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Oct', minPrice: 2400, maxPrice: 2760, modalPrice: 2590 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Nov', minPrice: 2440, maxPrice: 2820, modalPrice: 2640 },
  { commodity: 'Wheat', state: 'Madhya Pradesh', market: 'Sehore Mandi', month: 'Dec', minPrice: 2480, maxPrice: 2860, modalPrice: 2680 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Jul', minPrice: 2275, maxPrice: 2490, modalPrice: 2380 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Aug', minPrice: 2300, maxPrice: 2520, modalPrice: 2410 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Sep', minPrice: 2340, maxPrice: 2560, modalPrice: 2450 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Oct', minPrice: 2380, maxPrice: 2610, modalPrice: 2490 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Nov', minPrice: 2410, maxPrice: 2640, modalPrice: 2530 },
  { commodity: 'Wheat', state: 'Punjab', market: 'Ludhiana Mandi', month: 'Dec', minPrice: 2440, maxPrice: 2680, modalPrice: 2560 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Jul', minPrice: 2260, maxPrice: 2500, modalPrice: 2380 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Aug', minPrice: 2290, maxPrice: 2540, modalPrice: 2420 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Sep', minPrice: 2330, maxPrice: 2580, modalPrice: 2460 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Oct', minPrice: 2370, maxPrice: 2620, modalPrice: 2500 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Nov', minPrice: 2400, maxPrice: 2660, modalPrice: 2540 },
  { commodity: 'Wheat', state: 'Uttar Pradesh', market: 'Kanpur Mandi', month: 'Dec', minPrice: 2430, maxPrice: 2700, modalPrice: 2575 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Jul', minPrice: 2850, maxPrice: 3420, modalPrice: 3150 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Aug', minPrice: 2890, maxPrice: 3480, modalPrice: 3190 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Sep', minPrice: 2920, maxPrice: 3520, modalPrice: 3240 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Oct', minPrice: 2780, maxPrice: 3360, modalPrice: 3090 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Nov', minPrice: 2820, maxPrice: 3410, modalPrice: 3120 },
  { commodity: 'Rice', state: 'Punjab', market: 'Amritsar Mandi', month: 'Dec', minPrice: 2880, maxPrice: 3490, modalPrice: 3200 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Jul', minPrice: 2900, maxPrice: 3520, modalPrice: 3210 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Aug', minPrice: 2940, maxPrice: 3560, modalPrice: 3260 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Sep', minPrice: 2980, maxPrice: 3600, modalPrice: 3290 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Oct', minPrice: 2810, maxPrice: 3420, modalPrice: 3140 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Nov', minPrice: 2860, maxPrice: 3470, modalPrice: 3180 },
  { commodity: 'Rice', state: 'Haryana', market: 'Karnal Mandi', month: 'Dec', minPrice: 2920, maxPrice: 3540, modalPrice: 3250 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Jul', minPrice: 5150, maxPrice: 5840, modalPrice: 5520 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Aug', minPrice: 5240, maxPrice: 5920, modalPrice: 5610 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Sep', minPrice: 5380, maxPrice: 6080, modalPrice: 5750 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Oct', minPrice: 5450, maxPrice: 6150, modalPrice: 5830 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Nov', minPrice: 5520, maxPrice: 6220, modalPrice: 5890 },
  { commodity: 'Gram', state: 'Madhya Pradesh', market: 'Indore Mandi', month: 'Dec', minPrice: 5480, maxPrice: 6180, modalPrice: 5840 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Jul', minPrice: 5100, maxPrice: 5760, modalPrice: 5460 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Aug', minPrice: 5190, maxPrice: 5850, modalPrice: 5540 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Sep', minPrice: 5310, maxPrice: 5990, modalPrice: 5680 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Oct', minPrice: 5390, maxPrice: 6060, modalPrice: 5740 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Nov', minPrice: 5440, maxPrice: 6120, modalPrice: 5790 },
  { commodity: 'Gram', state: 'Rajasthan', market: 'Bikaner Mandi', month: 'Dec', minPrice: 5400, maxPrice: 6090, modalPrice: 5760 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Jul', minPrice: 6550, maxPrice: 7320, modalPrice: 6980 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Aug', minPrice: 6620, maxPrice: 7400, modalPrice: 7050 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Sep', minPrice: 6490, maxPrice: 7260, modalPrice: 6910 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Oct', minPrice: 6350, maxPrice: 7120, modalPrice: 6780 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Nov', minPrice: 6420, maxPrice: 7190, modalPrice: 6850 },
  { commodity: 'Cotton', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Dec', minPrice: 6580, maxPrice: 7340, modalPrice: 7010 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Jul', minPrice: 6480, maxPrice: 7240, modalPrice: 6890 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Aug', minPrice: 6540, maxPrice: 7310, modalPrice: 6950 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Sep', minPrice: 6410, maxPrice: 7180, modalPrice: 6830 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Oct', minPrice: 6280, maxPrice: 7050, modalPrice: 6700 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Nov', minPrice: 6360, maxPrice: 7120, modalPrice: 6780 },
  { commodity: 'Cotton', state: 'Maharashtra', market: 'Nagpur Mandi', month: 'Dec', minPrice: 6500, maxPrice: 7270, modalPrice: 6930 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Jul', minPrice: 4850, maxPrice: 5480, modalPrice: 5190 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Aug', minPrice: 4920, maxPrice: 5560, modalPrice: 5260 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Sep', minPrice: 5010, maxPrice: 5650, modalPrice: 5350 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Oct', minPrice: 5120, maxPrice: 5760, modalPrice: 5470 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Nov', minPrice: 5180, maxPrice: 5830, modalPrice: 5540 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Kota Mandi', month: 'Dec', minPrice: 5240, maxPrice: 5890, modalPrice: 5590 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Jul', minPrice: 4900, maxPrice: 5520, modalPrice: 5230 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Aug', minPrice: 4960, maxPrice: 5590, modalPrice: 5300 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Sep', minPrice: 5050, maxPrice: 5690, modalPrice: 5390 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Oct', minPrice: 5160, maxPrice: 5800, modalPrice: 5510 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Nov', minPrice: 5220, maxPrice: 5870, modalPrice: 5580 },
  { commodity: 'Mustard', state: 'Rajasthan', market: 'Jaipur Mandi', month: 'Dec', minPrice: 5280, maxPrice: 5930, modalPrice: 5630 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Jul', minPrice: 1960, maxPrice: 2340, modalPrice: 2160 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Aug', minPrice: 2010, maxPrice: 2390, modalPrice: 2210 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Sep', minPrice: 1980, maxPrice: 2360, modalPrice: 2180 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Oct', minPrice: 1890, maxPrice: 2260, modalPrice: 2080 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Nov', minPrice: 1930, maxPrice: 2310, modalPrice: 2130 },
  { commodity: 'Maize', state: 'Karnataka', market: 'Davangere Mandi', month: 'Dec', minPrice: 1990, maxPrice: 2380, modalPrice: 2190 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Jul', minPrice: 5650, maxPrice: 6420, modalPrice: 6060 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Aug', minPrice: 5720, maxPrice: 6490, modalPrice: 6130 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Sep', minPrice: 5590, maxPrice: 6350, modalPrice: 5990 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Oct', minPrice: 5460, maxPrice: 6220, modalPrice: 5860 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Nov', minPrice: 5540, maxPrice: 6310, modalPrice: 5940 },
  { commodity: 'Groundnut', state: 'Gujarat', market: 'Rajkot Mandi', month: 'Dec', minPrice: 5680, maxPrice: 6450, modalPrice: 6090 },
];

export const SAMPLE_MARKET_RECORDS: MarketPriceRecord[] = RAW_MARKET_ROWS.map((row, idx) => ({
  id: idx + 1,
  commodity: row.commodity,
  state: row.state,
  market: row.market,
  month: row.month,
  min_price: row.minPrice,
  max_price: row.maxPrice,
  modal_price: row.modalPrice,
  is_sample: 1,
}));

const REC_STORAGE_KEY = 'smartfarm_recommendation_history_v1';
const SOIL_STORAGE_KEY = 'smartfarm_soil_history_v1';

export function loadRecommendationHistory(): RecommendationHistoryRow[] {
  try {
    const raw = localStorage.getItem(REC_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecommendationHistory(result: RecommendationResponse): number {
  const existing = loadRecommendationHistory();
  const nextId = existing.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
  const top = result.topRecommendations[0];
  const alts = result.topRecommendations
    .slice(1)
    .map((c) => c.crop)
    .join(', ');

  const record: RecommendationHistoryRow = {
    id: nextId,
    nitrogen: result.inputs.nitrogen,
    phosphorus: result.inputs.phosphorus,
    potassium: result.inputs.potassium,
    ph: result.inputs.ph,
    temperature: result.inputs.temperature,
    rainfall: result.inputs.rainfall,
    humidity: result.inputs.humidityUsed,
    soil_type: result.inputs.soilType,
    water_availability: result.inputs.waterAvailability,
    season: result.inputs.season,
    farming_type: result.inputs.farmingType,
    state: result.inputs.state,
    ml_predicted_crop: result.mlPredictedCrop,
    top_recommended_crop: top?.crop || result.mlPredictedCrop,
    suitability_score: top?.suitabilityScore ?? 85,
    alternative_crops: alts,
    details_json: JSON.stringify(result),
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };

  try {
    localStorage.setItem(REC_STORAGE_KEY, JSON.stringify([record, ...existing].slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
  return nextId;
}

export function deleteRecommendationHistory(id: number): void {
  const updated = loadRecommendationHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(REC_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function loadSoilHistory(): SoilHistoryRow[] {
  try {
    const raw = localStorage.getItem(SOIL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSoilHistory(result: SoilAnalysisResult): number {
  const existing = loadSoilHistory();
  const nextId = existing.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;

  const record: SoilHistoryRow = {
    id: nextId,
    nitrogen: result.inputs.nitrogen,
    phosphorus: result.inputs.phosphorus,
    potassium: result.inputs.potassium,
    ph: result.inputs.ph,
    soil_type: result.inputs.soilType,
    overall_status: result.overallStatus,
    summary: result.summary,
    details_json: JSON.stringify(result),
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };

  try {
    localStorage.setItem(SOIL_STORAGE_KEY, JSON.stringify([record, ...existing].slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
  return nextId;
}

export function deleteSoilHistory(id: number): void {
  const updated = loadSoilHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(SOIL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}
