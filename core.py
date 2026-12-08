"""Shared helpers for the health-risk model: loading, cleaning, feature
engineering, preprocessing and single-row prediction.

Used by both train.py and app.py so training and serving can never drift apart.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Pima diabetes: a value of 0 in these columns is physiologically impossible,
# so it really means "not measured".
PIMA_ZERO_AS_MISSING = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]
# Cleveland / Kaggle heart disease
HEART_ZERO_AS_MISSING = ["trestbps", "chol"]
HEART_CATEGORICAL = ["cp", "restecg", "slope", "thal"]

TARGET_CANDIDATES = [
    "Outcome", "target", "num", "HeartDisease", "heart_disease",
    "Diabetes_binary", "diabetes", "class", "label",
]


# --------------------------------------------------------------------------- #
# Loading
# --------------------------------------------------------------------------- #
def load_data(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, na_values=["?", "NA", "N/A", ""])
    df.columns = [c.strip() for c in df.columns]
    return df


def detect_kind(columns) -> str:
    cols = set(columns)
    if {"Glucose", "BMI", "Insulin"} <= cols:
        return "pima"
    if {"age", "trestbps", "chol", "thalach"} <= cols:
        return "heart"
    return "generic"


def detect_target(columns) -> str:
    for c in TARGET_CANDIDATES:
        if c in columns:
            return c
    raise ValueError(
        f"Could not find the target column automatically. Pass --target. "
        f"Columns: {list(columns)}"
    )


def clean_target(y: pd.Series) -> pd.Series:
    """Return a 0/1 integer target."""
    y = pd.Series(y).copy()
    if not pd.api.types.is_numeric_dtype(y):
        mapping = {
            "yes": 1, "y": 1, "true": 1, "positive": 1, "pos": 1, "1": 1,
            "present": 1, "disease": 1, "diabetic": 1,
            "no": 0, "n": 0, "false": 0, "negative": 0, "neg": 0, "0": 0,
            "absent": 0, "healthy": 0, "non-diabetic": 0,
        }
        y = y.astype(str).str.strip().str.lower().map(mapping)
        if y.isna().any():
            raise ValueError("Target has labels I cannot map to 0/1; encode it first.")
    y = pd.to_numeric(y)
    if y.nunique() > 2:  # e.g. UCI heart 'num' is 0-4 severity -> any disease
        y = y > 0
    return y.astype(int)


# --------------------------------------------------------------------------- #
# Cleaning and feature engineering (row-wise, so no train/test leakage)
# --------------------------------------------------------------------------- #
def apply_zero_missing(df: pd.DataFrame, kind: str) -> pd.DataFrame:
    X = df.copy()
    cols = PIMA_ZERO_AS_MISSING if kind == "pima" else HEART_ZERO_AS_MISSING if kind == "heart" else []
    for c in cols:
        if c in X.columns:
            X[c] = X[c].astype(float).replace(0, np.nan)
    return X


def clean_and_engineer(df: pd.DataFrame, kind: str) -> pd.DataFrame:
    X = apply_zero_missing(df, kind)
    if kind == "pima":
        X["BMI_x_Age"] = X["BMI"] * X["Age"]
        X["Glucose_x_BMI"] = X["Glucose"] * X["BMI"] / 100
        X["Insulin_per_Glucose"] = X["Insulin"] / X["Glucose"]
        X["Log_Insulin"] = np.log1p(X["Insulin"])
        X["Log_DPF"] = np.log1p(X["DiabetesPedigreeFunction"])
    elif kind == "heart":
        X["hr_reserve"] = (220 - X["age"]) - X["thalach"]  # predicted max HR minus achieved
        X["age_x_oldpeak"] = X["age"] * X["oldpeak"]
        X["bp_x_age"] = X["trestbps"] * X["age"] / 100
    return X


def split_columns(X: pd.DataFrame, kind: str):
    if kind == "heart":
        cat = [c for c in HEART_CATEGORICAL if c in X.columns]
    else:
        cat = [c for c in X.columns if not pd.api.types.is_numeric_dtype(X[c])]
    num = [c for c in X.columns if c not in cat]
    return num, cat


def build_preprocessor(num_cols, cat_cols) -> ColumnTransformer:
    parts = []
    if num_cols:
        parts.append((
            "num",
            Pipeline([
                ("imp", SimpleImputer(strategy="median", add_indicator=True)),
                ("sc", StandardScaler()),
            ]),
            list(num_cols),
        ))
    if cat_cols:
        parts.append((
            "cat",
            Pipeline([
                ("imp", SimpleImputer(strategy="most_frequent")),
                ("oh", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
            ]),
            list(cat_cols),
        ))
    return ColumnTransformer(parts, sparse_threshold=0.0)


# --------------------------------------------------------------------------- #
# Schema (drives the web-app input form) and single-row prediction
# --------------------------------------------------------------------------- #
def make_schema(X_raw_clean: pd.DataFrame, kind: str) -> dict:
    num, cat = split_columns(X_raw_clean, kind)
    schema = {}
    for c in num:
        s = X_raw_clean[c].dropna()
        schema[c] = {
            "type": "num",
            "min": float(s.min()), "max": float(s.max()), "median": float(s.median()),
            "is_int": bool(np.all(np.mod(s, 1) == 0)),
            "has_missing": bool(X_raw_clean[c].isna().any()),
        }
    for c in cat:
        s = X_raw_clean[c].dropna()
        schema[c] = {
            "type": "cat",
            "choices": sorted(pd.unique(s).tolist()),
            "default": s.mode().iloc[0].item() if hasattr(s.mode().iloc[0], "item") else s.mode().iloc[0],
            "has_missing": bool(X_raw_clean[c].isna().any()),
        }
    return schema


def predict_risk(bundle: dict, raw_row: pd.DataFrame):
    """Return (probability, flagged_high_risk) for one raw (un-engineered) row."""
    X = clean_and_engineer(raw_row, bundle["kind"])
    X = X.reindex(columns=bundle["feature_columns"])
    proba = float(bundle["model"].predict_proba(X)[:, 1][0])
    return proba, proba >= bundle["threshold"]


# --------------------------------------------------------------------------- #
# Synthetic demo data (ONLY for testing the pipeline; not real patients)
# --------------------------------------------------------------------------- #
def make_demo_data(kind: str = "pima", n: int = 900, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    sig = lambda z: 1 / (1 + np.exp(-z))
    if kind == "pima":
        age = rng.integers(21, 80, n)
        preg = np.clip(rng.poisson(1 + (age - 21) / 12), 0, 17)
        bmi = np.clip(rng.normal(32, 7, n), 18, 60)
        glucose = np.clip(rng.normal(115 + 0.25 * (bmi - 32) + 0.2 * (age - 35), 28, n), 50, 200)
        bp = np.clip(rng.normal(70 + 0.2 * (age - 35), 12, n), 40, 120)
        skin = np.clip(rng.normal(20 + 0.5 * (bmi - 32), 9, n), 5, 60)
        insulin = np.clip(rng.lognormal(4.5 + 0.01 * (glucose - 115), 0.6, n), 15, 600)
        dpf = np.clip(rng.lognormal(-0.8, 0.6, n), 0.08, 2.4)
        z = -9.2 + 0.035 * glucose + 0.06 * bmi + 0.025 * age + 0.8 * dpf + 0.05 * preg + rng.normal(0, 0.6, n)
        df = pd.DataFrame({
            "Pregnancies": preg, "Glucose": glucose.round(), "BloodPressure": bp.round(),
            "SkinThickness": skin.round(), "Insulin": insulin.round(), "BMI": bmi.round(1),
            "DiabetesPedigreeFunction": dpf.round(3), "Age": age,
            "Outcome": (rng.random(n) < sig(z)).astype(int),
        })
        for col, frac in {"Insulin": 0.45, "SkinThickness": 0.30, "BloodPressure": 0.05,
                          "Glucose": 0.01, "BMI": 0.015}.items():
            df.loc[rng.random(n) < frac, col] = 0
        return df
    if kind == "heart":
        age = rng.integers(29, 78, n)
        sex = rng.integers(0, 2, n)
        cp = rng.integers(0, 4, n)
        trestbps = np.clip(rng.normal(120 + 0.4 * (age - 50), 16, n), 90, 200)
        chol = np.clip(rng.normal(240 + 0.5 * (age - 50), 50, n), 120, 560)
        fbs = (rng.random(n) < 0.15).astype(int)
        restecg = rng.integers(0, 3, n)
        thalach = np.clip(rng.normal(205 - 0.9 * age, 18, n), 70, 202)
        exang = (rng.random(n) < 0.33).astype(int)
        oldpeak = np.clip(rng.gamma(1.2, 0.8, n), 0, 6)
        slope = rng.integers(0, 3, n)
        ca = rng.choice([0, 1, 2, 3], n, p=[0.58, 0.22, 0.13, 0.07])
        thal = rng.choice([1, 2, 3], n, p=[0.06, 0.55, 0.39])
        z = (-6.5 + 0.04 * age + 0.9 * sex + 0.5 * (cp == 0) + 0.012 * trestbps - 0.03 * thalach
             + 0.9 * exang + 0.6 * oldpeak + 0.7 * ca + 0.8 * (thal == 3) + 0.01 * chol
             + rng.normal(0, 0.6, n)) + 1.2
        df = pd.DataFrame({
            "age": age, "sex": sex, "cp": cp, "trestbps": trestbps.round(), "chol": chol.round(),
            "fbs": fbs, "restecg": restecg, "thalach": thalach.round(), "exang": exang,
            "oldpeak": oldpeak.round(1), "slope": slope, "ca": ca.astype(float), "thal": thal.astype(float),
            "target": (rng.random(n) < sig(z)).astype(int),
        })
        df.loc[rng.random(n) < 0.02, "ca"] = np.nan
        df.loc[rng.random(n) < 0.01, "thal"] = np.nan
        df.loc[rng.random(n) < 0.03, "chol"] = 0
        return df
    raise ValueError("demo kind must be 'pima' or 'heart'")
