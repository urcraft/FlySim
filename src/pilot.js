import * as THREE from 'three';

// Original procedural illustration; these display signals never drive flight.
export function createPilot(parent) {
  const root=new THREE.Group();root.position.set(-.008,.052,0);parent.add(root);
  const v=(x,y,z)=>new THREE.Vector3(x,y,z),up=v(0,1,0);
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
  const chitin=mat('#322d26'),legMat=mat('#403529'),tipMat=mat('#211e1b'),thoraxMat=mat('#635547');
  const rimMat=mat('#859488',{metalness:.55,roughness:.4}),podMat=mat('#e7e9dc'),liner=mat('#263b37'),hardware=mat('#6c7b76',{metalness:.6});
  function mesh(geometry,material,at=[0,0,0],scale=[1,1,1],group=root){const m=new THREE.Mesh(geometry,material);m.position.set(...at);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  const sphere=new THREE.SphereGeometry(1,24,16);
  function oval(at,scale,material=chitin,group=root){return mesh(sphere,material,at,scale,group);}
  function placeRod(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());}
  function rod(a,b,r,material=legMat){const m=mesh(new THREE.CylinderGeometry(r*.6,r,1,8),material);placeRod(m,a,b);return m;}
  function curve(points,r,material,group=root){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>v(...p))),40,r,6,false),material,[0,0,0],[1,1,1],group);}
  function lines(segments,color,opacity=1,group=root){const g=new THREE.BufferGeometry().setFromPoints(segments.flat());const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));group.add(m);return m;}

  // A recessed footwell and continuous coaming merge the cockpit into the hull.
  const contour=[],positions=[],indices=[];
  for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;contour.push([Math.cos(a)*.104,.019,Math.sin(a)*.057]);for(const [r,y] of [[1,.018],[.95,.003],[.77,-.012]])positions.push(Math.cos(a)*.104*r,y,Math.sin(a)*.057*r);}
  for(let i=0;i<64;i++)for(let j=0;j<2;j++){const n=i*3+j;indices.push(n,n+3,n+1,n+1,n+3,n+4);}
  const podGeo=new THREE.BufferGeometry();podGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));podGeo.setIndex(indices);podGeo.computeVertexNormals();mesh(podGeo,mat('#e7e9dc',{side:THREE.DoubleSide}));
  curve(contour,.003,podMat);curve(contour.map(([x,y,z])=>[x,y+.001,z]),.0012,rimMat);
  const floor=mesh(new THREE.CircleGeometry(1,64),liner,[0,.006,0],[.098,.051,1]);floor.rotation.x=-Math.PI/2;
  oval([-.074,.024,0],[.019,.018,.042],liner);
  const panel=mesh(new THREE.BoxGeometry(.019,.014,.078),liner,[.075,.029,0]);panel.rotation.z=-.3;
  for(const z of [-.015,.015]){const screen=mesh(new THREE.PlaneGeometry(.010,.016),mat('#78b9a0',{emissive:'#438572',emissiveIntensity:.4}),[.072,.037,z]);screen.rotation.x=-Math.PI/2;}
  for(const z of [-.047,.047])for(const x of [-.044,.035])oval([x,.020,z],[.0018,.001,.0018],hardware);

  // Tapered abdomen with alternating ochre plates, rather than separate spheres.
  const profile=[[-.086,.001],[-.080,.009],[-.069,.017],[-.053,.022],[-.035,.023],[-.019,.018],[-.012,.010]];
  const abdomenRings=[];
  for(let i=0;i<=148;i++){const x=-.086+i*.0005;let j=0;while(j<profile.length-2&&x>profile[j+1][0])j++;const a=profile[j],b=profile[j+1],t=(x-a[0])/(b[0]-a[0]);abdomenRings.push(new THREE.Vector2(a[1]+(b[1]-a[1])*t,x));}
  const abdomenGeo=new THREE.LatheGeometry(abdomenRings,40);abdomenGeo.rotateZ(-Math.PI/2);abdomenGeo.scale(1,.77,1);abdomenGeo.translate(0,.052,0);
  const colors=[],pos=abdomenGeo.attributes.position,brown=new THREE.Color('#957447'),stripe=new THREE.Color('#322a23');
  for(let i=0;i<pos.count;i++){const c=(pos.getX(i)+.086)%.013<.003?stripe:brown;colors.push(c.r,c.g,c.b);}
  abdomenGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));mesh(abdomenGeo,mat('#ffffff',{vertexColors:true}));
  const thorax=oval([-.007,.062,0],[.027,.023,.023],thoraxMat);thorax.rotation.z=.12;oval([-.022,.077,0],[.013,.007,.019],chitin);
  for(const side of [-1,1])curve([[-.024,.079,side*.009],[-.008,.085,side*.010],[.009,.079,side*.007]],.0012,chitin);
  const bristles=[];
  for(let i=0;i<90;i++){const a=i*2.39996,b=Math.acos(1-2*(i+.5)/90),n=v(Math.sin(b)*Math.cos(a),Math.abs(Math.cos(b)),Math.sin(b)*Math.sin(a)),p=v(-.007+n.x*.027,.062+n.y*.023,n.z*.023);bristles.push([p,p.clone().addScaledVector(n,.0025+(i%5)*.0006)]);}
  lines(bristles,'#3a322a',.8);
  const head=new THREE.Group();head.position.set(.025,.074,0);head.rotation.z=-.15;root.add(head);
  oval([0,0,0],[.016,.017,.021],chitin,head);oval([.013,-.010,0],[.008,.008,.010],thoraxMat,head);oval([.018,-.017,0],[.005,.006,.005],legMat,head);
  const eyeGeo=new THREE.IcosahedronGeometry(1,3),eyeMaterial=mat('#922e24',{roughness:.52,flatShading:true});
  for(const side of [-1,1])mesh(eyeGeo,eyeMaterial,[.003,.002,side*.015],[.014,.016,.010],head);
  const antennae=[];
  for(const side of [-1,1]){
    const g=new THREE.Group();g.position.set(.014,.005,side*.008);head.add(g);oval([.003,0,0],[.004,.003,.003],thoraxMat,g);oval([.009,-.002,0],[.006,.003,.003],chitin,g);
    const hairs=[],base=v(.008,.001,0),end=v(.019,.015,side*.004);hairs.push([base,end]);for(let i=1;i<6;i++){const p=base.clone().lerp(end,i/6);hairs.push([p,p.clone().add(v(-.004,.003,side*.003))]);}lines(hairs,'#4e4231',1,g);antennae.push(g);
  }
  // Thin swept membranes with silhouette edges and branching veins.
  const wingMat=mat('#bbc8bc',{transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false,roughness:.35});
  for(const side of [-1,1]){
    const g=new THREE.Group();g.position.set(-.012,.081,side*.011);g.rotation.y=side*.15;root.add(g);
    const outline=[[0,0,0],[-.014,.001,side*.012],[-.052,0,side*.023],[-.084,-.005,side*.020],[-.090,-.006,side*.010],[-.079,-.005,side*.003],[-.027,0,-side*.003]],vertices=[];
    for(let i=1;i<outline.length-1;i++)vertices.push(...outline[0],...outline[i],...outline[i+1]);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const wing=mesh(geo,wingMat,[0,0,0],[1,1,1],g);wing.castShadow=false;
    const veins=[];for(let i=0;i<outline.length;i++)veins.push([v(...outline[i]),v(...outline[(i+1)%outline.length])]);for(const tip of [2,3,5])veins.push([v(-.006,.0005,0),v(...outline[tip])]);veins.push([v(-.040,0,side*.009),v(-.046,0,side*.021)]);lines(veins,'#78877a',.6,g);
    const a=v(-.021,.060,side*.022),b=v(-.027,.066,side*.031);rod(a,b,.001,thoraxMat);oval(b.toArray(),[.003,.003,.003],thoraxMat);
  }
  for(const side of [-1,1])for(const hind of [false,true]){
    const a=v(hind?-.022:-.005,.052,side*.017),b=v(hind?-.045:.001,.044,side*.034),c=v(hind?-.057:-.018,.014,side*.043),d=v(c.x+.009,.010,side*.045);
    rod(a,b,.0026);rod(b,c,.0016);rod(c,d,.0009,tipMat);oval(b.toArray(),[.0025,.0025,.0025],chitin);rod(d,d.clone().add(v(.006,0,-side*.003)),.0006,tipMat);
  }
  const levers=[],legs=[];
  for(const side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(.060,.028,side*.023);root.add(pivot);mesh(new THREE.CylinderGeometry(.0012,.0016,.020,8),hardware,[0,.010,0],[1,1,1],pivot);oval([0,.020,0],[.0035,.003,.0045],side<0?mat('#adc19b'):mat('#c39461'),pivot);levers.push(pivot);oval([.060,.028,side*.023],[.006,.003,.006],tipMat);
    const shoulder=v(.009,.055,side*.019),elbow=v(.029,.040,side*.039),tip=v(.060,.048,side*.023);legs.push({shoulder,upper:rod(shoulder,elbow,.0027),lower:rod(elbow,tip,.0016),knee:oval(elbow.toArray(),[.0026,.0026,.0026],chitin),tip});
  }
  const clutch=mesh(new THREE.BoxGeometry(.005,.003,.009),mat('#a8cc76',{emissive:'#a8cc76',emissiveIntensity:.3}),[.083,.038,0]);
  let state={forward:0,turn:0,engaged:false,contactError:0};
  function update({command={forward:0,turn:0},connected=true,hold=false,odor=false,stimulus={}}={}){
    const forward=odor?0:THREE.MathUtils.clamp(command.forward/.24,0,1),turn=odor?0:THREE.MathUtils.clamp(command.turn/.7,-1,1);levers[0].rotation.z=-forward*.65;levers[1].rotation.z=turn*.55;
    let contactError=0;
    levers.forEach((lever,i)=>{
      lever.updateMatrix();const tip=v(0,.020,0).applyMatrix4(lever.matrix),leg=legs[i],delta=tip.clone().sub(leg.shoulder),distance=delta.length(),length=.036;
      const axis=delta.clone().normalize(),pole=v(0,-.5,i?1:-1),bend=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      const elbow=leg.shoulder.clone().addScaledVector(axis,distance/2).addScaledVector(bend,Math.sqrt(Math.max(0,length*length-distance*distance/4)));placeRod(leg.upper,leg.shoulder,elbow);placeRod(leg.lower,elbow,tip);leg.knee.position.copy(elbow);leg.tip.copy(tip);
      contactError=Math.max(contactError,Math.abs(leg.shoulder.distanceTo(elbow)-length),Math.abs(elbow.distanceTo(tip)-length));
    });
    const engaged=connected&&!hold&&!odor;clutch.position.x=engaged?.083:.088;clutch.material.color.set(engaged?'#a8cc76':'#dba06b');clutch.material.emissive.set(engaged?'#a8cc76':'#dba06b');
    antennae.forEach((g,i)=>g.rotation.z=-.15*(odor?0:stimulus[i?'olfactory_right':'olfactory_left']??0));state={forward,turn,engaged,contactError};
  }
  update();return {update,state:()=>({...state})};
}
