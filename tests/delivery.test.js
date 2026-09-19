import test from 'node:test';
import assert from 'node:assert/strict';
import {DeliveryMission,approachCommand} from '../src/delivery-core.js';
import {initialObjects,initialPose} from '../src/model.js';

const stationary=(x,z)=>({...initialPose(),x,z,vx:0,vz:0,turn:0});
const advanceUntil=(mission,phase,pose,objects,limit=100)=>{for(let i=0;i<limit&&mission.phase!==phase;i++)mission.advance(pose,pose,objects,.1);assert.equal(mission.phase,phase);};

test('delivery switches the sole scent cue between cargo and box',()=>{
  const objects=initialObjects();objects.push({...objects[0],id:'apple-2',kind:'apple',x:-2,z:2});
  const mission=new DeliveryMission({box:{x:2,z:-2}});mission.start('banana-1',objects);
  assert.deepEqual(mission.sensoryObjects(objects).map(o=>o.id),['delivery-cue']);assert.deepEqual(mission.cue(objects).x,.8);
  const cargoPose=stationary(.8,-.6);mission.advance(cargoPose,cargoPose,objects,.1);advanceUntil(mission,'lowerPickup',cargoPose,objects);
  advanceUntil(mission,'grip',cargoPose,objects);advanceUntil(mission,'lift',cargoPose,objects);advanceUntil(mission,'approachBox',cargoPose,objects);
  assert.deepEqual(mission.cue(objects).x,2);assert.equal(mission.held,true);
});

test('assistance aligns, animates handling, and places cargo inside the box',()=>{
  const objects=initialObjects(),mission=new DeliveryMission({box:{x:2,z:-2}});mission.start('banana-1',objects);
  const cargoPose=stationary(.8,-.6);mission.advance(cargoPose,cargoPose,objects,.1);advanceUntil(mission,'lowerPickup',cargoPose,objects);
  assert.notDeepEqual(mission.command(cargoPose,objects,{forward:.2,turn:.3}),{forward:.2,turn:.3});
  advanceUntil(mission,'grip',cargoPose,objects);advanceUntil(mission,'lift',cargoPose,objects);advanceUntil(mission,'approachBox',cargoPose,objects);
  const boxPose=stationary(2,-2);mission.advance(boxPose,boxPose,objects,.1);advanceUntil(mission,'lowerDropoff',boxPose,objects);
  advanceUntil(mission,'release',boxPose,objects);advanceUntil(mission,'retract',boxPose,objects);advanceUntil(mission,'complete',boxPose,objects);
  assert.deepEqual({x:objects[0].x,z:objects[0].z},{x:2,z:-2});assert.equal(mission.held,false);assert.equal(mission.grip,0);
});

test('assistance steering respects command bounds',()=>{
  const command=approachCommand({...initialPose(),yaw:Math.PI},{x:2,z:0});assert.ok(command.forward>=0&&command.forward<=.14);assert.ok(Math.abs(command.turn)<=.7);
});
