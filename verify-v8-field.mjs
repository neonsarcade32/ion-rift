import assert from 'node:assert/strict';
import {chromium,devices} from '@playwright/test';
import {restorationActions,applyRestorationAction} from './src/restoration.js';
const browser=await chromium.launch({channel:'msedge',headless:true});
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const errors=[];
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
async function open(options){
 const p=await browser.newPage(options);
 await p.addInitScript(()=>{window.__ION_QA__=true;if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({best:1234,bestWave:5,clears:3,settings:{motion:false,quality:'low',volume:0}}));});
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await p.goto(url);await p.locator('#restoration').waitFor({timeout:30000});return p;
}
function check(s){assert.equal(s.runMode,'restoration');assert.equal(s.drones.length,0);assert.equal(s.remaining,0);}
function route(s,target,avoidTerminal){
 const obstacles=s.layout.obstacles, lifts=s.layout.lifts;
 const free=(x,z)=>Math.abs(x)<33&&Math.abs(z)<30&&!obstacles.some(o=>Math.abs(x-o.x)<o.w/2+1.1&&Math.abs(z-o.z)<o.d/2+1.1)&&!lifts.some(([a,b])=>Math.hypot(x-a,z-b)<1.4)&&(!avoidTerminal||Math.hypot(x-s.restorationTarget.x,z-s.restorationTarget.z)>2.5);
 const start=[Math.round(s.pos[0]),Math.round(s.pos[2])],end=[Math.round(target.x),Math.round(target.z)];
 const key=([x,z])=>x+','+z,q=[start],parents=new Map([[key(start),null]]);
 for(let i=0;i<q.length;i++){
  const [x,z]=q[i];if(key(q[i])===key(end))break;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n=[x+a,z+b],k=key(n);if(!parents.has(k)&&free(...n)){parents.set(k,q[i]);q.push(n);}
  }
 }
 assert.ok(parents.has(key(end)),'no ground path '+JSON.stringify(end));
 const path=[];for(let n=end;n;n=parents.get(key(n)))path.unshift(n);
 // Merge consecutive straight segments.
 return path.filter((n,i)=>i===0||i===path.length-1||path[i-1][0]!==path[i+1][0]&&path[i-1][1]!==path[i+1][1]);
}
async function walk(p,target,fieldId){
 let s=await snap(p);const path=route(s,target,!!fieldId);
 for(const [x,z] of path){
  for(let i=0;i<150;i++){
   s=await snap(p);check(s);
   if(fieldId&&s.fieldSurvey.tasks.find(t=>t.id===fieldId).visited)return;
   if(!fieldId&&s.state==='puzzle')return;
   assert.equal(s.state,'playing','unexpected terminal opening');
   const dx=x-s.pos[0],dz=z-s.pos[2];if(Math.hypot(dx,dz)<.32)break;
   const axis=Math.abs(dx)>Math.abs(dz)?0:1,d=axis===0?dx:dz,key=axis===0?(d>0?'d':'a'):(d>0?'s':'w');
   await p.keyboard.down(key);try{await p.waitForTimeout(Math.min(180,Math.max(25,Math.abs(d)*100)));}finally{await p.keyboard.up(key);}
   if(i===149)throw Error('stalled '+JSON.stringify({pos:s.pos,x,z}));
  }
 }
 throw Error('target not reached '+JSON.stringify(target));
}
function solution(initial){
 const q=[[initial,[]]],seen=new Set();
 for(let i=0;i<q.length;i++){
  const [s,path]=q[i];if(s.status==='complete')return path;
  const k=JSON.stringify([s.stage,s.values,s.targets]);if(seen.has(k))continue;seen.add(k);
  for(const a of restorationActions(s).filter(a=>!a.disabled))q.push([applyRestorationAction(s,a.id),[...path,a.id]]);
 }
 throw Error('no puzzle solution');
}
async function run(p,order,replay){
 await p.locator('#restoration').click();await p.locator('#restoreStart').click();
 let s=await snap(p);check(s);assert.equal(s.models.length,22);assert.equal(s.fieldSurvey.tasks.length,2);
 assert.ok(await p.locator('#fieldSurvey').isVisible());assert.ok(await p.locator('#explorationMap').isVisible());
 const initial=s.profile.fieldResearch,credits=s.profile.researchCareer.credits;
 for(const index of order){
  const t=s.fieldSurvey.tasks[index];assert.equal(t.y,0);assert.equal(t.visited,false);
  await walk(p,t,t.id);s=await snap(p);assert.ok(s.fieldSurvey.tasks[index].visited);assert.equal(s.state,'playing');
 }
 assert.equal(s.fieldSurvey.status,'complete');assert.deepEqual(s.profile.fieldResearch,initial);assert.equal(s.profile.researchCareer.credits,credits);
 console.log('PASS observation order',order.join(','),'no premature reward');
 await walk(p,s.restorationTarget);s=await snap(p);assert.equal(s.state,'puzzle');
 await p.locator('#puzzle-test').click();s=await snap(p);assert.equal(s.state,'puzzle');assert.match(s.restoration.feedback,/Review the remaining targets/);assert.deepEqual(s.profile.fieldResearch,initial);
 for(const id of solution(s.restoration))await p.locator('#puzzle-'+id).click();
 s=await snap(p);check(s);assert.equal(s.state,'over');assert.deepEqual(s.profile.fieldResearch.cleared,['cargo:0']);assert.equal(s.profile.researchCareer.credits,credits+(replay?0:50));
 console.log('PASS restoration',replay?'replay':'first clear','credits',s.profile.researchCareer.credits,'field record',JSON.stringify(s.profile.fieldResearch));
 await p.locator('#menu').click();
}
try{
 const p=await open({viewport:{width:960,height:640}});
 let s=await snap(p);assert.equal(s.profile.endlessBest,1234);assert.deepEqual(s.profile.fieldResearch,{version:1,cleared:[]});console.log('PASS old save migration');
 await run(p,[1,0],false);await run(p,[0,1],true);
 const expected=(await snap(p)).profile.fieldResearch;
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('ion-rift-v1')).fieldResearch),expected);
 await p.reload();await p.locator('#restoration').waitFor();assert.deepEqual((await snap(p)).profile.fieldResearch,expected);assert.equal((await snap(p)).profile.researchCareer.credits,50);console.log('PASS storage and reload');await p.close();
 const m=await open({...devices['iPhone 13']});await m.locator('#restoration').tap();await m.locator('#restoreStart').tap();await m.locator('#touch').waitFor({state:'visible'});check(await snap(m));
 for(const selector of ['#fieldSurvey','#explorationMap','#stick','#pauseBtn']){
  const loc=m.locator(selector);assert.ok(await loc.isVisible(),selector);const b=await loc.boundingBox();const v=m.viewportSize();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,selector+' outside viewport '+JSON.stringify(b));
 }
 const before=(await snap(m)).pos,b=await m.locator('#stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
 const c=await m.context().newCDPSession(m);
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-30,id:1}]});await m.waitForTimeout(450);
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok((await snap(m)).pos[2]<before[2]-.2);console.log('PASS mobile field HUD/map bounds and joystick movement');await m.close();
 assert.deepEqual(errors,[]);console.log('PASS no page errors or HTTP failures');
}finally{await browser.close();}
