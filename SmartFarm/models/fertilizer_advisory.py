"""
SmartFarm Fertilizer Advisory Module (Knowledge-Base + Rule Engine)
"""

from models.recommendation import estimate_field_nutrients

CROP_NUTRIENT_TARGETS = {
    "Soybean": {
        "N": (20, 50), "P": (40, 75), "K": (30, 60),
        "note": "Legume fixes nitrogen; prioritize Phosphorus and Sulphur.",
        "best": "Single Super Phosphate (SSP) + MOP + Starter Urea + Rhizobium & PSB seed inoculation.",
        "schedule": "Apply full SSP/MOP/starter N at sowing; Rhizobium fixes ongoing nitrogen.",
    },
    "Wheat": {
        "N": (80, 125), "P": (40, 65), "K": (35, 60),
        "note": "High N demand for tillering and grain protein.",
        "best": "Neem-Coated Urea (split) + DAP (18-46-0) + MOP + Zinc Sulphate (if deficient).",
        "schedule": "1/2 Urea + full DAP/MOP at sowing; remaining Urea in 2 splits at 21 DAS and 45 DAS.",
    },
    "Rice": {
        "N": (65, 110), "P": (35, 60), "K": (35, 55),
        "note": "Split N across basal, tillering, and panicle stages.",
        "best": "Neem-Coated Urea + DAP/SSP + MOP + Zinc Sulphate (prevents Khaira disease).",
        "schedule": "Full P + 1/2 K + 1/3 N at transplanting; remaining N at 25 DAT and 45 DAT.",
    },
    "Maize": {
        "N": (60, 105), "P": (35, 65), "K": (20, 45),
        "note": "Heavy nitrogen feeder; check zinc in deficient soils.",
        "best": "Neem-Coated Urea (3 splits) + DAP + MOP + Zinc Sulphate.",
        "schedule": "Full P/K + 1/3 N at sowing; remaining N at knee-high (25-30 DAS) and pre-tasseling.",
    },
    "Gram": {
        "N": (20, 50), "P": (55, 85), "K": (65, 95),
        "note": "Pulse crop needing strong P and K with low starter N.",
        "best": "DAP or SSP + MOP at sowing + Rhizobium & PSB seed inoculation.",
        "schedule": "Full basal DAP/SSP and MOP below seed at sowing.",
    },
    "Cotton": {
        "N": (100, 145), "P": (38, 65), "K": (18, 40),
        "note": "N supports boll load; K strengthens fiber quality.",
        "best": "Neem-Coated Urea (3-4 splits) + SSP/DAP + MOP + Magnesium Sulphate foliar.",
        "schedule": "Full P + 1/2 K + 1/4 N at sowing; split remaining N at squaring, flowering, and boll filling.",
    },
    "Mustard": {
        "N": (50, 90), "P": (28, 55), "K": (24, 48),
        "note": "Oilseed responding strongly to nitrogen and sulphur.",
        "best": "SSP (Phosphorus + 11% Sulphur) + Neem-Coated Urea (2 splits) + MOP.",
        "schedule": "Full SSP/MOP + 1/2 Urea at sowing; remaining Urea after 1st irrigation.",
    },
    "Pigeon Pea": {
        "N": (15, 42), "P": (50, 80), "K": (20, 40),
        "note": "Modest starter N and high P for deep rooting.",
        "best": "DAP or SSP + MOP + Rhizobium & PSB biofertilizer.",
        "schedule": "Place full DAP/SSP and MOP in seed furrows at sowing.",
    },
    "Groundnut": {
        "N": (15, 45), "P": (42, 72), "K": (35, 65),
        "note": "Depends on P, K, calcium, and sulphur for pod fill.",
        "best": "SSP + MOP + Gypsum at pegging stage (35-40 DAS) + Rhizobium.",
        "schedule": "Basal SSP & MOP at sowing; apply Gypsum along rows at pegging.",
    },
    "Millets": {
        "N": (28, 65), "P": (18, 45), "K": (18, 45),
        "note": "Modest nutrient demand compared to paddy or wheat.",
        "best": "FYM Compost + DAP/SSP + moderate split Neem-Coated Urea.",
        "schedule": "Basal P + 1/2 N at sowing; remaining N at 25-30 DAS if soil has moisture.",
    },
    "Lentil": {
        "N": (12, 36), "P": (52, 80), "K": (15, 35),
        "note": "Fixes N symbiotically; responds strongly to P.",
        "best": "SSP or DAP + MOP + Rhizobium leguminosarum.",
        "schedule": "Apply full basal SSP/DAP and MOP at sowing.",
    },
    "Sugarcane": {
        "N": (110, 155), "P": (50, 82), "K": (55, 85),
        "note": "Long-duration crop with high total N, P, and K demand.",
        "best": "Pressmud/FYM + Neem-Coated Urea (3-4 splits) + SSP/DAP + MOP.",
        "schedule": "Full P + 1/2 K + 1/4 N at planting; split remaining N at 45, 90, and 120 DAP.",
    },
}


def get_fertilizer_advisory(
    crop: str,
    soil_type: str,
    nitrogen=None,
    phosphorus=None,
    potassium=None,
    fertility_level: str = "Average",
) -> dict:
    if crop not in CROP_NUTRIENT_TARGETS:
        raise ValueError(f"Unsupported crop: {crop}")

    estimated = nitrogen is None or phosphorus is None or potassium is None
    if estimated:
        est = estimate_field_nutrients(soil_type, fertility_level)
        nitrogen = est["nitrogen"]
        phosphorus = est["phosphorus"]
        potassium = est["potassium"]

    target = CROP_NUTRIENT_TARGETS[crop]
    deficiencies = []
    categories = []

    if nitrogen < target["N"][0]:
        deficiencies.append(f"Nitrogen (N={nitrogen}) is low vs reference {target['N'][0]}-{target['N'][1]}.")
        categories.append({
            "name": "Nitrogenous & Bio-Nitrogen Sources",
            "examples": "Neem-coated Urea, Ammonium Sulphate, Vermicompost, or Rhizobium for legumes",
            "purpose": "Restores vegetative canopy vigor and chlorophyll synthesis.",
        })
    if phosphorus < target["P"][0]:
        deficiencies.append(f"Phosphorus (P={phosphorus}) is low vs reference {target['P'][0]}-{target['P'][1]}.")
        categories.append({
            "name": "Phosphatic Fertilizer Category",
            "examples": "Single Super Phosphate (SSP), DAP, or PSB biofertilizer",
            "purpose": "Supports root establishment, flowering, and pod/grain setting.",
        })
    if potassium < target["K"][0]:
        deficiencies.append(f"Potassium (K={potassium}) is low vs reference {target['K'][0]}-{target['K'][1]}.")
        categories.append({
            "name": "Potassic Fertilizer Category",
            "examples": "Muriate of Potash (MOP) or Sulphate of Potash (SOP)",
            "purpose": "Strengthens stems, drought resilience, and grain/fiber quality.",
        })

    categories.append({
        "name": "Organic & Integrated Nutrient Management",
        "examples": "Well-decomposed FYM, Compost, or Green Manure",
        "purpose": f"Builds organic carbon and nutrient retention in {soil_type}.",
    })

    management = [
        "Apply phosphatic (SSP/DAP) and potassic (MOP) fertilizers primarily as basal placement near the root zone.",
        f"In {soil_type}, split nitrogen doses rather than applying all nitrogen at once.",
        "Avoid top-dressing nitrogen immediately before heavy rain runoff.",
    ]

    return {
        "crop": crop,
        "soil_type": soil_type,
        "estimated": estimated,
        "target": target,
        "best_plan": target["best"],
        "schedule": target["schedule"],
        "deficiencies": deficiencies,
        "categories": categories,
        "management": management,
        "disclaimer": (
            "Extension Note: Adjust exact per-acre bag quantities based on a Soil Health Card or local KVK advisory."
        ),
    }
