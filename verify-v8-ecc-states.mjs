import assert from 'node:assert/strict';
import { chromium, devices } from '@playwright/test';
import { mkdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const dir=resolve(process.env.ION_EVIDENCE_DIR||'artifacts/v8-ecc-states');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[],failures=[],errors=[];
const desktop={viewport:{width:1280,height:720}};
async function open(options){
 const p=await browser.newPage(options);
 await p.addInitScript(()=>{window.__ION_QA__=true;if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({settings:{quality:'low',motion:false,volume:0}}));});
 p.on('pageerror',e=>errors.push(e.message));
 return p;
}
async function shot(p,name){
 const path=resolve(dir,name+'.png');await p.screenshot({path});assert.ok((await stat(path)).size>0);
 console.log('SCREENSHOT',path);return path;
}
async function scenario(name,options,fn){
 const p=await open(options);
 try{await fn(p);results.push(name);console.log('PASS',name);}
 catch(e){failures.push({name,error:e.message});console.error('FAIL',name,e.message);await shot(p,name+'-failure').catch(()=>{});}
 finally{await p.close();}
}
const focus=p=>p.evaluate(()=>document.activeElement.id);
async function settings(p){
 await p.goto(url);await p.locator('#start').waitFor({timeout:30000});
 assert.equal(await focus(p),'start');
 await p.keyboard.press('Tab');await p.keyboard.press('Tab');assert.equal(await focus(p),'settings');await p.keyboard.press('Enter');
 for(const [id,role,name] of [['vol','slider','Sound volume'],['music','checkbox','Ambient music'],['sens','slider','Look sensitivity'],['quality','combobox','Graphics'],['motion','checkbox','Motion effects'],['flash','checkbox','Red damage edges'],['back','button','BACK']]){
  assert.ok(await p.getByRole(role,{name,exact:true}).isVisible(),name);assert.equal(await focus(p),id);
  if(id!=='back')await p.keyboard.press('Tab');
 }
 await p.keyboard.press('Tab');assert.equal(await focus(p),'vol');await p.keyboard.press('Shift+Tab');assert.equal(await focus(p),'back');
}
// Conservative contrast: composite translucent ancestor backgrounds over both
// black and white, report the lower ratio. This does not sample canvas pixels.
async function contrast(p,selectors){
 const rows=await p.evaluate(selectors=>{
  const parse=s=>{const a=s.match(/[0-9.]+/g)?.map(Number)||[];return [a[0]||0,a[1]||0,a[2]||0,a[3]??1];};
  const over=(a,b)=>a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3]));
  const lum=a=>a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
  return selectors.map(selector=>{
   const e=document.querySelector(selector);if(!e)return {selector,missing:true};
   const layers=[];for(let n=e;n;n=n.parentElement)layers.unshift(parse(getComputedStyle(n).backgroundColor));
   const fg=parse(getComputedStyle(e).color);
   const ratios=[[0,0,0],[255,255,255]].map(base=>{const bg=layers.reduce((b,a)=>over(a,b),base),a=lum(over(fg,bg)),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
   return {selector,ratio:Number(Math.min(...ratios).toFixed(2)),color:getComputedStyle(e).color};
  });
 },selectors);
 console.log('CONTRAST',JSON.stringify(rows));return rows;
}
try{
 await scenario('loading',desktop,async p=>{
  let release;const gate=new Promise(r=>release=r);
  await p.route('**/models/v8-observatory-foreground.glb',async r=>{await gate;await r.continue();});
  try{
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.getByRole('heading',{name:'Loading facility'}).waitFor({timeout:15000});
   assert.equal(await p.locator('#start').count(),0);await shot(p,'1280x720-loading');
   await p.waitForFunction(()=>{const p=document.querySelector('#assetProgress');return p&&p.value>0&&p.value<p.max;});
   assert.equal(await p.locator('#assetProgress').getAttribute('max'),'22');
   assert.match(await p.getByRole('status').filter({hasText:'facility models ready'}).innerText(),/of 22 facility models ready/);
   await shot(p,'1280x720-loading-partial');
  }finally{release();}
  await p.locator('#start').waitFor({timeout:30000});assert.equal(await p.evaluate(()=>window.__ion.snapshot().models.length),22);
  await shot(p,'1280x720-ready');
 });
 await scenario('error-retry',desktop,async p=>{
  let blocked=true;
  await p.route('**/models/v8-freight-carriage.glb',r=>blocked?r.abort():r.continue());
  await p.goto(url);await p.getByRole('heading',{name:'Unable to load facility assets'}).waitFor({timeout:30000});
  assert.equal(await focus(p),'retryLoad');assert.ok(await p.getByRole('button',{name:'RELOAD'}).isVisible());await shot(p,'1280x720-error');
  blocked=false;await p.keyboard.press('Enter');await p.locator('#start').waitFor({timeout:30000});
  assert.equal(await p.evaluate(()=>window.__ion.snapshot().models.length),22);await shot(p,'1280x720-retry-success');
 });
 await scenario('keyboard-settings',desktop,async p=>{
  await settings(p);await shot(p,'1280x720-keyboard-settings');
  await contrast(p,['.panel h2','.setting','#back']);
  await p.keyboard.press('Enter');assert.equal(await focus(p),'start');
 });
 for(const viewport of [{width:844,height:390},{width:390,height:664}]){
  const name=viewport.width+'x'+viewport.height;
  await scenario(name,{...devices['iPhone 13'],viewport,screen:viewport},async p=>{
   await p.goto(url);await p.locator('#restoration').tap();await p.locator('#restoreStart').tap();await p.locator('#touch').waitFor({state:'visible'});
   assert.ok(await p.getByRole('progressbar',{name:'Mission progress'}).isVisible());
   assert.ok(await p.getByRole('button',{name:'Pause game'}).isVisible());
   await shot(p,name+'-field-hud');
   await contrast(p,['#fieldSurvey','#missionText','#explorationMap .map-caption','#objective']);
   const selectors=['#missionMeter','#fieldSurvey','#explorationMap','#pauseBtn','#stick','#hud .top .tag:first-child','#hud .top .tag.right'];
   const rects={};
   for(const selector of selectors){
    const l=p.locator(selector);assert.ok(await l.isVisible(),selector);rects[selector]=await l.boundingBox();
   }
   console.log('RECTS',name,JSON.stringify(rects));
   const defects=[];
   for(const [k,b] of Object.entries(rects))if(b.x<-.5||b.y<-.5||b.x+b.width>viewport.width+.5||b.y+b.height>viewport.height+.5)defects.push(k+' out of bounds');
   const intersects=(a,b)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
   const keys=selectors.filter(x=>x!=='#fieldSurvey');
   for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)if(intersects(rects[keys[i]],rects[keys[j]]))defects.push(keys[i]+' overlaps '+keys[j]);
   assert.deepEqual(defects,[]);
  });
 }
 console.log('SUMMARY',JSON.stringify({results,failures,pageErrors:errors,dir}));
 assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
}finally{await browser.close();}
