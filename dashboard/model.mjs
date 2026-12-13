export function score(model, row) {
  const fields = {
    ...row,
    hr_reserve: 220 - row.age - row.thalach,
    age_x_oldpeak: row.age * row.oldpeak,
    bp_x_age: row.trestbps * row.age / 100
  };
  let logit = model.intercept;
  for (const [name, weight] of Object.entries(model.weights)) {
    logit += fields[name] * weight;
  }
  for (const [name, options] of Object.entries(model.categories)) {
    logit += options[fields[name]];
  }
  if (!Number.isFinite(logit)) throw Error('Incomplete or invalid test data');
  return 1 / (1 + Math.exp(-logit));
}
