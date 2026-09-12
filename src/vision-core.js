// Controlled, achromatic silhouette experiment. This is an engineered two-field
// retina, not a recovered FlyWire retinotopic map or a biological looming circuit.
export const VISION = Object.freeze({width:48,height:12,horizontalFov:Math.PI,verticalFov:Math.PI/2,postRadius:.18,postHeight:1.4,bodyRadius:.12});
export const defaultVision = () => ({mode:'constant',avoidance:false,hold:false});
export function validateVision(value=defaultVision()) {
  if(!value||!['constant','environment','blank','swapped'].includes(value.mode)||typeof value.avoidance!=='boolean'||(value.hold!==undefined&&typeof value.hold!=='boolean'))throw Error('Invalid vision settings.');
  if(value.mode==='constant'&&value.avoidance)throw Error('Avoidance requires environment vision or a visual control.');
  return {mode:value.mode,avoidance:value.avoidance,hold:value.hold??false};
}

// Rays intersect the same upright cylinders drawn in the arena. Non-post scene
// decoration is excluded from this controlled sensory scene. Scent is irrelevant.
export function sampleRetina(pose,objects,mode='environment') {
  const {width,height,horizontalFov,verticalFov,postRadius,postHeight}=VISION;
  const pixels=new Uint8Array(width*height),posts=objects.filter(o=>o.kind==='post');
  let left=0,right=0;
  if(mode!=='blank')for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const azimuth=pose.yaw+(0.5-(x+.5)/width)*horizontalFov;
    const elevation=(.5-(y+.5)/height)*verticalFov;
    const dx=Math.cos(azimuth),dz=-Math.sin(azimuth),slope=Math.tan(elevation);
    let hit=false;
    for(const o of posts) {
      const ox=pose.x-o.x,oz=pose.z-o.z,b=ox*dx+oz*dz,c=ox*ox+oz*oz-postRadius**2;
      const disc=b*b-c;if(disc<0)continue;
      const root=Math.sqrt(disc),near=Math.max(0,-b-root),far=-b+root;
      if(far<near)continue;
      const a=pose.y+near*slope,z=pose.y+far*slope;
      if(Math.max(a,z)>=0&&Math.min(a,z)<=postHeight){hit=true;break;}
    }
    if(hit){pixels[y*width+x]=1;if(x<width/2)left++;else right++;}
  }
  const n=width*height/2;left/=n;right/=n;
  const drive=mode==='swapped'?{left:right,right:left}:{left,right};
  return {pixels,left,right,drive};
}

// Select downstream cells using ONLY fixed connectivity, before running trials.
// Each pool receives >=80% of its total absolute incoming weight as positive
// input from one visual hemisphere. All directly stimulated cells are excluded.
export function visualPools(brain) {
  const total=new Float64Array(brain.n),left=new Float64Array(brain.n),right=new Float64Array(brain.n);
  const sensory=new Set(['visual_left','visual_right','olfactory_left','olfactory_right','mechanosensory_left','mechanosensory_right'].flatMap(k=>brain.channels[k]));
  const sides=new Uint8Array(brain.n);
  for(const i of brain.channels.visual_left)sides[i]=1;
  for(const i of brain.channels.visual_right)sides[i]=2;
  for(let i=0;i<brain.n;i++)for(let e=brain.row[i];e<brain.row[i+1];e++) {
    const j=brain.col[e],w=brain.w[e];total[j]+=Math.abs(w);
    if(w>0&&sides[i]===1)left[j]+=w;
    if(w>0&&sides[i]===2)right[j]+=w;
  }
  const pools={left:[],right:[]};
  for(let i=0;i<brain.n;i++)if(!sensory.has(i)&&total[i]>0) {
    if(left[i]/total[i]>=.8)pools.left.push(i);
    else if(right[i]/total[i]>=.8)pools.right.push(i);
  }
  if(!pools.left.length||!pools.right.length)throw Error('No downstream visual pools for this graph.');
  return pools;
}
export function measureVision(fireState,pools,ticks=10) {
  return Object.fromEntries(['left','right'].map(side=>[side,pools[side].reduce((s,i)=>s+fireState[i],0)/(pools[side].length*ticks)]));
}

// Distance is used for scoring ONLY. It never enters a neural or motor readout.
export function postClearance(a,b,objects) {
  const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz;
  let clearance=Infinity;
  for(const o of objects.filter(o=>o.kind==='post')) {
    const t=length?Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.z-a.z)*dz)/length)):0;
    clearance=Math.min(clearance,Math.hypot(a.x+t*dx-o.x,a.z+t*dz-o.z)-VISION.postRadius-VISION.bodyRadius);
  }
  return clearance;
}
