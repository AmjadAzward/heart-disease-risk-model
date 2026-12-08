# Results report

**Task:** predict `num` (heart dataset)  |  **Train/test:** 242/61  |  **Seed:** 42


## 1. Model comparison (repeated 5-fold CV on training data)
| Model | ROC-AUC | Recall | Precision | F1 | Accuracy |
|---|---|---|---|---|---|
| Logistic Regression (baseline) | 0.891 ± 0.039 | 0.769 | 0.803 | 0.783 | 0.806 |
| Random Forest (tuned) | 0.887 ± 0.039 | 0.786 | 0.797 | 0.790 | 0.808 |
| Gradient Boosting (tuned) | 0.880 ± 0.041 | 0.786 | 0.796 | 0.790 | 0.808 |
| Stacked Ensemble | 0.895 ± 0.037 | 0.780 | 0.825 | 0.800 | 0.821 |

Selected model: **Stacked Ensemble**. Tuned models are slightly optimistic here because the same
training data was used to choose their hyperparameters; the test set below is the unbiased number.

## 2. Held-out test performance
ROC-AUC **0.959** (95% bootstrap CI 0.904 to 0.996); average precision 0.948;
Brier score 0.090.

| Threshold | Value | Accuracy | Recall | Specificity | Precision | F1 | Missed cases (FN) | False alarms (FP) |
|---|---|---|---|---|---|---|---|---|
| Default | 0.50 | 0.885 | 0.929 | 0.848 | 0.839 | 0.881 | 2 | 5 |
| Tuned | 0.22 | 0.820 | 1.000 | 0.667 | 0.718 | 0.836 | 0 | 11 |

The tuned threshold maximises F1.5 on out-of-fold training predictions, which favours
catching true cases (recall) over avoiding false alarms. It was chosen without looking at the test set.

## 3. What drives the predictions (permutation importance, test set)
| Feature | AUC drop | Std |
|---|---|---|
| ca | 0.0547 | 0.0229 |
| cp | 0.0445 | 0.0113 |
| oldpeak | 0.0170 | 0.0059 |
| thal | 0.0152 | 0.0116 |
| slope | 0.0131 | 0.0085 |
| exang | 0.0093 | 0.0033 |
| hr_reserve | 0.0068 | 0.0041 |
| sex | 0.0043 | 0.0073 |
| restecg | 0.0028 | 0.0028 |
| thalach | 0.0025 | 0.0028 |

## 4. Figures
`model_comparison.png`, `roc_curve.png`, `pr_curve.png`, `confusion_matrix.png`,
`calibration.png`, `threshold_selection.png`, `feature_importance.png`

## 5. Limitations
- Small dataset: scores vary by several points between random splits; report intervals, not a single number.
- Public datasets are not representative of every population; the model has not been clinically validated.
- Predictions are statistical risk estimates for learning purposes, not medical advice.
