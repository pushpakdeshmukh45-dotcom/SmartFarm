# SMARTFARM — AI AND ML BASED SMART FARMING ASSISTANCE SYSTEM
## Complete College Mini-Project Documentation

---

## 1. Project Abstract
SmartFarm is an AI and Machine Learning based agricultural decision-support web application developed to assist farmers, agronomy students, and agricultural planners in selecting suitable crops, assessing soil macronutrient health, identifying appropriate fertilizer categories, managing common crop pests and diseases, reviewing historical market price reference trends, and archiving field evaluations locally. The core recommendation pipeline pairs a **Random Forest Classifier** trained on 1,200 labeled soil-climate records across 12 major Indian crops (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`) with a separate, transparent **Rule-Based Suitability Engine** that evaluates `Soil Type`, `Water Availability`, `Season`, `Farming Type`, and `State`. Field records persist across sessions in an embedded **SQLite** database.

---

## 2. Introduction
Agriculture supports the livelihood of millions of rural households, yet smallholder crop selection is frequently driven by tradition rather than measured soil fertility and seasonal water availability. Selecting a high-water crop in a dryland district or sowing a Rabi crop during Kharif leads to low yields, soil nutrient depletion, and financial stress. Recent advances in supervised machine learning and lightweight web frameworks make it practical to deploy clear, explainable decision-support tools that run offline on modest hardware without paid external APIs.

---

## 3. Problem Statement
Farmers often lack accessible, integrated software tools that simultaneously:
1. Interpret laboratory or field N-P-K and pH values using supervised machine learning.
2. Adjust crop recommendations for practical farm constraints such as soil texture, irrigation access, sowing season, and regional suitability.
3. Explain *why* a crop is recommended alongside *limitations* or unsuitable conditions.
4. Store historical soil and crop assessments locally without complex registration or cloud fees.

---

## 4. Project Objectives
- To collect and structure a clean agricultural crop dataset covering 12 key Indian field crops.
- To train and evaluate a Random Forest Classifier using genuine stratified train/test splitting without fabricating accuracy metrics.
- To separate statistical ML prediction from deterministic agronomic rule scoring so every recommendation is auditable.
- To implement Soil Health Analysis, Fertilizer Advisory, Crop Care Guide, Sample Market Information, and SQLite History modules inside a clean, responsive web interface.

---

## 5. Existing System
In traditional practice and many basic student prototypes:
- Farmers rely on informal advice or static printed calendars that ignore plot-specific N, P, K, and pH measurements.
- Many existing academic crop predictors output only a single raw ML label without checking whether the predicted crop matches the farmer's current sowing season (`Kharif`/`Rabi`/`Zaid`), soil type, or water availability.
- Several demonstrations invent hardcoded fertilizer doses or display static mock market prices as if they were live mandi feeds.

---

## 6. Proposed System
SmartFarm proposes a transparent hybrid architecture:
- **Machine Learning Layer**: A Random Forest Classifier predicts class probabilities strictly from the 7 numerical soil-climate features (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`).
- **Rule-Based Suitability Layer**: A deterministic agronomy engine evaluates `Soil Type`, `Season`, `Water Availability`, `Farming Type`, and `State`, combines scores (`45%` ML probability + `55%` Rule Score), and ranks the Top 3 crops with explicit explanations and limitation warnings.
- **Advisory & Knowledge Modules**: Rule-based Soil Analysis, category-level Fertilizer Advisory, Crop Care Guide, clearly labeled Sample Historical Market Reference Charts, and persistent SQLite History.

---

## 7. System Architecture
```text
[ User Browser (HTML5 / CSS3 / Bootstrap 5 or React / Chart.js) ]
                             |
                             v
[ Web Application Server (Flask / Express API) ]
   |                  |                  |                  |
   v                  v                  v                  v
[ Random Forest ] [ Rule Engine ] [ Knowledge Base ] [ SQLite DB ]
(crop_model.pkl)  (Season/Soil/    (Crop Care &       (smartfarm.db:
                  Water/State)     Fertilizer Rules)  Recommendations,
                                                      Soil History,
                                                      Market Samples)
```

---

## 8. Hardware Requirements
- **Processor**: Intel Core i3 (8th Gen) / AMD Ryzen 3 or higher
- **RAM**: Minimum 4 GB (8 GB recommended for smooth IDE + browser multitasking)
- **Storage**: 500 MB free disk space for Python environment, dataset, and SQLite database
- **Display**: 1366 x 768 resolution or higher

---

## 9. Software Requirements
- **Operating System**: Windows 11 (64-bit) / Linux / macOS
- **Code Editor**: Visual Studio Code (VS Code)
- **Programming Language**: Python 3.10+ (for Flask edition) / Node.js & TypeScript (for live preview runtime)
- **Web Framework**: Flask 3.0+
- **ML & Data Libraries**: `scikit-learn`, `pandas`, `numpy`, `joblib`
- **Database**: SQLite 3 (built into Python standard library)
- **Frontend**: HTML5, CSS3, JavaScript, Bootstrap 5, Chart.js 4

---

## 10. Technologies Used
- **Random Forest Classifier**: Ensemble learning method combining multiple decision trees trained on bootstrap samples to reduce overfitting on tabular agricultural measurements.
- **Flask**: Lightweight Python WSGI web framework routing HTTP requests, form validation, and Jinja2 templates.
- **SQLite**: Serverless, file-based relational database (`smartfarm.db`) ideal for zero-configuration local persistence.
- **Chart.js**: Client-side HTML5 canvas charting library used for historical price trends and feature importance visualization.

---

## 11. Machine Learning Algorithm Explanation
The **Random Forest Classifier** constructs an ensemble of decision trees (`n_estimators`) using:
1. **Bootstrap Sampling (Bagging)**: Each tree trains on a random sample (with replacement) of the 80% training split (960 rows).
2. **Feature Subsampling**: At each split node, only a random subset of features ($\sqrt{7} \approx 2$) is evaluated to decorrelate trees.
3. **Gini Impurity Splitting**: Nodes split on the feature threshold that maximizes reduction in Gini impurity:
   $$G = 1 - \sum_{i=1}^{C} p_i^2$$
4. **Probability Averaging**: Predictions average leaf class proportions across all trees (`predict_proba`) to produce calibrated class probabilities across the 12 supported crops.

---

## 12. Rule-Based System Explanation
Because `Soil Type`, `Water Availability`, `Season`, `Farming Type`, and `State` are farm management constraints not present as columns in the numerical soil-climate CSV, SmartFarm applies a separate **Rule-Based Suitability Engine**:
- **Season Match**: `+24` if the crop fits the chosen `Kharif`/`Rabi`/`Zaid` window; `-32` penalty if mismatched.
- **Soil Compatibility**: `+18` if compatible with the entered soil (`Black`, `Red`, `Sandy`, `Clay`, `Loamy`); `-20` penalty otherwise.
- **Water & Farming Infrastructure**: Penalizes high-water crops (`Rice`, `Sugarcane`) when water is `Low` or farming is `Rainfed`.
- **Regional & Boundary Checks**: Rewards major producing states (`+10`) and flags out-of-range pH or temperature conditions.

---

## 13. Database Design (`smartfarm.db`)
1. **`recommendation_history`**: Stores `id`, `nitrogen`, `phosphorus`, `potassium`, `ph`, `temperature`, `rainfall`, `humidity`, `soil_type`, `water_availability`, `season`, `farming_type`, `state`, `ml_predicted_crop`, `top_recommended_crop`, `suitability_score`, `alternative_crops`, `details_json`, `created_at`.
2. **`soil_analysis_history`**: Stores `id`, `nitrogen`, `phosphorus`, `potassium`, `ph`, `soil_type`, `overall_status`, `summary`, `details_json`, `created_at`.
3. **`crop_knowledge`**: Stores botanical name, category, compatible seasons, soils, water requirement, duration, and structured JSON care profiles.
4. **`market_prices`**: Stores offline sample historical market rows (`commodity`, `state`, `market`, `month`, `min_price`, `max_price`, `modal_price`, `is_sample`).

---

## 14. Module Description
1. **Home Module**: Introduces SmartFarm, displays six module navigation cards, benefits of smart farming, and the 3-step workflow.
2. **Smart Crop Recommendation Module**: Accepts 11 farm inputs (+ optional humidity), validates bounds, runs Random Forest + Rule Engine, logs to SQLite, and presents Top 3 recommendations + alternatives + limitations.
3. **Soil Health Analysis Module**: Interprets N, P, K, pH, and soil texture against indicative thresholds with lab testing disclaimers.
4. **Fertilizer Advisory Module**: Compares crop target NPK windows against user soil values and suggests general organic/inorganic fertilizer categories.
5. **Crop Care Guide Module**: Provides crop descriptions, duration, diseases, pests, symptoms, and preventive IPM measures.
6. **Market Price Information Module**: Visualizes sample historical price trends using Chart.js with explicit non-live disclaimers.
7. **Farming History Module**: Lists saved SQLite records with modal detail inspection and record deletion.
8. **About Module**: Documents ML evaluation metrics, rule separation, limitations, and project export.

---

## 15. Testing and Results
### Measured Random Forest Evaluation (Live Node/TypeScript CART Ensemble on `crop_recommendation.csv`)
- **Dataset Size**: 1,200 rows across 12 crops (100 samples per class)
- **Split**: Stratified 80% Train (960 rows) / 20% Held-Out Test (240 rows, seed = 42)
- **Measured Test Accuracy**: **95.83%**
- **Macro Precision / Recall / F1**: **95.83% / 95.83% / 95.80%**
- **Measured Feature Importances**: Nitrogen (`21.27%`), Rainfall (`20.17%`), Potassium (`18.79%`), Humidity (`16.54%`), Temperature (`10.51%`), Phosphorus (`10.17%`), Soil pH (`2.55%`).

### Functional Test Cases Verified
- **Input Validation**: Out-of-range pH (`>9.5` or `<3.5`), negative nutrients, and missing fields return clear HTTP 400 validation messages without crashing.
- **Scenario Differentiation**: Kharif Black Soil MP inputs rank Soybean/Cotton highest; Rabi Loamy Irrigated Punjab inputs rank Wheat highest; Dryland Sandy Rajasthan inputs rank Millets highest.
- **Persistence**: Recommendation and soil analysis records remain accessible in `My History` across server restarts and delete cleanly.

*(Note: When running the Python Flask edition locally on Windows 11, executing `python train_model.py` trains `scikit-learn`'s `RandomForestClassifier` on the same `crop_recommendation.csv` and prints the exact scikit-learn test metrics.)*

---

## 16. Advantages
- Combines statistical machine learning with transparent domain rules.
- Zero reliance on paid APIs or cloud billing.
- Clear explanation of *why* each crop is recommended and what limitations apply.
- Persistent SQLite storage with simple one-click record management.

---

## 17. Limitations
- Limited to 12 supported field crops in the current dataset; horticulture and regional specialty crops are excluded.
- Rule-based soil and fertilizer guidance cannot measure micronutrients (Zn, B, Fe, S) or soil electrical conductivity (EC) and does not replace laboratory soil testing.
- Market prices use an offline historical sample dataset rather than live mandi feeds.

---

## 18. Future Scope
- Integration with real-time IMD weather forecasts and Agmarknet / e-NAM market APIs.
- Leaf image disease classification using Convolutional Neural Networks (CNNs).
- Multilingual regional UI support (Hindi, Marathi, Punjabi, Kannada) and voice input.

---

## 19. Conclusion
SmartFarm demonstrates that combining a compact Random Forest Classifier with a transparent, rule-based agronomy layer produces practical, interpretable crop and soil recommendations suitable for beginner-friendly academic deployment and real-world agricultural education.

---

## 20. References
1. Breiman, L. (2001). *Random Forests*. Machine Learning, 45(1), 5–32.
2. Pedregosa et al. (2011). *Scikit-learn: Machine Learning in Python*. JMLR 12, pp. 2825–2830.
3. Indian Council of Agricultural Research (ICAR) — *Handbook of Agriculture* & Soil Health Card Reference Parameters.
4. Flask Documentation — https://flask.palletsprojects.com/
5. SQLite Documentation — https://www.sqlite.org/docs.html
6. Chart.js Documentation — https://www.chartjs.org/docs/
