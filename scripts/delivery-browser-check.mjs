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
  if((await state()).running)await page.locator('#pause').click();await page.waitForFunction(()=>!window.flyFlight.state().running);
  await page.locator('#environment').selectOption('open');
  await page.locator('#objects-tools > summary').click();
  await page.locator('[data-add=apple]').click();
  for(const [selector,value]of [['#object-x','.05'],['#object-z','0'],['#delivery-x','2.35'],['#delivery-z','-2.35']]){await page.locator(selector).fill(value);await page.locator(selector).dispatchEvent('change');}
  await page.locator('#reset').click();await page.locator('#delivery-start').click();
  let s=await state();check('mission starts with cargo as sole cue',s.delivery.phase==='approachCargo'&&s.delivery.cue.x===.05&&s.delivery.cue.name==='Cargo cue');check('active cue dome renders',s.arena.delivery.domeVisible);
  await page.locator('#pause').click();await waitDelivery('pickup',s=>s.delivery.phase==='lowerPickup');check('assistance takes authority inside cargo capture zone',(await page.locator('#run-status').textContent())==='ASSISTED CONTROL');
  await page.locator('#cup-camera').click();
  s=await waitDelivery('contact',s=>s.delivery.phase==='grip');await page.locator('#pause').click();await page.waitForFunction(()=>!window.flyFlight.state().running);s=await state();
  check('cup meets measured apple surface before lift',Math.abs(s.arena.delivery.suction[1]-s.delivery.contact.point.y)<.001);
  check('apple contact avoids stem',s.delivery.contact.point.x<-.03);
  await page.locator('#arena').screenshot({path:'test-results/suction-contact-apple.png'});
  await page.locator('#pause').click();
  s=await waitDelivery('carry',s=>s.delivery.held&&['approachBox','alignDropoff','lowerDropoff'].includes(s.delivery.phase));check('secured cargo switches cue to box',s.delivery.cue.name==='Delivery-box cue'&&s.delivery.cue.x===2.35&&s.delivery.assisted&&!s.delivery.neural);check('cargo cable retracts for travel',s.delivery.cableLength<=.046&&s.pose.y>=.849&&s.arena.delivery.cargo[1]>.355);
  await page.locator('#pilot-camera').click();await page.waitForTimeout(250);await page.locator('#arena').screenshot({path:'test-results/delivery-carrying.png'});
  await page.locator('#environment').selectOption('open');
  await waitDelivery('placement',s=>s.delivery.phase==='lowerDropoff');await page.locator('#arena').screenshot({path:'test-results/delivery-placement.png'});
  s=await waitDelivery('completion',s=>s.delivery.phase==='complete');check('cargo is released inside the box',Math.hypot(s.objects.at(-1).x-2.35,s.objects.at(-1).z+2.35)<.01&&!s.delivery.held);check('apple rests on box base',Math.abs(s.arena.delivery.cargo[1]+.0126-.0455)<.001);check('suction cup retracts after placement',s.delivery.cableLength<=.081);check('mission reports completion',(await page.locator('#delivery-status').textContent())==='Delivery complete');
  await page.locator('#environment').selectOption('herning');await page.locator('#pilot-camera').click();await page.waitForTimeout(500);
  await page.screenshot({path:'test-results/delivery-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);check('delivery controls fit narrow layout',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/delivery-mobile.png',fullPage:true});
    check('delivery sequence has no uncaught browser errors',errors.length===0);
  fs.writeFileSync('test-results/delivery-browser.json',JSON.stringify({checks,errors,state:s},null,2));console.log(`Passed ${checks.length} delivery browser checks.`);
}catch(error){await page.screenshot({path:'test-results/delivery-failure.png',fullPage:true}).catch(()=>{});fs.writeFileSync('test-results/delivery-browser.json',JSON.stringify({checks,errors,failure:error.message,state:await state().catch(()=>null)},null,2));throw error;}finally{await browser.close();}
