# SmartFarm — Viva Questions and Answers (32 Questions)

1. **What is SmartFarm?**
   SmartFarm is an AI and Machine Learning web application that assists farmers and students with crop recommendation, soil health interpretation, fertilizer category guidance, crop care knowledge, sample market trends, and SQLite record tracking.

2. **Why did you choose Random Forest Classifier instead of a single Decision Tree?**
   A single decision tree easily overfits training noise. Random Forest averages predictions across many decorrelated decision trees built on bootstrap samples, improving generalization accuracy and stability on tabular soil data.

3. **Which features are passed into your Machine Learning model?**
   Seven numerical features: Nitrogen (`N`), Phosphorus (`P`), Potassium (`K`), `temperature`, `humidity`, `ph`, and `rainfall`.

4. **Were Soil Type, Season, Water Availability, and State learned by the Random Forest model?**
   No. They are evaluated transparently by a separate Rule-Based Suitability Engine after the ML model outputs crop probabilities. Separating them keeps the ML model honest and prevents false claims.

5. **How many crops does your model support?**
   Twelve major Indian crops: Soybean, Wheat, Rice, Maize, Gram, Cotton, Mustard, Pigeon Pea, Groundnut, Millets, Lentil, and Sugarcane.

6. **What happens if a farmer wants a crop outside these 12 classes?**
   The system explicitly states that predictions are restricted to the 12 supported crops and advises consulting local extension services for horticulture or specialty crops.

7. **What is Gini Impurity in Random Forest?**
   Gini impurity measures how mixed the class labels are at a tree node ($1 - \sum p_i^2$). Splitting chooses the feature and threshold that reduce impurity the most.

8. **Why do you perform a stratified train-test split?**
   Stratified 80/20 splitting ensures every crop class keeps the same proportion (80 train / 20 test per crop) in both splits so test accuracy is unbiased.

9. **What was your measured test accuracy, and why is it not 100%?**
   The measured held-out test accuracy on the 240-sample split is **95.83%** (macro F1 **95.80%**). It is not 100% because similar crops like Soybean and Groundnut share overlapping NPK and temperature ranges, which mirrors real agricultural data.

10. **Which feature had the highest importance in your trained model?**
    Nitrogen (`21.27%`) and Rainfall (`20.17%`), followed by Potassium (`18.79%`) and Humidity (`16.54%`).

11. **What is `joblib` used for in `train_model.py`?**
    `joblib.dump()` serializes the trained scikit-learn Random Forest object to `crop_model.pkl`, and `joblib.load()` loads it quickly in Flask without retraining on every HTTP request.

12. **How do you handle the case where the user does not enter Relative Humidity?**
    If Humidity is left blank in the form, SmartFarm estimates a season-and-rainfall-based humidity value and explicitly informs the user in the result summary that humidity was estimated.

13. **How does the combined Suitability Score work?**
    It blends the Random Forest class probability (`45%` weight) with the deterministic Rule Engine score (`55%` weight) to rank the Top 3 crops.

14. **Why show the Top 3 crops instead of only 1 crop?**
    Farmers need alternatives in case seed availability, market price, or local irrigation differs from initial assumptions.

15. **How does the Soil Health Analysis module work?**
    It applies rule-based thresholds to classify `N`, `P`, `K` as Low/Medium/High and `pH` as Acidic/Neutral/Alkaline, pairs them with soil texture notes, and outputs organic/agronomic improvement suggestions.

16. **Can SmartFarm replace a physical soil testing laboratory?**
    No. SmartFarm explicitly displays a disclaimer stating that web rules cannot measure organic carbon, electrical conductivity (EC), or micronutrients like Zinc and Boron.

17. **Why doesn't the Fertilizer Advisory output exact kg/ha chemical doses?**
    Safe agronomy requires exact field doses to be calibrated from certified Soil Health Card lab values and local Krishi Vigyan Kendra (KVK) guidelines. SmartFarm safely suggests fertilizer *categories* (Nitrogenous, Phosphatic, Potassic, Organic) instead of inventing doses.

18. **What is the difference between Kharif, Rabi, and Zaid seasons?**
    Kharif is the monsoon season (June–October, e.g., Soybean, Rice, Cotton), Rabi is the winter season (October–March, e.g., Wheat, Gram, Mustard), and Zaid is the short summer season (March–June).

19. **Why is Rice penalized in the rule engine when Water Availability is Low?**
    Rice has a High water requirement; recommending it under Low water or Rainfed dryland conditions poses severe drought failure risk.

20. **What database is used in SmartFarm and why?**
    SQLite (`smartfarm.db`). It is serverless, stored in a single local file, requires zero database daemon setup, and persists data across application restarts.

21. **Which tables exist in `smartfarm.db`?**
    `recommendation_history`, `soil_analysis_history`, `crop_knowledge`, and `market_prices`.

22. **How do you prevent SQL injection in database queries?**
    All SQLite `INSERT`, `SELECT`, and `DELETE` queries use parameterized `?` placeholders rather than string concatenation.

23. **Are the Market Information prices live mandi prices?**
    No. They are clearly labeled as **Sample Historical Reference Data — Not Live Mandi Prices** because live mandi APIs are not connected in this offline academic build.

24. **Why did you use Chart.js in Market Information?**
    Chart.js renders responsive, interactive min/modal/max trend lines and bar comparisons directly in the browser without external paid BI tools.

25. **How does SmartFarm handle invalid form inputs?**
    Both frontend HTML/JS validation and backend API checks validate numeric ranges (e.g., pH `3.5–9.5`, N/K `0–250`, P `0–200`) and return clear error messages without crashing.

26. **What happens if `crop_model.pkl` is missing in the Flask app?**
    `app.py` catches the missing file cleanly and displays a clear instruction to run `python train_model.py` rather than returning fake predictions or crashing with a 500 trace.

27. **What is the role of Flask in the Python version?**
    Flask serves HTML templates, handles GET/POST form submissions, connects to `crop_model.pkl` and `smartfarm.db`, and exposes JSON endpoints.

28. **What is Bootstrap 5 used for?**
    Bootstrap 5 provides responsive grid layouts, clean navigation bars, form controls, tables, and mobile compatibility in the Flask templates.

29. **What are the main limitations of SmartFarm?**
    Only 12 crops are supported, soil micronutrient testing is excluded, and market prices are offline samples rather than live API feeds.

30. **What future improvements would you add next?**
    Live IMD weather integration, real-time e-NAM mandi prices, CNN-based plant leaf disease image detection, and multilingual regional voice support.

31. **What is the difference between Classification and Regression in ML, and which is used here?**
    Regression predicts continuous numbers, whereas Classification predicts discrete categories. SmartFarm uses multi-class Classification because it predicts discrete crop labels.

32. **How is model accuracy calculated in `train_model.py`?**
    `accuracy_score(y_test, y_pred)` compares predicted crop labels against true labels on the held-out 20% test set: $(\text{Correct Predictions} / \text{Total Test Samples}) \times 100$.
