import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeBrain} from './helpers.js';
import {makeDrive,runTrial,benchmarkTrials,shuffleConnections,fitClassifier,classify} from '../src/odor-core.js';
const profiles=JSON.parse(fs.readFileSync(new URL('../public/odor/profiles.json',import.meta.url)));
test('measured common panel maps both odors bilaterally and excludes sensory readout',()=>{
  assert.equal(profiles.channels.length,34);assert.equal(profiles.features.length,685);
  const inputs=new Set();for(const c of profiles.channels){assert.ok([c.A,c.B,c.baseline].every(Number.isFinite));assert.ok(c.left.length&&c.right.length);for(const i of [...c.left,...c.right]){assert.ok(!inputs.has(i));inputs.add(i);}}
  assert.ok(profiles.features.every(i=>!inputs.has(i)));
  const a=makeDrive(profiles,139255,{odor:'A'}),b=makeDrive(profiles,139255,{odor:'B'}),air=makeDrive(profiles,139255),mix=makeDrive(profiles,139255,{odor:'mix',ratio:.5});
  for(const c of profiles.channels){assert.equal(a[c.left[0]],a[c.right[0]]);assert.ok(Math.abs(mix[c.left[0]]-(a[c.left[0]]+b[c.left[0]])/2)<1e-7);}
  assert.notDeepEqual(a,b);assert.deepEqual(makeDrive(profiles,139255,{odor:'A',concentration:0}),air);assert.throws(()=>makeDrive(profiles,139255,{concentration:NaN}));
});
test('full graph odor pulse repeats exactly; cut synapses removes downstream features',()=>{
  const brain=makeBrain(),config={odor:'A',seed:77};const a=runTrial(brain,profiles,config),repeat=runTrial(brain,profiles,config),b=runTrial(brain,profiles,{odor:'B',seed:77}),cut=runTrial(brain,profiles,{...config,variant:'cut'});
  assert.deepEqual(a,repeat);assert.notDeepEqual(a.features,b.features);assert.ok(a.features.some(v=>v>0));assert.ok(cut.features.every(v=>v===0));assert.equal(a.trace.length,20);assert.equal(a.trace.at(-1).tick,200);
});
test('shuffle preserves signed weighted indegrees and signed outdegrees',()=>{
  const brain={edges:8,col:new Uint32Array([0,1,2,0,1,2,2,0]),w:new Float32Array([1,2,-1,3,-2,4,-3,5])};const before={col:brain.col.slice(),w:brain.w.slice()};
  const incoming=b=>Array.from({length:3},(_,i)=>Array.from(b.col).flatMap((c,e)=>c===i?[b.w[e]]:[]).sort((a,b)=>a-b));const expected=incoming(brain);shuffleConnections(brain,17);assert.deepEqual(incoming(brain),expected);assert.deepEqual(Array.from(brain.w,v=>Math.sign(v)),Array.from(before.w,v=>Math.sign(v)));assert.notDeepEqual(brain.col,before.col);
});
test('benchmark has disjoint seed splits, balanced labels and independent controls',()=>{
  const configs=benchmarkTrials();assert.equal(configs.length,148);const train=new Set(configs.filter(c=>c.split==='train').map(c=>c.seed));assert.ok(configs.filter(c=>c.split==='test').every(c=>!train.has(c.seed)));
  for(const variant of ['intact','cut','shuffled'])for(const concentration of [.5,1,1.5]){const set=configs.filter(c=>c.variant===variant&&c.split==='test'&&c.concentration===concentration);assert.equal(set.filter(c=>c.odor==='A').length,6);assert.equal(set.filter(c=>c.odor==='B').length,6);}
  const model=fitClassifier([{odor:'A',features:[1,0]},{odor:'B',features:[0,1]}]);assert.equal(classify(model,[9,0]).predicted,'A');assert.equal(classify(model,[0,3]).predicted,'B');assert.equal(classify(fitClassifier([{odor:'A',features:[0,0]},{odor:'B',features:[0,0]}]),[0,0]).tie,true);
});
