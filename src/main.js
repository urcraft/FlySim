import './style.css';
import {createArena} from './arena.js';
import {createBrainView} from './brain-view.js';
import {initialObjects,validateScene,clamp} from './model.js';
import {Session} from './session.js';
import {createOdorPanel} from './odor-panel.js';
import {createVisionPanel} from './vision-panel.js';
import {defaultVision} from './vision-core.js';
let visionPanel;

const $=id=>document.getElementById(id),session=new Session(initialObjects());
let selected=session.objects[0].id,brainView,workerReady=false,anatomyReady=false,failed=false;
let pauseRequested=false,nextStep=0,previous={...session.pose},lastCommit=performance.now(),objectSerial=2;
let odorMode=false;
const worker=new Worker(new URL('./brain-worker.js',import.meta.url),{type:'module'});
const arena=createArena($('arena'),{onSelect:id=>{selected=id;refreshObjects();},onMove:(id,x,z)=>{if(session.delivery.active)return;const o=session.objects.find(o=>o.id===id);if(o){o.x=x;o.z=z;session.record('move-object');refreshObjects();}}});
const progress=new Map();
function showProgress(p){progress.set(p.label,p);const bytes=[...progress.values()].reduce((s,v)=>s+v.loaded,0);$('load-text').textContent=`Loading neural model · ${(bytes/1e6).toFixed(1)} MB`; $('load-progress').value=Math.min(95,bytes/17e6*95);}
function fail(error){failed=true;session.running=false;session.ready=false;$('loading').hidden=false;$('loading').classList.add('error');$('load-text').textContent=`Unable to start: ${error.message||error}. Reload to retry.`;$('run-status').textContent='MODEL ERROR';$('pause').disabled=true;$('reset').disabled=true;}
function checkReady(){if(workerReady&&anatomyReady&&!failed){session.ready=true;$('loading').hidden=true;session.record('start');session.running=!document.hidden&&!odorMode;updateRunUI();updateDeliveryUI();}}
worker.onerror=e=>fail(new Error(e.message));
worker.onmessage=({data:m})=>{
  if(m.type==='progress')showProgress(m);
  else if(m.type==='ready'){if(m.neurons!==139255||m.edges!==2698236)return fail(new Error('Unexpected graph counts'));workerReady=true;worker.postMessage({type:'reset',seed:session.seed,generation:session.generation});checkReady();}
  else if(m.type==='error')fail(new Error(m.message));
  else if(m.type==='activity'){
    previous={...session.pose};const deliveryPhase=session.delivery.phase;
    if(session.accept(m)){lastCommit=performance.now();brainView?.update(m.fireState);arena.addTrail(session.pose);if(deliveryPhase!==session.delivery.phase){arena.updateObjects(session.objects,selected,session.delivery.snapshot(session.objects));updateDeliveryUI();updateRunUI();if(session.delivery.phase==='complete')refreshObjects();}updateTelemetry();}
    if(pauseRequested&&!session.pending){pauseRequested=false;session.running=false;updateRunUI();}
  }
};
worker.postMessage({type:'init',graphUrl:new URL('brain/connectome.bin.gz',location.href).href,metaUrl:new URL('brain/channels.json',location.href).href,seed:session.seed,generation:session.generation});
createBrainView($('brain'),{onProgress:showProgress}).then(view=>{brainView=view;anatomyReady=true;checkReady();}).catch(fail);

function updateRunUI(){$('pause').textContent=session.running?'Pause':'Resume';$('pause').disabled=!session.ready||odorMode;$('reset').disabled=!session.ready||odorMode;$('connected').disabled=odorMode;$('run-status').textContent=(odorMode||session.vision.hold)?'HOVER HOLD':pauseRequested?'PAUSING':!session.running?'PAUSED':session.delivery.assisted?'ASSISTED CONTROL':session.delivery.neural?'BRAIN NAVIGATING':'RUNNING';}
function pause(){if(!session.running)return;if(session.pending){pauseRequested=true;}else{session.running=false;}session.record('pause');updateRunUI();}
function reset(){const seed=Number($('seed').value);if(!Number.isInteger(seed)||seed<0||seed>4294967295){$('notice').textContent='Seed must be an integer between 0 and 4294967295.';return false;}session.seed=seed;session.reset();pauseRequested=false;previous={...session.pose};lastCommit=performance.now();nextStep=0;arena.clearTrail();arena.updateObjects(session.objects,selected,session.delivery.snapshot(session.objects));brainView?.update(new Uint8Array(139255));if(workerReady)worker.postMessage({type:'reset',seed:session.seed,generation:session.generation});updateRunUI();updateDeliveryUI();updateTelemetry();return true;}
function refreshObjects(){
  if(!session.objects.some(o=>o.id===selected))selected=session.objects[0]?.id??null;
  const list=$('object-list');list.replaceChildren();
  for(const o of session.objects){const b=document.createElement('button');b.className=`object-item ${o.id===selected?'selected':''} ${!o.enabled||!o.intensity?'muted':''}`;b.dataset.id=o.id;b.append(document.createElement('i'),document.createTextNode(o.name));b.onclick=()=>{selected=o.id;refreshObjects();};list.append(b);}
  $('object-count').textContent=`${session.objects.length} OBJECTS`;
  const o=session.objects.find(o=>o.id===selected);$('object-editor').hidden=!o;
  if(o){$('selected-name').textContent=o.name;$('source-enabled').checked=o.enabled;$('intensity').value=o.intensity;$('range').value=o.range;$('intensity-value').textContent=o.intensity.toFixed(2);$('range-value').textContent=`${o.range.toFixed(2)} m`;$('object-x').value=o.x.toFixed(2);$('object-z').value=o.z.toFixed(2);}
  arena.updateObjects(session.objects,selected,session.delivery.snapshot(session.objects));if(!session.pending)session.sense();updateDeliveryUI();updateTelemetry();
}
function edit(change){const o=session.objects.find(o=>o.id===selected);if(!o)return;Object.assign(o,change);session.record('edit-object');refreshObjects();}
function updateTelemetry(){
  visionPanel?.update(session);
  document.querySelector('.altitude-label strong').innerHTML=`${session.pose.y.toFixed(2)} <small>m</small>`;
  const p=session.pose,a=session.activity,f=a?.filtered||{left:0,right:0,scentLeft:0,scentRight:0};
  const mins=Math.floor(p.time/60),secs=(p.time%60).toFixed(1).padStart(4,'0');$('timer').textContent=`${String(mins).padStart(2,'0')}:${secs}`;
  for(const side of ['left','right']){const value=session.stimulus[`olfactory_${side}`];$(`sense-${side}`).value=value;$(`sense-${side}-value`).textContent=value.toFixed(3);}
  $('alpn-left').textContent=`${(f.scentLeft*100).toFixed(2)}%`;$('alpn-right').textContent=`${(f.scentRight*100).toFixed(2)}%`;$('descending').textContent=`${((f.left+f.right)*50).toFixed(2)}%`;
  $('speed').textContent=Math.hypot(p.vx,p.vz).toFixed(3);$('turn').textContent=p.turn.toFixed(3);$('speed-command').textContent=`Command ${session.command.forward.toFixed(3)}`;$('turn-command').textContent=`Command ${session.command.turn.toFixed(3)}`;
  const active=session.objects.filter(o=>o.enabled&&o.intensity>0),distances=active.map(o=>({id:o.id,name:o.name,distance:Math.hypot(o.x-p.x,o.z-p.z)}));
  $('distance').textContent=distances.length?`${Math.min(...distances.map(d=>d.distance)).toFixed(2)} m`:'No active sources';$('distance').title=distances.map(d=>`${d.name}: ${d.distance.toFixed(2)} m`).join('\n');
  $('active').textContent=brainView?brainView.state().active.toLocaleString():'—';
}
const deliveryStage=phase=>phase==='approachCargo'?'cargo':['alignPickup','lowerPickup','grip','lift'].includes(phase)?'pickup':phase==='approachBox'?'box':['alignDropoff','lowerDropoff','release','retract','complete'].includes(phase)?'placement':null;
function updateDeliveryUI(){
  const d=session.delivery.snapshot(session.objects),cargo=session.objects.find(o=>o.id===selected);
  $('delivery-cargo').textContent=cargo?.kind==='post'?'Select cargo':cargo?.name??'No cargo';$('delivery-status').textContent=d.label;
  $('delivery-note').textContent=d.failure?`The neural ${d.failure} approach did not enter the assistance zone within 120 simulation seconds.`:d.phase==='complete'?'Cargo was released inside the box. Select cargo to start another mission.':d.assisted?'Programmed assistance has flight authority for precise handling.':d.neural?'The fixed fly-brain model has flight authority and follows the active artificial scent cue.':'Select a banana, apple, or block. The active mission cue temporarily replaces other scent input.';
  const activeStage=deliveryStage(d.phase);for(const el of document.querySelectorAll('[data-delivery-stage]')){const stages=['cargo','pickup','box','placement'],i=stages.indexOf(el.dataset.deliveryStage),a=stages.indexOf(activeStage);el.classList.toggle('active',i===a);el.classList.toggle('done',(a>=0&&i<a)||d.phase==='complete');}
  const locked=d.active;$('delivery-start').disabled=!session.ready||odorMode||session.vision.hold||locked||!cargo||cargo.kind==='post';$('delivery-cancel').disabled=!locked;$('delivery-x').disabled=locked;$('delivery-z').disabled=locked;
  for(const el of document.querySelectorAll('[data-add],#object-x,#object-z,#delete-object'))el.disabled=locked;
}
function downloadJson(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function sceneData(){return {version:1,seed:Number($('seed').value),objects:structuredClone(session.objects),vision:{...session.vision},delivery:{box:{...session.delivery.config.box}},environment:arena.state().environment.selection};}
function loadScene(value){const scene=validateScene(value);if(scene.environment!==undefined)selectEnvironment(scene.environment);session.objects=scene.objects;session.vision=scene.vision??defaultVision();session.delivery.configure(scene.delivery);$('delivery-x').value=session.delivery.config.box.x;$('delivery-z').value=session.delivery.config.box.z;$('seed').value=scene.seed;selected=scene.objects[0]?.id??null;reset();refreshObjects();$('notice').textContent='Scene loaded. Drone and neural state reset.';}
$('pause').onclick=()=>{if(session.running)pause();else{session.running=true;nextStep=0;session.record('resume');updateRunUI();}};
$('reset').onclick=reset;
$('delivery-start').onclick=()=>{try{if(session.vision.hold)throw Error('Turn off stationary visual hold before starting a delivery.');session.delivery.configure({box:{x:Number($('delivery-x').value),z:Number($('delivery-z').value)}});session.delivery.start(selected,session.objects,arena.contactFor(selected));session.record('delivery-start');refreshObjects();updateRunUI();$('notice').textContent='Delivery started. The selected cargo is the only active navigation cue.';}catch(error){$('notice').textContent=error.message;}};
$('delivery-cancel').onclick=()=>{session.delivery.cancel();session.record('delivery-cancel');session.command={forward:0,turn:0};refreshObjects();updateRunUI();$('notice').textContent='Delivery cancelled. Scene scent settings are active again.';};
for(const axis of ['x','z'])$(`delivery-${axis}`).onchange=e=>{const v=Number(e.target.value);if(!Number.isFinite(v)||v<-2.65||v>2.65){e.target.value=session.delivery.config.box[axis];$('notice').textContent='Delivery box coordinates must stay between −2.65 and 2.65 m.';return;}session.delivery.config.box[axis]=v;arena.updateObjects(session.objects,selected,session.delivery.snapshot(session.objects));};
$('connected').onchange=e=>{session.connected=e.target.checked;if(!session.connected)session.command={forward:0,turn:0};session.record('connection');updateTelemetry();};
$('cut').onchange=e=>{session.cut=e.target.checked;reset();session.record('synaptic-transmission');};
$('heat').onclick=()=>{$('heat').setAttribute('aria-pressed',String(arena.toggleHeat()));};
const pilotButton=document.createElement('button');pilotButton.id='pilot-camera';pilotButton.className='glass';pilotButton.textContent='Pilot camera';pilotButton.setAttribute('aria-pressed','false');$('camera').after(pilotButton);
const pilotCaption=document.createElement('div');pilotCaption.className='pilot-caption';pilotCaption.hidden=true;$('arena').append(pilotCaption);
const cupButton=document.createElement('button');cupButton.id='cup-camera';cupButton.textContent='Inspect suction cup';cupButton.setAttribute('aria-pressed','false');document.querySelector('.delivery-controls').append(cupButton);cupButton.onclick=()=>{cupButton.setAttribute('aria-pressed',String(arena.toggleCup()));pilotButton.setAttribute('aria-pressed','false');pilotCaption.hidden=true;$('camera').textContent='Follow camera';};
pilotButton.onclick=()=>{cupButton.setAttribute('aria-pressed','false');const active=arena.togglePilot();pilotButton.setAttribute('aria-pressed',String(active));pilotCaption.hidden=!active;$('camera').textContent='Follow camera';syncEnvironmentUI();};
$('camera').onclick=()=>{cupButton.setAttribute('aria-pressed','false');$('camera').textContent=arena.toggleCamera()?'Orbit camera':'Follow camera';pilotButton.setAttribute('aria-pressed','false');pilotCaption.hidden=true;syncEnvironmentUI();};
function syncEnvironmentUI(){
  const e=arena.state().environment,interior=e.selection==='herning';
  $('environment').value=e.selection;$('building-ceiling').disabled=!interior||e.status!=='ready';$('building-ceiling').checked=e.ceiling;
  $('environment-label').textContent=e.visible?'AU HERNING':'OPEN ARENA';
  $('environment-status').textContent=e.status==='loading'?'Loading interior…':e.status==='error'?'Interior unavailable. Open arena remains available; reload to retry.':interior?'Local procedural building':'';
}
async function selectEnvironment(value){
  const pending=arena.setEnvironment(value);cupButton.setAttribute('aria-pressed','false');pilotButton.setAttribute('aria-pressed','false');pilotCaption.hidden=true;$('camera').textContent='Follow camera';syncEnvironmentUI();await pending;syncEnvironmentUI();
}
$('environment').onchange=e=>{selectEnvironment(e.target.value);session.record('environment-view');};
$('building-ceiling').onchange=e=>arena.setCeiling(e.target.checked);
selectEnvironment('herning');
$('slice').oninput=e=>brainView?.slice(Number(e.target.value));$('brain-reset').onclick=()=>brainView?.resetView();
for(const b of document.querySelectorAll('[data-add]'))b.onclick=()=>{if(session.objects.length>=50){$('notice').textContent='This scene supports up to 50 objects.';return;}const kind=b.dataset.add,id=`${kind}-${crypto.randomUUID()}`;const count=++objectSerial;const angle=count*2.4;session.objects.push({id,kind,name:`${kind[0].toUpperCase()+kind.slice(1)} ${String(count).padStart(2,'0')}`,x:Math.cos(angle),z:Math.sin(angle),intensity:['block','post'].includes(kind)?0:1,range:1.25,enabled:!['block','post'].includes(kind)});selected=id;session.record('add-object');refreshObjects();};
$('source-enabled').onchange=e=>edit({enabled:e.target.checked});$('intensity').oninput=e=>edit({intensity:Number(e.target.value)});$('range').oninput=e=>edit({range:Number(e.target.value)});
for(const axis of ['x','z'])$(`object-${axis}`).onchange=e=>{const v=Number(e.target.value);if(Number.isFinite(v))edit({[axis]:clamp(v,-3,3)});};
$('delete-object').onclick=()=>{session.objects=session.objects.filter(o=>o.id!==selected);session.record('delete-object');refreshObjects();};
$('save').onclick=()=>{try{downloadJson('fly-flight-scene.json',validateScene(sceneData()));}catch(e){$('notice').textContent=e.message;}};
$('load').onclick=()=>$('scene-file').click();$('scene-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>100000)throw Error('Scene file is too large.');loadScene(JSON.parse(await file.text()));}catch(error){$('notice').textContent=`Could not load scene: ${error.message}`;}e.target.value='';};
$('export').onclick=()=>downloadJson('fly-flight-telemetry.json',{version:1,modelRevision:'abbd56a178678c63b6380ad61985392e83fd4182',simulationStep:.1,seed:session.seed,scene:sceneData(),events:session.events,samples:session.samples,retention:'Most recent 36,000 samples; events retained for current reset session.'});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();$('notice').textContent='Paused when the tab became hidden. Press Resume to continue.';}});
visionPanel=createVisionPanel({onChange:change=>{const previous={...session.vision};Object.assign(session.vision,change);if(reset())session.record('vision-settings');else{session.vision=previous;visionPanel.update(session);}},onTrial:()=>loadScene({version:1,seed:23,vision:{mode:'environment',avoidance:false,hold:true},objects:[{id:'trial-source',kind:'banana',name:'Trial scent',x:2.5,z:0,intensity:1,range:4,enabled:true},{id:'trial-post',kind:'post',name:'Visual post',x:1,z:0,intensity:0,range:1.25,enabled:false}]})});
refreshObjects();
const odorPanel=new URLSearchParams(location.search).get('experiment')==='odor'?createOdorPanel({onMode:active=>{odorMode=active;session.running=false;reset();if(active)arena.updateObjects([],null);else refreshObjects();updateRunUI();},onActivity:spikes=>{brainView?.update(spikes);$('active').textContent=brainView?.state().active.toLocaleString()??'—';}}):null;
function animate(now){
  requestAnimationFrame(animate);
  if(!pauseRequested && now>=nextStep){const request=session.request();if(request){worker.postMessage(request);nextStep=now+100;}}
  const alpha=session.running?clamp((now-lastCommit)/100,0,1):1;
  const p={...session.pose};for(const key of ['x','y','z','yaw','vx','vz','turn','time'])p[key]=previous[key]+(session.pose[key]-previous[key])*alpha;
  arena.render(p,p.time,{command:session.activity?.command,connected:session.connected,hold:session.vision.hold||session.delivery.assisted,odor:odorMode,stimulus:session.stimulus},session.delivery.snapshot(session.objects));brainView?.render();
  if(!pilotCaption.hidden)pilotCaption.textContent=`Illustrative pilot · left: speed / right: steering · ${session.delivery.assisted?'assisted control':odorMode||session.vision.hold?'hover hold':session.connected?'controls engaged':'clutch disengaged'}`;
}
requestAnimationFrame(animate);
// Read-only browser diagnostics; controls remain ordinary UI events.
window.flyFlight={state:()=>({ready:session.ready,running:session.running,pending:session.pending,generation:session.generation,pose:{...session.pose},command:{...session.command},connected:session.connected,cut:session.cut,seed:session.seed,objects:structuredClone(session.objects),samples:session.samples.length,brain:brainView?.state(),arena:arena.state(),stimulus:{...session.stimulus},vision:{...session.vision},delivery:session.delivery.snapshot(session.objects),visualResponse:session.activity?.visualResponse,avoidance:session.activity?.avoidance,retina:session.retina?{left:session.retina.left,right:session.retina.right,drive:session.retina.drive}:null,clearance:session.clearance,overlap:session.overlap,odor:odorPanel?.state()??null})};
