import * as THREE from 'three';

// Original procedural illustration. This module only consumes display signals.
export function createPilot(parent) {
  const root=new THREE.Group();root.position.set(0,.055,0);parent.add(root);
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});
  const shell=mat('#394b43'),jointMat=mat('#202d28'),eyeMat=mat('#b74236',{roughness:.25}),wingMat=mat('#cbdccc',{transparent:true,opacity:.55,side:THREE.DoubleSide});
  const brass=mat('#c9aa67',{metalness:.5}),seatMat=mat('#71876b');
  function part(geometry,material,at,scale=[1,1,1],group=root){const m=new THREE.Mesh(geometry,material);m.position.set(...at);m.scale.set(...scale);m.castShadow=true;group.add(m);return m;}
  function oval(at,scale,material= shell,group=root){return part(new THREE.SphereGeometry(1,16,10),material,at,scale,group);}
  const up=new THREE.Vector3(0,1,0);
  function rod(a,b,r,material=jointMat){const m=part(new THREE.CylinderGeometry(r,r,1,6),material,[0,0,0]);placeRod(m,a,b);return m;}
  function placeRod(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());}
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  part(new THREE.CylinderGeometry(.092,.086,.015,32),seatMat,[0,0,0]);
  oval([-.038,.055,0],[.047,.027,.030]);
  for(let i=0;i<4;i++)oval([-.068+i*.012,.055,0],[.004,.024+i*.001,.027],jointMat);
  oval([.002,.073,0],[.031,.034,.031]);
  const head=new THREE.Group();head.position.set(.040,.095,0);root.add(head);
  oval([0,0,0],[.022,.023,.025],shell,head);
  for(const side of [-1,1]){
    oval([.006,.002,side*.020],[.015,.019,.013],eyeMat,head);
    oval([.014,.010,side*.026],[.003,.004,.003],mat('#f2c8a2'),head);
    const wing=oval([-.035,.087,side*.025],[.052,.002,.016],wingMat);wing.rotation.y=side*.17;
    rod(v(.025,.066,side*.012),v(-.078,.089,side*.033),.001,brass);
    // Four bracing legs and two articulated forelegs.
    for(const x of [-.025,.005]){const a=v(x,.067,side*.024),b=v(x-.015,.042,side*.053),c=v(x+.005,.010,side*.069);rod(a,b,.003);rod(b,c,.002);oval(c.toArray(),[.008,.003,.004],jointMat);}
  }
  const antennae=[];
  for(const side of [-1,1]){const g=new THREE.Group();g.position.set(.015,.018,side*.010);head.add(g);const stalk=part(new THREE.CylinderGeometry(.001,.001,.022,5),brass,[.007,.009,side*.004],[1,1,1],g);stalk.rotation.z=-.65;oval([.014,.018,side*.008],[.004,.003,.004],jointMat,g);antennae.push(g);}
  // Open roll cage keeps the pilot readable from the arena and cockpit cameras.
  for(const side of [-1,1]){rod(v(-.085,.007,side*.066),v(-.080,.125,side*.055),.0035,brass);rod(v(-.080,.125,side*.055),v(.055,.144,side*.055),.0035,brass);}
  rod(v(-.080,.125,-.055),v(-.080,.125,.055),.0035,brass);
  const panel=part(new THREE.BoxGeometry(.018,.030,.100),jointMat,[.079,.033,0]);panel.rotation.z=-.25;
  const levers=[],legs=[];
  for(const side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(.069,.044,side*.030);root.add(pivot);
    part(new THREE.CylinderGeometry(.002,.002,.025,8),brass,[0,.0125,0],[1,1,1],pivot);
    oval([0,.025,0],[.006,.005,.006],side<0?mat('#c8df88'):mat('#dfa26f'),pivot);levers.push(pivot);
    const shoulder=v(.015,.078,side*.026),tip=v(.069,.069,side*.030),elbow=v(.040,.100,side*.044);
    legs.push({shoulder,upper:rod(shoulder,elbow,.003),lower:rod(elbow,tip,.002),knee:oval(elbow.toArray(),[.004,.004,.004],brass),tip});
  }
  const clutch=part(new THREE.BoxGeometry(.010,.006,.018),mat('#a8cc76',{emissive:'#a8cc76',emissiveIntensity:.25}),[.089,.053,0]);
  let state={forward:0,turn:0,engaged:false,contactError:0};
  function update({command={forward:0,turn:0},connected=true,hold=false,odor=false,stimulus={}}={}){
    const forward=odor?0:THREE.MathUtils.clamp(command.forward/.24,0,1),turn=odor?0:THREE.MathUtils.clamp(command.turn/.7,-1,1);
    levers[0].rotation.z=-forward*.65;levers[1].rotation.z=turn*.55;
    let contactError=0;
    levers.forEach((lever,i)=>{
      lever.updateMatrix();const tip=v(0,.025,0).applyMatrix4(lever.matrix),leg=legs[i];
      // Equal-length two-link IK with an upward bend, solved in cockpit space.
      const delta=tip.clone().sub(leg.shoulder),distance=delta.length(),length=.044;
      const axis=delta.clone().normalize(),bend=up.clone().addScaledVector(axis,-up.dot(axis)).normalize();
      const elbow=leg.shoulder.clone().addScaledVector(axis,distance/2).addScaledVector(bend,Math.sqrt(Math.max(0,length*length-distance*distance/4)));
      placeRod(leg.upper,leg.shoulder,elbow);placeRod(leg.lower,elbow,tip);leg.knee.position.copy(elbow);leg.tip.copy(tip);
      contactError=Math.max(contactError,Math.abs(leg.shoulder.distanceTo(elbow)-length),Math.abs(elbow.distanceTo(tip)-length));
    });
    const engaged=connected&&!hold&&!odor;clutch.position.x=engaged?.089:.099;clutch.material.color.set(engaged?'#a8cc76':'#dba06b');clutch.material.emissive.set(engaged?'#a8cc76':'#dba06b');
    antennae.forEach((g,i)=>g.rotation.z=-.15*(odor?0:stimulus[i?'olfactory_right':'olfactory_left']??0));
    state={forward,turn,engaged,contactError};
  }
  update();return {update,state:()=>({...state})};
}
