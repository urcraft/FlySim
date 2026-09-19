import test from 'node:test';
import assert from 'node:assert/strict';
import {DeliveryMission,approachCommand,RIG,supportHeight,cargoBottom} from '../src/delivery-core.js';
import {initialObjects,initialPose,advanceFlight} from '../src/model.js';
test('cargo cue respects live scent settings; transport is explicitly assisted',()=>{
  const objects=initialObjects(),m=new DeliveryMission();m.start(objects[0].id,objects);
  objects[0].intensity=2;objects[0].range=4;
  assert.equal(m.cue(objects).intensity,2);assert.equal(m.cue(objects).range,4);
  assert.equal(m.sensoryObjects(objects).length,1);
  m.phase='approachBox';assert.equal(m.neural,false);assert.equal(m.assisted,true);
  assert.notDeepEqual(m.command(initialPose(),objects,{forward:0,turn:0}),{forward:0,turn:0});
});
for(const kind of ['apple','banana','block'])for(const box of [{x:2.65,z:-2.65},{x:-2.65,z:2.65}])test(`${kind} clears rim and completes far transport to ${box.x}`,()=>{
  const objects=[{...initialObjects()[0],kind,x:0,z:0}],m=new DeliveryMission({box});m.start(objects[0].id,objects);
  let pose=initialPose(),contact=false,carried=false,completed=false;
  for(let i=0;i<5000;i++){
    const before=pose,phase=m.phase;pose=advanceFlight(pose,m.command(pose,objects,{forward:0,turn:0}));m.altitude(before,pose,.1);m.advance(before,pose,objects);
    if(m.phase==='grip'){const p=m.cupContact(pose);assert.ok(Math.abs(p.y-m.contact.point.y)<1e-8);contact=true;}
    if(m.held&&['approachBox','alignDropoff'].includes(m.phase)){assert.ok(m.cargoPosition(pose).y>RIG.rim+.08,'bottom clears highest glass rim');assert.ok(m.cableLength<=RIG.travelCable);carried=true;}
    if(phase==='release'&&m.phase==='retract')assert.ok(Math.abs(m.cargoPosition(pose).y+cargoBottom(kind)-RIG.base)<1e-8);
    if(m.phase==='complete'){completed=true;break;}
  }
  assert.ok(contact&&carried&&completed,`ended in ${m.phase}`);
  assert.ok(Math.hypot(objects[0].x-box.x,objects[0].z-box.z)<.01);
  assert.equal(supportHeight(objects[0],box)+cargoBottom(kind),RIG.base);assert.equal(m.held,false);
  assert.deepEqual(m.command(pose,objects,{forward:.2,turn:.7}),{forward:0,turn:0});
});
test('neural pickup can time out, reset restores ordinary navigation',()=>{
  const objects=initialObjects(),m=new DeliveryMission();m.start(objects[0].id,objects);
  m.advance(initialPose(),initialPose(),objects,120);assert.equal(m.phase,'failed');
  m.reset();assert.equal(m.cargoId,null);assert.equal(m.held,false);assert.equal(m.assisted,false);
});
test('assistance steering respects command bounds',()=>{
  const command=approachCommand({...initialPose(),yaw:Math.PI},{x:2,z:0});assert.ok(command.forward>=0&&command.forward<=.14);assert.ok(Math.abs(command.turn)<=.7);
});
