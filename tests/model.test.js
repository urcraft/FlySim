import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeStimulus,initialPose,initialObjects,advanceFlight,validateScene} from '../src/model.js';
import {Session} from '../src/session.js';
const source=(x,z,intensity=1,range=1.25)=>({id:'test',kind:'banana',name:'Test',x,z,intensity,range,enabled:true});
test('scent geometry, falloff, range, strengths, mixtures, saturation and removal',()=>{
  const p=initialPose(),left=encodeStimulus(p,[source(.3,-.6)]),right=encodeStimulus(p,[source(.3,.6)]);
  assert.ok(left.olfactory_left>left.olfactory_right);assert.equal(left.olfactory_left,right.olfactory_right);
  const near=encodeStimulus(p,[source(.5,0)]).olfactory_left;
  assert.ok(encodeStimulus(p,[source(2,0)]).olfactory_left<near);
  assert.ok(encodeStimulus(p,[source(.5,0,1,2)]).olfactory_left>near);
  assert.equal(encodeStimulus(p,[source(.5,0,.5)]).olfactory_left,near*.5);
  assert.equal(encodeStimulus(p,[source(.5,0),source(.5,0)]).olfactory_left,near*2);
  const saturated=encodeStimulus(p,Array(50).fill(source(0,0,2)));assert.equal(saturated.olfactory_left,1);
  for(const objects of [[],[source(.5,0,0)],[{...source(.5,0),enabled:false}]])assert.equal(encodeStimulus(p,objects).olfactory_left,0);
  const facing=encodeStimulus({...p,yaw:Math.PI/2},[source(0,-1)]);assert.ok(Math.abs(facing.olfactory_left-facing.olfactory_right)<1e-10);
});
test('drone respects speed/yaw bounds, altitude hold and disconnect deceleration',()=>{
  let p=initialPose();for(let i=0;i<100;i++)p=advanceFlight(p,{forward:99,turn:99});
  assert.ok(Math.hypot(p.vx,p.vz)<=.240001);assert.ok(p.turn<=.7);assert.equal(p.y,.65);
  for(let i=0;i<50;i++)p=advanceFlight(p,{forward:0,turn:0});
  assert.ok(Math.hypot(p.vx,p.vz)<1e-6);assert.ok(Math.abs(p.turn)<1e-6);assert.equal(p.y,.65);
  assert.ok(Number.isFinite(advanceFlight(p,{forward:NaN,turn:Infinity}).x));
});
test('scene validation round-trips and rejects malformed imports',()=>{
  const scene={version:1,seed:23,objects:initialObjects()};assert.deepEqual(validateScene(JSON.parse(JSON.stringify(scene))),scene);
  for(const environment of ['open','herning'])assert.deepEqual(validateScene({...scene,environment}),{...scene,environment});
  assert.deepEqual(validateScene({...scene,delivery:{box:{x:2.35,z:-2.35}}}),{...scene,delivery:{box:{x:2.35,z:-2.35}}});
  assert.throws(()=>validateScene({...scene,delivery:{box:{x:3,z:0}}}));
  for(const environment of ['unknown',null,{},7])assert.throws(()=>validateScene({...scene,environment}));
  for(const value of [{...scene,seed:-1},{...scene,objects:[{...scene.objects[0],x:NaN}]},{...scene,objects:[scene.objects[0],scene.objects[0]]},{...scene,version:2}])assert.throws(()=>validateScene(value));
});
test('session rejects stale results, holds paused state and keeps one batch outstanding',()=>{
  const s=new Session(initialObjects());s.ready=true;s.running=true;const first=s.request();assert.ok(first);assert.equal(s.request(),null);
  const response={generation:0,command:{forward:.2,turn:0},filtered:{},spikes:5};
  s.reset();assert.equal(s.accept(response),false);assert.equal(s.pose.time,0);
  const request=s.request();assert.equal(request.generation,1);assert.ok(s.accept({...response,generation:1}));assert.equal(s.pose.time,.1);
  s.running=false;assert.equal(s.request(),null);const pose={...s.pose};assert.equal(s.accept({...response,generation:1}),false);assert.deepEqual(s.pose,pose);
  s.running=true;s.connected=false;s.request();s.accept({...response,generation:1});assert.deepEqual(s.command,{forward:0,turn:0});
});
test('session records the controller that issued each delivery command',()=>{
  const objects=initialObjects(),s=new Session(objects);s.ready=true;s.running=true;s.delivery.start(objects[0].id,objects);s.delivery.phase='alignPickup';s.request();
  s.accept({generation:0,command:{forward:.2,turn:.3},filtered:{},spikes:5});assert.equal(s.samples.at(-1).controller,'assistance');
});
