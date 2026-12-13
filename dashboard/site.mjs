import {save,today,journal,bmi} from './journal.mjs';
const $=q=>document.querySelector(q);
const page=document.body.dataset.page;
let lang='en';
function preference(name,value){
  try{
    if(value) localStorage.setItem('cardio.'+name,value);
    return localStorage.getItem('cardio.'+name);
  }catch{return null;}
}
function theme(dark){
  document.documentElement.classList.toggle('dark',dark);
  $('#theme').setAttribute('aria-pressed',dark);
}
theme((preference('theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark');
$('#theme').onclick=()=>{
  const dark=!document.documentElement.classList.contains('dark');
  theme(dark);
  preference('theme',dark?'dark':'light');
};
if($('#language')){
  lang=preference('language')||'en';
  if(!['en','si','ta'].includes(lang)) lang='en';
  $('#language').value=lang;
  $('#language').onchange=e=>{
    preference('language',e.target.value);
    location.reload();
  };
  document.documentElement.lang=lang;
  const labels={si:['මුල් පිටුව','හදවත','දියවැඩියාව','ගණක','සටහන්','පර්යේෂණ','දැනුම'],
    ta:['முகப்பு','இதயம்','நீரிழிவு','கணிப்பான்கள்','பதிவுகள்','ஆய்வு','அறிவோம்']};
  if(labels[lang]) document.querySelectorAll('.links a').forEach((a,i)=>a.textContent=labels[lang][i]);
}
const menu=$('#menu');
const nav=$('nav');
const mobile=matchMedia('(max-width: 1050px)');
menu.setAttribute('aria-label', {en:'Menu',si:'මෙනුව',ta:'பட்டியல்'}[lang]);
function closeMenu(){
  menu.setAttribute('aria-expanded','false');
}
menu.onclick=()=>{
  menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click',event=>{
  if(!menu.contains(event.target)) closeMenu();
});
document.addEventListener('focusin',event=>{
  if(!nav.contains(event.target)) closeMenu();
});
mobile.addEventListener('change',closeMenu);
window.addEventListener('pagehide',closeMenu);

if(page==='index'){
  const copy={
    en:['CARDIOLAB / HEALTH TOOLS','Know what to ask at your next checkup.','Explore heart and diabetes risk factors, track readings and prepare a personal discussion guide.','Start heart assessment','Review diabetes factors','No account · Calculations stay in your browser · Educational use only','Health calculators','Calculate BMI and record blood pressure or cholesterol.','Personal journal','See trends in the readings you choose to save.','Research dashboard','Explore the evidence behind the models.'],
    si:['CARDIOLAB / සෞඛ්‍ය මෙවලම්','වෛද්‍ය හමුවට සූදානම් වෙමු.','හෘද රෝග හා දියවැඩියා අවදානම් සාධක ගැන දැනගන්න. ඔබේ ප්‍රශ්න ලැයිස්තුව සකස් කරගන්න.','හෘද සෞඛ්‍යය','දියවැඩියාව','ගිණුමක් අවශ්‍ය නැත · අධ්‍යාපනය සඳහා පමණි','සෞඛ්‍ය ගණක','BMI, රුධිර පීඩනය සහ කොලෙස්ටරෝල් (English)','පෞද්ගලික සටහන්','සුරැකි මිනුම් බලන්න (English)','පර්යේෂණ','ආකෘති සසඳන්න (English)'],
    ta:['CARDIOLAB / சுகாதாரக் கருவிகள்','மருத்துவரைச் சந்திக்கத் தயாராகுங்கள்.','இதய நோய் மற்றும் நீரிழிவுக்கான காரணிகளை அறிந்து கேள்விகளைத் தயாரியுங்கள்.','இதய நலம்','நீரிழிவு','கணக்கு தேவையில்லை · கல்விக்காக மட்டும்','கணிப்பான்கள்','BMI, இரத்த அழுத்தம் மற்றும் கொழுப்பு (English)','தனிப்பட்ட பதிவுகள்','சேமித்த அளவீடுகள் (English)','ஆய்வு','மாதிரிகளை ஒப்பிடுங்கள் (English)']
  }[lang];
  ['eyebrow','headline','description','start','second','highlights'].forEach((id,i)=>$('#'+id).textContent=copy[i]);
  $('#routes').innerHTML=['tools','history','research'].map((name,i)=>
    `<a href="${name}.html"><section><small>0${i+1} &#8599;</small><h2>${copy[6+i*2]}</h2><p>${copy[7+i*2]}</p></section></a>`).join('');
}
if(['tools','history'].includes(page)) $('#privacy').textContent='Only save on a private device. Entries stay unencrypted in this browser until deleted. Anyone using this browser profile can read them.';
if(page==='history') journal();
if(page==='tools'){
  const message=ok=>ok?'Saved. <a href="history.html">View journal</a>':'Unable to save. Check browser storage.';
  const height=$('#height input'),weight=$('#weight input');
  $('#units').onchange=()=>{
    const imperial=$('#units').selectedIndex===1;
    $('#height').firstChild.data=imperial?'Height (total inches)':'Height (cm)';
    $('#weight').firstChild.data=imperial?'Weight (lb)':'Weight (kg)';
    height.max=imperial?119:300;
    height.min=imperial?20:50;
    weight.max=imperial?1764:800;
    height.value=weight.value='';
  };
  $('#units').onchange();
  $('#bmi').oninput=()=>$('#answer').replaceChildren();
  $('#bmi').onsubmit=e=>{
    e.preventDefault();
    const value=bmi(+height.value,+weight.value,$('#units').selectedIndex===1);
    $('#answer').innerHTML=`<b>BMI ${value} kg/m²</b><button type="button">Save on this device</button><span></span>`;
    $('#answer button').onclick=ev=>{
      const ok=save('bmi',[value]);
      $('#answer span').innerHTML=message(ok);
      ev.target.disabled=ok;
    };
  };
  $('#date').value=$('#date').max=today();
  const first=$('#first input'),second=$('#secondValue input');
  $('#kind').onchange=()=>{
    const kind=$('#kind').value;
    $('#first').firstChild.data={bp:'Systolic',chol:'Total cholesterol (mg/dL)',weight:'Weight (kg)'}[kind];
    first.max=kind==='bp'?500:2000;
    first.step=kind==='bp'?1:0.1;
    first.value=second.value='';
    second.disabled=$('#secondValue').hidden=kind!=='bp';
  };
  $('#measurement').oninput=()=>$('#saved').replaceChildren();
  $('#measurement').onsubmit=e=>{
    e.preventDefault();
    const values=[+first.value];
    if(!second.disabled) values.push(+second.value);
    if(values[0]<=values[1]){ $('#saved').textContent='Check the order of your readings.';return; }
    const ok=save($('#kind').value,values,$('#date').value);
    $('#saved').innerHTML=message(ok);
    if(ok)first.value=second.value='';
  };
}
