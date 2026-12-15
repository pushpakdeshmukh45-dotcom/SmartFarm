import json
import os
import joblib
from flask import Flask, jsonify, redirect, render_template, request, url_for

from database.db import (
    delete_recommendation,
    delete_soil_record,
    get_recommendations,
    get_soil_history,
    init_db,
    save_recommendation,
    save_soil_analysis,
)
from models.fertilizer_advisory import CROP_NUTRIENT_TARGETS, get_fertilizer_advisory
from models.recommendation import CROP_KNOWLEDGE, recommend_crops
from models.soil_analysis import analyze_soil

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "crop_model.pkl")
METRICS_PATH = os.path.join(BASE_DIR, "model_metrics.json")

app = Flask(__name__)
init_db()

SOIL_TYPES = ["Black Soil", "Red Soil", "Sandy Soil", "Clay Soil", "Loamy Soil"]
WATER_LEVELS = ["Low", "Medium", "High"]
SEASONS = ["Kharif", "Rabi", "Zaid"]
FARMING_TYPES = ["Rainfed", "Irrigated"]
STATES = [
    "Madhya Pradesh",
    "Maharashtra",
    "Rajasthan",
    "Uttar Pradesh",
    "Gujarat",
    "Punjab",
    "Haryana",
    "Karnataka",
    "Other",
]

SAMPLE_MARKET_PRICES = [
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Jul", "min": 4150, "modal": 4460, "max": 4680},
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Aug", "min": 4220, "modal": 4510, "max": 4740},
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Sep", "min": 4100, "modal": 4390, "max": 4620},
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Oct", "min": 3980, "modal": 4280, "max": 4520},
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Nov", "min": 4080, "modal": 4380, "max": 4610},
    {"commodity": "Soybean", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Dec", "min": 4200, "modal": 4490, "max": 4720},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Jul", "min": 2275, "modal": 2380, "max": 2490},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Aug", "min": 2300, "modal": 2410, "max": 2520},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Sep", "min": 2340, "modal": 2450, "max": 2560},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Oct", "min": 2380, "modal": 2490, "max": 2610},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Nov", "min": 2410, "modal": 2530, "max": 2640},
    {"commodity": "Wheat", "state": "Punjab", "market": "Ludhiana Mandi", "month": "Dec", "min": 2440, "modal": 2560, "max": 2680},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Jul", "min": 5150, "modal": 5520, "max": 5840},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Aug", "min": 5240, "modal": 5610, "max": 5920},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Sep", "min": 5380, "modal": 5750, "max": 6080},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Oct", "min": 5450, "modal": 5830, "max": 6150},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Nov", "min": 5520, "modal": 5890, "max": 6220},
    {"commodity": "Gram", "state": "Madhya Pradesh", "market": "Indore Mandi", "month": "Dec", "min": 5480, "modal": 5840, "max": 6180},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Jul", "min": 4850, "modal": 5190, "max": 5480},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Aug", "min": 4920, "modal": 5260, "max": 5560},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Sep", "min": 5010, "modal": 5350, "max": 5650},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Oct", "min": 5120, "modal": 5470, "max": 5760},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Nov", "min": 5180, "modal": 5540, "max": 5830},
    {"commodity": "Mustard", "state": "Rajasthan", "market": "Kota Mandi", "month": "Dec", "min": 5240, "modal": 5590, "max": 5890},
]


def load_ml_model():
    if not os.path.exists(MODEL_PATH):
        return None, "Trained model file crop_model.pkl not found. Run 'python train_model.py' first."
    try:
        return joblib.load(MODEL_PATH), None
    except Exception as exc:
        return None, f"Failed to load crop_model.pkl: {exc}"


def load_metrics():
    if not os.path.exists(METRICS_PATH):
        return None
    try:
        with open(METRICS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


@app.route("/")
def index():
    metrics = load_metrics()
    return render_template("index.html", metrics=metrics)


def _parse_optional_float(raw: str):
    val = (raw or "").strip()
    return float(val) if val != "" else None


@app.route("/crop", methods=["GET", "POST"])
def crop_recommendation():
    result = None
    error = None
    form_data = {
        "nitrogen": "",
        "phosphorus": "",
        "potassium": "",
        "ph": "",
        "temperature": "",
        "rainfall": "",
        "humidity": "",
        "soil_type": "Black Soil",
        "fertility_level": "Average",
        "water_availability": "Medium",
        "season": "Kharif",
        "farming_type": "Rainfed",
        "state": "Madhya Pradesh",
    }

    if request.method == "POST":
        try:
            n_raw = request.form.get("nitrogen", "")
            p_raw = request.form.get("phosphorus", "")
            k_raw = request.form.get("potassium", "")
            ph_raw = request.form.get("ph", "")
            temp_raw = request.form.get("temperature", "")
            rain_raw = request.form.get("rainfall", "")
            hum_raw = request.form.get("humidity", "")

            n = _parse_optional_float(n_raw)
            p = _parse_optional_float(p_raw)
            k = _parse_optional_float(k_raw)
            ph = _parse_optional_float(ph_raw)
            temp = _parse_optional_float(temp_raw)
            rain = _parse_optional_float(rain_raw)
            hum = _parse_optional_float(hum_raw)

            if n is not None and not (0 <= n <= 250):
                raise ValueError("Nitrogen must be between 0 and 250.")
            if p is not None and not (0 <= p <= 200):
                raise ValueError("Phosphorus must be between 0 and 200.")
            if k is not None and not (0 <= k <= 250):
                raise ValueError("Potassium must be between 0 and 250.")
            if ph is not None and not (3.5 <= ph <= 9.5):
                raise ValueError("Soil pH must be between 3.5 and 9.5.")
            if temp is not None and not (-5 <= temp <= 50):
                raise ValueError("Temperature must be between -5 and 50 C.")
            if rain is not None and not (0 <= rain <= 600):
                raise ValueError("Rainfall must be between 0 and 600 mm.")
            if hum is not None and not (5 <= hum <= 100):
                raise ValueError("Humidity must be between 5% and 100%.")

            knows_soil_values = n is not None and p is not None and k is not None and ph is not None
            fertility_level = request.form.get("fertility_level", "Average")
            if fertility_level not in ("Low", "Average", "Rich"):
                fertility_level = "Average"

            inputs = {
                "nitrogen": n,
                "phosphorus": p,
                "potassium": k,
                "ph": ph,
                "temperature": temp,
                "rainfall": rain,
                "humidity": hum,
                "knows_soil_values": knows_soil_values,
                "fertility_level": fertility_level,
                "soil_type": request.form.get("soil_type", "Black Soil"),
                "water_availability": request.form.get("water_availability", "Medium"),
                "season": request.form.get("season", "Kharif"),
                "farming_type": request.form.get("farming_type", "Rainfed"),
                "state": request.form.get("state", "Madhya Pradesh"),
            }
            form_data.update({
                **inputs,
                "nitrogen": n_raw.strip(),
                "phosphorus": p_raw.strip(),
                "potassium": k_raw.strip(),
                "ph": ph_raw.strip(),
                "temperature": temp_raw.strip(),
                "rainfall": rain_raw.strip(),
                "humidity": hum_raw.strip(),
            })

            model, load_err = load_ml_model()
            if model is None:
                error = load_err
            else:
                result = recommend_crops(model, inputs)
                top = result["top_3"][0]
                alts = ", ".join(c["crop"] for c in result["top_3"][1:])
                est = result["estimated_values"]
                save_recommendation(
                    {
                        "nitrogen": est["N"],
                        "phosphorus": est["P"],
                        "potassium": est["K"],
                        "ph": est["ph"],
                        "temperature": inputs["temperature"],
                        "rainfall": inputs["rainfall"],
                        "humidity": result["humidity_used"],
                        "soil_type": inputs["soil_type"],
                        "water_availability": inputs["water_availability"],
                        "season": inputs["season"],
                        "farming_type": inputs["farming_type"],
                        "state": inputs["state"],
                        "ml_predicted_crop": result["ml_predicted_crop"],
                        "top_recommended_crop": top["crop"],
                        "suitability_score": top["suitability_score"],
                        "alternative_crops": alts,
                        "details_json": json.dumps(result),
                    }
                )
        except ValueError as exc:
            error = str(exc)

    return render_template(
        "crop.html",
        result=result,
        error=error,
        form_data=form_data,
        soil_types=SOIL_TYPES,
        water_levels=WATER_LEVELS,
        seasons=SEASONS,
        farming_types=FARMING_TYPES,
        states=STATES,
    )


@app.route("/soil", methods=["GET", "POST"])
def soil():
    result = None
    error = None
    if request.method == "POST":
        try:
            n = _parse_optional_float(request.form.get("nitrogen", ""))
            p = _parse_optional_float(request.form.get("phosphorus", ""))
            k = _parse_optional_float(request.form.get("potassium", ""))
            ph = _parse_optional_float(request.form.get("ph", ""))
            soil_type = request.form.get("soil_type", "Black Soil")
            fertility_level = request.form.get("fertility_level", "Average")
            if fertility_level not in ("Low", "Average", "Rich"):
                fertility_level = "Average"

            if n is not None and not (0 <= n <= 250):
                raise ValueError("Nitrogen must be 0-250.")
            if p is not None and not (0 <= p <= 200):
                raise ValueError("Phosphorus must be 0-200.")
            if k is not None and not (0 <= k <= 250):
                raise ValueError("Potassium must be 0-250.")
            if ph is not None and not (3.5 <= ph <= 9.5):
                raise ValueError("Soil pH must be 3.5-9.5.")

            result = analyze_soil(n, p, k, ph, soil_type, fertility_level)
            vals = result["resolved_values"]
            save_soil_analysis(
                {
                    "nitrogen": vals["N"],
                    "phosphorus": vals["P"],
                    "potassium": vals["K"],
                    "ph": vals["ph"],
                    "soil_type": soil_type,
                    "overall_status": result["overall_status"],
                    "summary": result["summary"],
                    "details_json": json.dumps(result),
                }
            )
        except ValueError as exc:
            error = str(exc)
    return render_template("soil.html", result=result, error=error, soil_types=SOIL_TYPES)


@app.route("/fertilizer", methods=["GET", "POST"])
def fertilizer():
    result = None
    error = None
    crops = sorted(CROP_NUTRIENT_TARGETS.keys())
    if request.method == "POST":
        try:
            crop = request.form.get("crop", "Soybean")
            soil_type = request.form.get("soil_type", "Black Soil")
            fertility_level = request.form.get("fertility_level", "Average")
            if fertility_level not in ("Low", "Average", "Rich"):
                fertility_level = "Average"
            n = _parse_optional_float(request.form.get("nitrogen", ""))
            p = _parse_optional_float(request.form.get("phosphorus", ""))
            k = _parse_optional_float(request.form.get("potassium", ""))
            if n is not None and not (0 <= n <= 250):
                raise ValueError("Nitrogen must be 0-250.")
            if p is not None and not (0 <= p <= 200):
                raise ValueError("Phosphorus must be 0-200.")
            if k is not None and not (0 <= k <= 250):
                raise ValueError("Potassium must be 0-250.")
            result = get_fertilizer_advisory(crop, soil_type, n, p, k, fertility_level)
        except ValueError as exc:
            error = str(exc)
    return render_template(
        "fertilizer.html", result=result, error=error, crops=crops, soil_types=SOIL_TYPES
    )


@app.route("/crop-care")
def crop_care():
    selected = request.args.get("crop", "Soybean")
    if selected not in CROP_KNOWLEDGE:
        selected = "Soybean"
    return render_template(
        "crop_care.html",
        crops=sorted(CROP_KNOWLEDGE.keys()),
        selected_crop=selected,
        details=CROP_KNOWLEDGE[selected],
    )


@app.route("/market")
def market():
    commodity = request.args.get("commodity", "Soybean")
    state = request.args.get("state", "All")
    filtered = [
        r
        for r in SAMPLE_MARKET_PRICES
        if (commodity == "All" or r["commodity"] == commodity)
        and (state == "All" or r["state"] == state)
    ]
    commodities = sorted({r["commodity"] for r in SAMPLE_MARKET_PRICES})
    states = sorted({r["state"] for r in SAMPLE_MARKET_PRICES})
    return render_template(
        "market.html",
        records=filtered,
        commodities=commodities,
        states=states,
        selected_commodity=commodity,
        selected_state=state,
    )


@app.route("/api/market")
def market_api():
    commodity = request.args.get("commodity", "Soybean")
    filtered = [r for r in SAMPLE_MARKET_PRICES if commodity == "All" or r["commodity"] == commodity]
    return jsonify({"notice": "Sample Historical Reference Data — Not Live Mandi Prices", "records": filtered})


@app.route("/history")
def history():
    recs = get_recommendations()
    soils = get_soil_history()
    return render_template("history.html", recommendations=recs, soil_analyses=soils)


@app.route("/history/delete/rec/<int:record_id>", methods=["POST"])
def delete_rec_route(record_id: int):
    delete_recommendation(record_id)
    return redirect(url_for("history"))


@app.route("/history/delete/soil/<int:record_id>", methods=["POST"])
def delete_soil_route(record_id: int):
    delete_soil_record(record_id)
    return redirect(url_for("history"))


@app.route("/about")
def about():
    metrics = load_metrics()
    return render_template("about.html", metrics=metrics)


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
