import {chromium} from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));const state=()=>page.evaluate(()=>window.flyFlight.state());const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
fs.mkdirSync('test-results',{recursive:true});
try{
  await page.goto(new URL('?experiment=odor',process.env.FLY_FLIGHT_URL||'http://127.0.0.1:4173/').href);await page.waitForFunction(()=>window.flyFlight?.state().ready);
  await page.waitForFunction(()=>window.flyFlight.state().odor.ready);
  check('odor mode holds drone and hides flight controls',!(await state()).running&&await page.locator('#pause').isDisabled());
  const hover=(await state()).pose;
  await page.locator('[data-odor="A"]').click();await page.waitForFunction(()=>!window.flyFlight.state().odor.busy&&window.flyFlight.state().odor.trialCount===1);
  check('manual pulse records downstream chart',await page.locator('.odor-bar').count()===10);check('pulse does not move drone',JSON.stringify((await state()).pose)===JSON.stringify(hover));
  await page.locator('[data-odor="mix"]').click();await page.waitForFunction(()=>!window.flyFlight.state().odor.busy);check('mixture is an unscored probe',(await page.locator('#odor-history').textContent()).includes('Unscored probe'));
  await page.locator('#odor-benchmark').click();await page.waitForFunction(()=>window.flyFlight.state().odor.trialCount>=3,null,{timeout:30000});await page.locator('#odor-cancel').click();const cancelled=(await state()).odor.trialCount;await page.waitForTimeout(200);check('cancel rejects late trial messages',!(await state()).odor.busy&&(await state()).odor.trialCount===cancelled);
  await page.locator('#odor-benchmark').click();await page.waitForFunction(()=>window.flyFlight.state().odor.summary!==null,null,{timeout:120000});const s=await state();check('complete balanced benchmark',s.odor.summary.trialCount===148&&s.odor.summary.scores.length===9);check('cut control remains at chance with ties',s.odor.summary.scores.filter(x=>x.variant==='cut').every(x=>x.accuracy===.5&&x.ties===12));check('benchmark holds drone',JSON.stringify(s.pose)===JSON.stringify(hover));
  const offline=JSON.parse(fs.readFileSync('validation/odor-benchmark.json'));check('browser matches offline benchmark',JSON.stringify(s.odor.summary.scores)===JSON.stringify(offline.scores));
  const download=page.waitForEvent('download');await page.locator('#odor-export').click();await(await download).saveAs('test-results/odor-export.json');const exported=JSON.parse(fs.readFileSync('test-results/odor-export.json'));check('export includes all trials and provenance',exported.complete&&exported.trials.length===148&&exported.profileProvenance.hashes);
  await page.screenshot({path:'test-results/odor-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});check('odor mobile layout fits',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/odor-mobile.png',fullPage:true});
  await page.locator('footer summary').click();await page.getByRole('link',{name:'Return to flight lab'}).click();await page.waitForFunction(()=>window.flyFlight?.state().ready);check('return to flight lab restores controls',(await state()).odor===null&&!await page.locator('#pause').isDisabled());await page.waitForFunction(()=>window.flyFlight.state().pose.distance>0);
  check('no browser exceptions',errors.length===0);fs.writeFileSync('test-results/odor-browser.json',JSON.stringify({checks,errors,scores:s.odor.summary.scores},null,2));console.log(`Passed ${checks.length} odor browser checks.`);
}catch(e){await page.screenshot({path:'test-results/odor-failure.png',fullPage:true});throw e;}finally{await browser.close();}
