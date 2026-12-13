export function explain(model, row) {
  const fields = {
    ...row,
    hr_reserve: 220 - row.age - row.thalach,
    age_x_oldpeak: row.age * row.oldpeak,
    bp_x_age: row.trestbps * row.age / 100
  };
  const effects = {};
  for (const [name, weight] of Object.entries(model.weights)) {
    effects[name] = fields[name] * weight - model.reference[name];
  }
  for (const [name, options] of Object.entries(model.categories)) {
    effects[name] = options[fields[name]] - model.reference[name];
  }
  const logit = Object.values(effects).reduce((sum, value) => sum + value, model.base);
  if (!Number.isFinite(logit)) throw Error('Incomplete or invalid test data');
  return {effects, value: 1 / (1 + Math.exp(-logit))};
}

export function score(model, row) {
  return explain(model,row).value;
}
