import fs from 'node:fs';
import {makeBrain} from '../tests/helpers.js';
import {initialPose,encodeStimulus,advanceFlight} from '../src/model.js';
import {visualPools,measureVision,sampleRetina,postClearance,VISION} from '../src/vision-core.js';
import {NeuralDecoder} from '../src/brain-core.js';
import {AvoidanceDecoder,AVOIDANCE} from '../src/avoidance.js';
const lowScent=process.argv.includes('--low-scent-pilot');
const pilot=process.argv.includes('--pilot')||lowScent;
const protocol={version:1,seeds:pilot?[23,31]:[1201,1202,1203],seconds:30,step:.1,neuralTicksPerStep:10,source:{x:2.5,z:0,intensity:1,range:lowScent?1.25:4},successRadius:.25,testBodyRadius:VISION.bodyRadius,decoder:AVOIDANCE,variants:pilot?['avoidance','off']:['avoidance','off','blank','swapped','cut','disconnected'],layouts:[{name:'center',post:{x:1,z:0}},{name:'left',post:{x:1,z:-.2}},{name:'right',post:{x:1,z:.2}},{name:'clear',post:{x:1,z:1.2}},{name:'empty',post:null}],notes:'Predefined engineering decoder. Evaluation seeds 1201–1203 separate from development seeds 23/31 and visual-assay seeds. Off keeps the same environment input but bypasses avoidance. Blank/swapped keep avoidance enabled. Disconnected/cut are intervention controls, not route planners. Overlap is detected, never physically prevented.'};
const brain=makeBrain(),pools=visualPools(brain),runs=[];
for(const layout of protocol.layouts)for(const seed of protocol.seeds)for(const variant of protocol.variants){
  brain.initialSeed=seed;brain.reset();const scent=new NeuralDecoder(),avoidance=new AvoidanceDecoder();let pose=initialPose(),minimumClearance=Infinity,minimumSourceDistance=2.5,firstApproach=null,firstOverlap=null,avoidanceTicks=0,turnEffort=0;const trace=[];
  const objects=[{kind:'banana',enabled:true,...protocol.source},...(layout.post?[{kind:'post',enabled:false,intensity:0,range:1,...layout.post}]:[])];
  for(let step=0;step<protocol.seconds/protocol.step;step++){
    const retina=sampleRetina(pose,objects,variant==='blank'?'blank':variant==='swapped'?'swapped':'environment');
    const stimulus={...encodeStimulus(pose,objects),visual_left:retina.drive.left,visual_right:retina.drive.right};
    const a=brain.advance(stimulus,10,{cutSynapses:variant==='cut'}),base=scent.update(a).command;
    const response=measureVision(a.fireState,pools),out=avoidance.update(base,response,variant!=='off');
    const command=variant==='disconnected'?{forward:0,turn:0}:out.command;
    const next=advanceFlight(pose,command),clearance=postClearance(pose,next,objects);pose=next;
    minimumClearance=Math.min(minimumClearance,clearance);if(clearance<=0&&firstOverlap===null)firstOverlap=pose.time;
    const distance=Math.hypot(pose.x-2.5,pose.z);minimumSourceDistance=Math.min(minimumSourceDistance,distance);if(distance<=protocol.successRadius&&firstApproach===null)firstApproach=pose.time;
    if(out.avoidance.risk>0&&variant!=='off')avoidanceTicks++;turnEffort+=Math.abs(command.turn)*protocol.step;
    if(step%10===9)trace.push({time:pose.time,x:pose.x,z:pose.z,yaw:pose.yaw,command,visual:response,risk:out.avoidance.risk,clearance:Number.isFinite(clearance)?clearance:null});
  }
  const run={layout:layout.name,seed,variant,minimumClearance:Number.isFinite(minimumClearance)?minimumClearance:null,firstOverlap,minimumSourceDistance,firstApproach,distanceTravelled:pose.distance,finalSourceDistance:Math.hypot(pose.x-2.5,pose.z),avoidanceFraction:avoidanceTicks/300,turnEffort,trace};runs.push(run);
  console.log(`${layout.name} seed ${seed} ${variant}: clearance ${run.minimumClearance?.toFixed(3)??'none'}, source ${minimumSourceDistance.toFixed(3)}, overlap ${firstOverlap!==null}, approach ${firstApproach!==null}`);
}
const summary=protocol.variants.map(variant=>{const set=runs.filter(r=>r.variant===variant);return {variant,runs:set.length,overlaps:set.filter(r=>r.firstOverlap!==null).length,approaches:set.filter(r=>r.firstApproach!==null).length,clearOrEmpty:set.filter(r=>['clear','empty'].includes(r.layout)).map(r=>({layout:r.layout,seed:r.seed,avoidanceFraction:r.avoidanceFraction,firstApproach:r.firstApproach}))};});
fs.mkdirSync(pilot?'test-results':'validation',{recursive:true});fs.writeFileSync(pilot?'test-results/avoidance-pilot.json':'validation/avoidance-experiment.json',JSON.stringify({protocol,summary,runs},null,2)+'\n');console.log(JSON.stringify(summary,null,2));
