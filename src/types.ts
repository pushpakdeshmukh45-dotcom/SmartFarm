export type PageId =
  | 'home'
  | 'crop'
  | 'soil'
  | 'fertilizer'
  | 'crop-care'
  | 'market'
  | 'history'
  | 'about';

export interface BestFertilizerPlan {
  primaryFertilizers: string[];
  bioAndOrganic: string[];
  indicativeSchedule: string;
  whyBest: string;
}

export interface DiseaseInfo {
  name: string;
  symptoms: string;
  prevention: string;
  recommendedMedicine: string;
  applicationNote: string;
}

export interface PestInfo {
  name: string;
  symptoms: string;
  management: string;
  recommendedMedicine: string;
  applicationNote: string;
}

export interface RankedCrop {
  crop: string;
  botanicalName: string;
  category: string;
  suitabilityScore: number;
  mlProbability: number;
  ruleScore: number;
  seasons: string[];
  waterRequirement: string;
  soilCompatibility: string[];
  durationDays: string;
  cultivationSummary: string;
  bestFertilizers?: BestFertilizerPlan;
  keyMedicines?: Array<{ target: string; medicine: string }>;
  reasons: string[];
  limitations: string[];
}

export interface RecommendationResponse {
  inputs: {
    knowsSoilValues?: boolean;
    fertilityLevel?: string;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    temperature: number;
    rainfall: number;
    humidity?: number;
    humidityUsed: number;
    humidityEstimated: boolean;
    nutrientsEstimated?: boolean;
    estimationNote?: string;
    soilType: string;
    waterAvailability: string;
    season: string;
    farmingType: string;
    state: string;
  };
  mlPredictedCrop: string;
  mlTopPredictions: Array<{ crop: string; probability: number }>;
  topRecommendations: RankedCrop[];
  alternativeCrops: RankedCrop[];
  ruleEngineNote: string;
  generalLimitations: string[];
}

export interface SoilAnalysisResult {
  inputs: {
    knowsSoilValues?: boolean;
    fertilityLevel?: string;
    estimatedFromSoilType?: boolean;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    soilType: string;
  };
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
  disclaimer: string;
}

export interface FertilizerAdvisoryResult {
  inputs: {
    knowsNutrientLevels?: boolean;
    fertilityLevel?: string;
    estimatedFromSoilType?: boolean;
    crop: string;
    soilType: string;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
  };
  bestFertilizers: BestFertilizerPlan;
  cropRequirements: {
    N: [number, number];
    P: [number, number];
    K: [number, number];
    nutrientNotes: string;
  };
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
  disclaimer: string;
}

export interface CropProfile {
  name: string;
  botanicalName: string;
  category: string;
  seasons: string[];
  soilCompatibility: string[];
  waterRequirement: string;
  farmingTypes: string[];
  majorStates: string[];
  phRange: [number, number];
  tempRange: [number, number];
  rainfallRange: [number, number];
  durationDays: string;
  targetNPK: { N: [number, number]; P: [number, number]; K: [number, number] };
  description: string;
  cultivationSummary: string;
  bestFertilizers: BestFertilizerPlan;
  commonDiseases: DiseaseInfo[];
  commonPests: PestInfo[];
  preventiveMeasures: string[];
  managementSuggestions: string[];
  nutrientNotes: string;
}

export interface MarketPriceRecord {
  id: number;
  commodity: string;
  state: string;
  market: string;
  month: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  is_sample: number;
}

export interface RecommendationHistoryRow {
  id: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  temperature: number;
  rainfall: number;
  humidity: number;
  soil_type: string;
  water_availability: string;
  season: string;
  farming_type: string;
  state: string;
  ml_predicted_crop: string;
  top_recommended_crop: string;
  suitability_score: number;
  alternative_crops: string;
  details_json: string;
  created_at: string;
}

export interface SoilHistoryRow {
  id: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  soil_type: string;
  overall_status: string;
  summary: string;
  details_json: string;
  created_at: string;
}

export interface ModelMetrics {
  algorithm: string;
  nEstimators: number;
  maxDepth: number;
  datasetRows: number;
  trainRows: number;
  testRows: number;
  classes: string[];
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  featureImportances: Record<string, number>;
  perClass: Array<{
    crop: string;
    precision: number;
    recall: number;
    f1: number;
    support: number;
  }>;
  trainedAt: string;
}
