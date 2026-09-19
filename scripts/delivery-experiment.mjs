import fs from 'node:fs';
import assert from 'node:assert/strict';
import {makeBrain} from '../tests/helpers.js';
import {NeuralDecoder} from '../src/brain-core.js';
import {initialObjects} from '../src/model.js';
import {Session} from '../src/session.js';
import {RIG} from '../src/delivery-core.js';

const rows=[];
for(const kind of ['apple','banana','block']){
  const objects=initialObjects();objects[0].kind=kind;
  const s=new Session(objects,23),brain=makeBrain(23),decoder=new NeuralDecoder();
  s.ready=true;s.running=true;s.delivery.start(objects[0].id,objects);
  let minimumTransportBottom=Infinity;const phases=[];
  for(let i=0;i<2400&&s.delivery.phase!=='complete'&&s.delivery.phase!=='failed';i++){
    const request=s.request(),activity=brain.advance(request.stimulus,10),decoded=decoder.update(activity);
    s.accept({...decoded,generation:request.generation});
    if(phases.at(-1)?.phase!==s.delivery.phase)phases.push({phase:s.delivery.phase,time:s.pose.time});
    if(s.delivery.held&&['approachBox','alignDropoff'].includes(s.delivery.phase))minimumTransportBottom=Math.min(minimumTransportBottom,s.delivery.cargoPosition(s.pose).y);
  }
  const row={kind,seed:23,phase:s.delivery.phase,phases,minimumTransportBottom,box:s.delivery.config.box,cargo:{x:objects[0].x,z:objects[0].z}};rows.push(row);
  assert.equal(row.phase,'complete');assert.ok(minimumTransportBottom>RIG.rim+.08);
  assert.ok(Math.hypot(row.cargo.x-row.box.x,row.cargo.z-row.box.z)<.01);
  console.log(`${kind}: complete at ${s.pose.time.toFixed(1)} s; minimum transport bottom ${minimumTransportBottom.toFixed(3)} m`);
}
fs.writeFileSync('validation/suction-mission.json',JSON.stringify({description:'Default layout, fixed seed 23, full graph cargo approach followed by conventional transport. Analytic contact fixtures; rendered mesh contact is verified separately in the browser. Not a multi-seed reliability benchmark.',rows},null,2));
