import {FlyBrain} from './brain-core.js';
import {OdorTrial,shuffleConnections,benchmarkTrials,summarize,classify} from './odor-core.js';
import {download} from './download.js';
let brain,profiles,originalCol,originalW,variant='intact',token=0,models=null;
const yieldEvent=()=>new Promise(resolve=>setTimeout(resolve,0));
function setVariant(next){if((next==='shuffled')!==(variant==='shuffled')){brain.col.set(originalCol);brain.w.set(originalW);if(next==='shuffled')shuffleConnections(brain);}variant=next;}
self.onmessage=async({data:m})=>{
  if(m.type==='cancel'){token++;return;}
  const run=++token;
  try{
    if(m.type==='init'){
      const [payload,metadata,p]=await Promise.all([download(m.graphUrl,'odor graph'),download(m.metaUrl,'odor channels'),download(m.profileUrl,'odor profiles')]);
      const magic=new Uint8Array(payload,0,2),raw=magic[0]===31&&magic[1]===139?await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():payload;
      if(run!==token)return;profiles=JSON.parse(new TextDecoder().decode(p));brain=new FlyBrain(raw,JSON.parse(new TextDecoder().decode(metadata)));originalCol=brain.col.slice();originalW=brain.w.slice();self.postMessage({type:'ready',channels:profiles.channels.length,features:profiles.features.length});return;
    }
    if(!brain)throw Error('Odor model is not ready');
    if(m.type==='benchmark')models=null;
    const configs=m.type==='benchmark'?benchmarkTrials():[{...m.config,variant:'intact',split:'manual'}];const results=[];
    for(let index=0;index<configs.length;index++){
      if(run!==token)return;const config=configs[index];setVariant(config.variant);const trial=new OdorTrial(brain,profiles,config);
      while(!trial.finished){if(run!==token)return;const frame=trial.next();self.postMessage({type:'frame',requestId:m.requestId,index,total:configs.length,config,...frame},[frame.fireState.buffer]);await yieldEvent();}
      const result=trial.result();if(models&&['A','B'].includes(result.odor))result.classification=classify(models.intact,result.features);results.push(result);self.postMessage({type:'trial',requestId:m.requestId,index,total:configs.length,result});
    }
    const summary=m.type==='benchmark'?summarize(results):null;if(summary)models=summary.models;
    self.postMessage({type:'complete',requestId:m.requestId,results,summary});
  }catch(error){if(run===token)self.postMessage({type:'error',requestId:m.requestId,message:error.message});}
};
