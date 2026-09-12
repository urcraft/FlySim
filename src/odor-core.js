// Odor protocol and classifier are shared by the browser worker and offline tests.
export const PROTOCOL={baselineTicks:40,pulseTicks:100,washoutTicks:60,batchTicks:10,trainingSeeds:[101,102,103,104,105,106],testSeeds:[201,202,203,204,205,206],testConcentrations:[.5,1,1.5],shuffleSeed:7301};
export function rng(seed){return()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
export function makeDrive(profiles,n,{odor='air',concentration=1,ratio=.5}={}){
  if(!['A','B','mix','air'].includes(odor)||!Number.isFinite(concentration)||concentration<0||concentration>2||!Number.isFinite(ratio)||ratio<0||ratio>1)throw Error('Invalid odor stimulus');
  const drive=new Float32Array(n);
  for(const c of profiles.channels){const response=odor==='A'?c.A:odor==='B'?c.B:odor==='mix'?ratio*c.A+(1-ratio)*c.B:c.baseline;const value=Math.max(0,Math.min(1,c.baseline+(odor==='air'?0:concentration)*(response-c.baseline)));for(const i of [...c.left,...c.right])drive[i]=value;}
  return drive;
}
export function shuffleConnections(brain,seed=PROTOCOL.shuffleSeed){
  // Permute (target,weight) pairs among edges of the same sign. Each source's
  // signed outdegree and each target's signed weighted indegree are preserved.
  // Source-target partners change; new parallel edges and self-loops are allowed.
  const random=rng(seed),positive=[],negative=[];
  for(let i=0;i<brain.edges;i++)(brain.w[i]<0?negative:positive).push(i);
  for(const list of [positive,negative])for(let i=list.length-1;i>0;i--){const a=list[i],b=list[Math.floor(random()*(i+1))];const col=brain.col[a],w=brain.w[a];brain.col[a]=brain.col[b];brain.w[a]=brain.w[b];brain.col[b]=col;brain.w[b]=w;}
}
export class OdorTrial {
  constructor(brain,profiles,config){
    this.brain=brain;this.profiles=profiles;this.config={odor:'A',concentration:1,ratio:.5,seed:1,variant:'intact',...config};
    brain.initialSeed=this.config.seed;brain.reset();this.tick=0;this.base=makeDrive(profiles,brain.n);this.pulse=makeDrive(profiles,brain.n,this.config);this.features=new Float64Array(profiles.features.length*2);this.baseline=new Float64Array(profiles.features.length);this.trace=[];this.finished=false;
  }
  next(){
    if(this.finished)return null;
    const phase=this.tick<40?'baseline':this.tick<140?'pulse':'washout';
    const activity=this.brain.advance({olfactoryDrive:phase==='pulse'?this.pulse:this.base},10,{cutSynapses:this.config.variant==='cut'});
    const offset=phase==='washout'?this.profiles.features.length:0;
    let downstream=0;for(let i=0;i<this.profiles.features.length;i++){const count=activity.fireState[this.profiles.features[i]];downstream+=count;if(phase==='baseline')this.baseline[i]+=count/40;else this.features[offset+i]+=count/(phase==='pulse'?100:60);}
    this.tick+=10;this.trace.push({tick:this.tick,phase,downstreamSpikes:downstream});this.finished=this.tick>=200;
    return {phase,tick:this.tick,fireState:activity.fireState,downstreamSpikes:downstream,finished:this.finished};
  }
  result(){if(!this.finished)throw Error('Trial unfinished');return {...this.config,features:Array.from(this.features),baseline:Array.from(this.baseline),trace:this.trace};}
}
export function runTrial(brain,profiles,config){const t=new OdorTrial(brain,profiles,config);while(!t.finished)t.next();return t.result();}
export function normalize(vector){const norm=Math.sqrt(vector.reduce((s,x)=>s+x*x,0));return vector.map(x=>norm?x/norm:0);}
export function fitClassifier(trials){
  const centroids={};for(const odor of ['A','B']){const set=trials.filter(t=>t.odor===odor);if(!set.length)throw Error('Both classes required');const mean=new Array(set[0].features.length).fill(0);for(const trial of set){const v=normalize(trial.features);v.forEach((x,i)=>mean[i]+=x/set.length);}centroids[odor]=mean;}return centroids;
}
export function classify(model,features){const v=normalize(features),distance={};for(const odor of ['A','B'])distance[odor]=v.reduce((s,x,i)=>s+(x-model[odor][i])**2,0);return {predicted:distance.A<=distance.B?'A':'B',tie:Math.abs(distance.A-distance.B)<1e-12,distance};}
export function benchmarkTrials(){const trials=[];for(const variant of ['intact','cut','shuffled']){for(const seed of PROTOCOL.trainingSeeds)for(const odor of ['A','B'])trials.push({variant,split:'train',odor,concentration:1,ratio:.5,seed});for(const seed of PROTOCOL.testSeeds)for(const concentration of PROTOCOL.testConcentrations)for(const odor of ['A','B'])trials.push({variant,split:'test',odor,concentration,ratio:.5,seed});}for(const ratio of [.25,.5,.75])trials.push({variant:'intact',split:'probe',odor:'mix',concentration:1,ratio,seed:301});trials.push({variant:'intact',split:'probe',odor:'air',concentration:1,ratio:.5,seed:301});return trials;}
export function summarize(trials){const models={},scores=[];for(const variant of ['intact','cut','shuffled']){models[variant]=fitClassifier(trials.filter(t=>t.variant===variant&&t.split==='train'));for(const concentration of PROTOCOL.testConcentrations){const set=trials.filter(t=>t.variant===variant&&t.split==='test'&&t.concentration===concentration);let correct=0,ties=0;const confusion={AA:0,AB:0,BA:0,BB:0};for(const t of set){const p=classify(models[variant],t.features);if(p.predicted===t.odor)correct++;if(p.tie)ties++;confusion[t.odor+p.predicted]++;}scores.push({variant,concentration,correct,total:set.length,accuracy:correct/set.length,ties,confusion});}}
  return {protocol:PROTOCOL,models,scores,trialCount:trials.length,notes:'L2-normalized nearest-centroid classifier; separate fit for each wiring condition. Held-out seeds; training concentration 1. Ties choose A deterministically (balanced no-signal score 50%). Mixtures and air are unscored probes. One shuffled graph seed only.'};
}
