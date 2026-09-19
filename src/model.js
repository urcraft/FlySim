import {validateVision} from './vision-core.js';
import {validateDelivery} from './delivery-core.js';
export const STEP = 0.1;
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const initialPose = () => ({x:0,z:0,y:.65,yaw:0,vx:0,vz:0,turn:0,time:0,distance:0});
export const initialObjects = () => [
  {id:'banana-1',kind:'banana',name:'Banana 01',x:.8,z:-.6,intensity:1,range:1.25,enabled:true},
  {id:'block-1',kind:'block',name:'Block 01',x:-1.1,z:.7,intensity:0,range:1.25,enabled:false}
];

// World coordinates stop here. Decoder and flight dynamics never receive objects.
export function encodeStimulus(pose, objects) {
  let left=0,right=0;
  for(const o of objects) {
    if(!o.enabled || o.intensity<=0) continue;
    const dx=o.x-pose.x,dz=o.z-pose.z;
    // Positive yaw turns from +X toward -Z (left when facing +X).
    const bearing=Math.atan2(-dz,dx)-pose.yaw;
    const s=.95*o.intensity*Math.exp(-Math.hypot(dx,dz)/o.range)*(.25+.75*(1+Math.cos(bearing))/2);
    left+=s*(.5+.5*Math.sin(bearing)); right+=s*(.5-.5*Math.sin(bearing));
  }
  return {olfactory_left:clamp(left,0,1),olfactory_right:clamp(right,0,1),visual_left:.45*.65,visual_right:.45*.65,mechanosensory_left:0,mechanosensory_right:0};
}
export function scentAt(x,z,objects) {
  return objects.reduce((s,o)=>s+(o.enabled ? .95*o.intensity*Math.exp(-Math.hypot(o.x-x,o.z-z)/o.range):0),0);
}
export function advanceFlight(pose,command,dt=STEP) {
  const p={...pose};
  const forward=Number.isFinite(command.forward)?clamp(command.forward,0,.24):0;
  const turn=Number.isFinite(command.turn)?clamp(command.turn,-.7,.7):0;
  const count=Math.max(1,Math.ceil(dt/(1/60))),h=dt/count;
  for(let k=0;k<count;k++) {
    p.turn+=(turn-p.turn)*(1-Math.exp(-h/.25));p.yaw+=p.turn*h;
    p.vx+=(forward*Math.cos(p.yaw)-p.vx)*(1-Math.exp(-h/.35));
    p.vz+=(-forward*Math.sin(p.yaw)-p.vz)*(1-Math.exp(-h/.35));
    p.x+=p.vx*h;p.z+=p.vz*h;p.distance+=Math.hypot(p.vx,p.vz)*h;
  }
  p.y=.65;p.time+=dt;return p;
}
export function validateScene(value) {
  if(!value || value.version!==1 || !Number.isInteger(value.seed)||value.seed<0||value.seed>4294967295 || !Array.isArray(value.objects)||value.objects.length>50)throw Error('Invalid scene: expected version 1, a uint32 seed, and up to 50 objects.');
  if(value.environment!==undefined&&!['open','herning'].includes(value.environment))throw Error('Invalid environment.');
  const seen=new Set();
  const objects=value.objects.map(o=>{
    if(!o||typeof o.id!=='string'||!o.id||o.id.length>80||seen.has(o.id)||!['banana','apple','block','post'].includes(o.kind)||typeof o.name!=='string'||o.name.length>80||typeof o.enabled!=='boolean')throw Error('Invalid object identity or appearance.');
    for(const [key,lo,hi]of [['x',-3,3],['z',-3,3],['intensity',0,2],['range',.25,4]])if(!Number.isFinite(o[key])||o[key]<lo||o[key]>hi)throw Error(`Invalid object ${key}.`);
    seen.add(o.id);return {id:o.id,kind:o.kind,name:o.name,x:o.x,z:o.z,intensity:o.intensity,range:o.range,enabled:o.enabled};
  });
  return {version:1,seed:value.seed,objects,...(value.environment!==undefined?{environment:value.environment}:{}),...(value.vision!==undefined?{vision:validateVision(value.vision)}:{}),...(value.delivery!==undefined?{delivery:validateDelivery(value.delivery)}:{})};
}
