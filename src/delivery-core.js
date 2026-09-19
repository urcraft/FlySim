export const DEFAULT_DELIVERY={box:{x:2.35,z:-2.35}};
export const DELIVERY_PHASES={
  idle:'Ready',approachCargo:'Brain navigating to cargo',alignPickup:'Assistance aligning for pickup',
  lowerPickup:'Assistance lowering claw',grip:'Assistance gripping cargo',lift:'Assistance lifting cargo',
  approachBox:'Brain navigating to delivery box',alignDropoff:'Assistance aligning for placement',
  lowerDropoff:'Assistance lowering cargo',release:'Assistance releasing cargo',retract:'Assistance retracting claw',
  complete:'Delivery complete',failed:'Neural approach timed out'
};

const neuralPhases=new Set(['approachCargo','approachBox']);
const assistedPhases=new Set(['alignPickup','lowerPickup','grip','lift','alignDropoff','lowerDropoff','release','retract','failed']);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const distance=(pose,target)=>Math.hypot(target.x-pose.x,target.z-pose.z);

export function validateDelivery(value=DEFAULT_DELIVERY){
  const box=value?.box;
  if(!box||!Number.isFinite(box.x)||!Number.isFinite(box.z)||box.x<-2.65||box.x>2.65||box.z<-2.65||box.z>2.65)throw Error('Invalid delivery box position.');
  return {box:{x:box.x,z:box.z}};
}

export function approachCommand(pose,target){
  const dx=target.x-pose.x,dz=target.z-pose.z,d=Math.hypot(dx,dz);
  const error=wrap(Math.atan2(-dz,dx)-pose.yaw);
  return {forward:Math.abs(error)<.55&&d>.035?clamp(d*.72,0,.14):0,turn:clamp(error*2.4,-.7,.7)};
}

export class DeliveryMission{
  constructor(config=DEFAULT_DELIVERY){this.config=validateDelivery(config);this.reset();}
  configure(config){this.config=validateDelivery(config);this.reset();}
  reset(){this.phase='idle';this.phaseTime=0;this.stableTime=0;this.cargoId=null;this.cableLength=.08;this.grip=0;this.held=false;this.swing={x:0,z:0,vx:0,vz:0};this.failure=null;}
  start(cargoId,objects){
    const cargo=objects.find(o=>o.id===cargoId);
    if(!cargo||cargo.kind==='post')throw Error('Select a banana, apple, or block to deliver.');
    this.reset();this.cargoId=cargoId;this.phase='approachCargo';return this.snapshot(objects);
  }
  cancel(){this.reset();}
  get active(){return !['idle','complete'].includes(this.phase);}
  get neural(){return neuralPhases.has(this.phase);}
  get assisted(){return assistedPhases.has(this.phase);}
  target(objects){
    if(['approachCargo','alignPickup','lowerPickup','grip','lift'].includes(this.phase))return objects.find(o=>o.id===this.cargoId)??null;
    if(['approachBox','alignDropoff','lowerDropoff','release','retract'].includes(this.phase))return this.config.box;
    return null;
  }
  cue(objects){
    const target=this.target(objects);if(!target||!this.active||this.phase==='failed')return null;
    return {id:'delivery-cue',kind:'banana',name:this.phase.includes('Cargo')||['alignPickup','lowerPickup','grip','lift'].includes(this.phase)?'Cargo cue':'Delivery-box cue',x:target.x,z:target.z,intensity:1,range:1.65,enabled:true};
  }
  sensoryObjects(objects){const cue=this.cue(objects);return cue?[cue]:objects;}
  command(pose,objects,brainCommand){
    if(!this.assisted)return brainCommand;
    if(['alignPickup','alignDropoff'].includes(this.phase))return approachCommand(pose,this.target(objects));
    return {forward:0,turn:0};
  }
  transition(phase){this.phase=phase;this.phaseTime=0;this.stableTime=0;return phase;}
  updateSwing(before,after,dt){
    if(!this.held){this.swing={x:0,z:0,vx:0,vz:0};return;}
    const ax=(after.vx-before.vx)/dt,az=(after.vz-before.vz)/dt;
    const targetX=clamp(-ax*.18,-.085,.085),targetZ=clamp(-az*.18,-.085,.085);
    this.swing.vx+=(18*(targetX-this.swing.x)-7*this.swing.vx)*dt;
    this.swing.vz+=(18*(targetZ-this.swing.z)-7*this.swing.vz)*dt;
    this.swing.x=clamp(this.swing.x+this.swing.vx*dt,-.095,.095);
    this.swing.z=clamp(this.swing.z+this.swing.vz*dt,-.095,.095);
  }
  advance(before,after,objects,dt=.1){
    if(['idle','complete'].includes(this.phase))return null;
    this.phaseTime+=dt;this.updateSwing(before,after,dt);
    const target=this.target(objects);
    if(neuralPhases.has(this.phase)){
      if(this.phaseTime>=120){this.failure=this.phase==='approachCargo'?'cargo':'box';return this.transition('failed');}
      const radius=this.phase==='approachCargo'?.42:.48;
      if(distance(after,target)<=radius)return this.transition(this.phase==='approachCargo'?'alignPickup':'alignDropoff');
      return null;
    }
    if(['alignPickup','alignDropoff'].includes(this.phase)){
      const settled=distance(after,target)<.055&&Math.hypot(after.vx,after.vz)<.018&&Math.abs(after.turn)<.06;
      this.stableTime=settled?this.stableTime+dt:0;
      if(this.stableTime>=.4)return this.transition(this.phase==='alignPickup'?'lowerPickup':'lowerDropoff');
    }else if(this.phase==='lowerPickup'){
      this.cableLength=clamp(.08+this.phaseTime*.2,.08,.31);if(this.cableLength>=.31)return this.transition('grip');
    }else if(this.phase==='grip'){
      this.grip=clamp(this.phaseTime/.65,0,1);if(this.grip>=1){this.held=true;return this.transition('lift');}
    }else if(this.phase==='lift'){
      this.cableLength=clamp(.31-this.phaseTime*.14,.15,.31);if(this.cableLength<=.15)return this.transition('approachBox');
    }else if(this.phase==='lowerDropoff'){
      this.cableLength=clamp(.15+this.phaseTime*.12,.15,.28);if(this.cableLength>=.28&&Math.hypot(this.swing.x,this.swing.z)<.035)return this.transition('release');
    }else if(this.phase==='release'){
      this.grip=clamp(1-this.phaseTime/.65,0,1);if(this.grip<=0){const cargo=objects.find(o=>o.id===this.cargoId);if(cargo){cargo.x=this.config.box.x;cargo.z=this.config.box.z;}this.held=false;return this.transition('retract');}
    }else if(this.phase==='retract'){
      this.cableLength=clamp(.28-this.phaseTime*.18,.08,.28);if(this.cableLength<=.08)return this.transition('complete');
    }
    return null;
  }
  snapshot(objects=[]){
    return {phase:this.phase,label:DELIVERY_PHASES[this.phase],active:this.active,neural:this.neural,assisted:this.assisted,cargoId:this.cargoId,held:this.held,cableLength:this.cableLength,grip:this.grip,swing:{x:this.swing.x,z:this.swing.z},box:{...this.config.box},cue:this.cue(objects),failure:this.failure};
  }
}
