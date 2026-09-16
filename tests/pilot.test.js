import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {createPilot} from '../src/pilot.js';

test('pilot limbs retain length across command limits and display gating is independent of intent',()=>{
  const pilot=createPilot(new Group());
  for(const forward of [0,.12,.24])for(const turn of [-.7,0,.7]){
    const command={forward,turn};pilot.update({command,connected:false});
    const display=pilot.state();assert.ok(display.contactError<1e-10);assert.equal(display.engaged,false);assert.equal(display.forward,forward/.24);assert.deepEqual(command,{forward,turn});
  }
  pilot.update({command:{forward:.24,turn:.7},hold:true});assert.equal(pilot.state().engaged,false);
  pilot.update({command:{forward:.24,turn:.7},odor:true});assert.equal(pilot.state().forward,0);assert.equal(pilot.state().turn,0);
});
