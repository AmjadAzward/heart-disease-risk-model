<div align="center">

![CardioLab — Heart disease risk model](assets/banner.svg)

[![Live on Vercel](https://img.shields.io/badge/Live_on-Vercel-111827?style=for-the-badge&logo=vercel)](https://heart-disease-risk-model-xi.vercel.app)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Scikit-learn](https://img.shields.io/badge/scikit--learn-E77722?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![Streamlit](https://img.shields.io/badge/Streamlit-E34561?style=for-the-badge&logo=streamlit&logoColor=white)](app.py)
[![JavaScript](https://img.shields.io/badge/JavaScript-008571?style=for-the-badge&logo=javascript&logoColor=white)](dashboard/app.js)

**Explore how a classification threshold changes the number of missed cases and false alarms.**

[Live dashboard](https://heart-disease-risk-model-xi.vercel.app) | [Results](#results) | [Quick start](#quick-start) | [Pipeline](#pipeline) | [Deployment](#deployment) | [PDF report](Report.pdf)

</div>

---

## Overview

CardioLab compares four models on 303 heart disease records. The [dashboard](https://heart-disease-risk-model-xi.vercel.app) lets you switch between two saved thresholds, rank models by five metrics and enlarge seven evaluation charts. The Python pipeline also supports the Pima diabetes dataset. Train locally to use the Streamlit calculator.

> [!IMPORTANT]
> This educational project has no clinical validation. It is not a medical device and does not provide medical advice.

[![Dashboard showing the stacked ensemble at the tuned threshold](assets/dashboard.png)](https://heart-disease-risk-model-xi.vercel.app)

## Results

The stacked ensemble achieved **0.959 ROC-AUC** on 61 held-out records (95% bootstrap interval 0.904–0.996). Training used the other 242 records with seed 42.

| Threshold | Accuracy | Recall | Precision | Missed cases | False alarms |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Default 0.50 | 88.5% | 92.9% | 83.9% | 2 | 5 |
| Tuned 0.22 | 82.0% | 100% | 71.8% | 0 | 11 |

Lowering the threshold caught two additional positive cases and produced six extra false alarms. The tuned model found all 28 positives in this sample. Recall on new data may differ.

[Run report](results/report.md) · [Metrics](results/metrics.json) · [Feature importance](results/feature_importance.csv) · [Editable report](Report.docx)

## Quick start

### Install dependencies

```bash
pip install -r requirements.txt
```

### Choose a dataset

The heart CSV is included. Download the diabetes CSV separately if needed.
| Problem | Dataset | Save as |
|---|---|---|
| Diabetes | "Pima Indians Diabetes Database" (Kaggle / UCI), file `diabetes.csv` | `data/diabetes.csv` |
| Heart disease | "Heart Disease UCI / Cleveland" (Kaggle / UCI), file `heart.csv` | `data/heart.csv` |

The dataset type and target column are detected automatically
(`Outcome` for Pima, `target` / `num` for heart).

### Train

Training replaces the local results and model. Use a separate checkout to preserve the published run.
```bash
python train.py --data data/heart.csv      # or data/diabetes.csv
```
Quick pipeline check with synthetic data (no download needed; **not real patients**):
```bash
python train.py --demo pima --fast
```
Useful options: `--beta 2` (higher = favour catching cases), `--n-iter 80` (bigger search),
`--seed 7`, `--test-size 0.25`.

### Run the local calculator
```bash
streamlit run app.py
```


## Pipeline

```mermaid
flowchart LR
    A[Heart or Pima CSV] --> B[Clean and engineer features]
    B --> C[Training folds]
    C --> D[Compare models]
    D --> E[Choose threshold]
    E --> F[Held-out evaluation]
    F --> G[Vercel dashboard]
    E --> H[Local Streamlit app]
    style A fill:#155ab6,color:#fff
    style B fill:#09796a,color:#fff
    style C fill:#7044b5,color:#fff
    style D fill:#b64716,color:#fff
    style E fill:#b13460,color:#fff
    style F fill:#155ab6,color:#fff
    style G fill:#162440,color:#fff
    style H fill:#09796a,color:#fff
```

1. **Cleaning:** impossible zeros (e.g. Glucose = 0, BMI = 0) are treated as missing; the imputer also adds "was missing" flags.
2. **Feature engineering:** domain ratios and interactions (BMI×Age, Glucose×BMI, insulin/glucose, heart-rate reserve, ...). Row-wise, so no leakage.
3. **Preprocessing inside the pipeline:** imputation, scaling and one-hot encoding are fitted per CV fold, never on test data.
4. **Models:** Logistic Regression (baseline), tuned Random Forest, tuned Gradient Boosting, optional LightGBM, and a **stacked ensemble**. Class imbalance handled with class weights.
5. **Comparison:** repeated 5-fold CV (mean ± std), ROC-AUC as the main metric.
6. **Threshold:** chosen on out-of-fold training predictions by maximising F-beta, so recall is favoured. A missed patient costs more than a false alarm. The test set is not used for this.
7. **Final test:** the held-out test set is evaluated once, with a bootstrap 95% confidence interval for AUC.
8. **Explanations:** permutation feature importance and a calibration plot.

## Limitations
- Tuned models look slightly better in CV than they truly are, since the same data picked their settings; the test score is the unbiased one. For stronger evidence use nested CV.
- These datasets are small (hundreds of rows). Small score differences can reflect the particular split.
- A model that "wins" on accuracy but misses patients is worse for screening than one with high recall. Report both.
- Permutation importance on correlated engineered features splits credit between them.

## Ideas to extend it
SHAP values, Optuna tuning, nested CV, CatBoost, fairness check across age/sex groups, probability calibration (`CalibratedClassifierCV`), and training on the larger BRFSS diabetes survey.

## Project structure
```
core.py            cleaning, features, preprocessing, schema, prediction (shared)
train.py           full training / evaluation pipeline
app.py             Streamlit risk calculator
requirements.txt   Python dependencies
dashboard/         browser UI and favicon
build.mjs          static site build
vercel.json        deployment settings
results/           run report, metrics, feature rankings and seven PNG charts
models/model.joblib local trained model, threshold and schema (ignored by Git)
```

## Deployment

Preview the results dashboard locally with Node.js and Python.

```bash
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). Vercel builds the connected GitHub project with the same Node command and serves `dist/`. The build copies the dashboard, saved results and both report formats. The calculator and training data stay outside the static site.

To publish a new heart run, update the reports, README values and screenshot alongside the generated results before pushing to `main`. For a manual production deployment from a linked checkout, run `npx vercel --prod`.
