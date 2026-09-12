import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBrain} from './helpers.js';
import {decode,NeuralDecoder} from '../src/brain-core.js';
import {encodeStimulus,initialPose} from '../src/model.js';
const stimulus=side=>encodeStimulus(initialPose(),side?[{x:.29,z:-side*.58,intensity:1,range:1.25,enabled:true}]:[]);
test('full graph counts, mirrored scent steering and zero drive after scent removal',()=>{
  const brain=makeBrain();assert.equal(brain.n,139255);assert.equal(brain.edges,2698236);
  for(const side of [1,-1,0]){brain.advance(stimulus(side),200);const c=decode(brain.advance(stimulus(side),100));if(side){assert.ok(c.turn*side>.3,JSON.stringify(c));assert.ok(c.forward>.04);}else assert.deepEqual(c,{forward:0,turn:0});}
});
test('ablation preserves sensory spikes but removes downstream response and commands',()=>{
  const brain=makeBrain(),a=brain.advance(stimulus(1),100,{cutSynapses:true});assert.ok(a.spikes>0);assert.equal(a.left+a.right+a.scentLeft+a.scentRight,0);assert.deepEqual(new NeuralDecoder().update(a).command,{forward:0,turn:0});
});
test('seeded reset exactly reproduces neural state and decoded commands',()=>{
  const brain=makeBrain(17),decoder=new NeuralDecoder();const a=brain.advance(stimulus(1),50),first=decoder.update(a);brain.reset();decoder.reset();const b=brain.advance(stimulus(1),50);assert.deepEqual(b,a);assert.deepEqual(decoder.update(b),first);assert.deepEqual(decode(a,false),{forward:0,turn:0});
});
