// Fixed protocol. No fitting, feature selection by outcomes, or biological claim.
import fs from 'node:fs';
import {makeBrain} from '../tests/helpers.js';
import {initialPose} from '../src/model.js';
import {sampleRetina,visualPools,measureVision} from '../src/vision-core.js';
import {shuffleConnections} from '../src/odor-core.js';
const protocol={seeds:[1101,1102,1103],baselineTicks:40,stimulusTicks:120,batchTicks:10,shuffleSeed:7401,temporalOrder:[5,0,9,2,7,11,3,8,1,10,4,6],stimuli:['expanding','receding','translating','static','brightness-matched','temporal-shuffle','blank'],notes:'Stationary drone; post distance/angle changes define visual stimuli. Brightness-matched control sends the expanding sequence mean darkness equally to both hemispheres. No odor drive. One shuffled graph; the same predefined intact-graph output cells are measured in every condition. There is no fitted classifier.'};
const trials=[],poolCounts={};
const pools=visualPools(makeBrain());
for(const variant of ['intact','cut','shuffled']){
  const brain=makeBrain();if(variant==='shuffled')shuffleConnections(brain,protocol.shuffleSeed);
  poolCounts[variant]={left:pools.left.length,right:pools.right.length};
  for(const seed of protocol.seeds)for(const side of [-1,1])for(const stimulus of protocol.stimuli){
    brain.initialSeed=seed;brain.reset();brain.advance({},40,{cutSynapses:variant==='cut'});const trace=[];
    for(let k=0;k<12;k++){
      const frame=stimulus==='temporal-shuffle'?protocol.temporalOrder[k]:k;
      const distance=stimulus==='receding'?.35+1.65*k/11:stimulus==='static'?1:2-1.65*frame/11;
      const angle=stimulus==='translating'?side*(-.8+1.6*k/11):side*.35;
      const actualDistance=stimulus==='translating'?1:distance;
      const retina=sampleRetina(initialPose(),[{kind:'post',x:actualDistance*Math.cos(angle),z:-actualDistance*Math.sin(angle)}],stimulus==='blank'?'blank':'environment');
      let {left,right}=retina.drive;if(stimulus==='brightness-matched')left=right=(left+right)/2;
      const a=brain.advance({visual_left:left,visual_right:right},10,{cutSynapses:variant==='cut'});
      trace.push({tick:40+(k+1)*10,input:{left,right},response:measureVision(a.fireState,pools)});
    }
    trials.push({variant,seed,side,stimulus,trace});
  }
}
const summary=[];
for(const variant of ['intact','cut','shuffled'])for(const stimulus of protocol.stimuli){const set=trials.filter(t=>t.variant===variant&&t.stimulus===stimulus);if(!set.length)continue;const mean=(start,end)=>set.reduce((s,t)=>s+t.trace.slice(start,end).reduce((v,a)=>v+(a.response.left+a.response.right)/2,0)/(end-start),0)/set.length;summary.push({variant,stimulus,early:mean(0,3),late:mean(9,12)});}
const result={protocol,poolCounts,summary,trials,interpretation:'Two coarse fields test downstream visual signal transmission. Expansion changes darkness; these measures do not establish looming selectivity, object recognition, or biological avoidance.'};
fs.writeFileSync('validation/vision-assay.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({poolCounts,summary},null,2));
