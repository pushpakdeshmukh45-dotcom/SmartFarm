"""
SmartFarm - Crop Recommendation Model Training Script
Trains a RandomForestClassifier on crop_recommendation.csv,
evaluates real test-set accuracy/precision/recall/F1, and saves
the trained model and evaluation summary using joblib.
"""

import json
import os
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "crop_recommendation.csv")
MODEL_PATH = os.path.join(BASE_DIR, "crop_model.pkl")
METRICS_PATH = os.path.join(BASE_DIR, "model_metrics.json")

FEATURE_COLUMNS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COLUMN = "label"


def train():
    if not os.path.exists(DATASET_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df = pd.read_csv(DATASET_PATH)

    # Basic preprocessing: drop missing values and coerce numeric columns
    df = df.dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN]).copy()
    for col in FEATURE_COLUMNS:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=FEATURE_COLUMNS)

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN].astype(str)

    # Stratified 80/20 train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        min_samples_split=4,
        random_state=42,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    macro_f1 = f1_score(y_test, y_pred, average="macro")
    report = classification_report(y_test, y_pred, output_dict=True)
    cm = confusion_matrix(y_test, y_pred, labels=model.classes_).tolist()

    importances = {
        feat: round(float(imp) * 100, 2)
        for feat, imp in zip(FEATURE_COLUMNS, model.feature_importances_)
    }

    metrics = {
        "algorithm": "scikit-learn RandomForestClassifier",
        "n_estimators": 100,
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "classes": list(model.classes_),
        "accuracy_percent": round(float(acc) * 100, 2),
        "macro_f1_percent": round(float(macro_f1) * 100, 2),
        "feature_importances_percent": importances,
        "classification_report": report,
        "confusion_matrix": cm,
    }

    joblib.dump(model, MODEL_PATH)
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"Dataset loaded: {len(df)} rows across {len(model.classes_)} crops.")
    print(f"Train samples: {len(X_train)} | Test samples: {len(X_test)}")
    print(f"Actual Test Accuracy: {metrics['accuracy_percent']}%")
    print(f"Actual Macro F1:      {metrics['macro_f1_percent']}%")
    print(f"Saved trained model to {MODEL_PATH}")


if __name__ == "__main__":
    train()
