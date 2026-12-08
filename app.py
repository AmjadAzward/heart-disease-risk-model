"""Streamlit risk-calculator for the trained model.

Run:  streamlit run app.py
"""
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import streamlit as st

import core

st.set_page_config(page_title="Health Risk Estimator", page_icon="🩺", layout="centered")

MODEL_PATH = Path(__file__).parent / "models" / "model.joblib"

# Friendly names for the heart-disease columns: (label, {value: text} or None)
HEART_FIELDS = {
    "age": ("Age (years)", None),
    "sex": ("Sex", {0: "Female", 1: "Male"}),
    "cp": ("Chest pain type", {1: "Typical angina", 2: "Atypical angina",
                               3: "Non-anginal pain", 4: "Asymptomatic"}),
    "trestbps": ("Resting blood pressure (mm Hg)", None),
    "chol": ("Cholesterol (mg/dl)", None),
    "fbs": ("Fasting blood sugar above 120 mg/dl", {0: "No", 1: "Yes"}),
    "restecg": ("Resting ECG result", {0: "Normal", 1: "ST-T abnormality",
                                       2: "Left ventricular hypertrophy"}),
    "thalach": ("Maximum heart rate achieved (bpm)", None),
    "exang": ("Exercise-induced angina", {0: "No", 1: "Yes"}),
    "oldpeak": ("ST depression (exercise vs rest)", None),
    "slope": ("Slope of peak exercise ST segment", {1: "Upsloping", 2: "Flat", 3: "Downsloping"}),
    "ca": ("Blocked major vessels (0 to 3)", None),
    "thal": ("Thalassemia test", {3: "Normal", 6: "Fixed defect", 7: "Reversible defect"}),
}


@st.cache_resource
def load_bundle():
    return joblib.load(MODEL_PATH)


if not MODEL_PATH.exists():
    st.error("No trained model found. Run `python train.py --data your_file.csv` first.")
    st.stop()

bundle = load_bundle()
schema = bundle["raw_schema"]
m = bundle["metrics"]
is_heart = bundle["kind"] == "heart"
what = {"pima": "diabetes", "heart": "heart disease"}.get(bundle["kind"], "disease")

st.title("🩺 Health Risk Estimator")
st.caption(f"Estimates the statistical risk of **{what}** from the values you enter. "
           "For learning purposes only. This is not medical advice or a diagnosis.")

with st.sidebar:
    st.subheader("About the model")
    st.write(f"**Type:** {bundle['model_name']}")
    st.write(f"**Test ROC-AUC:** {m['test_auc']:.3f} "
             f"(95% CI {m['test_auc_ci95'][0]:.2f}–{m['test_auc_ci95'][1]:.2f})")
    t = m["at_tuned_threshold"]
    st.write(f"**Sensitivity (recall):** {t['recall']:.0%}")
    st.write(f"**Specificity:** {t['specificity']:.0%}")
    st.write(f"**Flag threshold:** {bundle['threshold']:.2f}")
    st.caption("Trained on a small public dataset; not clinically validated.")

st.subheader("Enter values")
order = list(HEART_FIELDS) if is_heart else list(schema)
names = [n for n in order if n in schema] + [n for n in schema if n not in order]
row = {}
cols = st.columns(2)
for i, name in enumerate(names):
    info = schema[name]
    label, value_text = HEART_FIELDS.get(name, (name, None)) if is_heart else (name, None)
    with cols[i % 2]:
        if value_text and info["type"] == "num":
            # numeric column that is really a coded category (e.g. sex, fbs, exang)
            opts = list(value_text)
            default = min(opts, key=lambda v: abs(v - info["median"]))
            row[name] = float(st.selectbox(label, opts, index=opts.index(default),
                                           format_func=lambda v: value_text[v], key=name))
        elif info["type"] == "num":
            span = info["max"] - info["min"]
            lo = 0.0 if info["min"] >= 0 else info["min"] - 0.25 * span
            hi = info["max"] + 0.5 * span
            unknown = info["has_missing"] and st.checkbox(f"{label}: not available", key=f"na_{name}")
            if unknown:
                row[name] = np.nan
            elif info["is_int"]:
                row[name] = float(st.number_input(label, min_value=int(lo), max_value=int(hi),
                                                  value=int(round(info["median"])), step=1,
                                                  format="%d", key=name))
            else:
                row[name] = st.number_input(label, min_value=float(lo), max_value=float(hi),
                                            value=float(info["median"]), step=0.1,
                                            format="%.1f", key=name)
        else:
            choices = info["choices"]
            fmt = (lambda v, vt=value_text: vt.get(int(v), str(v))) if value_text else str
            row[name] = st.selectbox(label, choices, index=choices.index(info["default"]),
                                     format_func=fmt, key=name)

if st.button("Estimate risk", type="primary"):
    proba, flagged = core.predict_risk(bundle, pd.DataFrame([row]))
    st.metric("Estimated risk probability", f"{proba:.0%}")
    st.progress(min(max(proba, 0.0), 1.0))
    if flagged:
        st.warning("Above the model's screening threshold: this profile would be flagged for follow-up.")
    else:
        st.success("Below the model's screening threshold.")
    st.caption("A flag means 'worth checking', not 'has the disease'. Please see a clinician for any health concern.")