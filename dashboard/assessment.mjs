import {score} from './model.mjs';

const $ = selector => document.querySelector(selector);
const form = $('#assessment');
const result = $('#result');
const yesNo = {1:'Yes', 0:'No'};
const unsure = {...yesNo, unknown:'Not sure'};
const topics = [
  ['smoking','Do you currently smoke?', 'Smoking can damage blood vessels. Ask about support for quitting.'],
  ['bp','Have you been told you have high blood pressure?', 'High blood pressure can strain your heart. Ask about a monitoring plan and your target range.'],
  ['cholesterol','Have you been told you have high cholesterol?', 'High cholesterol can contribute to narrowed arteries. Ask to review your latest lipid panel.'],
  ['diabetes','Have you been diagnosed with diabetes?', 'Diabetes can affect blood vessels. Ask how your blood sugar management fits into heart care.'],
  ['activity','Do you get regular physical activity?', 'Regular movement supports heart health. Ask what type and amount of activity would be safe for you.'],
  ['family','Has a parent or sibling had heart disease?', 'Family history can affect risk. Bring details about affected relatives and their ages at diagnosis.']
];
const basic = [
  ['age','Age in years', [18,120]],
  ...topics.map(([name,label]) => [name,label,unsure])
];
const clinical = [
  ['age','Age in years',[29,77]],
  ['sex','Sex as recorded in the dataset',{0:'Female',1:'Male'}],
  ['cp','Chest pain classification',{1:'Typical angina',2:'Atypical angina',3:'Non-anginal pain',4:'Asymptomatic'}],
  ['trestbps','Resting systolic pressure (mmHg)',[94,200]],
  ['chol','Total cholesterol (mg/dL)',[126,564]],
  ['fbs','Fasting blood sugar above 120 mg/dL?',yesNo],
  ['restecg','Resting ECG',{0:'Normal',1:'ST–T wave abnormality',2:'Left ventricular hypertrophy'}],
  ['thalach','Peak exercise heart rate (bpm)',[71,202]],
  ['exang','Exercise-induced angina?',yesNo],
  ['oldpeak','Exercise ST depression relative to rest',[0,6.2,0.1]],
  ['slope','Peak exercise ST segment slope',{1:'Upsloping',2:'Flat',3:'Downsloping'}],
  ['ca','Major vessels colored by fluoroscopy',{0:'0',1:'1',2:'2',3:'3'}],
  ['thal','Thallium stress test',{3:'Normal',6:'Fixed defect',7:'Reversible defect'}]
];
let advanced = false;
let model;
function showForm() {
  result.hidden = true;
  result.replaceChildren();
  form.hidden = false;
}
function switchMode(useModel) {
  advanced = useModel;
  showForm();
  $('#basic').setAttribute('aria-pressed', !advanced);
  $('#advanced').setAttribute('aria-pressed', advanced);
  $('#heading').textContent = advanced ? 'Explore a clinical model' : 'Review your risk factors';
  $('#help').textContent = advanced
    ? 'Use documented test results only. Ranges reflect the Cleveland dataset, not healthy limits. If anything is missing or outside these ranges, use the basic assessment. This experimental score cannot guide care.'
    : 'For adults. Choose “Not sure” for anything you don’t know. You’ll get a discussion guide, not a diagnosis or a percentage.';
  $('#questions').innerHTML = (advanced ? clinical : basic).map(([name,label,values]) => {
    const [min,max,step=1] = Array.isArray(values) ? values : [];
    const control = Array.isArray(values)
      ? `<input type="number" required name="${name}" min="${min}" max="${max}" step="${step}" placeholder="${min} – ${max}">`
      : `<select name="${name}" required><option value="">Select an answer</option>${Object.entries(values).map(([code,text])=>`<option value="${code}">${text}</option>`).join('')}</select>`;
    return `<label>${label}${control}</label>`;
  }).join('');
  $('#submit').textContent = advanced ? 'Calculate model score' : 'Review my answers';
  $('#submit').disabled = advanced && !model;
  if (advanced && !model) $('#help').textContent += ' Model unavailable. Reload to try again.';
}
function guide(row) {
  const points = [], unknown = [];
  for (const [key,label,advice] of topics) {
    if (row[key] === 'unknown') unknown.push(label);
    else if (row[key] === (key === 'activity' ? '0' : '1')) points.push(advice);
  }
  const list = entries => '<ul>'+entries.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
  return '<h2>Your heart health discussion guide</h2><h3>Topics to discuss</h3>' +
    (points.length ? list(points) : '<p>No specific concerns emerged from the questions you answered. This brief checklist cannot establish low risk.</p>') +
    (unknown.length ? '<h3>Questions to clarify</h3>'+list(unknown) : '') +
    '<p>Risk can increase with age. Ask when to check your blood pressure and cholesterol based on your age, history and last readings.</p>';
}
function estimate(row) {
  const value = score(model, row);
  return `<h2>Experimental model score</h2><b>${value.toFixed(3)} / 1</b>
    <p>Higher scores mean the model sees a closer match to Cleveland records labeled with coronary disease. This is not your chance of disease or a forecast of a future heart attack.</p>
    <h3>How to interpret this</h3>
    <p>This class-weighted logistic regression model was trained on 242 records. Its ROC-AUC was ${model.evaluation.auc.toFixed(3)} on ${model.evaluation.n} complete test records. That measures ranking across cases, not the accuracy of your individual result.</p>
    <p>The model has no clinical validation. A low score cannot rule out disease. Review the original test findings with a clinician regardless of this score. Do not change medication or delay care based on it.</p>`;
}
form.onsubmit = event => {
  event.preventDefault();
  const answers = Object.fromEntries(new FormData(form));
  const row = Object.fromEntries(Object.entries(answers).map(([key,v])=>[key,v==='unknown'?v:Number(v)]));
  const summary = (advanced ? clinical : basic).map(([name,label,values]) =>
    `<dt>${label}</dt><dd>${Array.isArray(values) ? row[name] : values[row[name]]}</dd>`).join('');
  result.innerHTML = (advanced ? estimate(row) : guide(answers)) +
    '<h3>Your answers</h3><dl>'+summary+'</dl><div class="actions"><button class="primary" id="print">Print / Save PDF</button><button id="edit">Edit answers</button><button id="clear">Clear answers</button></div>';
  $('#print').onclick = () => window.print();
  $('#edit').onclick = () => { showForm(); $('#heading').focus(); };
  $('#clear').onclick = () => { form.reset(); $('#heading').focus(); };
  form.hidden = true;
  result.hidden = false;
  result.focus();
  result.scrollIntoView({block:'start'});
};
form.onreset = showForm;
$('#basic').onclick = () => { if (advanced) switchMode(false); };
$('#advanced').onclick = () => { if (!advanced) switchMode(true); };
switchMode(false);
$('#advanced').disabled = true;
window.addEventListener('pagehide', () => form.reset());
try {
  model = await (await fetch('model.json')).json();
} catch {
  // Basic mode stays available even if the model cannot load.
} finally {
  $('#advanced').disabled = false;
}
