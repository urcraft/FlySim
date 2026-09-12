import fs from 'node:fs';
import {makeBrain} from '../tests/helpers.js';
import {NeuralDecoder} from '../src/brain-core.js';
import {initialPose,encodeStimulus,advanceFlight} from '../src/model.js';
const duration=30,source={x:.8,z:-.6,intensity:1,range:1.25,enabled:true};
const rows=[];
for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const brain=makeBrain(23),decoder=new NeuralDecoder();let pose={...initialPose(),yaw:heading},minimum=1,hitTime=null;
  for(let k=0;k<duration*10;k++){
    const a=brain.advance(encodeStimulus(pose,[source]),10);const {command}=decoder.update(a);pose=advanceFlight(pose,command);const d=Math.hypot(pose.x-source.x,pose.z-source.z);minimum=Math.min(minimum,d);if(hitTime===null&&d<=.25)hitTime=pose.time;
  }
  rows.push({connected:true,seed:23,headingDegrees:Math.round(heading*180/Math.PI),duration,initialDistance:1,minimumDistance:minimum,finalDistance:Math.hypot(pose.x-source.x,pose.z-source.z),reachedWithin25cm:hitTime!==null,firstApproachTime:hitTime,distanceTravelled:pose.distance});
  // Disconnected dynamics receive zero commands regardless of ongoing neural activity.
  let control={...initialPose(),yaw:heading};for(let k=0;k<duration*10;k++)control=advanceFlight(control,{forward:0,turn:0});
  rows.push({connected:false,seed:23,headingDegrees:Math.round(heading*180/Math.PI),duration,initialDistance:1,minimumDistance:1,finalDistance:1,reachedWithin25cm:false,firstApproachTime:null,distanceTravelled:control.distance});
  console.log(`Heading ${Math.round(heading*180/Math.PI)}°: min ${minimum.toFixed(3)} m; reached ${hitTime!==null}`);
}
fs.mkdirSync('validation',{recursive:true});fs.writeFileSync('validation/approaches.json',JSON.stringify({description:'Single-source, fixed-seed approach pilot. Success means entering 0.25 m within 30 simulation seconds. Not a general navigation benchmark. Disconnected control integrates zero commands; separate tests verify disconnect gating.',source,rows},null,2));
