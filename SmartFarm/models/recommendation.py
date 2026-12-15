"""
SmartFarm Crop Recommendation Engine
Combines the joblib-loaded scikit-learn RandomForestClassifier with
a transparent, deterministic agronomic rule-based suitability ranker,
and supports soil-type estimation when farmers do not have lab test values.
"""

SOIL_NUTRIENT_DEFAULTS = {
    "Black Soil": {"N": 42, "P": 45, "K": 58, "ph": 7.4},
    "Red Soil": {"N": 34, "P": 32, "K": 38, "ph": 6.2},
    "Sandy Soil": {"N": 28, "P": 28, "K": 30, "ph": 7.1},
    "Clay Soil": {"N": 58, "P": 46, "K": 52, "ph": 6.9},
    "Loamy Soil": {"N": 68, "P": 50, "K": 48, "ph": 6.8},
}


def estimate_field_nutrients(soil_type: str, fertility_level: str = "Average") -> dict:
    base = SOIL_NUTRIENT_DEFAULTS.get(soil_type, SOIL_NUTRIENT_DEFAULTS["Loamy Soil"])
    factor = {"Low": 0.7, "Average": 1.0, "Rich": 1.3}.get(fertility_level, 1.0)
    return {
        "nitrogen": round(base["N"] * factor),
        "phosphorus": round(base["P"] * factor),
        "potassium": round(base["K"] * factor),
        "ph": base["ph"],
    }


CROP_KNOWLEDGE = {
    "Soybean": {
        "seasons": ["Kharif"],
        "soils": ["Black Soil", "Loamy Soil", "Clay Soil"],
        "water": "Medium",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Madhya Pradesh", "Maharashtra", "Rajasthan", "Karnataka", "Gujarat"],
        "ph": (6.0, 7.5),
        "temp": (20, 32),
        "duration": "90-110 days",
        "cultivation": "Sow at monsoon onset with Rhizobium-treated seed; keep field drained during pod fill.",
        "best_fertilizers": "Single Super Phosphate (SSP) + MOP + starter Urea + Rhizobium & PSB seed treatment.",
        "diseases_meds": [
            "Yellow Mosaic Virus: Imidacloprid 17.8% SL or Thiamethoxam 25% WG (controls whitefly vector).",
            "Soybean Rust / Anthracnose: Hexaconazole 5% EC or Azoxystrobin + Tebuconazole.",
        ],
        "pests_meds": [
            "Girdle Beetle: Thiacloprid 21.7% SC or Profenofos 50% EC.",
            "Spodoptera / Semilooper: Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC.",
        ],
    },
    "Wheat": {
        "seasons": ["Rabi"],
        "soils": ["Loamy Soil", "Clay Soil", "Black Soil"],
        "water": "Medium",
        "farming": ["Irrigated", "Rainfed"],
        "states": ["Uttar Pradesh", "Punjab", "Haryana", "Madhya Pradesh", "Rajasthan", "Gujarat"],
        "ph": (6.0, 7.6),
        "temp": (10, 24),
        "duration": "115-140 days",
        "cultivation": "Sow Oct-Nov; prioritize irrigation at Crown Root Initiation (21 DAS).",
        "best_fertilizers": "Neem-Coated Urea (split doses) + DAP + MOP + Zinc Sulphate (if deficient).",
        "diseases_meds": [
            "Yellow / Brown Rust: Propiconazole 25% EC or Tebuconazole 25.9% EC.",
            "Loose Smut: Carboxin + Thiram seed treatment before sowing.",
        ],
        "pests_meds": [
            "Wheat Aphids: Imidacloprid 17.8% SL or Thiamethoxam 25% WG.",
            "Termites: Chlorpyrifos 20% EC or Fipronil 5% SC seed treatment.",
        ],
    },
    "Rice": {
        "seasons": ["Kharif", "Zaid"],
        "soils": ["Clay Soil", "Loamy Soil", "Black Soil"],
        "water": "High",
        "farming": ["Irrigated", "Rainfed"],
        "states": ["Punjab", "Uttar Pradesh", "Haryana", "Madhya Pradesh", "Karnataka"],
        "ph": (5.4, 7.2),
        "temp": (20, 32),
        "duration": "110-145 days",
        "cultivation": "Transplant 21-25 day seedlings; use Alternate Wetting and Drying where possible.",
        "best_fertilizers": "Neem-Coated Urea (3 splits) + DAP/SSP + MOP + Zinc Sulphate (for Khaira).",
        "diseases_meds": [
            "Rice Blast: Tricyclazole 75% WP or Isoprothiolane 40% EC.",
            "Bacterial Leaf Blight: Copper Oxychloride 50% WP + Streptocycline.",
        ],
        "pests_meds": [
            "Yellow Stem Borer: Cartap Hydrochloride 4% G or Chlorantraniliprole 0.4% GR.",
            "Brown Planthopper: Pymetrozine 50% WG or Dinotefuran 20% SG.",
        ],
    },
    "Maize": {
        "seasons": ["Kharif", "Rabi", "Zaid"],
        "soils": ["Loamy Soil", "Black Soil", "Red Soil"],
        "water": "Medium",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Karnataka", "Madhya Pradesh", "Maharashtra", "Uttar Pradesh", "Rajasthan"],
        "ph": (5.5, 7.5),
        "temp": (18, 32),
        "duration": "95-115 days",
        "cultivation": "Sow on ridges during Kharif to prevent early waterlogging.",
        "best_fertilizers": "Neem-Coated Urea (3 splits) + DAP + MOP + Zinc Sulphate.",
        "diseases_meds": [
            "Turcicum / Maydis Leaf Blight: Mancozeb 75% WP or Azoxystrobin + Tebuconazole.",
            "Banded Leaf & Sheath Blight: Validamycin 3% L or Hexaconazole 5% EC.",
        ],
        "pests_meds": [
            "Fall Armyworm: Emamectin Benzoate 5% SG or Spinetoram 11.7% SC (whorl spray).",
            "Maize Stem Borer: Chlorantraniliprole 18.5% SC or Carbofuran 3% CG.",
        ],
    },
    "Gram": {
        "seasons": ["Rabi"],
        "soils": ["Black Soil", "Loamy Soil", "Clay Soil"],
        "water": "Low",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Madhya Pradesh", "Maharashtra", "Rajasthan", "Karnataka", "Uttar Pradesh"],
        "ph": (6.0, 8.0),
        "temp": (14, 26),
        "duration": "100-120 days",
        "cultivation": "Sow in conserved winter moisture; avoid over-irrigation.",
        "best_fertilizers": "DAP or SSP + MOP at sowing + Rhizobium & PSB seed inoculation.",
        "diseases_meds": [
            "Fusarium Wilt: Carbendazim 50% WP + Thiram seed treatment + Trichoderma viride.",
            "Ascochyta Blight: Chlorothalonil 75% WP or Mancozeb 75% WP.",
        ],
        "pests_meds": [
            "Gram Pod Borer: Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC.",
            "Cutworm: Chlorpyrifos 20% EC soil drench around root collar.",
        ],
    },
    "Cotton": {
        "seasons": ["Kharif"],
        "soils": ["Black Soil", "Loamy Soil", "Clay Soil"],
        "water": "Medium",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Gujarat", "Maharashtra", "Madhya Pradesh", "Haryana", "Punjab", "Rajasthan", "Karnataka"],
        "ph": (5.8, 8.0),
        "temp": (21, 34),
        "duration": "150-180 days",
        "cultivation": "Deep black cotton soil preferred; dry sunny weather needed at boll opening.",
        "best_fertilizers": "Neem-Coated Urea (3-4 splits) + SSP/DAP + MOP + Magnesium Sulphate foliar.",
        "diseases_meds": [
            "Cotton Leaf Curl Virus: Flonicamid 50% WG or Diafenthiuron 50% WP (controls whitefly vector).",
            "Bacterial Blight: Copper Oxychloride 50% WP + Streptocycline.",
        ],
        "pests_meds": [
            "Pink Bollworm: Profenofos 50% EC or Emamectin Benzoate 5% SG.",
            "Sucking Pests (Whitefly/Jassids): Flonicamid 50% WG or Imidacloprid 17.8% SL.",
        ],
    },
    "Mustard": {
        "seasons": ["Rabi"],
        "soils": ["Loamy Soil", "Sandy Soil", "Black Soil"],
        "water": "Low",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Rajasthan", "Uttar Pradesh", "Madhya Pradesh", "Haryana", "Gujarat"],
        "ph": (6.0, 7.8),
        "temp": (12, 24),
        "duration": "110-135 days",
        "cultivation": "Sow mid-October at shallow depth; timely sowing lowers aphid pressure.",
        "best_fertilizers": "SSP (for Phosphorus + Sulphur) + Neem-Coated Urea (2 splits) + MOP.",
        "diseases_meds": [
            "Alternaria Blight: Mancozeb 75% WP or Iprodione + Carbendazim.",
            "White Rust: Metalaxyl-M + Mancozeb (Ridomil Gold).",
        ],
        "pests_meds": [
            "Mustard Aphid: Imidacloprid 17.8% SL or Thiamethoxam 25% WG (spray evening).",
            "Painted Bug: Malathion 50% EC or Quinalphos 25% EC.",
        ],
    },
    "Pigeon Pea": {
        "seasons": ["Kharif"],
        "soils": ["Red Soil", "Black Soil", "Loamy Soil"],
        "water": "Low",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Maharashtra", "Karnataka", "Madhya Pradesh", "Uttar Pradesh", "Gujarat"],
        "ph": (5.5, 7.6),
        "temp": (22, 35),
        "duration": "140-180 days",
        "cultivation": "Deep-rooted drought-resilient pulse; ideal for rainfed intercropping.",
        "best_fertilizers": "Basal DAP or SSP + MOP + Rhizobium & PSB seed inoculation.",
        "diseases_meds": [
            "Fusarium Wilt: Carbendazim 50% WP seed dressing + Trichoderma viride.",
            "Sterility Mosaic: Fenazaquin 10% EC or Propargite (controls mite vector).",
        ],
        "pests_meds": [
            "Pod Borer: Emamectin Benzoate 5% SG or Indoxacarb 14.5% SC.",
            "Pod Fly: Dimethoate 30% EC or Thiamethoxam 25% WG.",
        ],
    },
    "Groundnut": {
        "seasons": ["Kharif", "Zaid"],
        "soils": ["Sandy Soil", "Red Soil", "Loamy Soil"],
        "water": "Medium",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Gujarat", "Rajasthan", "Karnataka", "Maharashtra", "Madhya Pradesh"],
        "ph": (5.8, 7.2),
        "temp": (22, 33),
        "duration": "105-125 days",
        "cultivation": "Requires friable sandy or red loamy soil for peg penetration.",
        "best_fertilizers": "SSP + MOP + Gypsum at pegging stage (35-40 DAS) + Rhizobium.",
        "diseases_meds": [
            "Tikka Leaf Spot: Mancozeb 75% WP + Carbendazim 50% WP or Tebuconazole.",
            "Collar Rot: Carboxin + Thiram seed treatment.",
        ],
        "pests_meds": [
            "White Grub: Imidacloprid 17.8% SL seed treatment or Chlorpyrifos 20% EC drench.",
            "Leaf Miner: Quinalphos 25% EC or Emamectin Benzoate 5% SG.",
        ],
    },
    "Millets": {
        "seasons": ["Kharif", "Zaid"],
        "soils": ["Sandy Soil", "Red Soil", "Loamy Soil", "Black Soil"],
        "water": "Low",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Rajasthan", "Maharashtra", "Karnataka", "Gujarat", "Haryana", "Uttar Pradesh", "Madhya Pradesh"],
        "ph": (5.5, 7.8),
        "temp": (25, 37),
        "duration": "80-105 days",
        "cultivation": "Climate-resilient dryland cereals thriving on low rainfall.",
        "best_fertilizers": "FYM Compost + DAP/SSP + moderate split Neem-Coated Urea + Azospirillum.",
        "diseases_meds": [
            "Downy Mildew: Metalaxyl 35% WS seed treatment + Metalaxyl-M + Mancozeb foliar.",
            "Ergot: Mancozeb 75% WP or Ziram 27% SC at boot stage.",
        ],
        "pests_meds": [
            "Shoot Fly: Imidacloprid 70% WS or Thiamethoxam 30% FS seed treatment.",
            "Stem Borer: Cartap Hydrochloride 4% G or Chlorantraniliprole 18.5% SC.",
        ],
    },
    "Lentil": {
        "seasons": ["Rabi"],
        "soils": ["Loamy Soil", "Clay Soil", "Black Soil"],
        "water": "Low",
        "farming": ["Rainfed", "Irrigated"],
        "states": ["Uttar Pradesh", "Madhya Pradesh", "Rajasthan"],
        "ph": (6.0, 7.6),
        "temp": (15, 27),
        "duration": "105-125 days",
        "cultivation": "Sow Oct-Nov in well-drained loam; avoid waterlogging.",
        "best_fertilizers": "Basal SSP or DAP + MOP + Rhizobium leguminosarum.",
        "diseases_meds": [
            "Lentil Rust: Mancozeb 75% WP or Propiconazole 25% EC.",
            "Wilt & Root Rot: Carbendazim 50% WP + Thiram seed treatment.",
        ],
        "pests_meds": [
            "Aphids: Imidacloprid 17.8% SL or Dimethoate 30% EC.",
            "Pod Borer: Emamectin Benzoate 5% SG or Indoxacarb 14.5% SC.",
        ],
    },
    "Sugarcane": {
        "seasons": ["Kharif", "Rabi", "Zaid"],
        "soils": ["Loamy Soil", "Black Soil", "Clay Soil"],
        "water": "High",
        "farming": ["Irrigated"],
        "states": ["Uttar Pradesh", "Maharashtra", "Karnataka", "Gujarat", "Punjab", "Haryana"],
        "ph": (6.0, 7.8),
        "temp": (20, 35),
        "duration": "300-365 days",
        "cultivation": "Requires assured irrigation and trash mulching across summer months.",
        "best_fertilizers": "Pressmud/FYM + Neem-Coated Urea (3-4 splits) + SSP/DAP + MOP.",
        "diseases_meds": [
            "Red Rot: Carbendazim 50% WP sett dipping + Trichoderma viride.",
            "Whip Smut: Propiconazole 25% EC sett treatment.",
        ],
        "pests_meds": [
            "Early Shoot Borer: Chlorantraniliprole 18.5% SC or Fipronil 0.3% GR.",
            "Top Borer: Carbofuran 3% CG or Chlorantraniliprole 0.4% GR.",
        ],
    },
}


def estimate_humidity(season: str, rainfall: float) -> float:
    base = {"Kharif": 74.0, "Rabi": 52.0, "Zaid": 40.0}.get(season, 58.0)
    if rainfall > 150:
        base += 12
    elif rainfall > 90:
        base += 5
    elif rainfall < 40:
        base -= 8
    return max(15.0, min(92.0, base))


def estimate_temperature(season: str) -> float:
    return {"Rabi": 19.0, "Zaid": 33.0}.get(season, 27.0)


def estimate_rainfall(season: str, water_availability: str) -> float:
    if season == "Kharif":
        return {"High": 165.0, "Low": 55.0}.get(water_availability, 95.0)
    if season == "Rabi":
        return {"High": 65.0, "Low": 35.0}.get(water_availability, 50.0)
    return 60.0 if water_availability == "High" else 35.0


def recommend_crops(model, inputs: dict) -> dict:
    knows_soil = inputs.get("knows_soil_values", True)
    fertility = inputs.get("fertility_level", "Average")
    nutrients_estimated = not knows_soil

    if nutrients_estimated:
        est = estimate_field_nutrients(inputs["soil_type"], fertility)
        inputs["nitrogen"] = est["nitrogen"]
        inputs["phosphorus"] = est["phosphorus"]
        inputs["potassium"] = est["potassium"]
        inputs["ph"] = est["ph"]

    if inputs.get("temperature") is None:
        inputs["temperature"] = estimate_temperature(inputs["season"])
    if inputs.get("rainfall") is None:
        inputs["rainfall"] = estimate_rainfall(inputs["season"], inputs["water_availability"])

    humidity = inputs.get("humidity")
    humidity_estimated = humidity is None
    if humidity_estimated:
        humidity = estimate_humidity(inputs["season"], inputs["rainfall"])

    feature_vector = [[
        inputs["nitrogen"],
        inputs["phosphorus"],
        inputs["potassium"],
        inputs["temperature"],
        humidity,
        inputs["ph"],
        inputs["rainfall"],
    ]]

    probs = model.predict_proba(feature_vector)[0]
    classes = list(model.classes_)
    ml_probs = {cls: round(float(p) * 100, 2) for cls, p in zip(classes, probs)}
    ml_predicted_crop = max(ml_probs, key=ml_probs.get)

    ranked = []
    for crop, meta in CROP_KNOWLEDGE.items():
        ml_prob = ml_probs.get(crop, 0.0)
        rule_score = 30
        reasons = []
        limitations = []

        if ml_prob >= 20:
            reasons.append(
                f"Random Forest matched N-P-K, pH, temperature & rainfall ({ml_prob:.1f}% class vote)."
            )

        if inputs["season"] in meta["seasons"]:
            rule_score += 24
            reasons.append(f"Matches {inputs['season']} sowing calendar ({meta['duration']}).")
        else:
            rule_score -= 32
            limitations.append(
                f"Season mismatch: normally grown in {'/'.join(meta['seasons'])}, not {inputs['season']}."
            )

        if inputs["soil_type"] in meta["soils"]:
            rule_score += 18
            reasons.append(f"Compatible with {inputs['soil_type']}.")
        else:
            rule_score -= 20
            limitations.append(
                f"{inputs['soil_type']} is less suitable; prefers {', '.join(meta['soils'])}."
            )

        if meta["water"] == "High":
            if inputs["water_availability"] == "High" and inputs["farming_type"] == "Irrigated":
                rule_score += 16
                reasons.append("High water & irrigated setup meet high moisture demand.")
            elif inputs["water_availability"] == "Low" or inputs["farming_type"] == "Rainfed":
                rule_score -= 28
                limitations.append("High water demand conflicts with limited water or rainfed farming.")
            else:
                rule_score -= 6
                limitations.append("Requires supplemental irrigation during dry spells.")
        elif meta["water"] == "Medium":
            if inputs["water_availability"] in ("Medium", "High"):
                rule_score += 12
                reasons.append(f"{inputs['water_availability']} water supports medium crop requirement.")
            else:
                rule_score -= 8
                limitations.append("Low water availability may limit yield without protective irrigation.")
        else:
            rule_score += 16
            reasons.append("Low water demand improves resilience under rainfed or dry conditions.")

        if inputs["farming_type"] not in meta["farming"]:
            rule_score -= 26
            limitations.append(f"Requires {'/'.join(meta['farming'])} infrastructure.")

        if inputs["state"] != "Other":
            if inputs["state"] in meta["states"]:
                rule_score += 10
                reasons.append(f"Widely cultivated in {inputs['state']}.")
            else:
                rule_score -= 4
                limitations.append(f"Less common in {inputs['state']}; verify local extension advice.")

        if not (meta["ph"][0] <= inputs["ph"] <= meta["ph"][1]):
            rule_score -= 10
            limitations.append(f"Soil pH {inputs['ph']} is outside ideal {meta['ph'][0]}-{meta['ph'][1]} range.")

        if not (meta["temp"][0] <= inputs["temperature"] <= meta["temp"][1]):
            rule_score -= 12
            limitations.append(
                f"Temperature {inputs['temperature']}C falls outside ideal {meta['temp'][0]}-{meta['temp'][1]}C range."
            )

        clamped_rule = max(0, min(100, rule_score))
        combined_score = max(5, min(99, round(ml_prob * 0.45 + clamped_rule * 0.55)))

        ranked.append(
            {
                "crop": crop,
                "suitability_score": combined_score,
                "ml_probability": ml_prob,
                "rule_score": clamped_rule,
                "seasons": meta["seasons"],
                "water_requirement": meta["water"],
                "soil_compatibility": meta["soils"],
                "duration": meta["duration"],
                "cultivation": meta["cultivation"],
                "best_fertilizers": meta["best_fertilizers"],
                "reasons": reasons[:4],
                "limitations": limitations,
            }
        )

    ranked.sort(key=lambda x: x["suitability_score"], reverse=True)
    return {
        "ml_predicted_crop": ml_predicted_crop,
        "nutrients_estimated": nutrients_estimated,
        "estimated_values": {
            "N": inputs["nitrogen"],
            "P": inputs["phosphorus"],
            "K": inputs["potassium"],
            "ph": inputs["ph"],
        },
        "humidity_used": humidity,
        "humidity_estimated": humidity_estimated,
        "top_3": ranked[:3],
        "alternatives": ranked[3:5],
        "supported_classes": classes,
    }
