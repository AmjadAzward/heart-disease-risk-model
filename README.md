<div align="center">

![CardioLab 2.0 — Heart health and diabetes](assets/banner.svg)

[![Live on Vercel](https://img.shields.io/badge/Live_on-Vercel-111827?style=for-the-badge&logo=vercel)](https://heart-disease-risk-model-xi.vercel.app)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Scikit-learn](https://img.shields.io/badge/scikit--learn-E77722?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![Streamlit](https://img.shields.io/badge/Streamlit-E34561?style=for-the-badge&logo=streamlit&logoColor=white)](app.py)
[![JavaScript](https://img.shields.io/badge/JavaScript-008571?style=for-the-badge&logo=javascript&logoColor=white)](dashboard/app.js)

**CardioLab 2.0 helps you prepare for a health visit, track measurements and explore the evidence behind a heart disease model.**

[Live site](https://heart-disease-risk-model-xi.vercel.app) | [Heart assessment](https://heart-disease-risk-model-xi.vercel.app/heart.html) | [Diabetes guide](https://heart-disease-risk-model-xi.vercel.app/diabetes.html) | [Research dashboard](https://heart-disease-risk-model-xi.vercel.app/research.html) | [Results](#results) | [Quick start](#quick-start) | [Pipeline](#pipeline) | [Deployment](#deployment) | [PDF report](Report.pdf)

</div>

---

## Overview

[![CardioLab home](assets/home.png)](https://heart-disease-risk-model-xi.vercel.app)

The home page and basic heart and type 2 diabetes questionnaires support English, Sinhala and Tamil. The translations have not had clinical language review. The advanced form, calculators, journal, library and research pages use English. The mobile and tablet menu opens from the top right. Tap outside it or press Escape to close it. The site includes a dark theme and respects reduced motion preferences.

| Tool | What you need | What you get |
| :--- | :--- | :--- |
| **Basic assessment** | Adult age and six everyday questions about smoking, blood pressure, cholesterol, diabetes, activity and family history | A personalised discussion guide. Choose “Not sure” to flag information to check. |
| **[Type 2 diabetes guide](https://heart-disease-risk-model-xi.vercel.app/diabetes.html)** | Age, family history, previous diagnoses and activity | A checklist based on [CDC diabetes risk factors](https://www.cdc.gov/diabetes/risk-factors/index.html), with questions about testing |
| **[Calculators](https://heart-disease-risk-model-xi.vercel.app/tools.html)** | Measurements in the indicated units | Adult BMI for ages 20 and up in metric or imperial units, plus blood pressure, cholesterol and weight recording |
| **[Journal](https://heart-disease-risk-model-xi.vercel.app/history.html)** | Optional saved entries | Trends, dated summaries and deletion controls |
| **[Learn](https://heart-disease-risk-model-xi.vercel.app/about.html)** | No personal information | Health library, glossary, model card and experiments |
| **Advanced model** | All 13 documented measurements, including exercise and imaging results | An experimental logistic regression score and its limitations |
| **Research dashboard** | No personal information | Compare four models, two thresholds and seven charts. Download the reports and metrics. |

[![CardioLab basic assessment](assets/assessment.png)](https://heart-disease-risk-model-xi.vercel.app/heart.html)

### Privacy

Calculations run in the browser. The app sends no assessment answers to a server. Choosing **Save** stores a dated measurement, discussion topic count or experimental score in unencrypted local storage. Anyone using that browser profile can read the journal. Avoid shared devices. Delete entries in the journal or clear site data. Theme and language preferences are also local.

Use **Edit answers** to revise a result or **Clear answers** to start over. Switching modes clears the form. **Print / Save PDF** opens the browser print dialog. Saved copies include your answers, so keep them private.

> [!IMPORTANT]
> This educational project has no clinical validation. It is not a medical device and does not provide medical advice.

### What the advanced score means

The browser runs a class-weighted logistic regression trained on 242 records from the [UCI Cleveland dataset](https://archive.ics.uci.edu/dataset/45/heart+disease). The target is recorded coronary disease (`num > 0`). A higher score indicates a stronger match to the positive class. The score has no validated interpretation as a personal probability or future heart attack risk.

The browser requires complete entries within the dataset’s observed ranges, including its limited sex categories and ages 29–77. Never guess a missing test result. Four of the 61 held-out rows lack required values. **ROC-AUC was 0.953 on the remaining 57 records.** This small historical sample cannot establish performance in other populations. The ensemble results below use a different model and test subset.

The basic guide draws on [CDC risk factors](https://www.cdc.gov/heart-disease/risk-factors/index.html). For [possible heart attack symptoms](https://www.cdc.gov/heart-disease/about/heart-attack.html), contact local emergency services immediately.

### Browser model evaluation

The [model card](https://heart-disease-risk-model-xi.vercel.app/about.html#evaluation) includes subgroup counts, calibration bins and model comparisons. Lower Brier scores indicate less squared error. These are exploratory results on the same 57 records.

| Model | ROC-AUC | Brier |
| --- | ---: | ---: |
| Logistic regression · deployed | 0.953 | 0.090 |
| Random forest | 0.953 | 0.100 |
| XGBoost | 0.954 | 0.092 |
| CatBoost | 0.961 | 0.085 |

The browser model `cleveland-lr-1` reports the four largest [linear SHAP](https://shap.readthedocs.io/en/latest/generated/shap.LinearExplainer.html) contributions in log odds. Each transformed feature contributes its coefficient times its deviation from the complete training mean. One-hot levels are grouped by source field. Engineered interactions appear separately. The calculation assumes feature independence and cannot establish causation.

**External evidence.** Only 2 of 617 external UCI rows have all 13 inputs. We separately trained a seven-field model using age, sex, chest pain, resting pressure, resting ECG, peak heart rate and exercise angina. Its ROC-AUC varied from 0.693 at the VA site (143 eligible) to 0.800 in Switzerland (120) and 0.852 in Hungary (292). These results do not validate the deployed model. Missing data and large differences in case mix limit interpretation.

**Dataset review.** The [CDC Diabetes Health Indicators dataset](https://archive.ics.uci.edu/dataset/891/cdc+diabetes+health+indicators) has 253,680 survey records. Its survey labels and features differ from the Cleveland clinical measurements. A future diabetes experiment would need its own target, validation and deployment decision. The live diabetes guide uses checklist rules only.

**Attribution.** Janosi, Steinbrunn, Pfisterer and Detrano, [Heart Disease](https://doi.org/10.24432/C52P4X), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We derived binary targets and additional features.

## Results

[![Dashboard showing the stacked ensemble at the tuned threshold](assets/dashboard.png)](https://heart-disease-risk-model-xi.vercel.app/research.html)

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

### Rebuild and verify the browser model

The published site includes the fitted parameters. To regenerate them with Python and Node.js installed, run the following from the project root.

```bash
python export_browser.py
```

The exporter uses the same stratified split as the research run (seed 42). It checks browser scores against scikit-learn on all 297 complete rows to an absolute tolerance of 1e-12 before writing `dashboard/model.json`. This verifies implementation agreement. Only held-out rows contribute to the reported test score.

### Reproduce the research comparison

Use Python 3.14 and Node.js for the tested environment. The experiment also regenerates the browser export. Keep the downloaded archive outside the project.

```bash
pip install -r requirements-research.txt
curl -fL https://archive.ics.uci.edu/static/public/45/heart+disease.zip -o /tmp/heart-uci.zip
python evaluate.py /tmp/heart-uci.zip
```

The archive SHA-256 was `b17cd273da9ce1caa4710fce80227ea454d4dbf9fcbc8e6a9121672751563adc`. Review changes to `dashboard/evaluation.json` and `dashboard/model.json` before publishing. The historical ensemble pipeline below is independent of the browser export.

### Choose a dataset

The heart CSV is included. Download the diabetes CSV separately if needed.
| Problem | Dataset | Save as |
|---|---|---|
| Diabetes | "Pima Indians Diabetes Database" (Kaggle / UCI), file `diabetes.csv` | `data/diabetes.csv` |
| Heart disease | "Heart Disease UCI / Cleveland" (Kaggle / UCI), file `heart.csv` | `data/heart.csv` |

The dataset type and target column are detected automatically
(`Outcome` for Pima, `target` / `num` for heart).

### Train the research pipeline for heart disease or Pima diabetes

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
    B --> I[Heart baseline export]
    I --> J[Browser assessment]
    style I fill:#0f766e,color:#fff
    style J fill:#294bb8,color:#fff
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
Priorities include independent validation on a complete external cohort, larger subgroup studies, nested CV, clinical review of translations and probability calibration on a separate development set.

## Project structure
```
core.py            cleaning, features, preprocessing, schema, prediction (shared)
train.py           full training / evaluation pipeline
app.py             Streamlit risk calculator
requirements.txt   Python dependencies
evaluate.py        model comparisons, calibration and subgroup tests
tests/browser.cjs  end-to-end checks run by GitHub Actions
export_browser.py  fit and verify browser model
dashboard/         assessments, model parameters, research UI and favicon
build.mjs          static site build
vercel.json        deployment settings
results/           run report, metrics, feature rankings and seven PNG charts
models/model.joblib local trained model, threshold and schema (ignored by Git)
```

## Deployment

Preview the assessments and dashboard locally with Node.js and Python.

```bash
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). Vercel builds the connected GitHub project with the same Node command and serves `dist/`. The build copies the dashboard, saved results and both report formats. The Streamlit calculator and training data stay outside the static site.

To publish a new heart run, update the reports, README values and screenshot alongside the generated results before pushing to `main`. For a manual production deployment from a linked checkout, run `npx vercel --prod`.


## Browser checks

Run `node build.mjs`, serve `dist` on port 8146 with `python3 -m http.server 8146 --directory dist`, then run the following in another terminal.

```bash
npm install --no-save playwright-core@1.61.1
npx playwright-core install chromium
node tests/browser.cjs
```

The [GitHub Actions workflow](.github/workflows/check.yml) runs the same browser checks on pushes and pull requests. The tests cover all seven pages, four viewport sizes, touch navigation, form validation, local saves, PDF generation, language switching and research controls.
