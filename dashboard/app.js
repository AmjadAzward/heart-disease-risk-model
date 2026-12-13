const $ = selector => document.querySelector(selector);
const pct = n => +(n * 100).toFixed(1) + '%';
const score = n => n.toFixed(3);

function render(m) {
  $('#summary').textContent = m.model + '  ·  ' + m.n_train + ' training records  ·  ' + m.n_test + ' test records';
  const thresholds = [m.at_tuned_threshold, m['at_0.5']];
  function update(t) {
    [...$('#switch').children].forEach((button,i) =>
      button.setAttribute('aria-pressed', thresholds[i] === t));
    const cards = [
      ['ROC-AUC', score(m.test_auc), '95% CI ' + m.test_auc_ci95.map(score).join(' – '), '#6555cc','M3 18Q4 5 20 4M3 3V21H21'],
      ['Accuracy', pct(t.accuracy), (t.tp+t.tn)+' of '+m.n_test+' correct', '#176bc9','M3 12l6 6L21 6'],
      ['Recall', pct(t.recall), t.tp+' of '+(t.tp+t.fn)+' positives found', '#008571','M2 12h5l3-8 4 16 3-8h5'],
      ['Precision', pct(t.precision), t.tp+' of '+(t.tp+t.fp)+' flags correct', '#ce5066','M12 2a10 10 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0']
    ];
    $('#cards').innerHTML = cards.map(([name,value,detail,color,path]) =>
      `<section style="--accent:${color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${name}<b>${value}</b>${detail}</section>`).join('');
    const groups = [['True positives',t.tp,'#119b89'],['True negatives',t.tn,'#476ee3'],
      ['False positives',t.fp,'#ffac47'],['False negatives',t.fn,'#e34561']];
    let start = 0;
    const slices = groups.map(([,n,color]) => color+' 0 '+(start+=n)/m.n_test*100+'%');
    $('#outcomes').innerHTML = `<div class="ring" style="background:conic-gradient(${slices})"><div><b>${m.n_test}</b>Records</div></div><div>` +
      groups.map(([name,n,color]) => `<div class="key"><i style="background:${color}"></i>${name}<strong>${n}</strong></div>`).join('')+'</div>';
    $('#note').textContent = 'At '+t.threshold.toFixed(2)+', the model missed '+t.fn+' positive cases and raised '+t.fp+' false alarms.';
  }
  thresholds.forEach((t,i) => {
    const button = document.createElement('button');
    button.textContent = (i ? 'Default ' : 'Tuned ') + t.threshold.toFixed(2);
    button.onclick = () => update(t);
    $('#switch').append(button);
  });
  update(thresholds[0]);
  function compare() {
    const key = $('#metric').value;
    $('#bars').innerHTML = Object.entries(m.cv).sort((a,b)=>b[1][key][0]-a[1][key][0])
      .map(([name,metrics]) => {
        const value = metrics[key][0];
        return `<div class="line">${name.split(' (')[0]}<strong>${score(value)}</strong></div>
          <div class="track"><div style="width:${pct(value)};background:${name===m.model?'#476ee3':'#abbeef'}"></div></div>`;
      }).join('');
  }
  $('#metric').onchange = compare;
  compare();
}

fetch('results/metrics.json').then(r=>r.json()).then(render).catch(()=>{
  $('#error').textContent = 'Unable to load results. Reload the page or open the run report below.';
});

const charts = {roc_curve:'ROC curve',pr_curve:'Precision–recall',calibration:'Calibration',
  feature_importance:'Feature importance',confusion_matrix:'Confusion matrix',
  threshold_selection:'Threshold selection',model_comparison:'Model comparison'};
for (const [file,title] of Object.entries(charts)) {
  const button = document.createElement('button');
  button.innerHTML = `<img alt="" loading="lazy" src="results/${file}.png">${title} &#8599;`;
  button.onclick = () => {
    $('dialog img').src = button.firstChild.src;
    $('dialog img').alt = title;
    $('dialog').showModal();
  };
  $('#gallery').append(button);
}
