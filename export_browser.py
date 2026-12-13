"""Fit the project baseline and check the browser implementation on complete rows."""
import json
import subprocess
from pathlib import Path

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
import numpy as np

import core

data = core.load_data("data/heart.csv")
y = core.clean_target(data.pop("num"))
train, test, labels, truth = train_test_split(
    data, y, test_size=0.2, stratify=y, random_state=42
)
features = core.clean_and_engineer(train, "heart")
nums, cats = core.split_columns(features, "heart")
model = make_pipeline(
    core.build_preprocessor(nums, cats),
    LogisticRegression(max_iter=3000, class_weight="balanced"),
).fit(features, labels)

# Fold scaling into the intercept and slopes. Missing flags are zero for
# complete inputs, the only inputs accepted by the browser.
num = model[0].named_transformers_["num"]["sc"]
encoder = model[0].named_transformers_["cat"]["oh"]
coef = model[1].coef_[0]
weights = coef[:len(nums)] / num.scale_[:len(nums)]
offset = model[1].intercept_[0] - np.dot(coef[:len(num.mean_)], num.mean_ / num.scale_)
remaining = iter(coef[len(num.mean_):])
params = {
    "intercept": offset,
    "weights": dict(zip(nums, weights)),
    "categories": {
        name: {int(v): next(remaining) for v in values}
        for name, values in zip(cats, encoder.categories_)
    },
}
# Reference contributions for interventional linear SHAP in transformed space.
reference = train.dropna()
ref = core.clean_and_engineer(reference, "heart")
params["version"] = "cleveland-lr-1"
params["reference"] = {key: float(ref[key].mean() * w) for key, w in params["weights"].items()}
for key, mapping in params["categories"].items():
    params["reference"][key] = float(ref[key].map(mapping).mean())
params["base"] = offset + sum(params["reference"].values())
complete = data.dropna()
js = """
import {score} from './dashboard/model.mjs';
import {readFileSync} from 'node:fs';
const {params, rows} = JSON.parse(readFileSync(0, 'utf8'));
console.log(JSON.stringify(rows.map(row => score(params, row))));
"""
result = subprocess.check_output(
    ["node", "--input-type=module", "-e", js], text=True,
    input=json.dumps({"params": params, "rows": complete.to_dict("records")}),
)
def predict(rows):
    return model.predict_proba(core.clean_and_engineer(rows, "heart"))[:, 1]

np.testing.assert_allclose(json.loads(result), predict(complete), atol=1e-12, rtol=0)
eligible = test.dropna()
params["evaluation"] = {"n": len(eligible), "auc": roc_auc_score(truth.loc[eligible.index], predict(eligible))}
print(len(complete), "matching scores", params["evaluation"])
Path("dashboard/model.json").write_text(json.dumps(params, indent=2) + "\n")
