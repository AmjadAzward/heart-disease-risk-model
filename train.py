#!/usr/bin/env python
"""Train, tune, evaluate and explain a health-risk model on tabular data.

Examples
--------
    python train.py --data data/diabetes.csv            # Pima diabetes (auto-detected)
    python train.py --data data/heart.csv               # Heart disease  (auto-detected)
    python train.py --demo pima --fast                  # synthetic data, quick pipeline test
"""
from __future__ import annotations

import argparse
import json
import time
import warnings
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import loguniform, randint
from sklearn.base import clone
from sklearn.calibration import CalibrationDisplay
from sklearn.ensemble import (HistGradientBoostingClassifier, RandomForestClassifier,
                              StackingClassifier)
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (ConfusionMatrixDisplay, PrecisionRecallDisplay, RocCurveDisplay,
                             accuracy_score, average_precision_score, brier_score_loss,
                             confusion_matrix, f1_score, fbeta_score, precision_score,
                             recall_score, roc_auc_score)
from sklearn.model_selection import (RandomizedSearchCV, RepeatedStratifiedKFold,
                                     StratifiedKFold, cross_val_predict, cross_validate,
                                     train_test_split)
from sklearn.pipeline import Pipeline

import core

warnings.filterwarnings("ignore")
SCORING = {"auc": "roc_auc", "accuracy": "accuracy", "recall": "recall",
           "precision": "precision", "f1": "f1"}


def log(msg: str) -> None:
    print(msg, flush=True)


# --------------------------------------------------------------------------- #
# Metrics helpers
# --------------------------------------------------------------------------- #
def threshold_metrics(y, proba, thr, beta):
    pred = (proba >= thr).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return {
        "threshold": float(thr),
        "accuracy": float(accuracy_score(y, pred)),
        "precision": float(precision_score(y, pred, zero_division=0)),
        "recall": float(recall_score(y, pred, zero_division=0)),
        "specificity": float(tn / (tn + fp)) if (tn + fp) else float("nan"),
        "f1": float(f1_score(y, pred, zero_division=0)),
        "fbeta": float(fbeta_score(y, pred, beta=beta, zero_division=0)),
        "tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp),
    }


def pick_threshold(y, oof_proba, beta):
    """Threshold that maximises F-beta on out-of-fold predictions (training data only)."""
    grid = np.linspace(0.05, 0.95, 91)
    scores = np.array([fbeta_score(y, (oof_proba >= t).astype(int), beta=beta, zero_division=0)
                       for t in grid])
    best = scores.max()
    ties = grid[scores >= best - 1e-9]
    return float(ties[np.argmin(np.abs(ties - 0.5))]), grid, scores


def bootstrap_auc_ci(y, proba, n=1000, seed=0):
    rng = np.random.default_rng(seed)
    y = np.asarray(y)
    aucs = []
    for _ in range(n):
        idx = rng.integers(0, len(y), len(y))
        if len(np.unique(y[idx])) < 2:
            continue
        aucs.append(roc_auc_score(y[idx], proba[idx]))
    return float(np.percentile(aucs, 2.5)), float(np.percentile(aucs, 97.5))


# --------------------------------------------------------------------------- #
# Modelling helpers
# --------------------------------------------------------------------------- #
def make_pipe(prep, clf):
    return Pipeline([("prep", clone(prep)), ("clf", clf)])


def tune(name, clf, dist, prep, X, y, n_iter, seed):
    log(f"  tuning {name} ({n_iter} random configs x 5-fold CV)...")
    search = RandomizedSearchCV(
        make_pipe(prep, clf), {f"clf__{k}": v for k, v in dist.items()},
        n_iter=n_iter, scoring="roc_auc",
        cv=StratifiedKFold(5, shuffle=True, random_state=seed),
        random_state=seed, n_jobs=-1, refit=True,
    )
    search.fit(X, y)
    log(f"    best CV AUC {search.best_score_:.4f}")
    return search.best_estimator_


def cv_eval(pipe, X, y, cv):
    res = cross_validate(pipe, X, y, cv=cv, scoring=SCORING, n_jobs=-1)
    return {m: (float(res[f"test_{m}"].mean()), float(res[f"test_{m}"].std())) for m in SCORING}


def md_table(headers, rows):
    out = ["| " + " | ".join(headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
    out += ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]
    return "\n".join(out)


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("--data", help="path to CSV file")
    ap.add_argument("--demo", choices=["pima", "heart"], help="use synthetic demo data (testing only)")
    ap.add_argument("--target", help="target column (auto-detected if omitted)")
    ap.add_argument("--kind", choices=["pima", "heart", "generic"], help="override dataset type detection")
    ap.add_argument("--beta", type=float, default=2.0,
                    help="F-beta used to choose the decision threshold; beta>1 favours recall (default 2)")
    ap.add_argument("--test-size", type=float, default=0.2)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--n-iter", type=int, default=40, help="random-search configs per model")
    ap.add_argument("--fast", action="store_true", help="small search + fewer CV repeats (quick test)")
    ap.add_argument("--outdir", default=".")
    args = ap.parse_args()
    if not args.data and not args.demo:
        ap.error("give --data path/to/file.csv (or --demo pima|heart to test the pipeline)")

    t0 = time.time()
    seed = args.seed
    np.random.seed(seed)
    out = Path(args.outdir)
    res_dir, model_dir = out / "results", out / "models"
    res_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)
    n_iter = 8 if args.fast else args.n_iter
    repeats = 1 if args.fast else 3
    n_trees = 150 if args.fast else 400

    # ---------------- 1. Load ---------------- #
    if args.demo:
        df = core.make_demo_data(args.demo, seed=seed)
        log(f"[1/7] Using SYNTHETIC {args.demo} demo data (not real patients).")
    else:
        df = core.load_data(args.data)
        log(f"[1/7] Loaded {args.data}")
    kind = args.kind or core.detect_kind(df.columns)
    target = args.target or core.detect_target(df.columns)
    y = core.clean_target(df[target])
    X_raw = df.drop(columns=[target])
    log(f"      rows={len(df)}  features={X_raw.shape[1]}  kind={kind}  target={target}  "
        f"positive rate={y.mean():.1%}")

    # ---------------- 2. Split ---------------- #
    Xr_tr, Xr_te, y_tr, y_te = train_test_split(
        X_raw, y, test_size=args.test_size, stratify=y, random_state=seed)
    schema = core.make_schema(core.apply_zero_missing(Xr_tr, kind), kind)
    X_tr = core.clean_and_engineer(Xr_tr, kind)
    X_te = core.clean_and_engineer(Xr_te, kind).reindex(columns=X_tr.columns)
    num_cols, cat_cols = core.split_columns(X_tr, kind)
    prep = core.build_preprocessor(num_cols, cat_cols)
    log(f"[2/7] Train={len(X_tr)}  Test={len(X_te)} (test set is locked until the very end)")
    log(f"      engineered features: {list(X_tr.columns)}")

    # ---------------- 3. Candidate models ---------------- #
    log("[3/7] Building and tuning candidate models")
    models = {}
    lr = LogisticRegression(max_iter=3000, class_weight="balanced")
    models["Logistic Regression (baseline)"] = make_pipe(prep, lr).fit(X_tr, y_tr)

    rf_best = tune("Random Forest",
                   RandomForestClassifier(n_estimators=n_trees, class_weight="balanced_subsample",
                                          random_state=seed, n_jobs=1),
                   {"max_depth": [3, 4, 5, 6, 8, None], "min_samples_leaf": randint(2, 20),
                    "max_features": ["sqrt", "log2", 0.5]},
                   prep, X_tr, y_tr, n_iter, seed)
    models["Random Forest (tuned)"] = rf_best

    hgb_best = tune("Gradient Boosting",
                    HistGradientBoostingClassifier(class_weight="balanced", random_state=seed),
                    {"learning_rate": loguniform(0.01, 0.2), "max_iter": randint(80, 400),
                     "max_depth": [2, 3, 4, 5, 6], "max_leaf_nodes": randint(4, 32),
                     "min_samples_leaf": randint(5, 40), "l2_regularization": loguniform(1e-3, 10)},
                    prep, X_tr, y_tr, n_iter, seed)
    models["Gradient Boosting (tuned)"] = hgb_best
    estimators = [("lr", clone(lr)), ("rf", clone(rf_best.named_steps["clf"])),
                  ("hgb", clone(hgb_best.named_steps["clf"]))]

    try:  # optional extra model
        from lightgbm import LGBMClassifier
        lgbm_best = tune("LightGBM",
                         LGBMClassifier(class_weight="balanced", subsample_freq=1,
                                        random_state=seed, verbose=-1, n_jobs=1),
                         {"n_estimators": randint(100, 500), "learning_rate": loguniform(0.01, 0.2),
                          "num_leaves": randint(4, 32), "min_child_samples": randint(5, 40),
                          "subsample": loguniform(0.6, 1.0), "colsample_bytree": loguniform(0.6, 1.0)},
                         prep, X_tr, y_tr, n_iter, seed)
        models["LightGBM (tuned)"] = lgbm_best
        estimators.append(("lgbm", clone(lgbm_best.named_steps["clf"])))
    except Exception as e:  # not installed or failed: skip quietly
        log(f"  (LightGBM skipped: {type(e).__name__})")

    stack = StackingClassifier(
        estimators=estimators,
        final_estimator=LogisticRegression(max_iter=2000),
        cv=StratifiedKFold(5, shuffle=True, random_state=seed),
        stack_method="predict_proba", n_jobs=1)
    models["Stacked Ensemble"] = make_pipe(prep, stack)

    # ---------------- 4. Honest comparison ---------------- #
    log(f"[4/7] Comparing models with {5}-fold x {repeats} repeated CV on the training set")
    cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=repeats, random_state=seed + 1)
    cv_results = {}
    for name, pipe in models.items():
        cv_results[name] = cv_eval(pipe, X_tr, y_tr, cv)
        r = cv_results[name]
        log(f"  {name:32s} AUC {r['auc'][0]:.3f}±{r['auc'][1]:.3f}  "
            f"recall {r['recall'][0]:.3f}  F1 {r['f1'][0]:.3f}  acc {r['accuracy'][0]:.3f}")
    best_name = max(cv_results, key=lambda k: cv_results[k]["auc"][0])
    log(f"  -> selected: {best_name}")
    best = clone(models[best_name]) if best_name == "Stacked Ensemble" else models[best_name]

    # ---------------- 5. Threshold (training data only) ---------------- #
    log(f"[5/7] Choosing decision threshold (maximise F{args.beta:g} on out-of-fold predictions)")
    oof = cross_val_predict(clone(models[best_name]), X_tr, y_tr,
                            cv=StratifiedKFold(5, shuffle=True, random_state=seed + 2),
                            method="predict_proba", n_jobs=-1)[:, 1]
    thr, grid, scores = pick_threshold(y_tr, oof, args.beta)
    log(f"      threshold = {thr:.2f}")
    best = clone(models[best_name]).fit(X_tr, y_tr)

    # ---------------- 6. Final test evaluation (touched once) ---------------- #
    log("[6/7] Final evaluation on the held-out test set")
    proba = best.predict_proba(X_te)[:, 1]
    auc = float(roc_auc_score(y_te, proba))
    lo, hi = bootstrap_auc_ci(y_te, proba, seed=seed)
    metrics = {
        "model": best_name, "kind": kind, "n_train": int(len(X_tr)), "n_test": int(len(X_te)),
        "test_auc": auc, "test_auc_ci95": [lo, hi],
        "test_avg_precision": float(average_precision_score(y_te, proba)),
        "test_brier": float(brier_score_loss(y_te, proba)),
        "at_0.5": threshold_metrics(y_te, proba, 0.5, args.beta),
        "at_tuned_threshold": threshold_metrics(y_te, proba, thr, args.beta),
        "cv": {k: {m: list(v) for m, v in r.items()} for k, r in cv_results.items()},
    }
    for label, key in [("threshold 0.50", "at_0.5"), (f"threshold {thr:.2f}", "at_tuned_threshold")]:
        m = metrics[key]
        log(f"  {label}: acc {m['accuracy']:.3f}  recall {m['recall']:.3f}  "
            f"precision {m['precision']:.3f}  F1 {m['f1']:.3f}  (FN={m['fn']}, FP={m['fp']})")
    log(f"  ROC-AUC {auc:.3f}  (95% CI {lo:.3f}-{hi:.3f})")

    # ---------------- 7. Plots, explanations, saving ---------------- #
    log("[7/7] Saving plots, report and model")
    imp = permutation_importance(best, X_te, y_te, scoring="roc_auc", n_repeats=30,
                                 random_state=seed, n_jobs=-1)
    imp_df = (pd.DataFrame({"feature": X_te.columns, "mean": imp.importances_mean,
                            "std": imp.importances_std})
              .sort_values("mean", ascending=False).reset_index(drop=True))
    imp_df.to_csv(res_dir / "feature_importance.csv", index=False)

    # model comparison
    fig, ax = plt.subplots(figsize=(8, 4))
    names = list(cv_results)
    ax.barh(names, [cv_results[n]["auc"][0] for n in names],
            xerr=[cv_results[n]["auc"][1] for n in names], color="#4C72B0", capsize=3)
    ax.set_xlim(max(0.5, min(cv_results[n]["auc"][0] for n in names) - 0.1), 1.0)
    ax.set_xlabel("Cross-validated ROC-AUC (mean ± std)")
    ax.set_title("Model comparison"); ax.invert_yaxis(); fig.tight_layout()
    fig.savefig(res_dir / "model_comparison.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(5, 5))
    RocCurveDisplay.from_predictions(y_te, proba, ax=ax, name=best_name)
    ax.plot([0, 1], [0, 1], "k--", lw=1); ax.set_title("ROC curve (test set)")
    fig.tight_layout(); fig.savefig(res_dir / "roc_curve.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(5, 5))
    PrecisionRecallDisplay.from_predictions(y_te, proba, ax=ax, name=best_name)
    ax.set_title("Precision-recall curve (test set)")
    fig.tight_layout(); fig.savefig(res_dir / "pr_curve.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(5, 4.5))
    ConfusionMatrixDisplay.from_predictions(
        y_te, (proba >= thr).astype(int), ax=ax, cmap="Blues",
        display_labels=["No disease", "Disease"], colorbar=False)
    ax.set_title(f"Confusion matrix (threshold {thr:.2f})")
    fig.tight_layout(); fig.savefig(res_dir / "confusion_matrix.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(5, 5))
    CalibrationDisplay.from_predictions(y_te, proba, n_bins=8, strategy="quantile", ax=ax, name=best_name)
    ax.set_title("Calibration (test set)")
    fig.tight_layout(); fig.savefig(res_dir / "calibration.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(6, 4))
    ax.plot(grid, scores, color="#C44E52")
    ax.axvline(thr, ls="--", color="k", lw=1)
    ax.set_xlabel("Decision threshold"); ax.set_ylabel(f"F{args.beta:g} (out-of-fold, train)")
    ax.set_title("Threshold selection"); fig.tight_layout()
    fig.savefig(res_dir / "threshold_selection.png", dpi=150); plt.close(fig)

    top = imp_df.head(12).iloc[::-1]
    fig, ax = plt.subplots(figsize=(7, 5))
    ax.barh(top["feature"], top["mean"], xerr=top["std"], color="#55A868", capsize=3)
    ax.set_xlabel("Drop in test ROC-AUC when feature is shuffled")
    ax.set_title("Permutation feature importance"); fig.tight_layout()
    fig.savefig(res_dir / "feature_importance.png", dpi=150); plt.close(fig)

    # model bundle
    bundle = {"model": best, "threshold": thr, "beta": args.beta, "kind": kind, "target": target,
              "feature_columns": list(X_tr.columns), "raw_schema": schema,
              "model_name": best_name, "metrics": metrics}
    joblib.dump(bundle, model_dir / "model.joblib")
    (res_dir / "metrics.json").write_text(json.dumps(metrics, indent=2))

    # report
    cv_rows = [[n, f"{r['auc'][0]:.3f} ± {r['auc'][1]:.3f}", f"{r['recall'][0]:.3f}",
                f"{r['precision'][0]:.3f}", f"{r['f1'][0]:.3f}", f"{r['accuracy'][0]:.3f}"]
               for n, r in cv_results.items()]
    t05, tt = metrics["at_0.5"], metrics["at_tuned_threshold"]
    test_rows = [[lbl, f"{m['threshold']:.2f}", f"{m['accuracy']:.3f}", f"{m['recall']:.3f}",
                  f"{m['specificity']:.3f}", f"{m['precision']:.3f}", f"{m['f1']:.3f}",
                  m["fn"], m["fp"]] for lbl, m in [("Default", t05), ("Tuned", tt)]]
    imp_rows = [[r.feature, f"{r['mean']:.4f}", f"{r['std']:.4f}"] for _, r in imp_df.head(10).iterrows()]
    report = f"""# Results report

**Task:** predict `{target}` ({kind} dataset)  |  **Train/test:** {len(X_tr)}/{len(X_te)}  |  **Seed:** {seed}
{"**NOTE: synthetic demo data, not real patients.**" if args.demo else ""}

## 1. Model comparison (repeated 5-fold CV on training data)
{md_table(["Model", "ROC-AUC", "Recall", "Precision", "F1", "Accuracy"], cv_rows)}

Selected model: **{best_name}**. Tuned models are slightly optimistic here because the same
training data was used to choose their hyperparameters; the test set below is the unbiased number.

## 2. Held-out test performance
ROC-AUC **{auc:.3f}** (95% bootstrap CI {lo:.3f} to {hi:.3f}); average precision {metrics['test_avg_precision']:.3f};
Brier score {metrics['test_brier']:.3f}.

{md_table(["Threshold", "Value", "Accuracy", "Recall", "Specificity", "Precision", "F1", "Missed cases (FN)", "False alarms (FP)"], test_rows)}

The tuned threshold maximises F{args.beta:g} on out-of-fold training predictions, which favours
catching true cases (recall) over avoiding false alarms. It was chosen without looking at the test set.

## 3. What drives the predictions (permutation importance, test set)
{md_table(["Feature", "AUC drop", "Std"], imp_rows)}

## 4. Figures
`model_comparison.png`, `roc_curve.png`, `pr_curve.png`, `confusion_matrix.png`,
`calibration.png`, `threshold_selection.png`, `feature_importance.png`

## 5. Limitations
- Small dataset: scores vary by several points between random splits; report intervals, not a single number.
- Public datasets are not representative of every population; the model has not been clinically validated.
- Predictions are statistical risk estimates for learning purposes, not medical advice.
"""
    (res_dir / "report.md").write_text(report)
    log(f"Done in {time.time() - t0:.0f}s.  Outputs: {res_dir}/ and {model_dir}/model.joblib")


if __name__ == "__main__":
    main()
