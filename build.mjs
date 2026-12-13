import { cpSync, rmSync, readFileSync } from 'node:fs';

const metrics = JSON.parse(readFileSync('results/metrics.json'));
if (metrics.kind !== 'heart') throw Error('Restore heart results before publishing this dashboard.');
rmSync('dist', { recursive: true, force: true });
cpSync('dashboard', 'dist', { recursive: true });
for (const file of ['results', 'Report.pdf', 'Report.docx']) {
  cpSync(file, 'dist/' + file, { recursive: true });
}

import {writeFileSync} from 'node:fs';
const pages = {
  index:'Home', heart:'Heart', diabetes:'Diabetes', tools:'Calculators',
  history:'Journal', research:'Research', about:'Learn'
};
const evaluation = JSON.parse(readFileSync('dashboard/evaluation.json'));
const table = (title, rows, note) => `<h2>${title}</h2><section><p>${note}</p><div class="scroll"><table>
<thead><tr><th>Group</th><th>Records</th><th>Positive</th><th>ROC-AUC</th><th>Brier</th></tr></thead>
<tbody>${Object.entries(rows).map(([name,r])=>`<tr><th>${name}</th><td>${r.n}${r.total?' / '+r.total:''}</td><td>${r.positives}</td><td>${r.auc ?? '—'}</td><td>${r.brier}</td></tr>`).join('')}</tbody></table></div></section>`;
const tables = table('Model comparison',evaluation.benchmarks,'Same 57 complete test records for each experiment. ROC-AUC measures ranking. Brier measures mean squared score error, where lower is better. Repeated inspection makes these exploratory comparisons.') +
  table('Age and sex breakdown',evaluation.groups,'Browser model only. Small groups make these results highly uncertain. They cannot establish fairness.') +
  '<h2>Calibration check</h2><section><p>Mean score compared with observed positive fraction across four groups of similar scores. The differences show why a score should not be read as personal risk.</p><table><tr><th>Model mean</th><th>Observed fraction</th></tr>'+
  evaluation.calibration.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')+'</table></section>'+
  table('External research experiment', evaluation.external, 'Only two external records had all 13 inputs. A separate seven-input model trained on Cleveland data was tested on complete shared fields in three UCI cohorts. Counts show eligible / total. Selection and population differences limit comparisons. The public 13-input model has no external validation.');
for(const [id,title] of Object.entries(pages)){
  const file = 'dist/'+id+'.html';
  const original = readFileSync(file,'utf8');
  const body = original
    .replace('<div id="evaluation"></div>', '<div id="evaluation">'+tables+'</div>');
  const assess = ['heart','diabetes'].includes(id);
  const nav = Object.entries(pages).map(([key,label])=>
    `<a href="${key}.html" ${id===key?'aria-current="page"':''}>${label}</a>`).join('');
  writeFileSync(file,`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'none'; base-uri 'none'; object-src 'none'">
<title>CardioLab | ${title} · Heart health and diabetes tools</title>
<meta name="description" content="CardioLab ${title} — explore heart and type 2 diabetes factors, prepare questions and keep an optional private journal in your browser.">
<meta property="og:title" content="CardioLab | ${title}"><meta property="og:image" content="https://heart-disease-risk-model-xi.vercel.app/preview.png">
<link rel="icon" href="icon.svg"><link rel="stylesheet" href="style.css">
${assess?'<link rel="stylesheet" href="assessment.css">':''}
<link rel="stylesheet" href="site.css">
<script type="module" src="site.mjs"></script></head>
<body data-page="${id}"><header><nav>
<a class="brand" href="index.html"><img width="35" alt="" src="icon.svg">CardioLab</a>
${assess||id==='index'?'<select id="language" aria-label="Language"><option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option></select>':''}
<button id="theme" aria-label="Dark mode" title="Dark mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/></svg></button>
<button id="menu" aria-label="Menu" aria-controls="navigation" aria-expanded="false">
<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
<path d="M3 5h18M3 12h18M3 19h18"/><path d="M5 5l14 14M19 5L5 19"/>
</svg></button>
<div id="navigation" class="links">${nav}</div>
</nav></header>
${body}
<footer class="end">CardioLab · Educational tools only. These tools cannot diagnose or rule out illness. <a href="about.html">Methods and privacy</a></footer>
</body></html>`);
}
cpSync('assets/home.png','dist/preview.png');
