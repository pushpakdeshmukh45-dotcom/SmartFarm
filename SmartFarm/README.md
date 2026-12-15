# SmartFarm — AI & ML Based Smart Farming Assistance System

SmartFarm is a college mini-project built for second-year B.Tech Artificial Intelligence and Machine Learning coursework. It combines a trained **Random Forest Classifier** (for numerical soil-climate crop prediction) with transparent **rule-based agronomic engines**, **SQLite persistence**, and **Chart.js** visualizations.

---

## Key Modules
1. **Smart Crop Recommendation**: Predicts suitable crops from N, P, K, Soil pH, Temperature, Rainfall (and optional Humidity) using Random Forest, then ranks the Top 3 crops using a separate rule-based suitability engine for Soil Type, Water Availability, Season, Farming Type, and State.
2. **Soil Health Analysis**: Evaluates Nitrogen, Phosphorus, Potassium, pH, and Soil Type against indicative agronomic thresholds and highlights possible nutrient deficiencies and soil improvement suggestions.
3. **Fertilizer Advisory**: Compares current N-P-K levels with crop reference windows to recommend suitable fertilizer categories and management practices (without inventing unverified field chemical doses).
4. **Crop Care Guide**: Structured agronomic reference covering 12 major Indian crops (Soybean, Wheat, Rice, Maize, Gram, Cotton, Mustard, Pigeon Pea, Groundnut, Millets, Lentil, Sugarcane).
5. **Market Price Information**: Displays clearly labeled **Sample Historical Reference Data (Not Live Mandi Prices)** with interactive Chart.js trend charts.
6. **My Farming History**: Persistent SQLite database (`smartfarm.db`) storing crop recommendations and soil analyses with view and delete controls.

---

## Project Folder Structure

```text
SmartFarm/
|-- app.py
|-- train_model.py
|-- requirements.txt
|-- README.md
|-- PROJECT_REPORT.md
|-- viva_questions.md
|-- crop_recommendation.csv
|-- models/
|   |-- __init__.py
|   |-- recommendation.py
|   |-- soil_analysis.py
|   |-- fertilizer_advisory.py
|-- database/
|   |-- db.py
|-- templates/
|   |-- base.html
|   |-- index.html
|   |-- crop.html
|   |-- soil.html
|   |-- fertilizer.html
|   |-- crop_care.html
|   |-- market.html
|   |-- history.html
|   |-- about.html
|-- static/
    |-- css/style.css
    |-- js/script.js
    |-- images/
```

---

## Windows 11 & VS Code Setup Instructions

### Prerequisites
- **Python 3.10 or 3.11** installed from [python.org](https://www.python.org/downloads/) (check **"Add Python to PATH"** during installation).
- **Visual Studio Code** with the official **Python** extension installed.

### Step-by-Step Commands (Run in VS Code Terminal — PowerShell or CMD)

1. **Open the `SmartFarm` folder in VS Code**:
   - Launch VS Code -> `File` -> `Open Folder...` -> select `SmartFarm`.
   - Open integrated terminal (`Ctrl + ~`).

2. **Create and activate a virtual environment**:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
   *(If PowerShell blocks script activation, run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` once, or use Command Prompt with `venv\Scripts\activate.bat`.)*

3. **Install dependencies**:
   ```powershell
   pip install -r requirements.txt
   ```

4. **Train the Random Forest model and generate `crop_model.pkl`**:
   ```powershell
   python train_model.py
   ```
   This loads `crop_recommendation.csv`, performs an 80/20 stratified train-test split, trains `RandomForestClassifier`, prints real test-set accuracy and macro F1 score, and saves `crop_model.pkl` and `model_metrics.json`.

   *(Note: Because the AI Studio cloud preview environment runs on Node.js without `pip`/`scikit-learn` preinstalled, `crop_model.pkl` is generated when you run `python train_model.py` locally on Windows 11. In the live cloud preview, an equivalent TypeScript Random Forest classifier runs directly on `crop_recommendation.csv`.)*

5. **Run the Flask web application**:
   ```powershell
   python app.py
   ```
   Open your browser to `http://127.0.0.1:5000`.
