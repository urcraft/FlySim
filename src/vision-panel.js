import {VISION} from './vision-core.js';
export function createVisionPanel({onChange,onTrial}) {
  const panel=document.createElement('details');panel.id='vision-panel';panel.className='card';
  panel.innerHTML=`<summary>Experimental vision <span>POST SILHOUETTES</span></summary><div class="tool-content">
    <div class="vision-layout"><div class="vision-controls">
      <label for="vision-mode">Visual input</label><select id="vision-mode"><option value="constant">Constant background · original baseline</option><option value="environment">Environment · post silhouettes</option><option value="blank">Blank visual field · control</option><option value="swapped">Swap left/right drive · control</option></select>
      <label><input id="vision-hold" type="checkbox"> Hold position for visual inspection</label>
      <label><input id="vision-avoidance" type="checkbox"> Engineered neural avoidance</label>
      <small class="card-note">Early controller: it can overreact or stall, especially with a post directly ahead. General obstacle navigation is not solved.</small>
      <button id="vision-trial">Load one-post trial</button>
    </div><div><canvas id="retina" width="48" height="12" role="img" aria-label="Drone visual field: left on the left, right on the right"></canvas><p class="card-note" id="vision-input">Constant background stimulation</p></div>
    <div class="vision-readouts"><div>Downstream left <strong id="vision-left">0.00%</strong></div><div>Downstream right <strong id="vision-right">0.00%</strong></div><div>Avoidance activation <strong id="vision-risk">0%</strong></div><div>Post clearance <strong id="vision-clearance">—</strong></div><p id="vision-status" role="status">Original scent navigation</p></div></div>
    <p class="card-note">The drone samples dark posts against a blank background. Fruit, blocks, floor, and display overlays are outside this visual assay. Each half-field drives its existing sensory population uniformly. This is coarse engineered sensing; it does not reconstruct fly vision. Clearance measures a 0.12 m test radius and does not enforce collisions.</p></div>`;
  document.querySelector('.lower-grid').append(panel);
  const $=id=>document.getElementById(id),ctx=$('retina').getContext('2d');
  $('vision-mode').onchange=e=>onChange({mode:e.target.value,...(e.target.value==='constant'?{avoidance:false}:{})});
  $('vision-hold').onchange=e=>onChange({hold:e.target.checked});
  $('vision-avoidance').onchange=e=>onChange({avoidance:e.target.checked});
  $('vision-trial').onclick=onTrial;
  function update(session) {
    $('vision-mode').value=session.vision.mode;$('vision-hold').checked=session.vision.hold;
    $('vision-avoidance').checked=session.vision.avoidance;$('vision-avoidance').disabled=session.vision.mode==='constant';
    const retina=session.retina;
    const image=ctx.createImageData(VISION.width,VISION.height);
    for(let i=0;i<VISION.width*VISION.height;i++){const c=retina?(retina.pixels[i]?30:245):166;image.data.set([c,c,c,255],i*4);}ctx.putImageData(image,0,0);
    $('vision-input').textContent=retina?`Sensory drive · L ${retina.drive.left.toFixed(3)} / R ${retina.drive.right.toFixed(3)}${session.vision.mode==='swapped'?' · hemispheres swapped':''}`:'Constant background · L 0.2925 / R 0.2925';
    for(const side of ['left','right'])$(`vision-${side}`).textContent=`${((session.activity?.visualResponse?.[side]??0)*100).toFixed(2)}%`;
    $('vision-clearance').textContent=session.clearance===null?'—':`${session.clearance.toFixed(3)} m${session.overlap?' · overlap recorded':''}`;
    $('vision-risk').textContent=`${Math.round((session.activity?.avoidance?.risk??0)*100)}%`;
    $('vision-status').textContent=session.vision.hold?'Stationary visual inspection':!session.connected?'Brain disconnected · commands zero':session.vision.avoidance?'Engineered avoidance active · no collision response':session.vision.mode==='constant'?'Original scent navigation':'Visual input active · original scent decoder';
  }
  return {update};
}
