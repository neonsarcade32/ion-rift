import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {restorationActions,applyRestorationAction} from './src/restoration.js';
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
await p.addInitScript(()=>{
 window.__ION_QA__=true;
 if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({
  best:1234,bestWave:5,clears:3,fieldResearch:{version:1,cleared:['garden:2']},
  researchCareer:{restored:['7']},settings:{motion:false,quality:'low',volume:0}
 }));
});
const snap=()=>p.evaluate(()=>window.__ion.snapshot());
async function shot(name){
 const dir=process.env.ION_EVIDENCE_DIR||'artifacts/v8-ecc-states';
 await mkdir(dir,{recursive:true});
 const path=dir+'/analysis-'+name+'.png';
 await p.screenshot({path});
 console.log('SCREENSHOT',path,JSON.stringify(await p.evaluate(()=>({focus:document.activeElement?.id,panel:document.querySelector('#panel')?.getBoundingClientRect().toJSON(),scroll:document.querySelector('#panel')?.scrollTop,scrollHeight:document.querySelector('#panel')?.scrollHeight}))));
}
function check(s){assert.equal(s.runMode,'restoration');assert.equal(s.drones.length,0);assert.equal(s.remaining,0);}
function route(s,target,avoidTerminal){
 const free=(x,z)=>Math.abs(x)<33&&Math.abs(z)<30&&!s.layout.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+1.1&&Math.abs(z-o.z)<o.d/2+1.1)&&!s.layout.lifts.some(([a,b])=>Math.hypot(x-a,z-b)<1.4);
 const start=[Math.round(s.pos[0]),Math.round(s.pos[2])],end=[Math.round(target.x),Math.round(target.z)];
 const key=a=>a.join(','),q=[start],parents=new Map([[key(start),null]]);
 for(let i=0;i<q.length;i++){
  const [x,z]=q[i];if(key(q[i])===key(end))break;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n=[x+a,z+b],k=key(n);
   const distance=Math.hypot(n[0]-s.restorationTarget.x,n[1]-s.restorationTarget.z);
   const previousDistance=Math.hypot(x-s.restorationTarget.x,z-s.restorationTarget.z);
   // After RETURN TO FIELD, allow departure from inside the terminal circle,
   // but once outside, never route back through it.
   if(!parents.has(k)&&free(...n)&&(!avoidTerminal||distance>2.6||(previousDistance<=2.6&&distance>previousDistance))){parents.set(k,q[i]);q.push(n);}
  }
 }
 assert.ok(parents.has(key(end)),'no route '+JSON.stringify({start,end,target}));
 const path=[];for(let n=end;n;n=parents.get(key(n)))path.unshift(n);
 return path.filter((n,i)=>i===0||i===path.length-1||path[i-1][0]!==path[i+1][0]&&path[i-1][1]!==path[i+1][1]);
}
async function walk(target,fieldId){
 let s=await snap();const path=route(s,target,!!fieldId);
 for(const [x,z] of path){
  for(let i=0;i<150;i++){
   s=await snap();check(s);
   if(fieldId&&s.fieldSurvey.tasks.find(t=>t.id===fieldId).visited)return;
   if(!fieldId&&s.state==='puzzle')return;
   assert.equal(s.state,'playing','unexpected terminal opening '+JSON.stringify(s.pos));
   const dx=x-s.pos[0],dz=z-s.pos[2];if(Math.hypot(dx,dz)<.32)break;
   const horizontal=Math.abs(dx)>Math.abs(dz),d=horizontal?dx:dz,key=horizontal?(d>0?'d':'a'):(d>0?'s':'w');
   await p.keyboard.down(key);
   try{await p.waitForTimeout(Math.min(180,Math.max(25,Math.abs(d)*100)));}finally{await p.keyboard.up(key);}
   if(i===149)throw Error('movement stalled '+JSON.stringify({pos:s.pos,x,z,target}));
  }
 }
 throw Error('target not reached '+JSON.stringify({target,pos:s.pos}));
}
function solution(initial){
 const q=[[initial,[]]],seen=new Set();
 for(let i=0;i<q.length;i++){
  const [s,path]=q[i];if(s.status==='complete')return path;
  const k=JSON.stringify([s.stage,s.values,s.targets]);if(seen.has(k))continue;seen.add(k);
  for(const a of restorationActions(s))if(!a.disabled)q.push([applyRestorationAction(s,a.id),[...path,a.id]]);
 }
 throw Error('no puzzle solution');
}
async function terminal(expected){
 const s=await snap();await walk(s.restorationTarget);
 const next=await snap();assert.equal(next.state,'puzzle');assert.equal(next.fieldAnalysis.status,expected);
 for(const o of next.fieldAnalysis.options)assert.equal(await p.locator('#analysis-'+o.id).isEnabled(),expected==='ready');
 assert.equal(await p.locator('#analysisFeedback').innerText(),next.fieldAnalysis.feedback);
 return next;
}
async function leave(){
 await p.locator('#returnField').click();
 await p.waitForTimeout(300);
 assert.equal((await snap()).state,'playing','terminal reopened before leaving its radius');
}
try{
 await p.goto(url);await p.locator('#restoration').waitFor({timeout:30000});
 console.log('BUNDLE',await p.locator('script[type=module][src]').first().getAttribute('src'));
 let s=await snap();
 assert.equal(s.profile.endlessBest,1234);
 assert.deepEqual(s.profile.fieldResearch.cleared,['garden:2']);
 assert.deepEqual(s.profile.fieldAnalysis.cleared,[]);
 assert.equal(s.profile.researchCareer.credits,50);
 await p.locator('#restoration').click();await p.locator('#restoreStart').click();
 s=await terminal('locked');
 assert.ok(s.fieldAnalysis.clues.every(c=>c.value==='Observation not collected'));
 console.log('PASS legacy records and locked analysis');
 await shot('locked');
 await leave();
 let t=s.fieldSurvey.tasks[0];await walk(t,t.id);
 s=await terminal('locked');
 assert.notEqual(s.fieldAnalysis.clues[0].value,'Observation not collected');
 assert.equal(s.fieldAnalysis.clues[1].value,'Observation not collected');
 assert.deepEqual(s.profile.fieldAnalysis.cleared,[]);
 console.log('PASS partial clue and locked controls');
 await shot('partial');
 await leave();
 t=s.fieldSurvey.tasks[1];await walk(t,t.id);
 s=await terminal('ready');
 assert.ok(s.fieldAnalysis.clues.every(c=>c.value!=='Observation not collected'));
 await shot('ready');
 await p.locator('#analysis-missing').click();s=await snap();
 assert.equal(s.fieldAnalysis.status,'ready');assert.match(s.fieldAnalysis.feedback,/try again/);
 assert.equal(await p.locator('#analysis-missing').getAttribute('aria-pressed'),'true');
 await p.locator('#analysis-extra').click();s=await snap();
 assert.equal(s.fieldAnalysis.status,'complete');assert.equal(s.fieldAnalysis.selected,'extra');
 assert.deepEqual(s.profile.fieldAnalysis.cleared,[],'premature reward');
 console.log('PASS ready, wrong answer, corrected interpretation');
 await shot('completed');
 for(const id of solution(s.restoration))await p.locator('#puzzle-'+id).click();
 s=await snap();check(s);assert.equal(s.state,'over');
 assert.deepEqual(s.profile.fieldAnalysis.cleared,['cargo:0']);
 assert.deepEqual(s.profile.fieldResearch.cleared,['cargo:0','garden:2']);
 assert.equal(s.profile.researchCareer.credits,100);
 assert.match(await p.locator('#panel').innerText(),/FIELD ANALYSIS DISTINCTION EARNED/);
 await shot('result');
 const expected=s.profile.fieldAnalysis;
 await p.locator('#menu').click();await p.reload();await p.locator('#restoration').waitFor({timeout:30000});
 s=await snap();assert.deepEqual(s.profile.fieldAnalysis,expected);
 assert.deepEqual(s.profile.fieldResearch.cleared,['cargo:0','garden:2']);
 assert.equal(s.profile.endlessBest,1234);
 assert.equal(s.profile.researchCareer.credits,100);
 assert.deepEqual(errors,[]);
 console.log('PASS restoration award, reload, old records and no page/HTTP errors');
}finally{await browser.close();}
