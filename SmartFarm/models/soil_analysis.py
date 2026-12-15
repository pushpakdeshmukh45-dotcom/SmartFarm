"""
SmartFarm Soil Health Analysis Module (Rule-Based)
"""

from models.recommendation import estimate_field_nutrients

SOIL_PROFILES = {
    "Black Soil": "Deep clay-rich Vertisol with high water retention; maintain surface drainage during heavy rains.",
    "Red Soil": "Well-drained iron-rich soil typically low in nitrogen and organic carbon; responds well to compost.",
    "Sandy Soil": "Coarse light soil with rapid drainage and nutrient leaching; apply split nutrients and organic manure.",
    "Clay Soil": "Fine-textured moisture-retentive soil with slow infiltration; ensure drainage for non-paddy crops.",
    "Loamy Soil": "Balanced sand-silt-clay mixture supporting strong aeration, moisture balance, and root growth.",
}


def analyze_soil(
    nitrogen=None,
    phosphorus=None,
    potassium=None,
    ph=None,
    soil_type: str = "Loamy Soil",
    fertility_level: str = "Average",
) -> dict:
    estimated = nitrogen is None or phosphorus is None or potassium is None or ph is None
    if estimated:
        est = estimate_field_nutrients(soil_type, fertility_level)
        if nitrogen is None:
            nitrogen = est["nitrogen"]
        if phosphorus is None:
            phosphorus = est["phosphorus"]
        if potassium is None:
            potassium = est["potassium"]
        if ph is None:
            ph = est["ph"]

    nutrients = []
    deficiencies = []
    suggestions = []

    if nitrogen < 40:
        n_status = "Low"
        n_note = "Low nitrogen; non-legumes may show pale foliage and weak vegetative vigor."
        deficiencies.append("Nitrogen (N) deficiency risk")
        suggestions.append("Incorporate well-decomposed farmyard manure (FYM) or rotate with legumes.")
    elif nitrogen > 90:
        n_status = "High"
        n_note = "High nitrogen; avoid excess top-dressing to prevent crop lodging."
    else:
        n_status = "Medium"
        n_note = "Moderate available nitrogen for balanced vegetative growth."
    nutrients.append({"name": "Nitrogen (N)", "value": f"{nitrogen} kg/ha", "status": n_status, "note": n_note})

    if phosphorus < 30:
        p_status = "Low"
        p_note = "Low phosphorus; root establishment and flowering may be delayed."
        deficiencies.append("Phosphorus (P) deficiency risk")
        suggestions.append("Use phosphorus-solubilizing biofertilizers (PSB) alongside organic matter.")
    elif phosphorus > 60:
        p_status = "High"
        p_note = "High phosphorus reserve; maintenance-level P is adequate."
    else:
        p_status = "Medium"
        p_note = "Adequate phosphorus for root and seed development."
    nutrients.append({"name": "Phosphorus (P)", "value": f"{phosphorus} kg/ha", "status": p_status, "note": p_note})

    if potassium < 30:
        k_status = "Low"
        k_note = "Low potassium; weakens drought tolerance and disease resistance."
        deficiencies.append("Potassium (K) deficiency risk")
        suggestions.append("Retain crop residues and verify exchangeable potassium via lab soil test.")
    elif potassium > 65:
        k_status = "High"
        k_note = "High potassium reserve supporting grain filling and stalk strength."
    else:
        k_status = "Medium"
        k_note = "Moderate potassium supporting water regulation."
    nutrients.append({"name": "Potassium (K)", "value": f"{potassium} kg/ha", "status": k_status, "note": k_note})

    if ph < 6.0:
        ph_status = "Acidic"
        ph_note = "Acidic soil (<6.0) reduces phosphorus availability and legume nodulation."
        deficiencies.append(f"Acidic reaction (pH {ph})")
        suggestions.append("Consult local soil laboratory on agricultural lime application.")
    elif ph > 7.5:
        ph_status = "Alkaline"
        ph_note = "Alkaline soil (>7.5) can restrict zinc and iron availability."
        deficiencies.append(f"Alkaline reaction (pH {ph})")
        suggestions.append("Add organic matter / green manure and check sodicity via lab testing.")
    else:
        ph_status = "Neutral"
        ph_note = "Optimal pH window (6.0-7.5) for nutrient uptake."
    nutrients.append({"name": "Soil pH", "value": str(ph), "status": ph_status, "note": ph_note})

    if not suggestions:
        suggestions.append("Maintain soil organic carbon through crop residue recycling and crop rotation.")

    if len(deficiencies) >= 2 or ph < 5.2 or ph > 8.3:
        overall = "Needs Attention"
    elif len(deficiencies) == 1:
        overall = "Moderate"
    else:
        overall = "Good"

    est_prefix = f"[Estimated from {soil_type}, {fertility_level} fertility] " if estimated else ""
    summary = (
        f"{est_prefix}{soil_type} evaluated as {overall}. "
        + ("No major NPK/pH deficits flagged." if not deficiencies else f"Key flags: {', '.join(deficiencies)}.")
    )

    return {
        "overall_status": overall,
        "estimated": estimated,
        "resolved_values": {"N": nitrogen, "P": phosphorus, "K": potassium, "ph": ph},
        "summary": summary,
        "soil_characteristics": SOIL_PROFILES.get(soil_type, ""),
        "nutrients": nutrients,
        "deficiencies": deficiencies,
        "suggestions": suggestions,
        "disclaimer": (
            "Note: This web rule engine uses indicative reference thresholds and does not replace "
            "laboratory soil testing for organic carbon, electrical conductivity, or micronutrients."
        ),
    }
