import {FlyBrain,NeuralDecoder} from './brain-core.js';
import {download} from './download.js';
import {visualPools,measureVision} from './vision-core.js';
import {AvoidanceDecoder} from './avoidance.js';
let brain,decoder,avoidance,pools,generation=0;
self.onmessage=async({data:m})=>{
  try {
    if(m.type==='init'){
      const progress=value=>self.postMessage({type:'progress',...value});
      const [payload,meta]=await Promise.all([download(m.graphUrl,'connectome',progress),download(m.metaUrl,'channels',progress)]);
      const magic=new Uint8Array(payload,0,2);
      const raw=magic[0]===31&&magic[1]===139?await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():payload;
      brain=new FlyBrain(raw,JSON.parse(new TextDecoder().decode(meta)),{seed:m.seed});decoder=new NeuralDecoder();avoidance=new AvoidanceDecoder();pools=visualPools(brain);generation=m.generation;
      self.postMessage({type:'ready',neurons:brain.n,edges:brain.edges,visualPools:{left:pools.left.length,right:pools.right.length}});
    }else if(m.type==='reset'){
      brain.initialSeed=m.seed;brain.reset();decoder.reset();avoidance.reset();generation=m.generation;
    }else if(m.type==='step' && m.generation===generation){
      const t=performance.now(),activity=brain.advance(m.stimulus,10,{cutSynapses:m.cut});
      const output=decoder.update(activity);
      const visualResponse=measureVision(activity.fireState,pools);
      const avoided=avoidance.update(output.command,visualResponse,m.avoidance);
      self.postMessage({type:'activity',...activity,...output,...avoided,visualResponse,generation,elapsed:performance.now()-t},[activity.fireState.buffer]);
    }
  }catch(error){self.postMessage({type:'error',message:error.message});}
};
