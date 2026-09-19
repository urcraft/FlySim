// Adapted from urcraft/au-herning-interior c9982d5508bb9340308d95253b83745c80f6c2c3.
// See SOURCE.md for provenance and changes.
import * as THREE from 'three';
import {fromPlan,facadePlan} from './config.js';

// Visual estimates from photo 10, AU's exterior photograph and the 2025 aerial.
// s runs along the curtain wall; d is distance out from it, in metres.
// Keep the site independent of the interior for later replacement by survey data.
export const siteLayout = {
  terraceDepth: 7.8, walkDepth: 3.4,
  roadStart: 31, roadWidth: 6.4, parkingStart: 42,
};

function randomSequence(seed       ) {
  return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

function surface(kind                                  ) {
  const random=randomSequence(814+kind.length),canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d') ;
  ctx.fillStyle={grass:'#638343',paving:'#a8aaa4',asphalt:'#626567',bark:'#625d4b'}[kind];
  ctx.fillRect(0,0,512,512);
  for(let i=0;i<24000;i++){
    const light=random()>.5;
    ctx.fillStyle=light?'rgba(225,224,175,.12)':'rgba(22,34,20,.13)';
    const x=random()*512,y=random()*512;
    ctx.fillRect(x,y,kind==='grass'?1:random()*2+1,kind==='grass'?random()*6+1:2);
  }
  if(kind==='grass'){
    for(let i=0;i<65;i++){
      const x=random()*512,y=random()*512,r=20+random()*60;
      const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,i%2?'rgba(143,132,61,.1)':'rgba(38,75,32,.12)');
      gradient.addColorStop(1,'transparent');ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
  }else if(kind==='paving'){
    ctx.strokeStyle='#858a83';ctx.lineWidth=2;
    for(let y=0;y<=512;y+=128){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
      for(let x=(y/128%2)*128;x<=512;x+=256){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+128);ctx.stroke();}}
  }else if(kind==='bark'){
    ctx.strokeStyle='#393b31';ctx.lineWidth=2;
    for(let i=0;i<130;i++){const x=random()*512,y=random()*512;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*8,y+15+random()*90);ctx.stroke();}
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,roughness:1,bumpMap:map,bumpScale:kind==='grass'?.045:.012});
}

export function createSurroundings() {
  const group=new THREE.Group();group.name='Exterior context';
  const a=new THREE.Vector2(...fromPlan(facadePlan.curtainStart)),b=new THREE.Vector2(...fromPlan(facadePlan.curtainEnd));
  const along=b.clone().sub(a).normalize(),outward=new THREE.Vector2(along.y,-along.x);
  const origin=a.clone().add(b).multiplyScalar(.5);
  const point=(s       ,d       ,y       )=>new THREE.Vector3(origin.x+along.x*s+outward.x*d,y,origin.y+along.y*s+outward.y*d);
  const grass=surface('grass'),paving=surface('paving'),asphalt=surface('asphalt'),bark=surface('bark');
  const concrete=new THREE.MeshStandardMaterial({color:0xb4b5a8,roughness:.95});
  const paint=new THREE.MeshStandardMaterial({color:0xd7d8cc,roughness:1});
  const angle=-Math.atan2(along.y,along.x);
  function slab(name       ,s       ,d       ,width       ,depth       ,y       ,material               ,repeat=1) {
    const geo=new THREE.PlaneGeometry(width,depth);geo.rotateX(-Math.PI/2);
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/repeat,uv.getY(i)*depth/repeat);
    const m=new THREE.Mesh(geo,material);m.name=name;m.position.copy(point(s,d,y));m.rotation.y=angle;m.receiveShadow=true;group.add(m);return m;
  }
  function block(name       ,s       ,d       ,width       ,depth       ,height       ,y       ,material               ) {
    const m=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);m.name=name;
    m.position.copy(point(s,d,y+height/2));m.rotation.y=angle;m.receiveShadow=true;m.castShadow=true;group.add(m);return m;
  }
  // The ground is below the interior slab. Surface layers have separated heights.
  slab('Continuous campus lawn',0,22,320,260,-.18,grass,7);
  const terrace=siteLayout.terraceDepth,walk=siteLayout.walkDepth;
  slab('Paved apron outside glazing',0,terrace/2,34,terrace,-.075,paving,1.2);
  // Narrow pale paths between long grass fingers, visible in the original photo.
  for(let s=-14.6;s<15;s+=3.45){
    slab('Terrace grass strip',s,4.6,2.55,5.6,-.035,grass,7);
    block('Low stone lawn edging',s-1.32,4.6,.09,5.6,.045,-.08,concrete);
    block('Low stone lawn edging',s+1.32,4.6,.09,5.6,.045,-.08,concrete);
  }
  slab('Cross walk beyond terrace',0,terrace+walk/2,94,walk,-.09,paving,1.2);
  block('Forecourt curb',0,terrace+walk+.06,94,.12,.12,-.18,concrete);
  slab('Tree-lined pedestrian route',0,25,180,2.5,-.1,paving,1.2);
  // The foreground apron and broad lawn stay open; traffic is set farther back.
  const road=siteLayout.roadStart,rw=siteLayout.roadWidth;
  slab('Birk Centerpark road context',0,road+rw/2,220,rw,-.13,asphalt,5);
  for(const d of [road-.1,road+rw+.1])block('Road curb',0,d,220,.18,.12,-.19,concrete);
  for(let s=-108;s<108;s+=6)slab('Broken road centre marking',s,road+rw/2,2.8,.1,-.117,paint);
  slab('Opposite footpath',0,39.1,220,2.5,-.095,paving,1.2);
  const parking=siteLayout.parkingStart;
  slab('Distant parking surface',-5,parking+7,66,14,-.125,asphalt,5);
  for(let s=-36;s<=27;s+=2.6){
    slab('Parking bay divider',s,parking+2.5,.08,4.8,-.11,paint);
    slab('Parking bay divider',s,parking+11.5,.08,4.8,-.11,paint);
  }
  // Pale access paths wrap towards the side windows without crossing the atrium.
  slab('Side garden walk',26,-5,2.2,32,-.085,paving,1.2);
  slab('Side lawn cross path',36,-13,22,1.8,-.085,paving,1.2);
  const poleMaterial=new THREE.MeshStandardMaterial({color:0xc6cac4,roughness:.45,metalness:.35});
  for(const s of [-30,-7,17,42]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,5,10),poleMaterial);
    pole.name='Campus path light';pole.position.copy(point(s,27.2,2.35));pole.castShadow=true;group.add(pole);
    block('Path light head',s+.2,27.2,.52,.18,.13,4.85,poleMaterial);
  }

  // Instanced twig/leaf geometry gives parallax and irregular silhouettes without
  // loading external tree models or adding hundreds of separate draw calls.
  const random=randomSequence(27092026);
  const trees                                        =[];
  for(let i=0;i<13;i++)trees.push({s:-49+i*8.1,d:16+random()*4,h:7+random()*4,r:2.6+random()*1.2});
  for(let i=0;i<17;i++)trees.push({s:-75+i*9,d:60+random()*10,h:9+random()*6,r:3.5+random()*1.5});
  for(let i=0;i<7;i++)trees.push({s:35+random()*9,d:-31+i*7,h:8+random()*4,r:2.8+random()});
  const branchMatrices                =[],leafMatrices                =[],leafColors              =[];
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  function branch(start              ,end              ,radius       ){
    const delta=end.clone().sub(start);dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(up,delta.clone().normalize());dummy.scale.set(radius,delta.length(),radius);dummy.updateMatrix();branchMatrices.push(dummy.matrix.clone());
  }
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
  const c=shadeCanvas.getContext('2d') ,g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(23,35,16,.2)');g.addColorStop(1,'rgba(23,35,16,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
  const shade=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false});
  for(const tree of trees){
    const base=point(tree.s,tree.d,-.15),fork=base.clone().add(new THREE.Vector3(.2,tree.h*.48,.1));
    branch(base,fork,.14+tree.h*.012);
    const crowns                =[];
    for(let j=0;j<9;j++){
      const az=j*2.399+random()*.6,reach=tree.r*(.35+random()*.55);
      const end=base.clone().add(new THREE.Vector3(Math.cos(az)*reach,tree.h*(.62+random()*.28),Math.sin(az)*reach));
      branch(fork.clone().lerp(base,.15+random()*.4),end,.055+random()*.045);crowns.push(end);
      for(let k=0;k<3;k++){
        const tip=end.clone().add(new THREE.Vector3((random()-.5)*1.8,random()*1.2,(random()-.5)*1.8));branch(end,tip,.018);}
    }
    const hue=.22+random()*.075;
    for(let j=0;j<1200;j++){
      const crown=crowns[j%crowns.length],az=random()*Math.PI*2,v=random()*2-1,r=Math.cbrt(random())*tree.r*.64;
      const ring=Math.sqrt(1-v*v)*r;
      dummy.position.copy(crown).add(new THREE.Vector3(Math.cos(az)*ring,v*r*.95,Math.sin(az)*ring));
      dummy.rotation.set(random()*3,random()*6,random()*3);
      const size=.12+random()*.18;dummy.scale.set(size*1.3,size*.8,size);dummy.updateMatrix();leafMatrices.push(dummy.matrix.clone());
      leafColors.push(new THREE.Color().setHSL(hue+(random()-.5)*.035,.35+random()*.25,.055+random()*.095));
    }
    // Soft grounding shadow augments the finite-resolution directional shadow.
    slab('Soft tree ground shade',tree.s,tree.d,tree.r*3,tree.r*3,-.16,shade,tree.r*3);
  }
  const branches=new THREE.InstancedMesh(new THREE.CylinderGeometry(.65,1,1,7),bark,branchMatrices.length);branches.name='Deciduous trunks and branches';
  branchMatrices.forEach((m,i)=>branches.setMatrixAt(i,m));branches.castShadow=true;branches.receiveShadow=true;branches.computeBoundingSphere();group.add(branches);
  const leaves=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:1}),leafMatrices.length);leaves.name='Varied deciduous foliage';
  leafMatrices.forEach((m,i)=>{leaves.setMatrixAt(i,m);leaves.setColorAt(i,leafColors[i]);});leaves.castShadow=true;leaves.receiveShadow=true;leaves.computeBoundingSphere();group.add(leaves);
  return group;
}
