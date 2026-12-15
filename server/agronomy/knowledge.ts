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

export interface BestFertilizerPlan {
  primaryFertilizers: string[];
  bioAndOrganic: string[];
  indicativeSchedule: string;
  whyBest: string;
}

export interface CropProfile {
  name: string;
  botanicalName: string;
  category: 'Cereal' | 'Pulse' | 'Oilseed' | 'Fiber' | 'Cash Crop';
  seasons: Array<'Kharif' | 'Rabi' | 'Zaid'>;
  soilCompatibility: Array<'Black Soil' | 'Red Soil' | 'Sandy Soil' | 'Clay Soil' | 'Loamy Soil'>;
  waterRequirement: 'Low' | 'Medium' | 'High';
  farmingTypes: Array<'Rainfed' | 'Irrigated'>;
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

export const SOIL_TYPES = [
  'Black Soil',
  'Red Soil',
  'Sandy Soil',
  'Clay Soil',
  'Loamy Soil',
] as const;

export const WATER_LEVELS = ['Low', 'Medium', 'High'] as const;
export const SEASONS = ['Kharif', 'Rabi', 'Zaid'] as const;
export const FARMING_TYPES = ['Rainfed', 'Irrigated'] as const;
export const FERTILITY_LEVELS = ['Low', 'Average', 'Rich'] as const;
export const STATES = [
  'Madhya Pradesh',
  'Maharashtra',
  'Rajasthan',
  'Uttar Pradesh',
  'Gujarat',
  'Punjab',
  'Haryana',
  'Karnataka',
  'Other',
] as const;

/**
 * Typical Indian soil macronutrient and pH baselines when a farmer does not have
 * a lab Soil Health Card. Adjusted by observed field fertility history.
 */
export const SOIL_NUTRIENT_DEFAULTS: Record<
  (typeof SOIL_TYPES)[number],
  { N: number; P: number; K: number; ph: number; note: string }
> = {
  'Black Soil': {
    N: 42,
    P: 45,
    K: 58,
    ph: 7.4,
    note: 'Black Vertisols typically hold higher potassium and calcium with neutral-to-mildly alkaline pH, while nitrogen is often low to medium.',
  },
  'Red Soil': {
    N: 34,
    P: 32,
    K: 38,
    ph: 6.2,
    note: 'Red soils are generally well-drained, slightly acidic, and naturally lower in nitrogen, phosphorus, and organic carbon.',
  },
  'Sandy Soil': {
    N: 28,
    P: 28,
    K: 30,
    ph: 7.1,
    note: 'Sandy soils drain rapidly and lose soluble nitrogen and potassium faster through leaching.',
  },
  'Clay Soil': {
    N: 58,
    P: 46,
    K: 52,
    ph: 6.9,
    note: 'Clay soils retain water and exchangeable cations strongly, often supporting medium N-P-K reserves.',
  },
  'Loamy Soil': {
    N: 68,
    P: 50,
    K: 48,
    ph: 6.8,
    note: 'Alluvial / Loamy soils generally provide balanced aeration, near-neutral pH, and medium-to-good baseline fertility.',
  },
};

export function estimateFieldNutrients(
  soilType: (typeof SOIL_TYPES)[number],
  fertilityLevel: (typeof FERTILITY_LEVELS)[number] = 'Average'
): { nitrogen: number; phosphorus: number; potassium: number; ph: number; explanation: string } {
  const base = SOIL_NUTRIENT_DEFAULTS[soilType];
  const factor = fertilityLevel === 'Low' ? 0.7 : fertilityLevel === 'Rich' ? 1.3 : 1.0;

  const nitrogen = Math.round(base.N * factor);
  const phosphorus = Math.round(base.P * factor);
  const potassium = Math.round(base.K * factor);
  const ph = base.ph;

  return {
    nitrogen,
    phosphorus,
    potassium,
    ph,
    explanation: `Estimated from ${soilType} baseline adjusted for "${fertilityLevel}" field fertility (${base.note})`,
  };
}

export const CROP_PROFILES: Record<string, CropProfile> = {
  Soybean: {
    name: 'Soybean',
    botanicalName: 'Glycine max',
    category: 'Oilseed',
    seasons: ['Kharif'],
    soilCompatibility: ['Black Soil', 'Loamy Soil', 'Clay Soil'],
    waterRequirement: 'Medium',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Karnataka', 'Gujarat'],
    phRange: [6.0, 7.5],
    tempRange: [20, 32],
    rainfallRange: [55, 125],
    durationDays: '90–110 days',
    targetNPK: { N: [20, 50], P: [40, 75], K: [30, 60] },
    description:
      'A nitrogen-fixing Kharif oilseed and protein legume widely cultivated in central and western India, especially across Vertisol (black cotton) belts.',
    cultivationSummary:
      'Sow with onset of monsoon using Rhizobium-inoculated seed at 45 cm row spacing. Ensure proper surface drainage to avoid waterlogging during pod formation.',
    bestFertilizers: {
      primaryFertilizers: [
        'Single Super Phosphate (SSP 16% P₂O₅ + 11% Sulphur) — preferred over DAP for oilseeds',
        'Muriate of Potash (MOP 60% K₂O) for root strength and pod filling',
        'Starter Urea (small basal dose only; avoid heavy Urea which suppresses root nodules)',
      ],
      bioAndOrganic: [
        'Rhizobium japonicum + PSB (Phosphate Solubilizing Bacteria) seed treatment',
        'Well-decomposed Farmyard Manure (FYM) or Vermicompost before sowing',
      ],
      indicativeSchedule:
        'Apply full recommended SSP/DAP, MOP, and starter N as basal placement 5 cm below seed at sowing; typical reference benchmark ~20:60:40 kg NPK/ha (confirm with local KVK).',
      whyBest:
        'Soybean is an oilseed legume: SSP provides both Phosphorus for root nodulation and Sulphur essential for oil/protein synthesis without over-supplying Nitrogen.',
    },
    commonDiseases: [
      {
        name: 'Yellow Mosaic Virus (YMV)',
        symptoms: 'Bright yellow mottled patches on young leaves, stunted growth, and reduced pod set.',
        prevention: 'Use tolerant varieties (e.g. JS-97-52, NRC-138), rogue infected plants early, and control whiteflies.',
        recommendedMedicine: 'Imidacloprid 17.8% SL or Thiamethoxam 25% WG (to control whitefly vector)',
        applicationNote: 'Viral diseases have no direct cure; spray vector insecticide at early whitefly appearance (approx. 0.3–0.5 ml Imidacloprid per litre water).',
      },
      {
        name: 'Soybean Rust & Anthracnose',
        symptoms: 'Small reddish-brown pustules on underside of leaves or dark sunken pod lesions causing defoliation.',
        prevention: 'Maintain recommended row spacing for airflow and avoid waterlogging.',
        recommendedMedicine: 'Hexaconazole 5% EC or Tebuconazole + Trifloxystrobin / Azoxystrobin 23% SC',
        applicationNote: 'Spray at first symptom appearance during humid weather and repeat after 15 days if needed per label.',
      },
    ],
    commonPests: [
      {
        name: 'Girdle Beetle',
        symptoms: 'Characteristic twin rings cut on stems or petioles with wilting above the girdle.',
        management: 'Collect and destroy affected twigs early; practice deep summer ploughing.',
        recommendedMedicine: 'Thiacloprid 21.7% SC or Profenofos 50% EC / Chlorantraniliprole 18.5% SC',
        applicationNote: 'Apply at early vegetative infestation (when 2–3 damaged plants/m row appear); follow label waiting period.',
      },
      {
        name: 'Tobacco Caterpillar (Spodoptera) & Semilooper',
        symptoms: 'Skeletonized leaves and defoliation by green/brown caterpillars.',
        management: 'Install pheromone traps and bird perches in the field.',
        recommendedMedicine: 'Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC (or Neem Oil 1500 ppm for early larvae)',
        applicationNote: 'Spray during evening hours when larvae actively feed on foliage.',
      },
    ],
    preventiveMeasures: [
      'Rotate soybean with Rabi wheat or gram to break pest and disease cycles.',
      'Treat seeds with Rhizobium japonicum and Trichoderma viride prior to sowing.',
      'Provide ridge-and-furrow drainage in heavy black soil fields.',
    ],
    managementSuggestions: [
      'Keep fields weed-free during the critical first 20–45 days after sowing.',
      'Provide protective irrigation during dry spells at flowering and pod-filling stages.',
      'Harvest when 90% of pods turn golden-brown to prevent shattering loss.',
    ],
    nutrientNotes:
      'As a legume, soybean fixes atmospheric nitrogen via root nodules; adequate phosphorus and sulphur are vital for nodulation and oil synthesis.',
  },
  Wheat: {
    name: 'Wheat',
    botanicalName: 'Triticum aestivum',
    category: 'Cereal',
    seasons: ['Rabi'],
    soilCompatibility: ['Loamy Soil', 'Clay Soil', 'Black Soil'],
    waterRequirement: 'Medium',
    farmingTypes: ['Irrigated', 'Rainfed'],
    majorStates: ['Uttar Pradesh', 'Punjab', 'Haryana', 'Madhya Pradesh', 'Rajasthan', 'Gujarat'],
    phRange: [6.0, 7.6],
    tempRange: [10, 24],
    rainfallRange: [30, 95],
    durationDays: '115–140 days',
    targetNPK: { N: [80, 125], P: [40, 65], K: [35, 60] },
    description:
      'India’s primary Rabi cereal crop requiring cool vegetative weather and warm, dry ripening conditions.',
    cultivationSummary:
      'Sow from late October to mid-November in well-pulverized seedbeds. Crown Root Initiation (21 days after sowing) is the most critical irrigation stage.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (46% N) — split into basal + CRI + tillering top-dressings',
        'DAP (Di-Ammonium Phosphate 18-46-0) as basal Phosphorus & starter Nitrogen source',
        'MOP (Muriate of Potash 60% K₂O) + Zinc Sulphate Monohydrate (if zinc deficient)',
      ],
      bioAndOrganic: [
        'Azotobacter + PSB biofertilizer consortium',
        'Well-rotted FYM incorporated during field preparation',
      ],
      indicativeSchedule:
        'Apply 1/2 Urea + full DAP + full MOP as basal at sowing; top-dress remaining Urea in 2 splits after 1st irrigation (21 DAS) and 2nd irrigation (45 DAS).',
      whyBest:
        'Wheat needs steady Nitrogen through tillering and earhead formation; Neem-coated Urea slows nitrogen loss while DAP establishes early root vigor.',
    },
    commonDiseases: [
      {
        name: 'Yellow / Brown Rust',
        symptoms: 'Linear yellow or orange-brown powdery pustules on leaf blades and sheaths.',
        prevention: 'Select rust-resistant varieties recommended for the agro-climatic zone.',
        recommendedMedicine: 'Propiconazole 25% EC or Tebuconazole 25.9% EC',
        applicationNote: 'Spray immediately when rust pustules appear on flag/upper leaves; repeat after 14 days if weather remains cool and humid.',
      },
      {
        name: 'Loose Smut & Karnal Bunt',
        symptoms: 'Black powdery spore mass replacing healthy grain heads at ear emergence.',
        prevention: 'Use certified disease-free seed and rotate with non-cereal crops.',
        recommendedMedicine: 'Carboxin + Thiram or Tebuconazole 2% DS (for seed treatment before sowing)',
        applicationNote: 'Loose smut is seed-borne and can only be stopped via pre-sowing seed treatment, not post-emergence sprays.',
      },
    ],
    commonPests: [
      {
        name: 'Wheat Aphids',
        symptoms: 'Colonies on earheads and flag leaves sucking sap, leading to sticky honeydew and shriveled grain.',
        management: 'Encourage natural ladybird predators and avoid excessive late nitrogen.',
        recommendedMedicine: 'Imidacloprid 17.8% SL or Thiamethoxam 25% WG',
        applicationNote: 'Spray only if colony count crosses ~10–15 aphids per earhead; avoid late sprays close to harvest.',
      },
      {
        name: 'Termites',
        symptoms: 'Yellowing and drying of seedlings that pull out easily with damaged roots.',
        management: 'Apply only well-decomposed farmyard manure (never raw unrotted dung).',
        recommendedMedicine: 'Chlorpyrifos 20% EC or Fipronil 5% SC (seed treatment or irrigation water drench)',
        applicationNote: 'Seed treatment before sowing is most effective in termite-prone sandy/loamy fields.',
      },
    ],
    preventiveMeasures: [
      'Avoid sowing too late in December to prevent terminal heat stress during grain filling.',
      'Follow timely sowing and certified varietal selection per state agricultural advisory.',
    ],
    managementSuggestions: [
      'Schedule irrigation at Crown Root Initiation (21 DAS), tillering, flowering, and dough stages.',
      'Split nitrogen application rather than applying the full amount as a single basal dose.',
    ],
    nutrientNotes:
      'Wheat has high nitrogen demand for tillering and grain protein development, supported by balanced phosphorus and potassium.',
  },
  Rice: {
    name: 'Rice',
    botanicalName: 'Oryza sativa',
    category: 'Cereal',
    seasons: ['Kharif', 'Zaid'],
    soilCompatibility: ['Clay Soil', 'Loamy Soil', 'Black Soil'],
    waterRequirement: 'High',
    farmingTypes: ['Irrigated', 'Rainfed'],
    majorStates: ['Punjab', 'Uttar Pradesh', 'Haryana', 'Madhya Pradesh', 'Karnataka'],
    phRange: [5.4, 7.2],
    tempRange: [20, 32],
    rainfallRange: [140, 300],
    durationDays: '110–145 days',
    targetNPK: { N: [65, 110], P: [35, 60], K: [35, 55] },
    description:
      'Staple cereal suited to warm, humid climates and moisture-retentive clay or alluvial loamy soils.',
    cultivationSummary:
      'Establish healthy 21–25 day nursery seedlings or use Direct Seeded Rice (DSR) where water-saving methods are practiced.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (46% N) or Ammonium Sulphate (ideal in flooded/high-pH paddy)',
        'DAP (18-46-0) or SSP at final puddling for Phosphorus',
        'MOP (Muriate of Potash) + Zinc Sulphate (to prevent Khaira disease in paddy)',
      ],
      bioAndOrganic: [
        'Blue-Green Algae (BGA) / Azolla biofertilizer + Green Manure (Dhaincha) before transplanting',
      ],
      indicativeSchedule:
        'Apply full DAP/SSP + 1/2 MOP + 1/3 Urea at transplanting; apply remaining Urea at active tillering (25 DAT) and panicle initiation (45 DAT) with remaining MOP.',
      whyBest:
        'Split Nitrogen guided by a Leaf Color Chart cuts lodging and blast risk, while Zinc Sulphate prevents classic rice Khaira bronzing.',
    },
    commonDiseases: [
      {
        name: 'Rice Blast',
        symptoms: 'Spindle-shaped spots with gray centers and brown margins on leaves and panicle necks.',
        prevention: 'Avoid excessive nitrogen and maintain balanced potassium nutrition.',
        recommendedMedicine: 'Tricyclazole 75% WP or Isoprothiolane 40% EC / Azoxystrobin + Difenoconazole',
        applicationNote: 'Spray at leaf blast onset or booting stage to prevent neck blast.',
      },
      {
        name: 'Bacterial Leaf Blight (BLB)',
        symptoms: 'Water-soaked yellow-orange stripes starting from leaf tips and margins.',
        prevention: 'Drain excess standing water periodically and avoid clipping seedling tips during transplanting.',
        recommendedMedicine: 'Copper Oxychloride 50% WP + Streptocycline (antibiotic bactericide)',
        applicationNote: 'Drain field temporarily and stop Urea top-dressing immediately if BLB spreads.',
      },
    ],
    commonPests: [
      {
        name: 'Yellow Stem Borer',
        symptoms: 'Deadhearts in vegetative stage and white empty panicles (whiteheads) at reproductive stage.',
        management: 'Monitor with pheromone traps and harvest close to ground level.',
        recommendedMedicine: 'Cartap Hydrochloride 4% G / 50% SP or Chlorantraniliprole 0.4% GR / 18.5% SC',
        applicationNote: 'Apply granules in shallow standing water or spray foliar insecticide at egg-hatching peak.',
      },
      {
        name: 'Brown Planthopper (BPH)',
        symptoms: 'Circular patches of dried plants ("hopper burn") near the base of tillers.',
        management: 'Practice alternate wetting and drying and leave alleyways for aeration.',
        recommendedMedicine: 'Pymetrozine 50% WG or Dinotefuran 20% SG / Buprofezin 25% SC',
        applicationNote: 'Direct spray toward the lower stem/base of rice clumps where hoppers cluster.',
      },
    ],
    preventiveMeasures: [
      'Maintain clean bunds to eliminate alternate weed hosts.',
      'Use Alternate Wetting and Drying (AWD) to reduce water stress and lodging.',
    ],
    managementSuggestions: [
      'Apply nitrogen in three splits (basal, active tillering, panicle initiation) guided by leaf color charts.',
      'Ensure critical moisture availability during panicle initiation and flowering.',
    ],
    nutrientNotes:
      'Nitrogen drives tillering and panicle weight, while potassium strengthens stems against lodging and improves disease tolerance.',
  },
  Maize: {
    name: 'Maize',
    botanicalName: 'Zea mays',
    category: 'Cereal',
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    soilCompatibility: ['Loamy Soil', 'Black Soil', 'Red Soil'],
    waterRequirement: 'Medium',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Karnataka', 'Madhya Pradesh', 'Maharashtra', 'Uttar Pradesh', 'Rajasthan'],
    phRange: [5.5, 7.5],
    tempRange: [18, 32],
    rainfallRange: [55, 120],
    durationDays: '95–115 days',
    targetNPK: { N: [60, 105], P: [35, 65], K: [20, 45] },
    description:
      'Versatile cereal adaptable across Kharif, Rabi, and spring/Zaid seasons in well-drained fertile soils.',
    cultivationSummary:
      'Sow on ridges in Kharif to prevent waterlogging; maize is highly sensitive to standing water in the first 30 days.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (46% N) in 3 split applications',
        'DAP (18-46-0) or NPK 12-32-16 complex at sowing',
        'MOP (60% K₂O) + Zinc Sulphate (21% or 33%) for white-bud zinc deficiency prevention',
      ],
      bioAndOrganic: [
        'FYM / Compost + Azospirillum & PSB biofertilizer',
      ],
      indicativeSchedule:
        'Apply full P, K, Zinc, and 1/3 Urea at sowing; top-dress 1/3 Urea at knee-high stage (25–30 DAS) and 1/3 at pre-tasseling (45–50 DAS).',
      whyBest:
        'Maize is a heavy feeder with rapid vegetative growth; splitting Urea at knee-high and tasseling maximizes cob size and grain count.',
    },
    commonDiseases: [
      {
        name: 'Turcicum & Maydis Leaf Blight',
        symptoms: 'Long grayish-green or oval tan lesions on lower leaves moving upward.',
        prevention: 'Select resistant hybrids and rotate with pulses.',
        recommendedMedicine: 'Mancozeb 75% WP or Azoxystrobin + Tebuconazole',
        applicationNote: 'Spray at first appearance of lower-leaf lesions; repeat after 12–15 days if humid.',
      },
      {
        name: 'Banded Leaf & Sheath Blight',
        symptoms: 'Concentric alternating pale and dark brown bands on leaf sheaths and husks.',
        prevention: 'Strip lower 2–3 affected leaves early and avoid dense canopy waterlogging.',
        recommendedMedicine: 'Validamycin 3% L or Hexaconazole 5% EC',
        applicationNote: 'Direct spray onto lower stem sheaths before infection reaches the cob.',
      },
    ],
    commonPests: [
      {
        name: 'Fall Armyworm (FAW)',
        symptoms: 'Ragged pinhole feeding on whorl leaves accompanied by sawdust-like frass.',
        management: 'Scout whorls weekly from 10 days after emergence; install pheromone traps early.',
        recommendedMedicine: 'Emamectin Benzoate 5% SG or Spinetoram 11.7% SC / Chlorantraniliprole 18.5% SC (Neem Oil 1500 ppm at early egg stage)',
        applicationNote: 'Direct spray nozzle directly into the central leaf whorl where caterpillars hide.',
      },
      {
        name: 'Maize Stem Borer (Chilo partellus)',
        symptoms: 'Shot holes in leaves and deadhearts in young plants.',
        management: 'Remove and destroy infested stubbles after harvest.',
        recommendedMedicine: 'Carbofuran 3% CG (whorl application) or Chlorantraniliprole 18.5% SC',
        applicationNote: 'Treat early at 15–20 days after emergence if pinholes exceed 10% plants.',
      },
    ],
    preventiveMeasures: [
      'Intercrop with soybean or cowpea where feasible to suppress weeds and diversify income.',
      'Provide well-drained soil ridges during heavy monsoon periods.',
    ],
    managementSuggestions: [
      'Protect critical moisture stages: knee-high, tasseling, silking, and grain filling.',
      'Keep crop weed-free up to 40 days after sowing.',
    ],
    nutrientNotes:
      'Maize is a heavy feeder of nitrogen and responds noticeably to zinc in deficient soils.',
  },
  Gram: {
    name: 'Gram',
    botanicalName: 'Cicer arietinum',
    category: 'Pulse',
    seasons: ['Rabi'],
    soilCompatibility: ['Black Soil', 'Loamy Soil', 'Clay Soil'],
    waterRequirement: 'Low',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Karnataka', 'Uttar Pradesh'],
    phRange: [6.0, 8.0],
    tempRange: [14, 26],
    rainfallRange: [40, 95],
    durationDays: '100–120 days',
    targetNPK: { N: [20, 50], P: [55, 85], K: [65, 95] },
    description:
      'Drought-tolerant Rabi pulse (chickpea) thriving on conserved soil moisture in black and loamy soils.',
    cultivationSummary:
      'Sow in October–November in residual moisture; excessive irrigation can cause rank vegetative growth and wilt.',
    bestFertilizers: {
      primaryFertilizers: [
        'DAP (18-46-0) or SSP (Single Super Phosphate) placed below seed at sowing',
        'MOP (Muriate of Potash 60% K₂O) to support moisture stress tolerance',
        '2% Urea or 19:19:19 Water-Soluble foliar spray at flowering/pod initiation in rainfed fields',
      ],
      bioAndOrganic: [
        'Rhizobium + PSB seed inoculation + Trichoderma viride for wilt protection',
      ],
      indicativeSchedule:
        'Apply full recommended DAP/SSP and MOP in seed furrows at sowing; avoid top-dressing Urea unless crop shows severe yellowing.',
      whyBest:
        'Chickpea produces its own nitrogen once nodulated; DAP/SSP provides essential Phosphorus for strong roots and pod formation.',
    },
    commonDiseases: [
      {
        name: 'Fusarium Wilt',
        symptoms: 'Sudden drooping and yellowing of leaves with dark brown vascular discoloration inside split roots.',
        prevention: 'Use wilt-resistant varieties (JG-11, JG-16, JAKI-9218) and rotate with cereals.',
        recommendedMedicine: 'Carbendazim 50% WP + Thiram (seed treatment) + Trichoderma viride soil enrichment',
        applicationNote: 'Wilt is soil-borne; seed treatment before sowing and Trichoderma with FYM are far more effective than late sprays.',
      },
      {
        name: 'Ascochyta Blight',
        symptoms: 'Circular brown lesions with concentric rings on leaves, stems, and pods under cool humid weather.',
        prevention: 'Use clean healthy seed and avoid dense over-irrigated canopies.',
        recommendedMedicine: 'Chlorothalonil 75% WP or Azoxystrobin + Tebuconazole / Mancozeb 75% WP',
        applicationNote: 'Spray promptly after winter rains if brown spots appear on stems/pods.',
      },
    ],
    commonPests: [
      {
        name: 'Gram Pod Borer (Helicoverpa armigera)',
        symptoms: 'Round holes bored into pods with larvae partially inside eating developing seeds.',
        management: 'Install T-shaped bird perches (15–20/ha), pheromone traps, and nip apical buds lightly if advised.',
        recommendedMedicine: 'Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC / HaNPV bio-pesticide',
        applicationNote: 'Target small 1st–2nd instar larvae at 50% flowering / early podding for best control.',
      },
      {
        name: 'Cutworm',
        symptoms: 'Young seedlings severed near the soil surface at night.',
        management: 'Follow summer ploughing to expose pupae and inspect soil clods near damaged plants.',
        recommendedMedicine: 'Chlorpyrifos 20% EC soil drench around root collar (or Quinalphos dust)',
        applicationNote: 'Apply in late afternoon near plant bases where nocturnal larvae emerge.',
      },
    ],
    preventiveMeasures: [
      'Avoid waterlogging and heavy irrigation in heavy clay/black soils.',
      'Inoculate seed with Rhizobium culture before sowing.',
    ],
    managementSuggestions: [
      'Apply at most 1–2 light irrigations (pre-flowering and pod development) if rainfed moisture is insufficient.',
      'Intercrop with mustard or linseed in rainfed belts for risk reduction.',
    ],
    nutrientNotes:
      'Gram requires high phosphorus and potassium relative to nitrogen because root nodules supply much of its nitrogen requirement.',
  },
  Cotton: {
    name: 'Cotton',
    botanicalName: 'Gossypium hirsutum',
    category: 'Fiber',
    seasons: ['Kharif'],
    soilCompatibility: ['Black Soil', 'Loamy Soil', 'Clay Soil'],
    waterRequirement: 'Medium',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Gujarat', 'Maharashtra', 'Madhya Pradesh', 'Haryana', 'Punjab', 'Rajasthan', 'Karnataka'],
    phRange: [5.8, 8.0],
    tempRange: [21, 34],
    rainfallRange: [55, 110],
    durationDays: '150–180 days',
    targetNPK: { N: [100, 145], P: [38, 65], K: [18, 40] },
    description:
      'Long-duration Kharif fiber crop suited to deep moisture-retentive black cotton soils and warm frost-free climates.',
    cultivationSummary:
      'Sow with pre-monsoon irrigation or after soaking rains; ensure dry sunny weather during boll opening for fiber quality.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (split into 3–4 doses from basal to boll development)',
        'SSP (Single Super Phosphate) or DAP (18-46-0) as basal Phosphorus',
        'MOP (60% K₂O) + Magnesium Sulphate (foliar spray at flowering to prevent leaf reddening)',
      ],
      bioAndOrganic: [
        'Well-rotted FYM / Compost + Azotobacter & PSB',
      ],
      indicativeSchedule:
        'Apply full P, 1/2 K, and 1/4 N at sowing; apply remaining N in 2–3 splits (square formation 30 DAS, flowering 60 DAS, boll filling 85 DAS) with remaining K.',
      whyBest:
        'Cotton has a 5–6 month growth span; split Nitrogen and Potassium prevent vegetative overgrowth while boosting boll weight and fiber strength.',
    },
    commonDiseases: [
      {
        name: 'Cotton Leaf Curl Virus (CLCuV)',
        symptoms: 'Upward or downward curling of leaves, thickened veins, and stunted growth.',
        prevention: 'Grow tolerant hybrids and keep fields free of weed hosts.',
        recommendedMedicine: 'Flonicamid 50% WG or Diafenthiuron 50% WP (to suppress whitefly virus vector)',
        applicationNote: 'Manage whitefly nymphs early; avoid synthetic pyrethroids which trigger whitefly resurgence.',
      },
      {
        name: 'Bacterial Blight (Black Arm)',
        symptoms: 'Angular water-soaked leaf spots turning dark brown on leaves and stems.',
        prevention: 'Use acid-delinted certified seed and remove stalks after harvest.',
        recommendedMedicine: 'Copper Oxychloride 50% WP + Streptocycline',
        applicationNote: 'Spray after monsoon squalls if angular leaf spots appear.',
      },
    ],
    commonPests: [
      {
        name: 'Pink Bollworm',
        symptoms: 'Rosetted flowers and damaged locules inside green bolls.',
        management: 'Terminate crop on schedule (avoid prolonged ratooning) and monitor with pheromone traps.',
        recommendedMedicine: 'Profenofos 50% EC or Emamectin Benzoate 5% SG / Cyantraniliprole',
        applicationNote: 'Spray when pheromone trap catch crosses 8 moths/trap/night or 10% rosette flowers appear.',
      },
      {
        name: 'Sucking Pests (Whitefly, Jassids, Thrips)',
        symptoms: 'Upward cupping, yellowing, or silvery bronze patches on leaves.',
        management: 'Use yellow/blue sticky traps and preserve ladybird & lacewing predators.',
        recommendedMedicine: 'Flonicamid 50% WG, Imidacloprid 17.8% SL, or Acetamiprid 20% SP (rotate modes of action)',
        applicationNote: 'Rotate chemical groups and combine with Neem Oil 1500 ppm to prevent pest resistance.',
      },
    ],
    preventiveMeasures: [
      'Practice clean-up of cotton stalks after final picking to curb bollworm carryover.',
      'Maintain proper drainage during heavy mid-monsoon spells.',
    ],
    managementSuggestions: [
      'Prioritize moisture during square formation, flowering, and boll development.',
      'Pick clean dry cotton in the morning after dew evaporates.',
    ],
    nutrientNotes:
      'High nitrogen supports boll development, while potassium improves fiber strength and drought resilience.',
  },
  Mustard: {
    name: 'Mustard',
    botanicalName: 'Brassica juncea',
    category: 'Oilseed',
    seasons: ['Rabi'],
    soilCompatibility: ['Loamy Soil', 'Sandy Soil', 'Black Soil'],
    waterRequirement: 'Low',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Rajasthan', 'Uttar Pradesh', 'Madhya Pradesh', 'Haryana', 'Gujarat'],
    phRange: [6.0, 7.8],
    tempRange: [12, 24],
    rainfallRange: [25, 70],
    durationDays: '110–135 days',
    targetNPK: { N: [50, 90], P: [28, 55], K: [24, 48] },
    description:
      'Cool-season Rabi oilseed crop performing reliably even under limited moisture and light sandy-loam soils.',
    cultivationSummary:
      'Sow in October at shallow depth (3–4 cm) for uniform germination and thin overcrowded seedlings at 15–20 days.',
    bestFertilizers: {
      primaryFertilizers: [
        'SSP (Single Super Phosphate — supplies both Phosphorus and 11% Sulphur essential for mustard oil)',
        'Neem-Coated Urea (46% N) in 2 splits (basal + 1st irrigation)',
        'MOP (Muriate of Potash) + Elemental Sulphur / Gypsum if DAP is used instead of SSP',
      ],
      bioAndOrganic: [
        'FYM / Compost + Azotobacter & Sulphur-oxidizing biofertilizer',
      ],
      indicativeSchedule:
        'Apply full SSP + full MOP + 1/2 Urea at sowing; top-dress remaining 1/2 Urea after first irrigation (25–30 DAS).',
      whyBest:
        'Mustard is a Sulphur-loving oilseed: SSP naturally delivers Sulphur along with Phosphorus, raising both seed yield and oil percentage.',
    },
    commonDiseases: [
      {
        name: 'Alternaria Blight',
        symptoms: 'Dark brown concentric target spots on leaves, stems, and siliquae.',
        prevention: 'Timely October sowing and removal of infected plant debris.',
        recommendedMedicine: 'Mancozeb 75% WP or Iprodione + Carbendazim',
        applicationNote: 'Spray at 45–50 DAS if humid cloudy winter weather persists; repeat after 15 days if needed.',
      },
      {
        name: 'White Rust & Downy Mildew',
        symptoms: 'Creamy white raised pustules on lower leaf surfaces and deformed floral heads ("staghead").',
        prevention: 'Follow clean seed selection and rotate with non-Brassica crops.',
        recommendedMedicine: 'Metalaxyl-M + Mancozeb (Ridomil Gold)',
        applicationNote: 'Apply at early leaf pustule stage before flowering stalks deform.',
      },
    ],
    commonPests: [
      {
        name: 'Mustard Aphid (Lipaphis erysimi)',
        symptoms: 'Dense colonies covering tender shoots and inflorescences, causing curling and poor pod fill.',
        management: 'Sow timely (mid-October) to escape peak aphid buildup; remove heavily infested twigs early.',
        recommendedMedicine: 'Imidacloprid 17.8% SL or Thiamethoxam 25% WG / Dimethoate 30% EC',
        applicationNote: 'Spray in late afternoon after honeybee foraging finishes to protect pollinators.',
      },
      {
        name: 'Painted Bug',
        symptoms: 'Wilting of young seedlings and drying of ripening pods.',
        management: 'Maintain clean fields free of cruciferous weeds.',
        recommendedMedicine: 'Malathion 50% EC or Quinalphos 25% EC',
        applicationNote: 'Irrigate lightly at seedling stage if dry weather triggers painted bug attack.',
      },
    ],
    preventiveMeasures: [
      'Avoid late sowing which increases aphid susceptibility.',
      'Ensure sulphur availability in soil for improved oil content.',
    ],
    managementSuggestions: [
      'Provide critical irrigations at rosette stage (25–30 DAS) and siliqua formation (55–65 DAS) if irrigated.',
      'Harvest when 75–80% of siliquae turn yellowish.',
    ],
    nutrientNotes:
      'Mustard responds strongly to nitrogen and sulphur; balanced phosphorus supports root establishment in dry soils.',
  },
  'Pigeon Pea': {
    name: 'Pigeon Pea',
    botanicalName: 'Cajanus cajan',
    category: 'Pulse',
    seasons: ['Kharif'],
    soilCompatibility: ['Red Soil', 'Black Soil', 'Loamy Soil'],
    waterRequirement: 'Low',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Maharashtra', 'Karnataka', 'Madhya Pradesh', 'Uttar Pradesh', 'Gujarat'],
    phRange: [5.5, 7.6],
    tempRange: [22, 35],
    rainfallRange: [65, 150],
    durationDays: '140–180 days',
    targetNPK: { N: [15, 42], P: [50, 80], K: [20, 40] },
    description:
      'Deep-rooted Kharif pulse (Tur / Arhar) ideal for rainfed red and medium-black soils and intercropping systems.',
    cultivationSummary:
      'Sow at monsoon onset on ridges or well-drained beds; deep taproots tolerate mid-season dry spells well.',
    bestFertilizers: {
      primaryFertilizers: [
        'DAP (18-46-0) or SSP (Single Super Phosphate) as full basal dose at sowing',
        'MOP (60% K₂O) in potassium-deficient red/sandy soils',
        '2% Urea or DAP foliar spray at flowering/pod initiation if rainfed stress appears',
      ],
      bioAndOrganic: [
        'Rhizobium + PSB seed treatment + Trichoderma viride with FYM',
      ],
      indicativeSchedule:
        'Place full DAP/SSP and MOP below seed at sowing; biological N fixation handles remaining nitrogen needs.',
      whyBest:
        'Pigeon Pea builds a deep taproot early and responds strongly to basal Phosphorus + Sulphur (SSP/DAP) without needing heavy Urea.',
    },
    commonDiseases: [
      {
        name: 'Fusarium Wilt',
        symptoms: 'Gradual or sudden wilting of branches with blackened vascular streaks in stems.',
        prevention: 'Select wilt-tolerant varieties (BSMR-736, ICP-8863) and intercrop/rotate with sorghum.',
        recommendedMedicine: 'Carbendazim 50% WP (seed dressing) + Trichoderma viride soil application',
        applicationNote: 'Soil-borne wilt must be prevented at sowing with seed dressing and bio-agents.',
      },
      {
        name: 'Sterility Mosaic Disease (SMD)',
        symptoms: 'Bushy pale-green foliage with reduced leaf size and complete failure to flower.',
        prevention: 'Use resistant cultivars and eradicate volunteer perennial pigeon pea plants.',
        recommendedMedicine: 'Fenazaquin 10% EC or Dicofol / Propargite (miticide against eriophyid mite vector)',
        applicationNote: 'Control mite vector early; uproot and destroy visibly sterile mosaic plants immediately.',
      },
    ],
    commonPests: [
      {
        name: 'Pod Borer (Helicoverpa)',
        symptoms: 'Damaged buds, flowers, and bored green pods.',
        management: 'Use pheromone traps and bird perches; intercrop with sorghum to attract beneficial birds.',
        recommendedMedicine: 'Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC / Indoxacarb 14.5% SC',
        applicationNote: 'Spray at 50% flowering / tiny pod stage when small larvae are exposed.',
      },
      {
        name: 'Pod Fly (Melanagromyza)',
        symptoms: 'Pinhead exit holes on dry pods and shriveled discolored seeds inside.',
        management: 'Prefer synchronous-maturing varieties and harvest promptly.',
        recommendedMedicine: 'Dimethoate 30% EC or Thiamethoxam 25% WG / Acephate',
        applicationNote: 'Target early pod-formation stage before maggots enter inside green pods.',
      },
    ],
    preventiveMeasures: [
      'Avoid stagnant water in root zones during heavy rainfall.',
      'Inoculate seed with Rhizobium and Trichoderma bio-agents as locally advised.',
    ],
    managementSuggestions: [
      'Intercrop with soybean, groundnut, or millets for optimal land equivalent ratio.',
      'Provide supplemental irrigation during flowering/pod filling if monsoon withdraws early.',
    ],
    nutrientNotes:
      'Requires modest starter nitrogen and strong phosphorus supply to build deep roots and vigorous branching.',
  },
  Groundnut: {
    name: 'Groundnut',
    botanicalName: 'Arachis hypogaea',
    category: 'Oilseed',
    seasons: ['Kharif', 'Zaid'],
    soilCompatibility: ['Sandy Soil', 'Red Soil', 'Loamy Soil'],
    waterRequirement: 'Medium',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Gujarat', 'Rajasthan', 'Karnataka', 'Maharashtra', 'Madhya Pradesh'],
    phRange: [5.8, 7.2],
    tempRange: [22, 33],
    rainfallRange: [45, 105],
    durationDays: '105–125 days',
    targetNPK: { N: [15, 45], P: [42, 72], K: [35, 65] },
    description:
      'Warm-season legume oilseed that requires friable sandy or red loamy soils so pegs can penetrate and form pods underground.',
    cultivationSummary:
      'Avoid heavy sticky clay soils which hinder peg penetration and harvesting; ensure calcium availability during pod filling.',
    bestFertilizers: {
      primaryFertilizers: [
        'SSP (Single Super Phosphate — ideal because it provides Phosphorus, Sulphur, and Calcium)',
        'Gypsum (Calcium Sulphate) applied near root zone at flowering/pegging stage (35–40 DAS)',
        'MOP (60% K₂O) + small starter Urea/Ammonium Sulphate at sowing',
      ],
      bioAndOrganic: [
        'Rhizobium + PSB biofertilizer + well-rotted FYM',
      ],
      indicativeSchedule:
        'Apply full SSP, MOP, and starter N at sowing; top-dress Gypsum along plant rows at early pegging (35–45 DAS) followed by light earthing up.',
      whyBest:
        'Groundnut pods absorb Calcium directly from soil through developing pegs; SSP + Gypsum prevents empty "pops" and maximizes kernel oil fill.',
    },
    commonDiseases: [
      {
        name: 'Tikka Leaf Spot (Early & Late)',
        symptoms: 'Dark brown circular spots surrounded by yellow halos leading to leaf drop.',
        prevention: 'Use tolerant varieties and practice crop rotation with cereals.',
        recommendedMedicine: 'Mancozeb 75% WP + Carbendazim 50% WP or Tebuconazole 25.9% EC',
        applicationNote: 'Begin spray at 35–40 DAS if spots appear on lower leaves; repeat after 15 days.',
      },
      {
        name: 'Collar Rot',
        symptoms: 'Rotting of stem near soil line with dark fungal spore masses on seedlings.',
        prevention: 'Use sound undamaged kernels and avoid deep sowing.',
        recommendedMedicine: 'Carboxin + Thiram or Tebuconazole 2% DS (seed treatment)',
        applicationNote: 'Treat kernels gently before sowing without damaging the thin seed coat.',
      },
    ],
    commonPests: [
      {
        name: 'White Grub',
        symptoms: 'Patches of yellowing and wilting plants with roots chewed off.',
        management: 'Deep summer ploughing and light traps after first monsoon showers to collect adult beetles.',
        recommendedMedicine: 'Imidacloprid 17.8% SL (seed treatment) or Chlorpyrifos 20% EC soil drenching',
        applicationNote: 'Seed treatment before monsoon sowing is the most economical white grub defense.',
      },
      {
        name: 'Leaf Miner & Tobacco Caterpillar',
        symptoms: 'Blister-like mines on upper leaf surfaces that fold and dry.',
        management: 'Conserve natural parasitoids and rotate with non-host crops.',
        recommendedMedicine: 'Quinalphos 25% EC or Emamectin Benzoate 5% SG',
        applicationNote: 'Spray when 2–3 active mines or larvae appear per plant.',
      },
    ],
    preventiveMeasures: [
      'Avoid harvesting prematurely or leaving pods in wet soil to prevent aflatoxin contamination.',
      'Maintain friable topsoil during pegging (30–50 DAS).',
    ],
    managementSuggestions: [
      'Supply gypsum at pegging stage for well-filled kernels.',
      'Avoid heavy inter-cultivation once pegging begins.',
    ],
    nutrientNotes:
      'Groundnut fixes nitrogen symbiotically and depends heavily on phosphorus, potassium, calcium, and sulphur for kernel oil quality.',
  },
  Millets: {
    name: 'Millets',
    botanicalName: 'Pennisetum glaucum / Sorghum bicolor',
    category: 'Cereal',
    seasons: ['Kharif', 'Zaid'],
    soilCompatibility: ['Sandy Soil', 'Red Soil', 'Loamy Soil', 'Black Soil'],
    waterRequirement: 'Low',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Rajasthan', 'Maharashtra', 'Karnataka', 'Gujarat', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh'],
    phRange: [5.5, 7.8],
    tempRange: [25, 37],
    rainfallRange: [25, 70],
    durationDays: '80–105 days',
    targetNPK: { N: [28, 65], P: [18, 45], K: [18, 45] },
    description:
      'Climate-resilient dryland cereals (Bajra / Jowar) capable of producing reliable grain and fodder under low rainfall and warm temperatures.',
    cultivationSummary:
      'Sow shallow (2–3 cm) after opening monsoon rains; ideal for arid and semi-arid districts where high-water crops face drought risk.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (moderate split dose depending on rain moisture)',
        'DAP (18-46-0) or SSP at sowing',
        'MOP (60% K₂O) in light sandy soils if deficient',
      ],
      bioAndOrganic: [
        'FYM / Compost (crucial for moisture retention in sandy dryland soils) + Azospirillum & PSB',
      ],
      indicativeSchedule:
        'Apply full DAP/SSP + MOP + 1/2 Urea at sowing; top-dress remaining 1/2 Urea at 25–30 DAS only when sufficient soil moisture is available.',
      whyBest:
        'Millets need modest fertilizer compared to wheat/rice; organic manure improves sandy soil water holding while split Urea avoids fertilizer burn in dry spells.',
    },
    commonDiseases: [
      {
        name: 'Downy Mildew (Green Ear)',
        symptoms: 'Pale yellow striping on leaves and transformation of earheads into leafy green structures.',
        prevention: 'Grow downy mildew-resistant hybrids and rogue infected seedlings early.',
        recommendedMedicine: 'Metalaxyl 35% WS (seed treatment) + Metalaxyl-M + Mancozeb foliar spray',
        applicationNote: 'Seed treatment prevents primary seedling infection; spray foliar fungicide if secondary spread occurs.',
      },
      {
        name: 'Ergot',
        symptoms: 'Creamy sticky honeydew droplets on florets turning into dark hard sclerotia.',
        prevention: 'Avoid late staggered sowing and remove ergot-infected panicles.',
        recommendedMedicine: 'Mancozeb 75% WP or Ziram 27% SC at boot/early flowering stage',
        applicationNote: 'Spray before panicle emergence if humid weather coincides with flowering.',
      },
    ],
    commonPests: [
      {
        name: 'Shoot Fly',
        symptoms: 'Deadheart in young seedlings within 1–4 weeks of emergence.',
        management: 'Sow synchronously at onset of monsoon and use slightly higher seed rate with thinning.',
        recommendedMedicine: 'Imidacloprid 70% WS / Thiamethoxam 30% FS (seed treatment) or Cypermethrin / Carbofuran',
        applicationNote: 'Seed treatment protects seedlings during the vulnerable first 3 weeks.',
      },
      {
        name: 'Stem Borer',
        symptoms: 'Leaf windowing and deadhearts in vegetative plants.',
        management: 'Destroy dry stalks/stubbles before next season.',
        recommendedMedicine: 'Cartap Hydrochloride 4% G or Chlorantraniliprole 18.5% SC',
        applicationNote: 'Apply into leaf whorls at 20–25 DAS if leaf windowing appears.',
      },
    ],
    preventiveMeasures: [
      'Incorporate organic compost to retain scarce moisture in sandy soils.',
      'Rotate millets with legumes like cluster bean or pigeon pea.',
    ],
    managementSuggestions: [
      'Provide one lifesaving irrigation at flowering/grain-filling if prolonged dry spell occurs.',
      'Practice ridge-furrow rainwater conservation in dryland fields.',
    ],
    nutrientNotes:
      'Millets have modest fertilizer demand compared to rice or wheat, yet balanced starter nitrogen and phosphorus substantially lift yields.',
  },
  Lentil: {
    name: 'Lentil',
    botanicalName: 'Lens culinaris',
    category: 'Pulse',
    seasons: ['Rabi'],
    soilCompatibility: ['Loamy Soil', 'Clay Soil', 'Black Soil'],
    waterRequirement: 'Low',
    farmingTypes: ['Rainfed', 'Irrigated'],
    majorStates: ['Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan'],
    phRange: [6.0, 7.6],
    tempRange: [15, 27],
    rainfallRange: [30, 65],
    durationDays: '105–125 days',
    targetNPK: { N: [12, 36], P: [52, 80], K: [15, 35] },
    description:
      'Cool-season Rabi pulse (Masoor) well suited to northern and central India on conserved moisture.',
    cultivationSummary:
      'Sow in late October to mid-November in well-drained loamy or clay-loam soils; avoid saline or waterlogged patches.',
    bestFertilizers: {
      primaryFertilizers: [
        'SSP (Single Super Phosphate) or DAP (18-46-0) placed in furrows at sowing',
        'MOP (60% K₂O) where soil potassium is low',
      ],
      bioAndOrganic: [
        'Rhizobium leguminosarum + PSB seed inoculation + FYM',
      ],
      indicativeSchedule:
        'Apply full basal SSP/DAP and MOP at sowing; Rhizobium nodules supply ongoing Nitrogen.',
      whyBest:
        'Lentil fixes atmospheric Nitrogen efficiently; SSP supplies both Phosphorus for nodulation and Sulphur for grain protein quality.',
    },
    commonDiseases: [
      {
        name: 'Lentil Rust',
        symptoms: 'Yellowish-white to dark brown pustules on leaflets, stems, and pods.',
        prevention: 'Grow rust-tolerant varieties and avoid overly dense sowing.',
        recommendedMedicine: 'Mancozeb 75% WP or Propiconazole 25% EC / Hexaconazole 5% EC',
        applicationNote: 'Spray immediately at first appearance of yellowish pustules in late winter.',
      },
      {
        name: 'Wilt & Root Rot',
        symptoms: 'Drooping of upper foliage and browning of collar/root tissues.',
        prevention: 'Practice crop rotation with cereals and avoid excessive soil moisture.',
        recommendedMedicine: 'Carbendazim 50% WP + Thiram (seed treatment) + Trichoderma viride',
        applicationNote: 'Prevent with seed treatment prior to sowing.',
      },
    ],
    commonPests: [
      {
        name: 'Aphids',
        symptoms: 'Curling of tender shoots and stunted pod development.',
        management: 'Follow timely sowing and encourage ladybird predators.',
        recommendedMedicine: 'Imidacloprid 17.8% SL or Dimethoate 30% EC',
        applicationNote: 'Spray if colonies coat growing tips.',
      },
      {
        name: 'Pod Borer',
        symptoms: 'Holes in pods with damaged seeds.',
        management: 'Monitor fields during podding and install bird perches.',
        recommendedMedicine: 'Emamectin Benzoate 5% SG or Indoxacarb 14.5% SC',
        applicationNote: 'Apply at early pod formation when tiny larvae are visible.',
      },
    ],
    preventiveMeasures: [
      'Treat seeds with Rhizobium leguminosarum inoculant.',
      'Keep fields weed-free during the first 45 days since lentil has a slow initial canopy.',
    ],
    managementSuggestions: [
      'Limit irrigation to one light watering at pod initiation only if soil moisture is critically low.',
      'Harvest when lower pods turn brown to avoid shattering.',
    ],
    nutrientNotes:
      'Low nitrogen need due to biological fixation; responds well to phosphorus and sulphur.',
  },
  Sugarcane: {
    name: 'Sugarcane',
    botanicalName: 'Saccharum officinarum',
    category: 'Cash Crop',
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    soilCompatibility: ['Loamy Soil', 'Black Soil', 'Clay Soil'],
    waterRequirement: 'High',
    farmingTypes: ['Irrigated'],
    majorStates: ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Gujarat', 'Punjab', 'Haryana'],
    phRange: [6.0, 7.8],
    tempRange: [20, 35],
    rainfallRange: [110, 220],
    durationDays: '300–365 days',
    targetNPK: { N: [110, 155], P: [50, 82], K: [55, 85] },
    description:
      'High-biomass annual cash crop requiring assured irrigation, deep fertile soils, and high nutrient availability.',
    cultivationSummary:
      'Plant healthy 2-bud or 3-bud setts in trenches or furrows; trash mulching conserves moisture during hot summer months.',
    bestFertilizers: {
      primaryFertilizers: [
        'Neem-Coated Urea (46% N) in 3–4 splits up to grand growth phase',
        'SSP or DAP (18-46-0) placed in furrows at planting',
        'MOP (Muriate of Potash 60% K₂O) + Ferrous/Zinc Sulphate if chlorosis appears',
      ],
      bioAndOrganic: [
        'Heavy FYM / Pressmud Compost + Acetobacter / Azospirillum & PSB',
      ],
      indicativeSchedule:
        'Apply full P, 1/2 K, and 1/4 N at planting; split remaining N at 45, 90, and 120 DAP along with remaining K before earthing up.',
      whyBest:
        'Sugarcane is a 12-month heavy feeder; Pressmud/FYM sustains soil structure while split Urea and high Potassium drive cane tonnage and sugar recovery.',
    },
    commonDiseases: [
      {
        name: 'Red Rot',
        symptoms: 'Drying of third/fourth leaf from top and reddened internal stalk tissue with white cross-bands and alcoholic odor.',
        prevention: 'Use disease-free seed nurseries and strictly avoid ratooning infected fields.',
        recommendedMedicine: 'Carbendazim 50% WP or Thiophanate Methyl (sett dipping before planting) + Trichoderma',
        applicationNote: 'Uproot and burn affected clumps in standing crop; no curative spray exists once stalks rot.',
      },
      {
        name: 'Whip Smut',
        symptoms: 'Long black whip-like spore structure emerging from the central spindle.',
        prevention: 'Rogue out affected clumps carefully in gunny bags before whips burst.',
        recommendedMedicine: 'Propiconazole 25% EC or Triadimefon (sett treatment before planting)',
        applicationNote: 'Hot-water sett treatment (50°C for 2 hrs) or fungicide sett dip prevents primary smut.',
      },
    ],
    commonPests: [
      {
        name: 'Early Shoot Borer',
        symptoms: 'Deadheart in 1–3 month old shoots emitting foul smell when pulled.',
        management: 'Trash mulching and light earthing up at 45 days reduce infestation.',
        recommendedMedicine: 'Chlorantraniliprole 18.5% SC / 0.4% GR or Fipronil 0.3% GR',
        applicationNote: 'Apply at root zone/whorl around 30–45 days after planting followed by light irrigation.',
      },
      {
        name: 'Top Borer & Pyrilla',
        symptoms: 'Shot holes across unfurled leaves and "bunchy top" symptom.',
        management: 'Collect egg masses, release Epiricania parasitoids for Pyrilla, and remove deadhearts.',
        recommendedMedicine: 'Chlorantraniliprole 0.4% GR or Carbofuran 3% CG (soil application) / Imidacloprid for Pyrilla',
        applicationNote: 'Apply against third brood of top borer before monsoon onset.',
      },
    ],
    preventiveMeasures: [
      'Never plant sugarcane under rainfed-only or low-water conditions.',
      'Practice paired-row planting with drip irrigation for higher water use efficiency.',
    ],
    managementSuggestions: [
      'Trash-mulch inter-rows to suppress weeds and lower irrigation frequency.',
      'Earth up and tie canes in monsoon to prevent lodging.',
    ],
    nutrientNotes:
      'High cumulative N, P, and K demand across the 12-month cycle; potassium is critical for sucrose accumulation.',
  },
};

export const SUPPORTED_CROPS = Object.keys(CROP_PROFILES);
