import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clamp,scentAt} from './model.js';
import {VISION} from './vision-core.js';
import {createPilot} from './pilot.js';
import {createEnvironment} from './environment.js';
import {RIG,supportHeight,defaultContact} from './delivery-core.js';

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra});
function mesh(geometry,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
export function createArena(host,{onSelect,onMove}) {
  const scene=new THREE.Scene();scene.background=new THREE.Color('#e4e9df');scene.fog=new THREE.Fog('#e4e9df',12,24);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.prepend(renderer.domElement);
  const camera=new THREE.PerspectiveCamera(39,1,.05,50);camera.position.set(3,3.6,4.2);
  const cockpitCamera=new THREE.PerspectiveCamera(39,1.5,.01,180);
  const inset=document.createElement('div');inset.className='pilot-inset';inset.setAttribute('role','img');inset.setAttribute('aria-label','Live cockpit close-up');
  const insetLabel=document.createElement('span');insetLabel.textContent='COCKPIT · LIVE';inset.append(insetLabel);host.append(inset);
  let insetWidth=0,insetHeight=0,insetBottom=80;
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.1,0);controls.maxPolarAngle=Math.PI*.47;controls.minDistance=2;controls.maxDistance=13;controls.enableDamping=true;controls.update();
  const hemi=new THREE.HemisphereLight(0xfaffed,0xa1b3a1,3);scene.add(hemi);
  const openArena=new THREE.Group();scene.add(openArena);
  const sun=new THREE.DirectionalLight(0xfff8e6,4);sun.position.set(2,7,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:18});sun.shadow.bias=-.0003;scene.add(sun);
  mesh(new THREE.PlaneGeometry(100,100),material('#e4e9df'),openArena).rotation.x=-Math.PI/2;
  const pad=mesh(new THREE.BoxGeometry(6.2,.12,6.2),material('#f4f4e9'),openArena,0,-.05,0);pad.receiveShadow=true;
  const grid=new THREE.GridHelper(6,12,0xbac3b5,0xd0d7c7);grid.position.y=.016;scene.add(grid);
  const border=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3,.02,-3),new THREE.Vector3(3,.02,-3),new THREE.Vector3(3,.02,3),new THREE.Vector3(-3,.02,3)]),new THREE.LineBasicMaterial({color:0x88967e}));scene.add(border);
  const landing=mesh(new THREE.RingGeometry(.22,.24,64),new THREE.MeshBasicMaterial({color:0x8c9b81,side:THREE.DoubleSide}),scene,0,.025,0);landing.rotation.x=-Math.PI/2;
  for(const x of [-1,1])for(const z of [-1,1]){const m=mesh(new THREE.BoxGeometry(.38,.015,.06),material('#617954'),openArena,x*2.7,.026,z*2.7);m.rotation.y=z*x*Math.PI/2;}
  const environment=createEnvironment(scene,renderer,openArena,sun,hemi);
  const drone=new THREE.Group();scene.add(drone);const body=new THREE.Group();body.scale.setScalar(1.35);drone.add(body);
  const shell=material('#fafbf1',{metalness:.15}),dark=material('#303c34',{metalness:.4}),green=material('#d4f178');
  const hull=mesh(new THREE.SphereGeometry(.105,32,20),shell,body);hull.scale.set(1.35,.5,1);
  const pilot=createPilot(body);
  const props=[];
  for(const x of [-1,1])for(const z of [-1,1]){
    const arm=mesh(new THREE.BoxGeometry(.23,.025,.03),shell,body,x*.07,0,z*.07);arm.rotation.y=-x*z*Math.PI/4;
    mesh(new THREE.CylinderGeometry(.023,.025,.045,20),dark,body,x*.15,.015,z*.15);
    const guard=mesh(new THREE.TorusGeometry(.085,.006,8,48),dark,body,x*.15,.04,z*.15);guard.rotation.x=Math.PI/2;
    const prop=new THREE.Group();prop.position.set(x*.15,.05,z*.15);body.add(prop);props.push(prop);
    const blade=mesh(new THREE.BoxGeometry(.145,.004,.015),material('#667567',{transparent:true,opacity:.7}),prop);blade.rotation.y=x*z*.5;
    mesh(new THREE.CylinderGeometry(.005,.005,.09,8),dark,body,x*.11,-.065,z*.10);
  }
  mesh(new THREE.SphereGeometry(.017,16,12),green,body,.13,0,0);
  mesh(new THREE.SphereGeometry(.018,16,12),dark,body,.105,-.037,0);
  mesh(new THREE.CylinderGeometry(.047,.055,.045,24),shell,body,0,-.075,0);
  mesh(new THREE.TorusGeometry(.038,.006,8,32),dark,body,0,-.1,0).rotation.x=Math.PI/2;
  const shadowRing=mesh(new THREE.RingGeometry(.08,.09,32),new THREE.MeshBasicMaterial({color:0x728566,transparent:true,opacity:.6,side:THREE.DoubleSide}),scene,0,.026,0);shadowRing.rotation.x=-Math.PI/2;
  const cable=mesh(new THREE.CylinderGeometry(.0035,.0035,1,8),dark,scene);cable.castShadow=false;
  // Cup origin is the contact lip; its local +Y axis follows the surface normal.
  const suction=new THREE.Group();scene.add(suction);
  const rubber=material('#394e49',{roughness:.85,side:THREE.DoubleSide});
  const profile=[[.019,0],[.021,.004],[.014,.010],[.012,.016],[.009,.022]].map(([x,y])=>new THREE.Vector2(x,y));
  mesh(new THREE.LatheGeometry(profile,40),rubber,suction);
  mesh(new THREE.TorusGeometry(.019,.002,8,40),rubber,suction,0,.001,0).rotation.x=Math.PI/2;
  mesh(new THREE.CylinderGeometry(.009,.01,.012,24),shell,suction,0,.028,0);
  const sealLight=mesh(new THREE.TorusGeometry(.009,.002,8,32),green,suction,0,.032,0);sealLight.rotation.x=Math.PI/2;
  mesh(new THREE.SphereGeometry(.007,16,12),dark,suction,0,RIG.cupHeight,0);
  const deliveryBox=new THREE.Group();scene.add(deliveryBox);const boxBase=mesh(new THREE.BoxGeometry(.7,.035,.7),material('#71856e',{metalness:.12}),deliveryBox,0,.028,0);boxBase.receiveShadow=true;
  const glass=material('#cfe4d8',{roughness:.15,transparent:true,opacity:.20,depthWrite:false,side:THREE.DoubleSide});
  for(const [x,z,w,d]of [[-.337,0,.025,.675],[.337,0,.025,.675],[0,-.337,.675,.025],[0,.337,.675,.025]])mesh(new THREE.BoxGeometry(w,.2,d),glass,deliveryBox,x,.145,z).castShadow=false;
  for(const x of [-.35,.35])for(const z of [-.35,.35])mesh(new THREE.CylinderGeometry(.008,.008,.23,8),dark,deliveryBox,x,.16,z);
  const boxRim=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.7,.23,.7)),new THREE.LineBasicMaterial({color:0x617667,transparent:true,opacity:.65}));boxRim.position.y=.16;deliveryBox.add(boxRim);
  const scentDome=new THREE.Group();scene.add(scentDome);
  const dome=mesh(new THREE.SphereGeometry(.72,48,24,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0xb8d98a,transparent:true,opacity:.105,depthWrite:false,side:THREE.DoubleSide}),scentDome);dome.castShadow=false;dome.receiveShadow=false;
  const domeRing=mesh(new THREE.TorusGeometry(.72,.008,8,64),new THREE.MeshBasicMaterial({color:0x8cac68,transparent:true,opacity:.5}),scentDome,0,.012,0);domeRing.rotation.x=Math.PI/2;domeRing.castShadow=false;
  const objectGroup=new THREE.Group();scene.add(objectGroup);const objectMeshes=new Map();let selected=null,objects=[],follow=false,heatVisible=false,pilotView=false,cupView=false,deliveryView={phase:'idle',box:{x:2.35,z:-2.35},cableLength:.08,grip:0,swing:{x:0,z:0}};
  const bananaAsset=new GLTFLoader().loadAsync(new URL('models/banana/bananas.glb',location.href).href).then(gltf=>gltf.scene.getObjectByName('bananas_b')??gltf.scene.children[0]);
  const selector=mesh(new THREE.RingGeometry(.22,.235,64),new THREE.MeshBasicMaterial({color:0x668441,side:THREE.DoubleSide}),scene,0,.033,0);selector.rotation.x=-Math.PI/2;
  const heatCanvas=document.createElement('canvas');heatCanvas.width=heatCanvas.height=128;const ctx=heatCanvas.getContext('2d');const heatTexture=new THREE.CanvasTexture(heatCanvas);
  const heat=mesh(new THREE.PlaneGeometry(6,6),new THREE.MeshBasicMaterial({map:heatTexture,transparent:true,depthWrite:false}),scene,0,.028,0);heat.rotation.x=-Math.PI/2;heat.visible=false;heat.castShadow=false;
  const trailPoints=[],trailGeometry=new THREE.BufferGeometry(),trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:0x7e9859,transparent:true,opacity:.65}));scene.add(trail);
  function createObject(o){
    const group=new THREE.Group();group.userData.id=o.id;
    if(o.kind==='banana'){
      bananaAsset.then(source=>{
        if(!group.parent)return;
        const fruit=source.clone(true);fruit.updateWorldMatrix(true,true);
        const initial=new THREE.Box3().setFromObject(fruit),size=initial.getSize(new THREE.Vector3());fruit.scale.setScalar(.30/Math.max(size.x,size.z));fruit.updateWorldMatrix(true,true);
        const bounds=new THREE.Box3().setFromObject(fruit),center=bounds.getCenter(new THREE.Vector3());fruit.position.set(-center.x,-bounds.min.y,-center.z);
        fruit.rotation.y=.35;fruit.traverse(child=>{if(child.isMesh){child.castShadow=true;child.receiveShadow=true;child.userData.id=o.id;}});group.add(fruit);
      }).catch(()=>{
        const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-.14,.08,0),new THREE.Vector3(-.07,.04,0),new THREE.Vector3(.05,.065,0),new THREE.Vector3(.14,.15,0)]);
        mesh(new THREE.TubeGeometry(path,24,.043,8,false),material('#e3c34f'),group);
      });
    }else if(o.kind==='apple'){
      const fruit=mesh(new THREE.SphereGeometry(.095,24,20),material('#b55039'),group,0,.1,0);fruit.scale.y=.92;
      mesh(new THREE.CylinderGeometry(.009,.013,.065,8),material('#60513c'),group,0,.20,0);
      const leaf=mesh(new THREE.SphereGeometry(.035,12,8),material('#65853f'),group,.035,.20,0);leaf.scale.set(1,.12,.45);leaf.rotation.z=.3;
    }else if(o.kind==='post'){mesh(new THREE.CylinderGeometry(VISION.postRadius,VISION.postRadius,VISION.postHeight,64),material('#252c2a'),group,0,VISION.postHeight/2,0);
    }else{mesh(new THREE.BoxGeometry(.19,.19,.19),material('#a2ac9b'),group,0,.11,0);}
    const ring=mesh(new THREE.RingGeometry(.16,.17,48),new THREE.MeshBasicMaterial({color:0x94a47e,side:THREE.DoubleSide}),group,0,.023,0);ring.rotation.x=-Math.PI/2;group.userData.marker=ring;
    const hit=mesh(new THREE.CylinderGeometry(.19,.19,.3,12),new THREE.MeshBasicMaterial({visible:false}),group,0,.13,0);hit.userData.id=o.id;
    group.traverse(child=>child.userData.id=o.id);return group;
  }
  function updateHeat(){const sources=deliveryView.cue?[deliveryView.cue]:objects;const pixels=ctx.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const s=1-Math.exp(-scentAt((x/127-.5)*6,(y/127-.5)*6,sources));const i=(y*128+x)*4;pixels.data.set([105,153,54,Math.round(s*190)],i);}ctx.putImageData(pixels,0,0);heatTexture.needsUpdate=true;}
  function updateObjects(next,selection,delivery=deliveryView){objects=next;selected=selection;deliveryView=delivery;for(const [id,g]of objectMeshes)if(!objects.some(o=>o.id===id)){objectGroup.remove(g);g.traverse(c=>{c.geometry?.dispose();c.material?.dispose();});objectMeshes.delete(id);}for(const o of objects){let g=objectMeshes.get(o.id);if(!g){g=createObject(o);objectMeshes.set(o.id,g);objectGroup.add(g);}if(!(delivery.held&&o.id===delivery.cargoId))g.position.set(o.x,supportHeight(o,delivery.box),o.z);}const o=objects.find(o=>o.id===selected);selector.visible=!!o&&!(delivery.held&&o.id===delivery.cargoId);if(o)selector.position.set(o.x,.033,o.z);deliveryBox.position.set(delivery.box.x,0,delivery.box.z);scentDome.visible=!!delivery.cue;if(delivery.cue)scentDome.position.set(delivery.cue.x,.018,delivery.cue.z);updateHeat();}
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);let dragId=null;
  function ray(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);}
  renderer.domElement.addEventListener('pointerdown',e=>{if(e.button!==0)return;ray(e);const hit=raycaster.intersectObjects(objectGroup.children,true)[0];if(hit){dragId=hit.object.userData.id;controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);onSelect(dragId);}});
  renderer.domElement.addEventListener('pointermove',e=>{if(!dragId)return;ray(e);const point=new THREE.Vector3();if(raycaster.ray.intersectPlane(floor,point))onMove(dragId,clamp(point.x,-3,3),clamp(point.z,-3,3));});
  const stopDrag=()=>{dragId=null;controls.enabled=!follow&&!pilotView;};renderer.domElement.addEventListener('pointerup',stopDrag);renderer.domElement.addEventListener('pointercancel',stopDrag);
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();insetWidth=w<500?132:Math.round(Math.min(240,w*.30));insetHeight=Math.round(insetWidth/1.5);insetBottom=w<500?h-106-insetHeight:80;inset.style.bottom=`${insetBottom}px`;inset.style.width=`${insetWidth}px`;inset.style.height=`${insetHeight}px`;cockpitCamera.aspect=insetWidth/insetHeight;cockpitCamera.updateProjectionMatrix();};new ResizeObserver(resize).observe(host);resize();
  function syncPilotView(){host.classList.toggle('pilot-view',pilotView);}
  const mountPosition=new THREE.Vector3(),cupTop=new THREE.Vector3(),cableDelta=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function contactFor(id){
    const group=objectMeshes.get(id),source=objects.find(o=>o.id===id);if(!group||!source)throw Error('Cargo is unavailable.');
    const guess=defaultContact(source.kind).point;
    group.updateWorldMatrix(true,true);
    const origin=group.localToWorld(new THREE.Vector3(guess.x,1,guess.z));
    const probe=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0));
    const visibleHit=h=>h.object!==group.userData.marker&&h.object.material.visible!==false;
    let hits=probe.intersectObject(group,true).filter(visibleHit);
    // A curved banana may have empty space under its bounding-box center.
    // Search its actual mesh for an upward-facing patch, never the invisible pick proxy.
    if(source.kind==='banana'){
      const bounds=new THREE.Box3();group.traverse(child=>{if(child.isMesh&&child!==group.userData.marker&&child.material.visible!==false)bounds.union(new THREE.Box3().setFromObject(child));});
      const candidates=[];
      if(!bounds.isEmpty())for(let i=1;i<8;i++)for(let j=1;j<8;j++){
        probe.set(new THREE.Vector3(THREE.MathUtils.lerp(bounds.min.x,bounds.max.x,i/8),bounds.max.y+.2,THREE.MathUtils.lerp(bounds.min.z,bounds.max.z,j/8)),new THREE.Vector3(0,-1,0));
        const hit=probe.intersectObject(group,true).find(visibleHit);if(!hit)continue;
        const normal=hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld));
        if(normal.y>.6)candidates.push({hit,score:normal.y-Math.hypot(hit.point.x-(bounds.min.x+bounds.max.x)/2,hit.point.z-(bounds.min.z+bounds.max.z)/2)});
      }
      candidates.sort((a,b)=>b.score-a.score);if(candidates.length)hits=[candidates[0].hit];
    }
    if(!hits.length)throw Error('Cargo surface is still loading. Please try again.');
    const hit=hits[0],point=group.worldToLocal(hit.point.clone());
    const normal=hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld));
    return {point:{x:point.x,y:point.y,z:point.z},normal:{x:normal.x,y:normal.y,z:normal.z}};
  }
  function updateGripper(delivery){
    deliveryView=delivery;mountPosition.set(drone.position.x,drone.position.y-RIG.mount,drone.position.z);
    const n=delivery.contact?.normal??{x:0,y:1,z:0},normal=new THREE.Vector3(n.x,n.y,n.z);
    cupTop.set(mountPosition.x+(delivery.swing?.x??0),mountPosition.y-delivery.cableLength,mountPosition.z+(delivery.swing?.z??0));
    suction.position.copy(cupTop).addScaledVector(normal,-RIG.cupHeight);suction.quaternion.setFromUnitVectors(up,normal);
    cableDelta.copy(cupTop).sub(mountPosition);cable.position.copy(mountPosition).addScaledVector(cableDelta,.5);cable.scale.set(1,cableDelta.length(),1);cable.quaternion.setFromUnitVectors(up,cableDelta.clone().normalize());
    sealLight.material.color.set(delivery.held?'#a9ea79':'#d4f178');
    for(const source of objects){const cargo=objectMeshes.get(source.id);if(!cargo)continue;const held=delivery.held&&source.id===delivery.cargoId;cargo.userData.marker.visible=!held;cargo.rotation.set(0,0,0);
      if(held){const a=delivery.attachment??delivery.contact.point;cargo.position.copy(suction.position).sub(new THREE.Vector3(a.x,a.y,a.z));}
      else cargo.position.set(source.x,supportHeight(source,delivery.box),source.z);
    }
    selector.visible=!!objects.find(o=>o.id===selected)&&!(delivery.held&&delivery.cargoId===selected);
    host.classList.toggle('delivery-active',delivery.active||delivery.phase==='complete');
  }
  function render(pose,visualTime,pilotSignals,delivery=deliveryView){
    drone.position.set(pose.x,pose.y,pose.z);drone.rotation.y=pose.yaw;
    body.rotation.z=-Math.hypot(pose.vx,pose.vz)*.30;body.rotation.x=pose.turn*.08;
    pilot.update(pilotSignals);props.forEach((p,i)=>p.rotation.y=visualTime*85*(i%2?1:-1));shadowRing.position.set(pose.x,.026,pose.z);drone.updateWorldMatrix(true,true);updateGripper(delivery);
    if(cupView){camera.position.copy(suction.position).add(new THREE.Vector3(-.32,.18,.38).multiplyScalar(Math.max(1,1/camera.aspect)));controls.target.copy(suction.position).add(new THREE.Vector3(0,-.04,0));camera.lookAt(controls.target);}
    else if(pilotView){
      // Heading-relative third-person view; body banking does not roll the observer.
      drone.updateWorldMatrix(true,false);
      const widthScale=Math.max(1,1/camera.aspect);
      const handling=delivery.active||delivery.phase==='complete';
      camera.position.copy(drone.localToWorld(new THREE.Vector3(handling?-1.55:-1.25,handling?.82:.65,.45).multiplyScalar(widthScale)));
      controls.target.copy(drone.localToWorld(new THREE.Vector3(.28,delivery.phase==='complete'?-.35:handling?-.16:.12,0)));
      camera.lookAt(controls.target);
    }else if(follow){
      camera.position.set(pose.x-3*Math.cos(pose.yaw),2.7,pose.z+3*Math.sin(pose.yaw));controls.target.set(pose.x,delivery.active ? .3 : .4,pose.z);camera.lookAt(controls.target);
    }else controls.update();
    renderer.setViewport(0,0,host.clientWidth,host.clientHeight);renderer.render(scene,camera);
    // The live cockpit inset follows the same accepted pose in every observer view.
    body.updateWorldMatrix(true,false);cockpitCamera.position.copy(body.localToWorld(new THREE.Vector3(.26,.22,.30)));cockpitCamera.lookAt(body.localToWorld(new THREE.Vector3(0,.108,0)));
    renderer.setScissor(12,insetBottom,insetWidth,insetHeight);renderer.setViewport(12,insetBottom,insetWidth,insetHeight);renderer.setScissorTest(true);
    renderer.shadowMap.autoUpdate=false;renderer.render(scene,cockpitCamera);renderer.shadowMap.autoUpdate=true;renderer.setScissorTest(false);renderer.setViewport(0,0,host.clientWidth,host.clientHeight);
  }
  function orbitView(){controls.minDistance=2;const interior=environment.state().selection==='herning';camera.fov=interior?58:39;camera.far=interior?180:50;camera.updateProjectionMatrix();controls.maxDistance=interior?70:13;camera.position.set(...(interior?[1.2,2.6,-5]:[3,3.6,4.2]));controls.target.set(0,.4,0);}
  async function setEnvironment(value){const pending=environment.set(value);cupView=false;follow=false;pilotView=false;syncPilotView();controls.enabled=true;orbitView();await pending;}
  return {render,updateObjects,contactFor,toggleCup(){cupView=!cupView;pilotView=false;follow=false;syncPilotView();controls.enabled=!cupView;camera.fov=39;camera.updateProjectionMatrix();if(!cupView)orbitView();return cupView;},setEnvironment,setCeiling:environment.setCeiling,toggleHeat(){heatVisible=!heatVisible;heat.visible=heatVisible;return heatVisible;},togglePilot(){cupView=false;camera.fov=pilotView?39:52;camera.updateProjectionMatrix();pilotView=!pilotView;syncPilotView();follow=false;controls.enabled=!pilotView;controls.minDistance=pilotView?.1:2;if(!pilotView)orbitView();return pilotView;},toggleCamera(){cupView=false;camera.fov=39;camera.updateProjectionMatrix();pilotView=false;syncPilotView();controls.minDistance=2;follow=!follow;controls.enabled=!follow;if(!follow)orbitView();return follow;},addTrail(p){trailPoints.push(new THREE.Vector3(p.x,.04,p.z));if(trailPoints.length>3000)trailPoints.shift();trailGeometry.setFromPoints(trailPoints);},clearTrail(){trailPoints.length=0;trailGeometry.setFromPoints([]);},state:()=>({objects:objectMeshes.size,realisticBanana:!!objectGroup.getObjectByName('bananas_b'),heatVisible,follow,pilotView,cupView,cockpitInset:true,delivery:{box:deliveryBox.position.toArray(),domeVisible:scentDome.visible,suction:suction.position.toArray(),cargo:objectMeshes.get(deliveryView.cargoId)?.position.toArray(),cableLength:deliveryView.cableLength},camera:{position:camera.position.toArray(),target:controls.target.toArray()},pilot:pilot.state(),environment:environment.state()})};
}
