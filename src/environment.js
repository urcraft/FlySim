import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Presentation only: never imported by the session, sensory encoder or workers.
export function createEnvironment(scene,renderer,openArena,sun,hemi) {
  let building,environmentMap,loading,selection='open',status='ready',error=null,ceiling=true;
  const fill=new THREE.DirectionalLight(0xe5efff,.7);fill.position.set(4,6,-14);fill.visible=false;scene.add(fill);
  async function set(value) {
    selection=value;error=null;
    if(value==='herning'&&!building){
      status='loading';
      try {
        loading??=Promise.all([import('./environments/au-herning/building.js'),import('./environments/au-herning/config.js')]).then(([{createBuilding},{buildingConfig}])=>{
          const result=createBuilding(buildingConfig);
          // Metres, Y up. Put the original lab between the central column bays.
          result.root.position.set(-.4,0,-.7);result.root.visible=false;scene.add(result.root);
          const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
          environmentMap=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();
          building=result;
        });
        await loading;
      }catch(e){loading=null;if(selection===value){status='error';error=e.message;apply(false);}return;}
    }
    status='ready';apply(selection==='herning'&&!!building);
  }
  function apply(interior){
    openArena.visible=!interior;if(building){building.root.visible=interior;building.ceiling.visible=ceiling;}
    scene.background.set(interior?'#dce5e8':'#e4e9df');scene.fog=interior?null:new THREE.Fog('#e4e9df',12,24);
    scene.environment=interior?environmentMap.texture:null;scene.environmentIntensity=.38;
    renderer.toneMappingExposure=interior?1:1.25;hemi.intensity=interior?.95:3;fill.visible=interior;
    sun.intensity=interior?2.2:4;sun.position.set(...(interior?[-12,18,-25]:[2,7,4]));
    Object.assign(sun.shadow.camera,interior?{left:-32,right:32,top:30,bottom:-30,near:.1,far:90}:{left:-5,right:5,top:5,bottom:-5,near:.5,far:18});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=interior?.035:0;
  }
  return {set,setCeiling(value){ceiling=value;if(building)building.ceiling.visible=value;},state:()=>({selection,status,error,ceiling,visible:!!building?.root.visible,offset:[-.4,0,-.7]})};
}
