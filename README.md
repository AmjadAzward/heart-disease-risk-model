# Health Risk Prediction Model (diabetes / heart disease)

An end-to-end tabular machine-learning project: cleaning, feature engineering, tuned models,
a stacked ensemble, honest evaluation, threshold selection for screening, explanations,
and a web app. One script trains everything; the same code serves predictions.

> Educational project. Not a medical device and not medical advice.

## 1. Setup
```bash
pip install -r requirements.txt
```

## 2. Get the data (one of these)
| Problem | Dataset | Save as |
|---|---|---|
| Diabetes | "Pima Indians Diabetes Database" (Kaggle / UCI), file `diabetes.csv` | `data/diabetes.csv` |
| Heart disease | "Heart Disease UCI / Cleveland" (Kaggle / UCI), file `heart.csv` | `data/heart.csv` |

The dataset type and target column are detected automatically
(`Outcome` for Pima, `target` / `num` for heart).

## 3. Train
```bash
python train.py --data data/diabetes.csv      # or data/heart.csv
```
Quick pipeline check with synthetic data (no download needed; **not real patients**):
```bash
python train.py --demo pima --fast
```
Useful options: `--beta 2` (higher = favour catching cases), `--n-iter 80` (bigger search),
`--seed 7`, `--test-size 0.25`.

## 4. Run the app
```bash
streamlit run app.py
```

## What you get
- `results/report.md`: tables of CV and test results, top features, limitations
- `results/*.png`: model comparison, ROC, precision-recall, confusion matrix, calibration, threshold curve, feature importance
- `results/metrics.json`, `results/feature_importance.csv`
- `models/model.joblib`: model + threshold + schema, used by the app

## How it works (and why it is "more accurate" in a trustworthy way)
1. **Cleaning:** impossible zeros (e.g. Glucose = 0, BMI = 0) are treated as missing; the imputer also adds "was missing" flags.
2. **Feature engineering:** domain ratios and interactions (BMI×Age, Glucose×BMI, insulin/glucose, heart-rate reserve, ...). Row-wise, so no leakage.
3. **Preprocessing inside the pipeline:** imputation, scaling and one-hot encoding are fitted per CV fold, never on test data.
4. **Models:** Logistic Regression (baseline), tuned Random Forest, tuned Gradient Boosting, optional LightGBM, and a **stacked ensemble**. Class imbalance handled with class weights.
5. **Comparison:** repeated 5-fold CV (mean ± std), ROC-AUC as the main metric.
6. **Threshold:** chosen on out-of-fold training predictions by maximising F-beta, so recall is favoured. A missed patient costs more than a false alarm. The test set is not used for this.
7. **Final test:** the held-out test set is evaluated once, with a bootstrap 95% confidence interval for AUC.
8. **Explanations:** permutation feature importance and a calibration plot.

## Honest notes (put these in your write-up)
- Tuned models look slightly better in CV than they truly are, since the same data picked their settings; the test score is the unbiased one. For stronger evidence use nested CV.
- These datasets are small (hundreds of rows). Expect AUC around 0.80-0.85 for Pima and 0.85-0.92 for Cleveland heart; differences of 1-2 points between models are within noise.
- A model that "wins" on accuracy but misses patients is worse for screening than one with high recall. Report both.
- Permutation importance on correlated engineered features splits credit between them.

## Ideas to extend it
SHAP values, Optuna tuning, nested CV, CatBoost, fairness check across age/sex groups, probability calibration (`CalibratedClassifierCV`), and training on the larger BRFSS diabetes survey.

## Files
```
core.py            cleaning, features, preprocessing, schema, prediction (shared)
train.py           full training / evaluation pipeline
app.py             Streamlit risk calculator
requirements.txt
```
