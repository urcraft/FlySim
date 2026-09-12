import fs from 'node:fs';
import {makeBrain} from '../tests/helpers.js';
import {runTrial,shuffleConnections,benchmarkTrials,summarize} from '../src/odor-core.js';
const profiles=JSON.parse(fs.readFileSync('public/odor/profiles.json'));
let brain,previous='';const results=[];
for(const config of benchmarkTrials()){
  if(config.variant!==previous){brain=makeBrain();if(config.variant==='shuffled')shuffleConnections(brain);previous=config.variant;console.log(`Running ${config.variant} trials…`);}
  results.push({...runTrial(brain,profiles,config),split:config.split});
}
const summary=summarize(results);fs.mkdirSync('validation',{recursive:true});fs.writeFileSync('validation/odor-benchmark.json',JSON.stringify({profileProvenance:{doorRevision:profiles.doorRevision,annotationRevision:profiles.annotationRevision,hashes:profiles.hashes},...summary,results},null,2));
console.log(JSON.stringify(summary.scores,null,2));
