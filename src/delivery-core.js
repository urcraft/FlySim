export const DEFAULT_DELIVERY={box:{x:2.35,z:-2.35}};
export const DELIVERY_PHASES={
  idle:'Ready',approachCargo:'Brain navigating to cargo',alignPickup:'Assistance aligning for pickup',
  lowerPickup:'Assistance lowering suction cup',grip:'Assistance sealing suction cup',lift:'Assistance raising cargo above rim',
  approachBox:'Assistance transporting cargo',alignDropoff:'Assistance aligning for placement',
  lowerDropoff:'Assistance lowering cargo',release:'Assistance releasing suction',retract:'Assistance retracting cup',
  complete:'Delivery complete',failed:'Neural approach timed out'
};

const neuralPhases=new Set(['approachCargo']);
const assistedPhases=new Set(['alignPickup','lowerPickup','grip','lift','approachBox','alignDropoff','lowerDropoff','release','retract','failed','complete']);
export const RIG={mount:.14175,cupHeight:.04,travelCable:.045,travelAltitude:.85,rim:.275,base:.0455};
export const cargoBottom=kind=>kind==='apple'?.0126:kind==='block'?.015:0;
export const supportHeight=(object,box)=>object.kind!=='post'&&Math.abs(object.x-box.x)<.22&&Math.abs(object.z-box.z)<.22?RIG.base-cargoBottom(object.kind):0;
export function defaultContact(kind){
  if(kind==='apple'){const x=-.045,y=.1+.0874*Math.sqrt(1-(x/.095)**2),nx=x/(.095**2),ny=(y-.1)/(.0874**2),n=Math.hypot(nx,ny);return {point:{x,y,z:0},normal:{x:nx/n,y:ny/n,z:0}};}
  return {point:{x:0,y:kind==='block'?.205:.12,z:0},normal:{x:0,y:1,z:0}};
}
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
  return {forward:Math.abs(error)<.55&&d>.001?clamp(d*.72,0,.14):0,turn:d>.001?clamp(error*2.4,-.7,.7):0};
}

export class DeliveryMission{
  constructor(config=DEFAULT_DELIVERY){this.config=validateDelivery(config);this.reset();}
  configure(config){this.config=validateDelivery(config);this.reset();}
  reset(){this.phase='idle';this.phaseTime=0;this.stableTime=0;this.cargoId=null;this.cableLength=.08;this.grip=0;this.held=false;this.swing={x:0,z:0,vx:0,vz:0};this.failure=null;this.contact=defaultContact('block');this.pickupCable=.3;this.attachment=null;}
  start(cargoId,objects,contact){
    const cargo=objects.find(o=>o.id===cargoId);
    if(!cargo||cargo.kind==='post')throw Error('Select a banana, apple, or block to deliver.');
    this.reset();this.contact=contact??defaultContact(cargo.kind);this.cargoId=cargoId;this.phase='approachCargo';return this.snapshot(objects);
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
    const pickup=['approachCargo','alignPickup','lowerPickup','grip','lift'].includes(this.phase);
    return {id:'delivery-cue',kind:'banana',name:pickup?'Cargo cue':'Delivery-box cue',x:target.x,z:target.z,intensity:pickup?(target.intensity||1):1,range:pickup?target.range:1.65,enabled:true};
  }
  sensoryObjects(objects){const cue=this.cue(objects);return cue?[cue]:objects;}
  alignmentTarget(objects){const target=this.target(objects),{point,normal}=this.contact;return {x:target.x+point.x+normal.x*RIG.cupHeight,z:target.z+point.z+normal.z*RIG.cupHeight};}
  cupContact(pose){const n=this.contact.normal;return {x:pose.x+this.swing.x-n.x*RIG.cupHeight,y:pose.y-RIG.mount-this.cableLength-n.y*RIG.cupHeight,z:pose.z+this.swing.z-n.z*RIG.cupHeight};}
  cargoPosition(pose){const p=this.cupContact(pose),a=this.attachment??this.contact.point;return {x:p.x-a.x,y:p.y-a.y,z:p.z-a.z};}
  altitude(before,after,dt){const raised=['lift','approachBox','alignDropoff','lowerDropoff','release','retract','complete'].includes(this.phase),target=raised?RIG.travelAltitude:.65;after.y=before.y+clamp(target-before.y,-.12*dt,.12*dt);}
  command(pose,objects,brainCommand){
    if(!this.assisted)return brainCommand;
    if(['alignPickup','approachBox','alignDropoff'].includes(this.phase))return approachCommand(pose,this.alignmentTarget(objects));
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
    if(this.phase==='approachBox'){
      if(distance(after,this.alignmentTarget(objects))<.2)return this.transition('alignDropoff');
      return null;
    }
    if(neuralPhases.has(this.phase)){
      if(this.phaseTime>=120){this.failure=this.phase==='approachCargo'?'cargo':'box';return this.transition('failed');}
      const radius=this.phase==='approachCargo'?.42:.48;
      if(distance(after,target)<=radius)return this.transition(this.phase==='approachCargo'?'alignPickup':'alignDropoff');
      return null;
    }
    if(['alignPickup','alignDropoff'].includes(this.phase)){
      const settled=distance(after,this.alignmentTarget(objects))<.0015&&Math.hypot(after.vx,after.vz)<.001&&Math.abs(after.turn)<.06;
      this.stableTime=settled?this.stableTime+dt:0;
      if(this.stableTime>=.4)return this.transition(this.phase==='alignPickup'?'lowerPickup':'lowerDropoff');
    }else if(this.phase==='lowerPickup'){
      const cargo=objects.find(o=>o.id===this.cargoId);
      this.pickupCable=after.y-RIG.mount-supportHeight(cargo,this.config.box)-this.contact.point.y-this.contact.normal.y*RIG.cupHeight;
      this.cableLength=Math.min(this.cableLength+dt*.16,this.pickupCable);if(this.cableLength>=this.pickupCable)return this.transition('grip');
    }else if(this.phase==='grip'){
      this.grip=clamp(this.phaseTime/1.2,0,1);if(this.grip>=1){this.held=true;const cargo=objects.find(o=>o.id===this.cargoId),p=this.cupContact(after);this.attachment={x:p.x-cargo.x,y:this.contact.point.y,z:p.z-cargo.z};return this.transition('lift');}
    }else if(this.phase==='lift'){
      this.cableLength=Math.max(RIG.travelCable,this.cableLength-dt*.14);if(this.cableLength<=RIG.travelCable&&this.cargoPosition(after).y>RIG.rim+.08&&after.y>=RIG.travelAltitude-.001)return this.transition('approachBox');
    }else if(this.phase==='lowerDropoff'){
      const cargo=objects.find(o=>o.id===this.cargoId),base=RIG.base-cargoBottom(cargo.kind);
      const length=after.y-RIG.mount-base-this.contact.point.y-this.contact.normal.y*RIG.cupHeight;
      this.cableLength=Math.min(length,this.cableLength+dt*.12);if(this.cableLength>=length&&Math.hypot(this.swing.x,this.swing.z)<.008)return this.transition('release');
    }else if(this.phase==='release'){
      this.grip=clamp(1-this.phaseTime/.65,0,1);if(this.grip<=0){const cargo=objects.find(o=>o.id===this.cargoId),p=this.cargoPosition(after);if(cargo){cargo.x=p.x;cargo.z=p.z;}this.held=false;return this.transition('retract');}
    }else if(this.phase==='retract'){
      this.cableLength=Math.max(.08,this.cableLength-dt*.18);if(this.cableLength<=.08)return this.transition('complete');
    }
    return null;
  }
  snapshot(objects=[]){
    return {phase:this.phase,label:DELIVERY_PHASES[this.phase],active:this.active,neural:this.neural,assisted:this.assisted,cargoId:this.cargoId,held:this.held,cableLength:this.cableLength,grip:this.grip,contact:structuredClone(this.contact),attachment:this.attachment?{...this.attachment}:null,swing:{x:this.swing.x,z:this.swing.z},box:{...this.config.box},cue:this.cue(objects),failure:this.failure};
  }
}
