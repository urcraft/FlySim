import {initialPose,encodeStimulus,advanceFlight,STEP} from './model.js';

// At most one neural batch is outstanding. Generation IDs discard stale results.
export class Session {
  constructor(objects,seed=23){this.objects=objects;this.seed=seed;this.connected=true;this.cut=false;this.running=false;this.ready=false;this.generation=0;this.pending=false;this.pose=initialPose();this.command={forward:0,turn:0};this.samples=[];this.events=[];this.activity=null;this.stimulus=encodeStimulus(this.pose,objects);}
  record(type){this.events.push({type,time:this.pose.time,generation:this.generation,seed:this.seed,connected:this.connected,cut:this.cut,objects:structuredClone(this.objects)});}
  reset(){this.generation++;this.pending=false;this.pose=initialPose();this.command={forward:0,turn:0};this.activity=null;this.samples=[];this.events=[];this.stimulus=encodeStimulus(this.pose,this.objects);this.record('reset');}
  request(){if(!this.ready||!this.running||this.pending)return null;this.pending=true;this.stimulus=encodeStimulus(this.pose,this.objects);return {type:'step',generation:this.generation,stimulus:this.stimulus,cut:this.cut};}
  accept(message){if(message.generation!==this.generation)return false;this.pending=false;if(!this.running)return false;this.activity=message;this.command=this.connected?message.command:{forward:0,turn:0};this.pose=advanceFlight(this.pose,this.command,STEP);this.samples.push({time:this.pose.time,pose:{...this.pose},stimulus:{...this.stimulus},command:{...this.command},filtered:{...message.filtered},spikes:message.spikes,connected:this.connected,cut:this.cut});if(this.samples.length>36000)this.samples.shift();return true;}
}
