import {chromium} from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1150},deviceScaleFactor:1});
const errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>window.flyFlight.state());
const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);};
const waitDelivery=async(name,predicate,timeout=600000)=>{const started=Date.now();let lastPhase='';while(Date.now()-started<timeout){const s=await state();if(s.delivery.phase!==lastPhase){lastPhase=s.delivery.phase;console.log(`${name}: ${lastPhase}`);}if(predicate(s))return s;await page.waitForTimeout(250);}throw Error(`${name} timed out in phase ${lastPhase}`);};
fs.mkdirSync('test-results',{recursive:true});
try{
  await page.goto(process.env.FLY_FLIGHT_URL||'http://127.0.0.1:5173/');
  await page.waitForFunction(()=>window.flyFlight?.state().ready&&window.flyFlight.state().arena.realisticBanana,null,{timeout:60000});
  await page.setViewportSize({width:1440,height:1150});
  if((await state()).running)await page.locator('#pause').click();await page.waitForFunction(()=>!window.flyFlight.state().running);
  for(const kind of ['banana','block']){
    const scene={version:1,seed:23,environment:'open',objects:[{id:'contact-'+kind,kind,name:kind,x:.08,z:0,intensity:1,range:1.25,enabled:true}]};
    await page.locator('#scene-file').setInputFiles({name:'contact.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(scene))});
    await page.waitForFunction(kind=>window.flyFlight.state().objects[0]?.id==='contact-'+kind,kind);
    await page.locator('#delivery-start').click();check(kind+' starts', (await state()).delivery.active||await page.locator('#notice').textContent().then(text=>{throw Error(text);}));await page.locator('#cup-camera').click();await page.locator('#pause').click();
    await waitDelivery(kind+' contact',s=>s.delivery.phase==='grip');await page.locator('#pause').click();await page.waitForFunction(()=>!window.flyFlight.state().running);
    const contact=await state();check(kind+' cup meets rendered surface',Math.abs(contact.arena.delivery.suction[1]-contact.delivery.contact.point.y)<.001);
    await page.locator('#arena').screenshot({path:'test-results/suction-contact-'+kind+'.png'});
    await page.locator('#delivery-cancel').click();
  }

  check('contact checks have no browser errors',errors.length===0);
  fs.writeFileSync('test-results/suction-contact-browser.json',JSON.stringify({checks,errors},null,2));console.log('Passed '+checks.length+' contact checks.');
}finally{await browser.close();}
