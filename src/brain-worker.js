import {FlyBrain,NeuralDecoder} from './brain-core.js';
import {download} from './download.js';
let brain,decoder,generation=0;
self.onmessage=async({data:m})=>{
  try {
    if(m.type==='init'){
      const progress=value=>self.postMessage({type:'progress',...value});
      const [payload,meta]=await Promise.all([download(m.graphUrl,'connectome',progress),download(m.metaUrl,'channels',progress)]);
      const magic=new Uint8Array(payload,0,2);
      const raw=magic[0]===31&&magic[1]===139?await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():payload;
      brain=new FlyBrain(raw,JSON.parse(new TextDecoder().decode(meta)),{seed:m.seed});decoder=new NeuralDecoder();generation=m.generation;
      self.postMessage({type:'ready',neurons:brain.n,edges:brain.edges});
    }else if(m.type==='reset'){
      brain.initialSeed=m.seed;brain.reset();decoder.reset();generation=m.generation;
    }else if(m.type==='step' && m.generation===generation){
      const t=performance.now(),activity=brain.advance(m.stimulus,10,{cutSynapses:m.cut});
      const output=decoder.update(activity);
      self.postMessage({type:'activity',...activity,...output,generation,elapsed:performance.now()-t},[activity.fireState.buffer]);
    }
  }catch(error){self.postMessage({type:'error',message:error.message});}
};
