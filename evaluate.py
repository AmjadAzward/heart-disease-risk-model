"""Reproduce research comparisons. Run after installing requirements-research.txt."""
import json
import sys
from zipfile import ZipFile
from pathlib import Path

import pandas as pd
from sklearn.metrics import brier_score_loss
from sklearn.ensemble import RandomForestClassifier
from sklearn.calibration import calibration_curve
from catboost import CatBoostClassifier
from xgboost import XGBClassifier
from export_browser import (core, train, labels, eligible, predict, truth,
                            roc_auc_score, LogisticRegression, make_pipeline, data)


def evaluate(target, scores):
    return dict(n=len(target), positives=int(target.sum()),
                auc=round(float(roc_auc_score(target, scores)), 3) if target.nunique() > 1 else None,
                brier=round(float(brier_score_loss(target, scores)), 3))


scores = predict(eligible)
target = truth.loc[eligible.index]
observed, expected = calibration_curve(target, scores, n_bins=4, strategy="quantile")
report = {
    "calibration": [[round(float(a), 3), round(float(b), 3)] for a, b in zip(expected, observed)],
    "groups": {}, "benchmarks": {}, "external": {},
}
for group, mask in {"Under 55": eligible.age < 55, "55 and over": eligible.age >= 55,
                    "Female": eligible.sex == 0, "Male": eligible.sex == 1}.items():
    report["groups"][group] = evaluate(target[mask], scores[mask])

features = core.clean_and_engineer(train, "heart")
test = core.clean_and_engineer(eligible, "heart")
report["benchmarks"]["Logistic regression"] = evaluate(target, scores)
for name, algorithm in {
    "Random forest": RandomForestClassifier(n_estimators=200, random_state=42, class_weight="balanced"),
    "XGBoost": XGBClassifier(n_estimators=100, max_depth=3, random_state=42, n_jobs=1),
    "CatBoost": CatBoostClassifier(iterations=100, depth=4, random_seed=42, thread_count=1,
                                  verbose=False, allow_writing_files=False),
}.items():
    candidate = make_pipeline(core.build_preprocessor(*core.split_columns(features, "heart")), algorithm)
    candidate.fit(features, labels)
    report["benchmarks"][name] = evaluate(target, candidate.predict_proba(test)[:, 1])

# No external labels or statistics enter fitting. Avoid missing angiography,
# unavailable cholesterol and zero-coded cholesterol in the Swiss cohort.
shared = ["age", "sex", "cp", "trestbps", "restecg", "thalach", "exang"]
reduced = make_pipeline(core.build_preprocessor(*core.split_columns(train[shared], "heart")),
                        LogisticRegression(max_iter=3000, class_weight="balanced"))
reduced.fit(train[shared], labels)
with ZipFile(sys.argv[1]) as archive:
    for site in ["hungarian", "switzerland", "va"]:
        with archive.open(f"processed.{site}.data") as file:
            rows = pd.read_csv(file, names=[*data.columns, "num"], na_values="?")
        clean = rows[shared].replace({"trestbps": {0: None}, "thalach": {0: None}}).dropna().astype(float)
        test_scores = reduced.predict_proba(clean)[:, 1]
        report["external"][site] = dict(total=len(rows), complete=len(rows.dropna()),
            **evaluate(rows.loc[clean.index, "num"] > 0, test_scores))
Path("dashboard/evaluation.json").write_text(json.dumps(report, indent=2) + "\n")
