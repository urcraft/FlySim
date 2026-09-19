// Adapted from urcraft/au-herning-interior c9982d5508bb9340308d95253b83745c80f6c2c3.
// See SOURCE.md for provenance and changes.
import * as THREE from 'three';
import {fromPlan, facadePlan,                                              } from './config.js';
import {createMaterials} from './materials.js';
import {createSurroundings} from './surroundings.js';

export function createBuilding(config               ) {
  const root=new THREE.Group();root.name='AU Herning';
  const architecture=new THREE.Group();architecture.name='Architecture';root.add(architecture);
  const fixtures=new THREE.Group();fixtures.name='Fixed fixtures';root.add(fixtures);
  const pendants=new THREE.Group();pendants.name='Pendant lights';fixtures.add(pendants);
  const furniture=new THREE.Group();furniture.name='Furniture (future)';root.add(furniture);
  const ceiling=new THREE.Group();ceiling.name='Ceiling';root.add(ceiling);
  const mats=createMaterials();
  const mesh=(geo                     ,mat               ,parent               =architecture,name='')=>{
    const m=new THREE.Mesh(geo,mat);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const box=(size       ,pos       ,mat               ,parent               =architecture,name='')=>{
    const m=mesh(new THREE.BoxGeometry(...size),mat,parent,name);m.position.set(...pos);return m;
  };
  const beam=(a       ,b       ,width       ,mat               ,parent               =architecture)=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start);
    const m=mesh(new THREE.CylinderGeometry(width,width,d.length(),8),mat,parent);
    m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
  };
  const wall=(a       ,b       ,bottom       ,top       ,thickness       ,mat               =mats.white,parent               =architecture)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const m=box([Math.hypot(dx,dz),top-bottom,thickness],[(a[0]+b[0])/2,(top+bottom)/2,(a[1]+b[1])/2],mat,parent);
    m.rotation.y=-Math.atan2(dz,dx);return m;
  };
  const pwall=(a       ,b       ,bottom       ,top       ,thickness=.22,mat               =mats.white,parent               =architecture)=>wall(fromPlan(a),fromPlan(b),bottom,top,thickness,mat,parent);
  const planSlab=(points         ,height       ,mat               ,parent               =architecture)=>{
    const shape=new THREE.Shape(points.map(p=>{const [x,z]=fromPlan(p);return new THREE.Vector2(x,-z);}));
    const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);
    const pos=g.attributes.position;const uv=g.attributes.uv;
    for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/2.4,pos.getZ(i)/2.4);
    const m=mesh(g,mat,parent);m.position.y=height;return m;
  };
  planSlab(config.footprint,0,mats.floor).name='Stone floor, 600 mm grid';
  const roof=planSlab(config.footprint,config.ceilingHeight+.04,mats.ceiling,ceiling);
  roof.material=new THREE.MeshStandardMaterial({color:0xe7e4dd,roughness:1,side:THREE.DoubleSide});


  // Auditorium: a continuous curved wall, with a real gap below the door lintel.
  const au=config.auditorium;
  const [cx,cz]=au.centre;
  const halfDoor=Math.asin(au.doorWidth/(2*au.radius));
  const curved=(r       ,bottom       ,top       ,start       ,end       ,mat               )=>{
    const count=Math.ceil((end-start)*70),positions         =[],uv         =[],indices         =[];
    for(let i=0;i<=count;i++) {
      const t=start+(end-start)*i/count;
      for(const y of [bottom,top]) {positions.push(cx+r*Math.sin(t),y,cz-r*Math.cos(t));uv.push(t*r/3,y/3);}
      if(i<count){const j=i*2;indices.push(j,j+1,j+2,j+2,j+1,j+3);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const m=mesh(g,mat);m.material=(mat                              ).clone();(m.material                              ).side=THREE.DoubleSide;return m;
  };
  curved(au.radius,.18,au.height,halfDoor,Math.PI*2-halfDoor,mats.orange).name='Auditorium curved plaster enclosure';
  curved(au.radius,au.doorHeight,au.height,-halfDoor,halfDoor,mats.orange);
  curved(au.radius+.012,0,.18,halfDoor,Math.PI*2-halfDoor,mats.trim);
  curved(au.radius,au.height,config.ceilingHeight-.05,0,Math.PI*2,mats.interiorGlass);
  for(let t=0;t<Math.PI*2;t+=.14)beam([cx+au.radius*Math.sin(t),au.height,cz-au.radius*Math.cos(t)],[cx+au.radius*Math.sin(t),config.ceilingHeight,cz-au.radius*Math.cos(t)],.025,mats.trim);
  const doorZ=cz-Math.sqrt(au.radius**2-(au.doorWidth/2)**2);
  box([au.doorWidth,au.doorHeight,.1],[cx,au.doorHeight/2,doorZ+.18],mats.door,architecture,'Auditorium double doors');
  box([.028,au.doorHeight,.015],[cx,au.doorHeight/2,doorZ+.12],mats.steel);
  for(const s of [-1,1]) {box([.12,au.doorHeight,.33],[cx+s*(au.doorWidth/2+.05),au.doorHeight/2,doorZ+.05],mats.door);beam([cx+s*.12,.85,doorZ+.1],[cx+s*.12,1.08,doorZ+.1],.014,mats.trim);}
  const labelCanvas=document.createElement('canvas');labelCanvas.width=1024;labelCanvas.height=128;
  const context=labelCanvas.getContext('2d') ;context.clearRect(0,0,1024,128);context.fillStyle='#292521';context.font='54px Arial';context.textAlign='center';context.fillText('AUDITORIUM 2002',512,88);
  const labelTex=new THREE.CanvasTexture(labelCanvas);labelTex.colorSpace=THREE.SRGBColorSpace;
  const label=mesh(new THREE.PlaneGeometry(2.75,.34),new THREE.MeshBasicMaterial({map:labelTex,transparent:true,side:THREE.DoubleSide}),fixtures);label.position.set(cx,au.doorHeight+.27,doorZ-.025);label.rotation.y=Math.PI;

  // Measured plan grid: 6 m transverse and approximately 7.2 m longitudinal spacing.
  config.columns.forEach(([x,z],i)=>{
    const column=mesh(new THREE.CylinderGeometry(config.columnRadius,config.columnRadius,config.ceilingHeight,32),mats.white,architecture,`Column ${i+1}`);column.position.set(x,config.ceilingHeight/2,z);
    const collar=mesh(new THREE.CylinderGeometry(config.columnRadius+.012,config.columnRadius+.012,.13,32),mats.trim);collar.position.set(x,.065,z);
  });

  // Library / stair side, with genuine openings rather than a solid wall texture.
  const openingWall=(a       ,b       ,bays       ,mode                               )=>{
    const aa=fromPlan(a),bb=fromPlan(b),lerp=(t       )       =>[THREE.MathUtils.lerp(aa[0],bb[0],t),THREE.MathUtils.lerp(aa[1],bb[1],t)];
    const length=Math.hypot(bb[0]-aa[0],bb[1]-aa[1]),pier=.32/length;
    wall(aa,bb,3.05,4.15,.25);
    wall(aa,bb,7.85,8.35,.25);
    wall(aa,bb,8.35,config.ceilingHeight,.025,mode==='windows'?mats.roomWindow:mats.glass);
    wall(aa,bb,8.32,8.38,.1,mats.steel);
    for(let i=0;i<=bays;i++)wall(lerp(Math.max(0,i/bays-pier/2)),lerp(Math.min(1,i/bays+pier/2)),0,8.35,.3);
    for(let i=0;i<bays;i++){
      const p=lerp(i/bays+pier/2),q=lerp((i+1)/bays-pier/2);
      if(mode==='windows') {
        const between=(t       )       =>[THREE.MathUtils.lerp(p[0],q[0],t),THREE.MathUtils.lerp(p[1],q[1],t)];
        wall(p,q,0,.18,.22);wall(p,q,2.65,3.05,.22);
        wall(p,between(.25),.18,2.65,.22);wall(between(.75),q,.18,2.65,.22);
        wall(between(.25),between(.75),.18,2.65,.035,mats.roomWindow);
        wall(p,q,4.15,5.35,.22);wall(p,q,6.65,7.85,.22);
        wall(p,between(.08),5.35,6.65,.22);wall(between(.92),q,5.35,6.65,.22);
        wall(between(.08),between(.92),5.35,6.65,.035,mats.roomWindow);
      }else if(mode==='gallery'){
        // Photo 14 shows continuous opaque wall beneath the display,
        // including the end bay; there is no glazed opening here.
        wall(p,q,0,3.05,.25);
        wall(p,q,4.15,5.18,.2);wall(p,q,5.18,5.23,.26,mats.trim);
      }else{
        wall(p,q,0,3.05,.025,mats.glass);wall(p,q,4.15,7.85,.025,mats.glass);
        wall(p,q,5.75,5.81,.08,mats.steel);
      }
    }
  };
  openingWall([156,453],[482,323],4,'windows');
  // Right-side main wall, upper landing portal at its rear end.
  openingWall([555,325],[873,238],4,'windows');
  pwall([481,321],[555,321],0,3.87);
  pwall([481,321],[515,321],4.15,config.ceilingHeight);
  pwall([550,321],[555,321],4.15,config.ceilingHeight);
  pwall([515,321],[550,321],7.3,config.ceilingHeight);
  // End the gallery at the upper landing edge; overlapping horizontal faces
  // at gallery height otherwise compete in the depth buffer.
  planSlab([[480,240],[560,240],[560,321],[516,321],[516,326],[480,326]],config.galleryHeight,mats.white);

  // Stair plan taken from the 2025 drawing. The parallel flights shift sideways.
  const stairGroup=new THREE.Group();stairGroup.name='Offset two-flight staircase';architecture.add(stairGroup);
  const h=config.galleryHeight/(config.lowerStairCount+config.upperStairCount);
  const localPlanBox=(u0       ,v0       ,u1       ,v1       ,bottom       ,top       ,mat               )=>{
    const a=fromPlan([(u0+u1)/2,(v0+v1)/2]);
    const m=box([(u1-u0)*.047037,top-bottom,(v1-v0)*.047037],[a[0],(top+bottom)/2,a[1]],mat,stairGroup);
    m.rotation.y=Math.PI/2-21.8*Math.PI/180;return m;
  };
  for(let i=0;i<config.lowerStairCount;i++) {
    const v=527-i*58/config.lowerStairCount;
    // The stone tread replaces the top of the concrete, rather than occupying
    // the same surface (which causes view-dependent z-fighting).
    localPlanBox(484,v-58/config.lowerStairCount,513,v,0,(i+1)*h-.035,mats.white);
    localPlanBox(484,v-58/config.lowerStairCount,513,v,(i+1)*h-.035,(i+1)*h,mats.floor);
  }
  const landingH=config.lowerStairCount*h;
  localPlanBox(484,440,551,469,0,landingH-.04,mats.white);
  localPlanBox(484,440,551,469,landingH-.04,landingH,mats.floor);
  for(let i=0;i<config.upperStairCount;i++) {
    const v=440-i*69/config.upperStairCount;
    localPlanBox(521,v-69/config.upperStairCount,550,v,landingH+(i+1)*h-.07,landingH+(i+1)*h,mats.wood);
  }
  localPlanBox(517,321,555,371,config.galleryHeight-.16,config.galleryHeight,mats.white);
  const xyz=(p       ,y       )       =>{const[x,z]=fromPlan(p);return[x,y,z];};
  const railing=(a       ,b       ,ha       ,hb       )=>{
    const length=new THREE.Vector3(...xyz(a,ha)).distanceTo(new THREE.Vector3(...xyz(b,hb)));
    const n=Math.ceil(length/.95);
    for(let i=0;i<=n;i++){
      const t=i/n,p       =[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)],y=THREE.MathUtils.lerp(ha,hb,t);
      beam(xyz(p,y),xyz(p,y+1.04),.023,mats.steel,stairGroup);
    }
    beam(xyz(a,ha+1.04),xyz(b,hb+1.04),.027,mats.steel,stairGroup);
    for(const y of [.2,.4,.6,.8])beam(xyz(a,ha+y),xyz(b,hb+y),.008,mats.steel,stairGroup);
  };
  for(const u of [484,513])railing([u,527],[u,469],h,landingH);
  railing([484,469],[484,440],landingH,landingH);railing([484,440],[521,440],landingH,landingH);railing([513,469],[551,469],landingH,landingH);railing([551,469],[551,440],landingH,landingH);
  for(const u of [521,551]){
    railing([u,440],[u,371],landingH,config.galleryHeight);
    beam(xyz([u,440],landingH-.12),xyz([u,371],config.galleryHeight-.12),.085,mats.steel,stairGroup);
  }
  railing([517,371],[517,321],config.galleryHeight,config.galleryHeight);

  // Left gallery and its projecting white pier / screen wall.
  openingWall([552,706],[746,706],3,'gallery');
  planSlab([[552,706],[746,706],[746,774],[552,774]],4.13,mats.white);
  pwall([552,774],[746,774],0,config.ceilingHeight);
  pwall([552,706],[552,774],0,config.ceilingHeight);
  pwall([740,706],[746,706],0,config.ceilingHeight,.4);
  // Photo 10 and the reverse view in photo 14: this is an enclosed side
  // facade, with a deep opaque spandrel and black-framed glazing on both levels.
  // It is not the open upper gallery used behind the display wall.
  const framedPane=(a       ,b       ,bottom       ,top       ,divisions       )=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=(t       )       =>[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)];
    wall(a,b,bottom,top,.025,mats.glass).name='Side facade glass';
    for(const y of [bottom,top-.055])wall(a,b,y,y+.055,.09,mats.steel);
    for(let i=0;i<=divisions;i++){
      wall(at(Math.max(0,i/divisions-.028/length)),at(Math.min(1,i/divisions+.028/length)),bottom,top,.09,mats.steel);
    }
    wall(a,b,top-.65,top-.605,.085,mats.steel);
  };
  const sideFacade=(pa       ,pb       ,divisions       )=>{
    const a=fromPlan(pa),b=fromPlan(pb);
    wall(a,b,0,.13,.26);
    framedPane(a,b,.13,3.05,divisions);
    wall(a,b,3.05,5.18,.28).name='Opaque side facade spandrel';
    framedPane(a,b,5.18,7.85,divisions);
    wall(a,b,7.85,8.35,.28);
    framedPane(a,b,8.35,config.ceilingHeight,divisions);
  };
  // Actual plan returns: office side wall, recessed exterior glass, and the
  // side of the spiral-stair enclosure. Earlier versions glazed these returns.
  pwall(facadePlan.officeCorner,facadePlan.glassStart,0,config.ceilingHeight,.3).name='Solid office return beside display';
  sideFacade(facadePlan.glassStart,facadePlan.glassEnd,3);
  pwall(facadePlan.glassEnd,facadePlan.stairCorner,0,config.ceilingHeight,.3).name='Spiral stair enclosure return';
  // Solid end bay beside the curtain wall. Form real apertures with white
  // reveals, instead of leaving this whole area open or painting holes on it.
  const endA=fromPlan(facadePlan.stairCorner),endB=fromPlan(facadePlan.stairEnd);
  const endLength=Math.hypot(endB[0]-endA[0],endB[1]-endA[1]);
  const endAt=(s       )       =>[THREE.MathUtils.lerp(endA[0],endB[0],s/endLength),THREE.MathUtils.lerp(endA[1],endB[1],s/endLength)];
  const doorStart=fromPlan(facadePlan.stairDoorStart),doorEnd=fromPlan(facadePlan.stairDoorEnd);
  const openingCentre=((doorStart[0]+doorEnd[0])/2-endA[0])*(endB[0]-endA[0])/endLength
    +((doorStart[1]+doorEnd[1])/2-endA[1])*(endB[1]-endA[1])/endLength;
  const doorWidth=Math.hypot(doorEnd[0]-doorStart[0],doorEnd[1]-doorStart[1]);
  const piercedBand=(bottom       ,top       ,width       )=>{
    wall(endA,endAt(openingCentre-width/2),bottom,top,.3);
    wall(endAt(openingCentre+width/2),endB,bottom,top,.3);
  };
  piercedBand(0,2.45,doorWidth);
  wall(endA,endB,2.45,5.2,.3);
  piercedBand(5.2,6.65,1.2);
  wall(endA,endB,6.65,config.ceilingHeight,.3);
  // A shallow enclosed recess gives depth to the door and upper square opening;
  // the adjoining room itself is outside the scope of the atrium reconstruction.
  const endOut       =[-(endB[1]-endA[1])/endLength,(endB[0]-endA[0])/endLength];
  const recess=(s       )       =>{const p=endAt(s);return[p[0]+endOut[0]*.55,p[1]+endOut[1]*.55];};
  const recessMaterial=new THREE.MeshStandardMaterial({color:0x384139,roughness:1});
  const revealMaterial=(mats.white                              ).clone();revealMaterial.side=THREE.DoubleSide;
  for(const [bottom,top,width] of [[0,2.45,doorWidth],[5.2,6.65,1.2]]){
    const l=openingCentre-width/2,r=openingCentre+width/2;
    wall(recess(l),recess(r),bottom,top,.08,recessMaterial);
    wall(endAt(l),recess(l),bottom,top,.08);
    wall(endAt(r),recess(r),bottom,top,.08);
    const outline=[endAt(l),endAt(r),recess(r),recess(l)];
    for(const y of [bottom,top]){
      const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
      const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
      const cap=mesh(geometry,revealMaterial);cap.position.y=y;
      cap.name=y===0?'Stair doorway threshold':'Opening horizontal reveal';
    }
  }
  const displayA=fromPlan([581,703]),displayB=fromPlan([687,703]);
  wall(displayA,displayB,2.5,4.9,.10,mats.dark,fixtures).name='Wall-mounted display';
  // Passage beside the auditorium, visible beyond the left gallery.
  openingWall([369,973],[552,901],2,'exterior');

  // Full-height curtain wall: three door bays, horizontal transoms, slim black mullions.
  const ga=fromPlan(facadePlan.curtainStart),gb=fromPlan(facadePlan.curtainEnd);
  const glerp=(t       )       =>[THREE.MathUtils.lerp(ga[0],gb[0],t),THREE.MathUtils.lerp(ga[1],gb[1],t)];
  const bays=12;
  wall(ga,gb,0,config.ceilingHeight,.018,mats.glass).name='Exterior curtain glazing';
  for(let i=0;i<=bays;i++){
    const [x,z]=glerp(i/bays);box([.075,config.ceilingHeight,.13],[x,config.ceilingHeight/2,z],mats.steel);
    if(i%2===0)beam([x,0,z+.08],[x,config.ceilingHeight,z+.08],.055,mats.trim);
  }
  for(const y of [.06,2.9,5.8,8.75,9.06])wall(ga,gb,y,y+.075,.12,mats.steel);
  for(const t of [.125,.4583,.7917]){
    const center=glerp(t),len=Math.hypot(gb[0]-ga[0],gb[1]-ga[1]),dt=.48/len;
    const a=glerp(t-dt),b=glerp(t+dt);
    wall(a,b,2.3,2.43,.18,mats.steel);
    for(const q of [a,b])beam([q[0],0,q[1]+.08],[q[0],2.4,q[1]+.08],.035,mats.steel);
    wall(a,b,1.02,1.05,.16,mats.trim);
    box([.24,.105,.03],[center[0],2.58,center[1]+.1],new THREE.MeshStandardMaterial({color:0x347a55}));
  }

  // Sparse permanent pendants, repeated independently from future furniture.
  const lampPositions         =[];
  for(const x of [-6.5,-2,4.5,8])for(const z of [-6,-1,4,9])lampPositions.push([x,z]);
  // The regular grid placed a dome inside the stair landing railings.
  // Shift the complete fixture (including its suspension) into the atrium,
  // 1.3 m beyond the stair's outer plan edge, leaving ~0.8 m shade clearance.
  lampPositions[3]=fromPlan([579,448]);
  // Keep the last grid fixture in front of, rather than inside, the office block.
  lampPositions[15]=fromPlan([616,680]);
  lampPositions.forEach(([x,z],i)=>{
    const y=2.65+(i%3)*.15,r=.34+(i%4)*.055;
    beam([x,y+r,z],[x,config.ceilingHeight,z],.006,mats.trim,pendants);
    const g=new THREE.SphereGeometry(r,28,14,0,Math.PI*2,0,Math.PI/2);
    const dome=mesh(g,mats.lamp,pendants,'Pendant dome');dome.position.set(x,y,z);
    const disk=mesh(new THREE.CircleGeometry(r*.96,28),new THREE.MeshBasicMaterial({color:0xffefc7,side:THREE.DoubleSide}),pendants);disk.rotation.x=Math.PI/2;disk.position.set(x,y+.003,z);
  });
  const outside=createSurroundings();root.add(outside);
  return {root,architecture,fixtures,pendants,furniture,ceiling,outside,config};
}
