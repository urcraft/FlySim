import test from 'node:test';
import assert from 'node:assert/strict';
import {initialPose,validateScene} from '../src/model.js';
import {VISION,sampleRetina,visualPools,measureVision,postClearance} from '../src/vision-core.js';
import {Session} from '../src/session.js';
import {makeBrain} from './helpers.js';
import {AvoidanceDecoder} from '../src/avoidance.js';
const post=(x=1,z=-.4)=>({id:'post',kind:'post',name:'Post',x,z,enabled:false,intensity:0,range:1.25});
test('retina follows drone pose and post geometry, independently of scent and observer camera',()=>{
  const p=initialPose(),l=sampleRetina(p,[post()]),r=sampleRetina(p,[post(1,.4)]);
  assert.ok(l.left>l.right);assert.equal(l.left,r.right);assert.equal(l.right,r.left);
  assert.deepEqual(sampleRetina(p,[{...post(),enabled:true,intensity:2}]),l);
  assert.equal(sampleRetina({...p,yaw:Math.PI},[post()]).left,0);
  assert.deepEqual(sampleRetina({...p,x:2,z:1},[post(3,.6)]),l);
  assert.equal(sampleRetina(p,[post()], 'blank').left,0);
  assert.deepEqual(sampleRetina(p,[post()],'swapped').drive,{left:l.right,right:l.left});
  assert.ok(sampleRetina(p,[post(.5,0)]).left>sampleRetina(p,[post(2,0)]).left);
  assert.deepEqual(sampleRetina(p,[post(),post()]),l,'occlusion uses a union, not summed darkness');
  assert.equal(sampleRetina(p,[{...post(),kind:'block'}]).left,0);
  assert.equal(sampleRetina({...p,y:4},[post(.1,0)]).left,0,'posts below field of view are invisible');
  assert.ok(sampleRetina(p,[post(0,0)]).left>0,'starting inside a post is represented');
});
test('visual readout uses only downstream cells, reverses with side, and disappears when synapses are disabled',()=>{
  const b=makeBrain(),pools=visualPools(b);
  const sensory=new Set(['visual_left','visual_right','olfactory_left','olfactory_right','mechanosensory_left','mechanosensory_right'].flatMap(k=>b.channels[k]));
  assert.ok([...pools.left,...pools.right].every(i=>!sensory.has(i)));
  function response(stimulus,cut=false){b.reset();let a;for(let k=0;k<8;k++)a=b.advance(stimulus,10,{cutSynapses:cut});return {response:measureVision(a.fireState,pools),a};}
  const l=response({visual_left:.1}).response,r=response({visual_right:.1}).response;
  assert.ok(l.left>l.right&&r.right>r.left);
  assert.deepEqual(response({}).response,{left:0,right:0});
  assert.deepEqual(response({olfactory_left:1,olfactory_right:1}).response,{left:0,right:0});
  const cut=response({visual_left:.1,visual_right:.1},true);assert.ok(cut.a.spikes>0);assert.deepEqual(cut.response,{left:0,right:0});
  assert.deepEqual(response({visual_left:.1}).response,l,'reset repeats exactly');
});
test('scene settings round-trip and stationary inspection holds position while accepting neural samples',()=>{
  const vision={mode:'environment',avoidance:false,hold:true};
  const scene={version:1,seed:42,objects:[post()],vision};assert.deepEqual(validateScene(scene),scene);
  for(const bad of [{mode:'unknown',avoidance:false},{mode:'constant',avoidance:true},{...vision,hold:'yes'}])assert.throws(()=>validateScene({...scene,vision:bad}));
  const s=new Session([post()]);s.vision=vision;s.ready=s.running=true;
  const request=s.request();assert.ok(request.stimulus.visual_left>request.stimulus.visual_right);assert.equal(s.request(),null);
  s.accept({generation:0,command:{forward:.24,turn:.7},filtered:{},spikes:5});
  assert.equal(s.pose.distance,0);assert.equal(s.pose.yaw,0);assert.equal(s.pose.time,.1);assert.equal(s.samples.length,1);
  s.reset();assert.deepEqual(s.vision,vision);assert.equal(s.objects.length,1);assert.equal(s.accept({generation:0}),false);
});
test('swept clearance detects crossing and tangency without moving the drone',()=>{
  const a={x:-1,z:0},b={x:1,z:0};assert.equal(postClearance(a,b,[post(0,0)]),-VISION.postRadius-VISION.bodyRadius);
  assert.ok(Math.abs(postClearance({x:-1,z:.3},{x:1,z:.3},[post(0,0)]))<1e-12);
  assert.equal(postClearance(a,b,[]),Infinity);assert.deepEqual(b,{x:1,z:0});
});
test('avoidance uses downstream signals to brake and turn, and off/zero response preserves the original command',()=>{
  const command={forward:.24,turn:0},d=new AvoidanceDecoder();
  const run=(response,enabled=true)=>{let out;for(let i=0;i<30;i++)out=d.update(command,response,enabled);return out;};
  let out=run({left:.2,right:0});assert.ok(out.command.turn<0);assert.equal(out.command.forward,0);
  d.reset();out=run({left:0,right:.2});assert.ok(out.command.turn>0);assert.equal(out.command.forward,0);
  d.reset();assert.deepEqual(run({left:0,right:0}).command,command);
  assert.deepEqual(run({left:.2,right:0},false).command,command);
  d.reset();out=run({left:.2,right:.2});assert.ok(out.command.turn<0,'documented right turn in a symmetric encounter');
  assert.ok(Math.abs(out.command.turn)<=.7&&out.command.forward>=0);
  run({left:0,right:0});assert.equal(d.direction,0,'blank response releases retained turn');
});
test('full graph visual intervention changes avoidance and ablation eliminates it',()=>{
  const b=makeBrain(),pools=visualPools(b),d=new AvoidanceDecoder();
  const run=(cut)=>{b.reset();d.reset();let out;for(let i=0;i<10;i++){const a=b.advance({visual_left:.2},10,{cutSynapses:cut});out=d.update({forward:.24,turn:0},measureVision(a.fireState,pools),true);}return out;};
  const intact=run(false),cut=run(true);assert.ok(intact.command.turn<0&&intact.command.forward<.24);
  assert.deepEqual(cut.command,{forward:.24,turn:0});assert.equal(cut.avoidance.risk,0);
});
