export const names = {bp:'Blood pressure',chol:'Total cholesterol',weight:'Weight',bmi:'BMI',heart:'Heart review',diabetes:'Diabetes review',model:'Experimental score'};
const units = {bp:'mmHg',chol:'mg/dL',weight:'kg',bmi:'kg/m²',model:' / 1 · LR 1',heart:'discussion topics',diabetes:'discussion topics'};
const key = 'cardiolab.entries.v1';
export function read() {
  const rows = JSON.parse(localStorage.getItem(key) || '[]');
  return rows.filter(r => Object.hasOwn(names,r.kind) && /^\d{4}-\d\d-\d\d$/.test(r.date)
    && Array.isArray(r.values) && r.values.length === (r.kind==='bp'?2:1)
    && r.values.every(v=>Number.isFinite(v) && v>=0 && v<10000000));
}
export function today(){
  const d = new Date();
  return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
export function save(kind,values,date=today()){
  try{
    localStorage.setItem(key, JSON.stringify([...read(),{kind,values,date}]));
    return true;
  }catch{return false;}
}
export function bmi(height,weight,imperial){
  const meters = height * (imperial ? 0.0254 : 0.01);
  return +(weight * (imperial ? 0.45359237 : 1) / meters**2).toFixed(1);
}
export function journal(){
  const entries=document.querySelector('#entries');
  const trend=document.querySelector('#trend');
  const plot=document.querySelector('#plot');
  function draw(){
    let rows;
    try{ rows=read(); }catch{
      entries.textContent='Local storage unavailable. Check browser settings.';
      return;
    }
    const data=rows.filter(r=>r.kind===trend.value).sort((a,b)=>a.date.localeCompare(b.date));
    plot.innerHTML='<p>Save two or more readings to compare them here.</p>';
    if(data.length>1){
      const max=Math.max(...data.flatMap(r=>r.values));
      const lines=data[0].values.map((_,j)=>{
        const points=data.map((r,i)=>[20+560*i/(data.length-1),165-145*r.values[j]/(max||1)]);
        return `<g stroke="${j?'#dd526c':'#4286eb'}" fill="none"><polyline stroke-width="3" points="${points.join(' ')}"/>`+
          points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="currentColor"><title>${data[i].date} · ${data[i].values[j]}</title></circle>`).join('')+'</g>';
      });
      plot.innerHTML=`<p>${units[trend.value]} · Readings in date order, equally spaced. ${trend.value==='bp'?'Blue systolic, red diastolic.':''}</p>
        <svg viewBox="0 0 600 182" aria-label="Recorded readings listed below" role="img">${lines.join('')}</svg>
        <div class="line">${data[0].date} · ${data[0].values.join('/')}<span>${data.at(-1).date} · ${data.at(-1).values.join('/')}</span></div>`;
    }
    entries.innerHTML=rows.map((r,i)=>`<div class="entry">${r.date}<strong>${names[r.kind]}</strong><span>${r.values.join('/')} ${units[r.kind]}</span><button data-index="${i}">Delete</button></div>`).reverse().join('') || '<p>No saved entries yet.</p>';
    entries.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
      rows.splice(+btn.dataset.index,1);
      localStorage.setItem(key,JSON.stringify(rows));
      draw();
    });
  }
  trend.onchange=draw;
  document.querySelector('#erase').onclick=()=>{
    if(confirm('Permanently delete all CardioLab entries in this browser?')){
      localStorage.removeItem(key);
      draw();
    }
  };
  window.addEventListener('storage',draw);
  draw();
}
