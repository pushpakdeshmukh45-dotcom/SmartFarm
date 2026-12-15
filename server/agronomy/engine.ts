import {
  BestFertilizerPlan,
  CROP_PROFILES,
  estimateFieldNutrients,
  FARMING_TYPES,
  FERTILITY_LEVELS,
  SEASONS,
  SOIL_TYPES,
  STATES,
  WATER_LEVELS,
} from './knowledge.ts';
import {
  FeatureVector,
  predictCropProbabilities,
  SerializedForest,
} from '../ml/randomForest.ts';

export interface CropInput {
  knowsSoilValues: boolean;
  fertilityLevel: (typeof FERTILITY_LEVELS)[number];
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  temperature: number;
  rainfall: number;
  humidity?: number;
  soilType: (typeof SOIL_TYPES)[number];
  waterAvailability: (typeof WATER_LEVELS)[number];
  season: (typeof SEASONS)[number];
  farmingType: (typeof FARMING_TYPES)[number];
  state: (typeof STATES)[number];
  estimationNote?: string;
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
  bestFertilizers: BestFertilizerPlan;
  keyMedicines: Array<{ target: string; medicine: string }>;
  reasons: string[];
  limitations: string[];
}

export interface RecommendationResponse {
  inputs: CropInput & {
    humidityUsed: number;
    humidityEstimated: boolean;
    nutrientsEstimated: boolean;
  };
  mlPredictedCrop: string;
  mlTopPredictions: Array<{ crop: string; probability: number }>;
  topRecommendations: RankedCrop[];
  alternativeCrops: RankedCrop[];
  ruleEngineNote: string;
  generalLimitations: string[];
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

export function validateCropInput(body: Record<string, unknown>): {
  valid: boolean;
  error?: string;
  data?: CropInput;
} {
  const knowsSoilValues = body.knowsSoilValues !== false;
  const soilType = String(body.soilType || '');
  const waterAvailability = String(body.waterAvailability || '');
  const season = String(body.season || '');
  const farmingType = String(body.farmingType || '');
  const state = String(body.state || '');
  const fertilityLevelRaw = String(body.fertilityLevel || 'Average');
  const fertilityLevel = FERTILITY_LEVELS.includes(fertilityLevelRaw as (typeof FERTILITY_LEVELS)[number])
    ? (fertilityLevelRaw as (typeof FERTILITY_LEVELS)[number])
    : 'Average';

  if (!SOIL_TYPES.includes(soilType as (typeof SOIL_TYPES)[number])) {
    return { valid: false, error: 'Please select a valid Soil Type.' };
  }
  if (!WATER_LEVELS.includes(waterAvailability as (typeof WATER_LEVELS)[number])) {
    return { valid: false, error: 'Please select a valid Water Availability level.' };
  }
  if (!SEASONS.includes(season as (typeof SEASONS)[number])) {
    return { valid: false, error: 'Please select a valid Season.' };
  }
  if (!FARMING_TYPES.includes(farmingType as (typeof FARMING_TYPES)[number])) {
    return { valid: false, error: 'Please select a valid Farming Type.' };
  }
  if (!STATES.includes(state as (typeof STATES)[number])) {
    return { valid: false, error: 'Please select a valid State.' };
  }

  let n: number;
  let p: number;
  let k: number;
  let ph: number;
  let estimationNote: string | undefined;

  if (knowsSoilValues) {
    n = Number(body.nitrogen);
    p = Number(body.phosphorus);
    k = Number(body.potassium);
    ph = Number(body.ph);
    if ([n, p, k, ph].some((v) => Number.isNaN(v) || !Number.isFinite(v))) {
      return {
        valid: false,
        error:
          'Enter valid numbers for N, P, K, and Soil pH, or switch to "I don\'t know my field N-P-K / pH".',
      };
    }
    if (n < 0 || n > 250) return { valid: false, error: 'Nitrogen (N) must be between 0 and 250 kg/ha.' };
    if (p < 0 || p > 200) return { valid: false, error: 'Phosphorus (P) must be between 0 and 200 kg/ha.' };
    if (k < 0 || k > 250) return { valid: false, error: 'Potassium (K) must be between 0 and 250 kg/ha.' };
    if (ph < 3.5 || ph > 9.5) return { valid: false, error: 'Soil pH must be between 3.5 and 9.5.' };
  } else {
    const est = estimateFieldNutrients(soilType as (typeof SOIL_TYPES)[number], fertilityLevel);
    n = est.nitrogen;
    p = est.phosphorus;
    k = est.potassium;
    ph = est.ph;
    estimationNote = est.explanation;
  }

  const tempRaw = body.temperature;
  const rainRaw = body.rainfall;
  const temp =
    tempRaw === undefined || tempRaw === '' || tempRaw === null
      ? estimateTemperature(season)
      : Number(tempRaw);
  const rain =
    rainRaw === undefined || rainRaw === '' || rainRaw === null
      ? estimateRainfall(season, waterAvailability)
      : Number(rainRaw);

  const hum =
    body.humidity !== undefined && body.humidity !== '' && body.humidity !== null
      ? Number(body.humidity)
      : undefined;

  if (Number.isNaN(temp) || !Number.isFinite(temp) || temp < -5 || temp > 50) {
    return { valid: false, error: 'Temperature must be between -5°C and 50°C.' };
  }
  if (Number.isNaN(rain) || !Number.isFinite(rain) || rain < 0 || rain > 600) {
    return { valid: false, error: 'Rainfall must be between 0 and 600 mm.' };
  }
  if (hum !== undefined && (Number.isNaN(hum) || hum < 5 || hum > 100)) {
    return { valid: false, error: 'Relative humidity must be between 5% and 100%.' };
  }

  return {
    valid: true,
    data: {
      knowsSoilValues,
      fertilityLevel,
      nitrogen: n,
      phosphorus: p,
      potassium: k,
      ph,
      temperature: temp,
      rainfall: rain,
      humidity: hum,
      soilType: soilType as CropInput['soilType'],
      waterAvailability: waterAvailability as CropInput['waterAvailability'],
      season: season as CropInput['season'],
      farmingType: farmingType as CropInput['farmingType'],
      state: state as CropInput['state'],
      estimationNote,
    },
  };
}

export function runCropRecommendation(
  forest: SerializedForest,
  input: CropInput
): RecommendationResponse {
  const humidityEstimated = input.humidity === undefined;
  const humidityUsed =
    input.humidity !== undefined
      ? input.humidity
      : estimateHumidity(input.season, input.rainfall);

  const features: FeatureVector = [
    input.nitrogen,
    input.phosphorus,
    input.potassium,
    input.temperature,
    humidityUsed,
    input.ph,
    input.rainfall,
  ];

  const mlPredictions = predictCropProbabilities(forest, features);
  const mlMap = new Map(mlPredictions.map((m) => [m.crop, m.probability]));
  const mlPredictedCrop = mlPredictions[0]?.crop ?? 'Unknown';

  const ranked: RankedCrop[] = Object.values(CROP_PROFILES).map((profile) => {
    const mlProb = mlMap.get(profile.name) ?? 0;

    let ruleScore = 30;
    const reasons: string[] = [];
    const limitations: string[] = [];

    if (mlProb >= 25) {
      reasons.push(
        `Random Forest model matched N-P-K, pH, temperature, and rainfall profile (${mlProb.toFixed(1)}% class vote).`
      );
    } else if (mlProb >= 8) {
      reasons.push(
        `Secondary Random Forest match (${mlProb.toFixed(1)}% class vote) based on ${
          input.knowsSoilValues ? 'entered' : 'estimated'
        } soil-climate inputs.`
      );
    }

    if (profile.seasons.includes(input.season)) {
      ruleScore += 24;
      reasons.push(`Suited for ${input.season} sowing calendar (${profile.durationDays}).`);
    } else {
      ruleScore -= 32;
      limitations.push(
        `Season mismatch: ${profile.name} is normally grown in ${profile.seasons.join(' / ')}, not ${input.season}.`
      );
    }

    if (profile.soilCompatibility.includes(input.soilType)) {
      ruleScore += 18;
      reasons.push(`Compatible with ${input.soilType} texture and drainage characteristics.`);
    } else {
      ruleScore -= 20;
      limitations.push(
        `${input.soilType} is less favorable; prefers ${profile.soilCompatibility.join(', ')}.`
      );
    }

    if (profile.waterRequirement === 'High') {
      if (input.waterAvailability === 'High' && input.farmingType === 'Irrigated') {
        ruleScore += 16;
        reasons.push('High water availability and irrigated setup meet high crop moisture demand.');
      } else if (input.waterAvailability === 'Low' || input.farmingType === 'Rainfed') {
        ruleScore -= 28;
        limitations.push(
          `High water demand (${profile.waterRequirement}) conflicts with ${input.waterAvailability.toLowerCase()} water / ${input.farmingType.toLowerCase()} farming.`
        );
      } else {
        ruleScore -= 6;
        limitations.push('Requires supplemental irrigation during dry spells.');
      }
    } else if (profile.waterRequirement === 'Medium') {
      if (input.waterAvailability === 'Medium' || input.waterAvailability === 'High') {
        ruleScore += 12;
        reasons.push(`${input.waterAvailability} water availability supports medium moisture requirement.`);
      } else {
        ruleScore -= 8;
        limitations.push('Low water availability may reduce yield without critical-stage irrigation.');
      }
    } else {
      ruleScore += 14;
      if (input.waterAvailability === 'Low' || input.farmingType === 'Rainfed') {
        ruleScore += 6;
        reasons.push('Low water requirement makes it resilient under rainfed or limited-water conditions.');
      } else if (input.waterAvailability === 'High' && input.farmingType === 'Irrigated') {
        limitations.push('Ensure good drainage so excess irrigation does not cause root/wilt issues.');
      }
    }

    if (!profile.farmingTypes.includes(input.farmingType)) {
      ruleScore -= 26;
      limitations.push(`Requires assured ${profile.farmingTypes.join('/')} infrastructure.`);
    }

    if (input.state === 'Other') {
      ruleScore += 4;
    } else if (profile.majorStates.includes(input.state)) {
      ruleScore += 10;
      reasons.push(`Established major producing belt in ${input.state}.`);
    } else {
      ruleScore -= 4;
      limitations.push(`Less common commercial crop in ${input.state}; verify local mandi & seed availability.`);
    }

    if (input.ph < profile.phRange[0] || input.ph > profile.phRange[1]) {
      ruleScore -= 10;
      limitations.push(
        `Soil pH ${input.ph} is outside optimal ${profile.phRange[0]}–${profile.phRange[1]} range.`
      );
    } else {
      reasons.push(`Soil pH ${input.ph} sits within optimal ${profile.phRange[0]}–${profile.phRange[1]} window.`);
    }

    if (input.temperature < profile.tempRange[0] || input.temperature > profile.tempRange[1]) {
      ruleScore -= 12;
      limitations.push(
        `Temperature ${input.temperature}°C falls outside ideal ${profile.tempRange[0]}–${profile.tempRange[1]}°C range.`
      );
    }

    const clampedRule = Math.max(0, Math.min(100, ruleScore));
    const combined = Math.round(mlProb * 0.45 + clampedRule * 0.55);

    const keyMedicines = [
      ...profile.commonDiseases.slice(0, 1).map((d) => ({
        target: d.name,
        medicine: d.recommendedMedicine,
      })),
      ...profile.commonPests.slice(0, 1).map((p) => ({
        target: p.name,
        medicine: p.recommendedMedicine,
      })),
    ];

    return {
      crop: profile.name,
      botanicalName: profile.botanicalName,
      category: profile.category,
      suitabilityScore: Math.max(5, Math.min(99, combined)),
      mlProbability: mlProb,
      ruleScore: clampedRule,
      seasons: profile.seasons,
      waterRequirement: profile.waterRequirement,
      soilCompatibility: profile.soilCompatibility,
      durationDays: profile.durationDays,
      cultivationSummary: profile.cultivationSummary,
      bestFertilizers: profile.bestFertilizers,
      keyMedicines,
      reasons: reasons.slice(0, 4),
      limitations,
    };
  });

  ranked.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  const topRecommendations = ranked.slice(0, 3);
  const alternativeCrops = ranked.slice(3, 5);

  const topFinal = topRecommendations[0]?.crop;
  const ruleEngineNote =
    topFinal === mlPredictedCrop
      ? `The Random Forest classifier predicted ${mlPredictedCrop} from the 7 numerical soil/climate features, and the separate Rule-Based Engine confirmed it as the top match for ${input.season} season, ${input.soilType}, and ${input.state}.`
      : `The Random Forest classifier gave its highest raw numerical vote to ${mlPredictedCrop}, while the Rule-Based Engine ranked ${topFinal} highest after adjusting for ${input.season} season, ${input.soilType}, ${input.waterAvailability} water, ${input.farmingType} farming, and ${input.state}.`;

  const generalLimitations: string[] = [
    `Supported model classes: ${forest.classes.join(', ')}. Crops outside these 12 classes are not predicted by this model.`,
    'Soil type, season, water availability, farming type, and state are evaluated transparently by the deterministic rule engine.',
  ];
  if (!input.knowsSoilValues) {
    generalLimitations.push(
      `Field N-P-K and pH were not measured in a lab and were estimated as N=${input.nitrogen}, P=${input.phosphorus}, K=${input.potassium}, pH=${input.ph} from ${input.soilType} (${input.fertilityLevel} fertility). Get a Soil Health Card test when possible for exact field calibration.`
    );
  }
  if (humidityEstimated) {
    generalLimitations.push(
      `Relative humidity was estimated at ${humidityUsed}% from season (${input.season}) and rainfall (${input.rainfall} mm).`
    );
  }
  if (input.ph < 5.0 || input.ph > 8.5) {
    generalLimitations.push(
      `Extreme soil pH (${input.ph}) detected: soil reclamation should be confirmed via laboratory testing before sowing.`
    );
  }

  return {
    inputs: {
      ...input,
      humidityUsed,
      humidityEstimated,
      nutrientsEstimated: !input.knowsSoilValues,
    },
    mlPredictedCrop,
    mlTopPredictions: mlPredictions.slice(0, 5),
    topRecommendations,
    alternativeCrops,
    ruleEngineNote,
    generalLimitations,
  };
}

// ==================================================
// MODULE 2: SOIL HEALTH ANALYSIS
// ==================================================

export interface SoilAnalysisInput {
  knowsSoilValues?: boolean;
  fertilityLevel?: (typeof FERTILITY_LEVELS)[number];
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  soilType: (typeof SOIL_TYPES)[number];
}

export interface NutrientStatus {
  nutrient: string;
  value: string;
  status: 'Low' | 'Medium' | 'High' | 'Acidic' | 'Neutral' | 'Alkaline';
  referenceRange: string;
  interpretation: string;
}

export interface SoilAnalysisResult {
  inputs: SoilAnalysisInput & { estimatedFromSoilType: boolean };
  overallStatus: 'Good' | 'Moderate' | 'Needs Attention';
  summary: string;
  nutrients: NutrientStatus[];
  deficiencies: string[];
  improvementSuggestions: string[];
  soilTypeCharacteristics: string;
  disclaimer: string;
}

export function analyzeSoilHealth(rawInput: SoilAnalysisInput): SoilAnalysisResult {
  const knowsSoilValues = rawInput.knowsSoilValues !== false;
  const fertilityLevel = rawInput.fertilityLevel || 'Average';

  let input = { ...rawInput };
  let estimationText = '';
  if (!knowsSoilValues) {
    const est = estimateFieldNutrients(rawInput.soilType, fertilityLevel);
    input.nitrogen = est.nitrogen;
    input.phosphorus = est.phosphorus;
    input.potassium = est.potassium;
    input.ph = est.ph;
    estimationText = ` (Values estimated from ${rawInput.soilType} and ${fertilityLevel} field fertility.)`;
  }

  const nutrients: NutrientStatus[] = [];
  const deficiencies: string[] = [];
  const suggestions: string[] = [];

  let nStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  let nInterp = 'Moderate available nitrogen supporting balanced vegetative growth.';
  if (input.nitrogen < 40) {
    nStatus = 'Low';
    nInterp = 'Nitrogen is low; non-legume cereal and fiber crops may show pale yellowing on older leaves.';
    deficiencies.push('Nitrogen (N) deficiency risk — reduced vegetative vigor and tillering.');
    suggestions.push('Incorporate well-decomposed farmyard manure (FYM) or compost and include legume crops in rotation.');
  } else if (input.nitrogen > 90) {
    nStatus = 'High';
    nInterp = 'High available nitrogen; avoid excess nitrogen top-dressing to prevent lodging and pest buildup.';
  }
  nutrients.push({
    nutrient: 'Nitrogen (N)',
    value: `${input.nitrogen} kg/ha${!knowsSoilValues ? ' (est.)' : ''}`,
    status: nStatus,
    referenceRange: 'Medium: 40–90 kg/ha (dataset scale)',
    interpretation: nInterp,
  });

  let pStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  let pInterp = 'Adequate phosphorus for root establishment, flowering, and pulse nodulation.';
  if (input.phosphorus < 30) {
    pStatus = 'Low';
    pInterp = 'Low phosphorus; root growth, early vigor, and pod formation can be restricted.';
    deficiencies.push('Phosphorus (P) deficiency risk — weak root system and delayed maturity.');
    suggestions.push('Apply SSP/DAP along with phosphorus-solubilizing biofertilizers (PSB) and organic matter.');
  } else if (input.phosphorus > 60) {
    pStatus = 'High';
    pInterp = 'High phosphorus status; maintenance-level P is sufficient in upcoming seasons.';
  }
  nutrients.push({
    nutrient: 'Phosphorus (P)',
    value: `${input.phosphorus} kg/ha${!knowsSoilValues ? ' (est.)' : ''}`,
    status: pStatus,
    referenceRange: 'Medium: 30–60 kg/ha (dataset scale)',
    interpretation: pInterp,
  });

  let kStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  let kInterp = 'Moderate potassium supporting water regulation, stalk strength, and grain filling.';
  if (input.potassium < 30) {
    kStatus = 'Low';
    kInterp = 'Low potassium; crops become more vulnerable to drought stress, lodging, and foliar diseases.';
    deficiencies.push('Potassium (K) deficiency risk — leaf margin scorching and weaker stress tolerance.');
    suggestions.push('Retain crop residues, apply Muriate of Potash (MOP) if needed, and verify exchangeable K in a lab report.');
  } else if (input.potassium > 65) {
    kStatus = 'High';
    kInterp = 'High potassium reserve; supports oilseeds, pulses, and root/tuber resilience.';
  }
  nutrients.push({
    nutrient: 'Potassium (K)',
    value: `${input.potassium} kg/ha${!knowsSoilValues ? ' (est.)' : ''}`,
    status: kStatus,
    referenceRange: 'Medium: 30–65 kg/ha (dataset scale)',
    interpretation: kInterp,
  });

  let phStatus: 'Acidic' | 'Neutral' | 'Alkaline' = 'Neutral';
  let phInterp = 'Neutral pH (6.0–7.5) provides optimal nutrient availability for most field crops.';
  if (input.ph < 6.0) {
    phStatus = 'Acidic';
    phInterp = 'Acidic soil pH (< 6.0) reduces phosphorus and molybdenum availability and may restrict pulse nodulation.';
    deficiencies.push(`Acidic soil reaction (pH ${input.ph}) — impaired phosphorus uptake.`);
    suggestions.push('Consult local soil testing laboratory on agricultural lime application to gradually neutralize acidity.');
  } else if (input.ph > 7.5) {
    phStatus = 'Alkaline';
    phInterp = 'Alkaline soil pH (> 7.5) can lock up micronutrients such as zinc, iron, and phosphorus.';
    deficiencies.push(`Alkaline soil reaction (pH ${input.ph}) — potential zinc/iron micronutrient tie-up.`);
    suggestions.push('Add organic matter/green manure and consult local agriculture officers regarding gypsum or zinc sulphate.');
  }
  nutrients.push({
    nutrient: 'Soil pH',
    value: `${input.ph}${!knowsSoilValues ? ' (est.)' : ''}`,
    status: phStatus,
    referenceRange: 'Optimal Neutral: 6.0–7.5',
    interpretation: phInterp,
  });

  const soilTypeMap: Record<(typeof SOIL_TYPES)[number], string> = {
    'Black Soil':
      'Deep clay-rich Vertisol with high moisture retention and swelling/cracking behavior; requires surface drainage in heavy monsoon.',
    'Red Soil':
      'Well-drained iron-rich soil typically lower in nitrogen, phosphorus, and organic carbon; responds well to organic mulching.',
    'Sandy Soil':
      'Light coarse texture with rapid drainage and low nutrient-holding capacity; benefits from split nutrients and organic compost.',
    'Clay Soil':
      'Fine-textured soil with high water holding capacity and slow percolation; well suited to rice and moisture-loving crops if drained.',
    'Loamy Soil':
      'Balanced sand-silt-clay mixture offering ideal aeration, drainage, and nutrient retention across most cereals, pulses, and oilseeds.',
  };

  if (input.soilType === 'Sandy Soil') {
    suggestions.push('Apply organic compost and practice split fertilization to minimize nutrient leaching in sandy soil.');
  } else if (input.soilType === 'Black Soil' || input.soilType === 'Clay Soil') {
    suggestions.push('Maintain ridge-and-furrow or broad-bed drainage channels to prevent root hypoxia during intense rain.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Maintain soil organic carbon through crop residue recycling and periodic pulse-cereal rotation.');
  }

  let overallStatus: 'Good' | 'Moderate' | 'Needs Attention' = 'Good';
  if (deficiencies.length >= 2 || input.ph < 5.2 || input.ph > 8.3) {
    overallStatus = 'Needs Attention';
  } else if (deficiencies.length === 1) {
    overallStatus = 'Moderate';
  }

  const summary =
    (overallStatus === 'Good'
      ? `${input.soilType} shows balanced macronutrient availability and favorable pH (${input.ph}) for general field crops.`
      : overallStatus === 'Moderate'
        ? `${input.soilType} is generally workable with one targeted limitation (${deficiencies[0]}) that can be managed through organic matter and balanced nutrition.`
        : `${input.soilType} exhibits multiple nutrient or pH constraints (${deficiencies.length} flags) requiring targeted soil amendment before sowing.`) +
    estimationText;

  return {
    inputs: { ...input, knowsSoilValues, fertilityLevel, estimatedFromSoilType: !knowsSoilValues },
    overallStatus,
    summary,
    nutrients,
    deficiencies,
    improvementSuggestions: suggestions,
    soilTypeCharacteristics: soilTypeMap[input.soilType],
    disclaimer:
      'Important Limitation: When lab values are unavailable, SmartFarm estimates baseline N-P-K and pH from Soil Type and field condition. Confirm exact micronutrients (Zn, B, Fe, S) with a certified Soil Health Card test when possible.',
  };
}

// ==================================================
// MODULE 3: FERTILIZER ADVISORY
// ==================================================

export interface FertilizerInput {
  knowsNutrientLevels?: boolean;
  fertilityLevel?: (typeof FERTILITY_LEVELS)[number];
  crop: string;
  soilType: (typeof SOIL_TYPES)[number];
  nitrogen: number;
  phosphorus: number;
  potassium: number;
}

export interface FertilizerAdvisoryResult {
  inputs: FertilizerInput & { estimatedFromSoilType: boolean };
  bestFertilizers: BestFertilizerPlan;
  cropRequirements: {
    N: [number, number];
    P: [number, number];
    K: [number, number];
    nutrientNotes: string;
  };
  deficiencies: Array<{ nutrient: string; status: 'Deficient' | 'Adequate' | 'Sufficient/High'; detail: string }>;
  suitableCategories: Array<{ category: string; examples: string; purpose: string }>;
  managementSuggestions: string[];
  explanation: string;
  disclaimer: string;
}

export function adviseFertilizer(rawInput: FertilizerInput): FertilizerAdvisoryResult {
  const profile = CROP_PROFILES[rawInput.crop];
  if (!profile) {
    throw new Error(`Unsupported crop: ${rawInput.crop}`);
  }

  const knowsNutrientLevels = rawInput.knowsNutrientLevels !== false;
  const fertilityLevel = rawInput.fertilityLevel || 'Average';
  const input = { ...rawInput };

  if (!knowsNutrientLevels) {
    const est = estimateFieldNutrients(rawInput.soilType, fertilityLevel);
    input.nitrogen = est.nitrogen;
    input.phosphorus = est.phosphorus;
    input.potassium = est.potassium;
  }

  const { N, P, K } = profile.targetNPK;
  const deficiencies: FertilizerAdvisoryResult['deficiencies'] = [];
  const categories: FertilizerAdvisoryResult['suitableCategories'] = [];

  if (input.nitrogen < N[0]) {
    deficiencies.push({
      nutrient: 'Nitrogen (N)',
      status: 'Deficient',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} N (${input.nitrogen}) is below the typical reference window (${N[0]}–${N[1]}) for ${profile.name}.`,
    });
    categories.push({
      category: 'Nitrogenous & Bio-Nitrogen Sources',
      examples:
        profile.category === 'Pulse' || profile.name === 'Soybean' || profile.name === 'Groundnut'
          ? 'Rhizobium seed bio-inoculant + light starter Urea / Ammonium Sulphate'
          : 'Neem-Coated Urea (46% N), Ammonium Sulphate, or Vermicompost',
      purpose: 'Supports leaf canopy development, chlorophyll synthesis, and early vegetative growth.',
    });
  } else if (input.nitrogen > N[1]) {
    deficiencies.push({
      nutrient: 'Nitrogen (N)',
      status: 'Sufficient/High',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} N (${input.nitrogen}) already meets/exceeds typical demand (${N[0]}–${N[1]}); avoid heavy N top-dressing.`,
    });
  } else {
    deficiencies.push({
      nutrient: 'Nitrogen (N)',
      status: 'Adequate',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} N (${input.nitrogen}) lies within the typical range (${N[0]}–${N[1]}) for ${profile.name}.`,
    });
  }

  if (input.phosphorus < P[0]) {
    deficiencies.push({
      nutrient: 'Phosphorus (P)',
      status: 'Deficient',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} P (${input.phosphorus}) is below typical range (${P[0]}–${P[1]}) for ${profile.name}.`,
    });
    categories.push({
      category: 'Phosphatic Fertilizer Category',
      examples: 'Single Super Phosphate (SSP 16% P₂O₅ + 11% S), DAP (18-46-0), + PSB biofertilizer',
      purpose: 'Promotes vigorous root establishment, energy transfer, and flowering/pod setting.',
    });
  } else if (input.phosphorus > P[1]) {
    deficiencies.push({
      nutrient: 'Phosphorus (P)',
      status: 'Sufficient/High',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} P (${input.phosphorus}) is above typical reference (${P[0]}–${P[1]}).`,
    });
  } else {
    deficiencies.push({
      nutrient: 'Phosphorus (P)',
      status: 'Adequate',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} P (${input.phosphorus}) matches typical demand (${P[0]}–${P[1]}) for ${profile.name}.`,
    });
  }

  if (input.potassium < K[0]) {
    deficiencies.push({
      nutrient: 'Potassium (K)',
      status: 'Deficient',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} K (${input.potassium}) is below typical range (${K[0]}–${K[1]}) for ${profile.name}.`,
    });
    categories.push({
      category: 'Potassic Fertilizer Category',
      examples: 'Muriate of Potash (MOP 60% K₂O) or Sulphate of Potash (SOP)',
      purpose: 'Enhances drought tolerance, stalk strength, disease resistance, and grain/fiber quality.',
    });
  } else if (input.potassium > K[1]) {
    deficiencies.push({
      nutrient: 'Potassium (K)',
      status: 'Sufficient/High',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} K (${input.potassium}) is above typical demand (${K[0]}–${K[1]}).`,
    });
  } else {
    deficiencies.push({
      nutrient: 'Potassium (K)',
      status: 'Adequate',
      detail: `${knowsNutrientLevels ? 'Entered' : 'Estimated'} K (${input.potassium}) sits inside the typical window (${K[0]}–${K[1]}).`,
    });
  }

  categories.push({
    category: 'Organic & Integrated Nutrient Management (INM)',
    examples: 'Well-decomposed Farmyard Manure (FYM), Vermicompost, or Green Manuring',
    purpose: `Improves soil organic carbon, microbial activity, and nutrient retention in ${input.soilType}.`,
  });

  const managementSuggestions = [
    'Apply phosphatic (SSP/DAP) and potassic (MOP) fertilizers primarily as basal placement near the root zone at sowing.',
    input.soilType === 'Sandy Soil'
      ? 'In Sandy Soil, split Urea into 2–3 smaller intervals with light moisture to minimize leaching.'
      : `In ${input.soilType}, incorporate organic manure before final tillage to improve nutrient use efficiency.`,
    'Avoid applying nitrogenous top-dressings on dry soil or immediately prior to heavy storm runoff.',
  ];

  const deficitNames = deficiencies.filter((d) => d.status === 'Deficient').map((d) => d.nutrient);
  const estimationPrefix = !knowsNutrientLevels
    ? `Since lab values were not entered, nutrient status was estimated from ${input.soilType} (${fertilityLevel} fertility: N=${input.nitrogen}, P=${input.phosphorus}, K=${input.potassium}). `
    : '';
  const explanation =
    estimationPrefix +
    (deficitNames.length > 0
      ? `For ${profile.name} in ${input.soilType}, ${deficitNames.join(' and ')} fall below the reference target window. SmartFarm recommends the tailored fertilizer plan above to correct these gaps.`
      : `Your N-P-K profile meets or exceeds the general reference window for ${profile.name} in ${input.soilType}. Follow the standard crop-specific maintenance fertilizer plan above.`);

  return {
    inputs: {
      ...input,
      knowsNutrientLevels,
      fertilityLevel,
      estimatedFromSoilType: !knowsNutrientLevels,
    },
    bestFertilizers: profile.bestFertilizers,
    cropRequirements: {
      N,
      P,
      K,
      nutrientNotes: profile.nutrientNotes,
    },
    deficiencies,
    suitableCategories: categories,
    managementSuggestions,
    explanation,
    disclaimer:
      'Extension Guidance Note: Recommended fertilizers and schedules follow standard ICAR/KVK crop benchmarks. Adjust final bag quantities per acre based on a local Soil Health Card test if available.',
  };
}

// ==================================================
// MODULE 5: SAMPLE HISTORICAL MARKET PRICE DATA
// ==================================================

export interface MarketPriceRecord {
  commodity: string;
  state: string;
  market: string;
  month: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export const SAMPLE_MARKET_DATA: MarketPriceRecord[] = [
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
