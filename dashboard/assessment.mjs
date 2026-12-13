import {explain} from './model.mjs';
import {save,today} from './journal.mjs';
import {t,text,topics,advice} from './language.mjs';

const $ = selector => document.querySelector(selector);
const form = $('#assessment');
const result = $('#result');
const diabetes = document.body.dataset.page === 'diabetes';
const keys = diabetes ? ['pre','relative','movement','pregnancy','weight'] :
  ['smoking','bp','cholesterol','diabetes','activity','family'];
const yesNo = {1:'Yes', 0:'No'};
const basic = [['age',text.age,[18,120]], ...keys.map(key=>{
  const answers = {1:text.yes,0:text.no,unknown:text.unknown};
  if(key==='pregnancy') answers.na=t('Not applicable','අදාළ නැත','பொருந்தாது');
  return [key,topics[key],answers];
})];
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
let advanced=false, step=0, fields=basic, model;
const heading = diabetes ? text.diabetes : text.heart;
$('#intro').innerHTML='<small>CARDIOLAB</small><h1>'+heading+'</h1>';
$('#privacy').textContent=text.privacy;
if(document.documentElement.lang!=='en'){
  $('.alert').textContent=t('','පපුවේ තද බවක්, හදිසි හුස්ම ගැනීමේ අපහසුවක් හෝ හෘදයාබාධයක් සැක නම් වහාම දේශීය හදිසි සේවාව අමතන්න.','மார்பு இறுக்கம், திடீர் மூச்சுத்திணறல் அல்லது மாரடைப்பு சந்தேகம் இருந்தால் உடனே உள்ளூர் அவசர சேவையை அழைக்கவும்.');
  $('#basic').textContent=text.heart;
  $('#advanced').textContent='Advanced model (English)';
}
$('#back').textContent=text.back;
$('[type=reset]').textContent=text.clear;

function showStep(index,focus=true){
  step=index;
  const count=Math.ceil(fields.length/3);
  $('#stage').textContent=(step+1)+' / '+count;
  $('progress').max=count;
  $('progress').value=step+1;
  $('#back').hidden=!step;
  $('#submit').textContent=step+1===count ? (advanced?'Calculate model score':text.review) : text.next;
  $('#questions').querySelectorAll('label').forEach((label,i)=>{
    label.hidden=Math.floor(i/3)!==step;
    label.firstElementChild.required=!label.hidden;
  });
  if(focus) $('#heading').focus();
}
function reset(useModel=false,focus=true){
  advanced=useModel;
  fields=advanced ? clinical : basic;
  result.hidden=true;
  result.replaceChildren();
  form.hidden=$('#stage').parentElement.hidden=false;
  $('#basic').setAttribute('aria-pressed',!advanced);
  $('#advanced').setAttribute('aria-pressed',advanced);
  $('#heading').textContent=advanced?'Explore a clinical model':text.review;
  $('#help').textContent=advanced ?
    'Use documented test results only. Ranges reflect the Cleveland dataset, not healthy limits. If any value is missing, use the basic assessment. This experimental score cannot guide care.' : text.help;
  if(advanced) $('#help').innerHTML+=' <a href="about.html" target="_blank">Test definitions</a>';
  $('#questions').innerHTML=fields.map(([name,label,values])=>{
    const [min,max,increment=1]=Array.isArray(values)?values:[];
    const control=Array.isArray(values)
      ? `<input type="number" name="${name}" min="${min}" max="${max}" step="${increment}" placeholder="${min} – ${max}">`
      : `<select name="${name}"><option value="">${advanced?'Select an answer':text.choose}</option>${Object.entries(values).map(([code,option])=>`<option value="${code}">${option}</option>`).join('')}</select>`;
    return `<label>${label}${control}</label>`;
  }).join('');
  $('#submit').disabled=advanced&&!model;
  if($('#submit').disabled) $('#help').textContent='Unable to load model. Reload or use basic mode.';
  showStep(0,focus);
}
function guide(row){
  const groups=[[],[],[]];
  if(diabetes&&row.age>=45) groups[1].push(advice.age);
  for(const key of keys){
    if(row[key]==='unknown') groups[2].push(topics[key]);
    else if(row[key]===Number(!['activity','movement'].includes(key))){
      groups[['family','pre','relative','pregnancy'].includes(key)?1:0].push(advice[key]);
    }
  }
  const n=groups[0].length+groups[1].length;
  const html=groups.map((items,i)=>items.length?
    `<h3>${[text.habits,text.context,text.unknowns][i]} (${items.length})</h3><ul>${items.map(x=>'<li>'+x+'</li>').join('')}</ul>`:'').join('');
  const question=diabetes?t('Ask whether a blood sugar test is appropriate.','රුධිර සීනි පරීක්ෂාවක් අවශ්‍යදැයි අසන්න.','இரத்தச் சர்க்கரை பரிசோதனை தேவையா என்று கேளுங்கள்.'):
    t('Ask when to check your blood pressure and cholesterol.','රුධිර පීඩනය හා කොලෙස්ටරෝල් පරීක්ෂා කළ යුතු කාලය ගැන අසන්න.','இரத்த அழுத்தம் மற்றும் கொழுப்பை எப்போது பரிசோதிக்க வேண்டும் எனக் கேளுங்கள்.');
  return {n,html:`<h2>${text.risk}</h2><p>${text.help}</p>${html}<p>${question}</p>`};
}
function estimate(row){
  const {value,effects}=explain(model,row);
  const labels={...Object.fromEntries(clinical.map(([id,label])=>[id,label])),
    hr_reserve:'Heart rate reserve',age_x_oldpeak:'Age × ST depression',bp_x_age:'Pressure × age'};
  const top=Object.entries(effects).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4);
  return {n:+value.toFixed(3),html:`<h2>Experimental model score</h2><b>${value.toFixed(3)} / 1</b>
    <p>Higher scores mean a closer match to Cleveland records labeled with coronary disease. This is not a personal probability or a forecast of a future heart attack.</p>
    <h3>Largest model contributions</h3>
    <p>Linear SHAP contributions to log odds relative to complete training records. Positive values raise the model score and negative values lower it. These associations cannot establish causes.</p>
    ${top.map(([key,v])=>`<div class="effect"><strong>${labels[key]}</strong><meter min="0" max="${Math.abs(top[0][1])}" value="${Math.abs(v)}"></meter>${v>=0?'+':''}${v.toFixed(2)}</div>`).join('')}
    <p>Logistic regression · ${model.version} · ROC-AUC ${model.evaluation.auc.toFixed(3)} on ${model.evaluation.n} complete test records. This measures ranking across cases. The model lacks clinical validation. A low score cannot rule out disease. Review original tests with a clinician. Do not change medication or delay care based on this result.</p>`};
}
form.onsubmit=event=>{
  event.preventDefault();
  if((step+1)*3<fields.length) return showStep(step+1);
  const row=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,['unknown','na'].includes(v)?v:Number(v)]));
  const {html,n}=advanced?estimate(row):guide(row);
  const summary=fields.map(([key,label,values])=>`<dt>${label}</dt><dd>${Array.isArray(values)?row[key]:values[row[key]]}</dd>`).join('');
  result.innerHTML='<div class="print-date">CardioLab · '+today()+'</div>'+html+`<h3>${text.answers}</h3><dl>${summary}</dl><p>${text.privacy}</p>
    <div class="actions"><button class="primary" id="print">${text.print}</button><button id="save">${text.save}</button><button id="edit">${text.edit}</button><button id="clear">${text.clear}</button></div>`;
  $('#print').onclick=()=>window.print();
  $('#save').onclick=e=>{
    const ok=save(advanced?'model':document.body.dataset.page,[n]);
    e.target.disabled=ok;
    e.target.textContent=ok?text.saved:'Storage unavailable';
  };
  $('#edit').onclick=()=>{
    result.hidden=true;
    result.replaceChildren();
    form.hidden=$('#stage').parentElement.hidden=false;
    showStep(0);
  };
  $('#clear').onclick=()=>reset(advanced);
  form.hidden=$('#stage').parentElement.hidden=true;
  result.hidden=false;
  result.focus();
  result.scrollIntoView({block:'start'});
};
form.onreset=e=>{e.preventDefault();reset(advanced);};
$('#back').onclick=()=>showStep(step-1);
$('#basic').onclick=()=>{if(advanced)reset();};
$('#advanced').onclick=()=>{if(!advanced)reset(true);};
reset(false,false);
window.addEventListener('pagehide',()=>reset(false,false));
if(!diabetes){
  $('#advanced').disabled=true;
  try{model=await (await fetch('model.json')).json();}
  catch{model=null;}
  $('#advanced').disabled=false;
}
