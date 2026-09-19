// Adapted from urcraft/au-herning-interior c9982d5508bb9340308d95253b83745c80f6c2c3.
// See SOURCE.md for provenance and changes.
import * as THREE from 'three';

function hash(x       ,y       ) { const v=Math.sin(x*127.1+y*311.7)*43758.5453; return v-Math.floor(v); }
function noise(x       ,y       ) {
  const ix=Math.floor(x),iy=Math.floor(y); let u=x-ix,v=y-iy;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iy),hash(ix+1,iy),u),THREE.MathUtils.lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}
function texture(kind                  ) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d') ;const data=ctx.createImageData(1024,1024);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++) {
    const i=(y*1024+x)*4;
    const n=noise(x/90,y/90)*.52+noise(x/27,y/27)*.27+noise(x/8,y/8)*.14+hash(x,y)*.07;
    if(kind==='stone') {
      const tile=hash(Math.floor(x/256),Math.floor(y/256))*7;
      const vein=Math.pow(Math.max(0,1-Math.abs(noise(x/100,y/80)-.48)*20),6)*5;
      const c=195+n*34+tile-vein;
      const grout=x%256<2 || y%256<2;
      data.data[i]=grout?146:c;data.data[i+1]=grout?143:c-5;data.data[i+2]=grout?136:c-16;
    } else {
      data.data[i]=170+n*64;data.data[i+1]=52+n*51;data.data[i+2]=19+n*30;
    }
    data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  return map;
}
export function createMaterials() {
  const stone=texture('stone'),plaster=texture('plaster');
  return {
    floor:new THREE.MeshStandardMaterial({map:stone,color:0xcfc6b4,roughness:.31,metalness:.04,bumpMap:stone,bumpScale:.009}),
    white:new THREE.MeshStandardMaterial({color:0xf0eeea,roughness:.82}),
    ceiling:new THREE.MeshStandardMaterial({color:0xe3e0d9,roughness:.95}),
    orange:new THREE.MeshStandardMaterial({map:plaster,roughness:.56,bumpMap:plaster,bumpScale:.018}),
    door:new THREE.MeshStandardMaterial({color:0xb44e19,roughness:.54}),
    steel:new THREE.MeshStandardMaterial({color:0x343e42,roughness:.38,metalness:.6}),
    trim:new THREE.MeshStandardMaterial({color:0x9c9e99,roughness:.3,metalness:.72}),
    wood:new THREE.MeshStandardMaterial({color:0x9c7950,roughness:.55}),
    glass:new THREE.MeshPhysicalMaterial({color:0xcce0e6,transparent:true,opacity:.13,roughness:.09,metalness:.1,depthWrite:false,side:THREE.DoubleSide}),
    interiorGlass:new THREE.MeshStandardMaterial({color:0x738a8f,roughness:.18,metalness:.2,transparent:true,opacity:.4}),
    roomWindow:new THREE.MeshStandardMaterial({color:0x8b9092,roughness:.65,side:THREE.DoubleSide}),
    lamp:new THREE.MeshStandardMaterial({color:0xfff8e8,roughness:.32,emissive:0xffe3a6,emissiveIntensity:.24,side:THREE.DoubleSide}),
    dark:new THREE.MeshStandardMaterial({color:0x283641,roughness:.9}),
  };
}
