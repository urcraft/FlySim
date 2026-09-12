import {classify,PROTOCOL} from './odor-core.js';
const $=id=>document.getElementById(id);
export function createOdorPanel({onMode,onActivity}){
  const strip=document.createElement('div');strip.className='mode-strip';strip.innerHTML='<div role="group" aria-label="Experiment mode"><button id="flight-mode" aria-pressed="true">01 · Scent navigation</button><button id="odor-mode" aria-pressed="false">02 · Odor discrimination</button></div><span>ONE CONNECTOME, TWO EXPERIMENTS</span>';
  document.querySelector('.intro').after(strip);
  const panel=document.createElement('section');panel.id='odor-panel';panel.hidden=true;panel.innerHTML=`
    <div class="odor-intro"><div><p class="eyebrow">EXPERIMENT 002 / IDENTITY WITHOUT STEERING</p><h2>Two smells. Different signals?</h2><p>Present a pulse to both antennae. Read the response downstream.</p></div><span class="hover-badge">DRONE IN HOVER HOLD</span></div>
    <div class="odor-toolbar"><div class="odor-buttons"><button data-odor="A"><b>A</b> Ethyl acetate</button><button data-odor="B"><b>B</b> Ethyl butyrate</button><button data-odor="mix"><b>A+B</b> Mixture</button><button data-odor="air">Clean air</button></div><div class="odor-sliders"><label>Concentration <input id="odor-concentration" type="range" min="0" max="2" step="0.1" value="1"><output id="odor-concentration-value">1.0×</output></label><label>Mixture · A share <input id="odor-ratio" type="range" min="0" max="1" step="0.05" value="0.5"><output id="odor-ratio-value">50%</output></label></div></div>
    <div class="odor-actions"><button id="odor-benchmark" class="primary" disabled>Run 148-trial benchmark</button><button id="odor-cancel" disabled>Stop</button><button id="odor-export" disabled>Export results</button><span id="odor-status" role="status">Loading experiment data…</span></div>
    <progress id="odor-progress" max="148" value="0"></progress>
    <div class="odor-meta"><span id="odor-coverage">Checking input coverage…</span><span>40 baseline + 100 pulse + 60 washout ticks</span><span>Classifier receives no sensory neurons</span></div>
    <details class="odor-method"><summary>Protocol & limits</summary><p>DoOR consensus response profiles use the same complete-case panel for both odors. Unknown channels are excluded, not inferred. Concentration scales the response relative to measured normalized spontaneous activity; it is not a physical dilution or calibrated firing rate. Mixtures are linearly combined model inputs. Clean air retains baseline activity.</p><p>The external nearest-centroid classifier uses normalized pulse and washout responses from 685 ALPNs. It trains on six seeds at 1×, and tests on six different seeds at 0.5×, 1× and 1.5×. Each wiring condition gets its own training. Exact ties choose A. Air and mixtures are unscored probes. The brain itself does not learn.</p><p>The shuffled control preserves signed source outdegree and target weighted indegree by permuting target/weight pairs; it permits parallel edges and self-loops. One shuffled seed is tested. Successful discrimination need not depend on the specific fly wiring. <a href="https://www.nature.com/articles/srep21841" target="_blank" rel="noreferrer">DoOR source</a> · <a href="odor/profiles.json" target="_blank">Profiles & provenance</a></p></details>
    <div id="odor-scores" class="odor-scores"><p>Run the benchmark to fit the measurement classifier and compare intact, synapse-disabled, and shuffled wiring.</p></div>
    <div class="odor-plots"><div><div class="card-title"><h3>Downstream response</h3><span id="odor-current">NO TRIAL YET</span></div><div id="odor-response" aria-label="Projection neuron response chart"><p class="card-note">The strongest responding projection-neuron groups appear after a pulse.</p></div></div><div><div class="card-title"><h3>Trial history</h3><span id="odor-history-count">0 TRIALS</span></div><div class="odor-history-wrap"><table><thead><tr><th>Input</th><th>Strength</th><th>Condition</th><th>Readout</th></tr></thead><tbody id="odor-history"></tbody></table></div></div></div>`;
  strip.after(panel);
  let active=false,ready=false,busy=false,profiles,worker,requestId=0,summary=null,history=[],lastExport=null,manualSeed=401;
  const url=f=>new URL(f,location.href).href;
  function controls(){for(const b of document.querySelectorAll('[data-odor],#odor-benchmark'))b.disabled=!ready||busy;$('odor-cancel').disabled=!busy;$('odor-export').disabled=!lastExport;}
  function stop(reason='Stopped. Completed trials remain in the export.'){if(!busy)return;requestId++;worker?.postMessage({type:'cancel'});busy=false;$('odor-status').textContent=reason;controls();}
  async function initialize(){
    try{profiles=await(await fetch(url('odor/profiles.json'))).json();$('odor-coverage').textContent=`${profiles.channels.length} measured input channels · ${profiles.features.length} downstream neurons`;
      worker=new Worker(new URL('./odor-worker.js',import.meta.url),{type:'module'});worker.onerror=e=>error(e.message);
      worker.onmessage=({data:m})=>{
        if(m.type==='ready'){ready=true;$('odor-status').textContent='Ready. Choose a pulse or run the benchmark.';controls();return;}
        if(m.requestId!==requestId)return;
        if(m.type==='error'){error(m.message);return;}
        if(m.type==='frame'){if(active)onActivity(m.fireState);$('odor-status').textContent=`${m.config.variant} · ${m.config.odor} · ${m.phase} ${m.tick}/200 ticks · trial ${m.index+1}/${m.total}`;$('odor-progress').max=m.total;$('odor-progress').value=m.index+m.tick/200;}
        if(m.type==='trial'){history.push(m.result);lastExport={version:1,complete:false,protocol:PROTOCOL,profileProvenance:{doorRevision:profiles.doorRevision,annotationRevision:profiles.annotationRevision},trials:history};renderTrial(m.result);}
        if(m.type==='complete'){busy=false;if(m.summary){summary=m.summary;renderScores();}lastExport={version:1,complete:true,protocol:PROTOCOL,profileProvenance:{doorRevision:profiles.doorRevision,annotationRevision:profiles.annotationRevision,hashes:profiles.hashes},summary,trials:history};$('odor-status').textContent=m.summary?'Benchmark complete. Compare all three controls below.':'Pulse complete. Drone remains in hover hold.';renderHistory();controls();}
      };
      worker.postMessage({type:'init',graphUrl:url('brain/connectome.bin.gz'),metaUrl:url('brain/channels.json'),profileUrl:url('odor/profiles.json')});
    }catch(e){error(e.message);}
  }
  function error(message){busy=false;ready=false;$('odor-status').textContent=`Experiment error: ${message}. Reload to retry.`;controls();}
  function selectMode(next){if(next===active)return;stop('Stopped on mode change.');active=next;panel.hidden=!active;document.body.dataset.mode=active?'odor':'flight';$('flight-mode').setAttribute('aria-pressed',String(!active));$('odor-mode').setAttribute('aria-pressed',String(active));onMode(active);if(active&&!worker&&!profiles)initialize();}
  $('flight-mode').onclick=()=>selectMode(false);$('odor-mode').onclick=()=>selectMode(true);
  for(const b of document.querySelectorAll('[data-odor]'))b.onclick=()=>{if(!ready||busy)return;busy=true;controls();worker.postMessage({type:'trial',requestId:++requestId,config:{odor:b.dataset.odor,concentration:Number($('odor-concentration').value),ratio:Number($('odor-ratio').value),seed:manualSeed++}});};
  $('odor-benchmark').onclick=()=>{busy=true;history=[];summary=null;lastExport=null;$('odor-history').replaceChildren();$('odor-scores').textContent='Running predefined training and held-out trials…';controls();worker.postMessage({type:'benchmark',requestId:++requestId});};
  $('odor-cancel').onclick=()=>stop();$('odor-concentration').oninput=e=>$('odor-concentration-value').textContent=`${Number(e.target.value).toFixed(1)}×`;$('odor-ratio').oninput=e=>$('odor-ratio-value').textContent=`${Math.round(Number(e.target.value)*100)}%`;
  $('odor-export').onclick=()=>{if(!lastExport)return;const blob=URL.createObjectURL(new Blob([JSON.stringify(lastExport,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=blob;a.download='odor-discrimination.json';a.click();setTimeout(()=>URL.revokeObjectURL(blob),1000);};
  function renderScores(){
    const html=['<table><thead><tr><th>Held-out accuracy</th><th>0.5×</th><th>1×</th><th>1.5×</th></tr></thead><tbody>'];
    for(const variant of ['intact','cut','shuffled'])html.push(`<tr><th>${variant==='cut'?'Synapses disabled':variant==='intact'?'Intact graph':'Shuffled wiring'}</th>${summary.scores.filter(s=>s.variant===variant).map(s=>`<td>${Math.round(s.accuracy*100)}% <small>${s.correct}/${s.total}${s.ties?' · all ties':''}</small></td>`).join('')}</tr>`);
    html.push('</tbody></table><p class="card-note">50% is chance for balanced A/B trials. Strong shuffled performance means this task does not establish a special advantage of fly wiring. Six test seeds; one shuffled graph. The classifier is a measuring instrument, not the fly’s behavior.</p>');$('odor-scores').innerHTML=html.join('');
  }
  function renderHistory(){const tbody=$('odor-history');tbody.replaceChildren();for(const r of history.slice(-20).reverse()){
    const prediction=summary&&['A','B'].includes(r.odor)?classify(summary.models[r.variant],r.features):r.classification;
    const text=r.split==='train'?'Training reference':!['A','B'].includes(r.odor)?'Unscored probe':prediction?(prediction.tie?'Tie / no distinction':`${prediction.predicted}${prediction.predicted===r.odor?' ✓':' ✕'}`):'Not fitted';
    const tr=document.createElement('tr');for(const value of [r.odor==='mix'?`A+B (${Math.round(r.ratio*100)}% A)`:r.odor,r.concentration.toFixed(1)+'×',r.variant,text]){const td=document.createElement('td');td.textContent=value;tr.append(td);}tbody.append(tr);
  }$('odor-history-count').textContent=`${history.length} TRIALS · LAST 20 SHOWN`;}
  function renderTrial(r){
    $('odor-current').textContent=`${r.odor} · ${r.variant} · SEED ${r.seed}`;
    const groups=Object.entries(profiles.featureGroups).map(([name,indices])=>({name,value:indices.reduce((s,i)=>s+r.features[i],0)/indices.length})).sort((a,b)=>b.value-a.value).slice(0,10),max=Math.max(.001,...groups.map(g=>g.value));
    const host=$('odor-response');host.replaceChildren();for(const g of groups){const row=document.createElement('div');row.className='odor-bar';const label=document.createElement('span');label.textContent=g.name;const bar=document.createElement('div');const fill=document.createElement('i');fill.style.width=`${g.value/max*100}%`;bar.append(fill);const value=document.createElement('output');value.textContent=`${(g.value*100).toFixed(2)}%`;row.append(label,bar,value);host.append(row);}renderHistory();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Stopped when the tab became hidden. Completed trials are retained.');});
  controls();
  return {state:()=>({active,ready,busy,trialCount:history.length,summary:summary?{scores:summary.scores,trialCount:summary.trialCount}:null,requestId}),stop};
}
