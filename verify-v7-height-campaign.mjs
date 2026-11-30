import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {restorationActions,applyRestorationAction} from './src/restoration.js';
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const variants=(process.env.ION_VARIANTS||'2,3').split(',').map(Number);
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function pathTo(layout,start,end){
 const a=start.map(Math.round),b=end.map(Math.round),key=p=>p.join(',');
 const free=([x,z])=>Math.abs(x)<33.5&&Math.abs(z)<30.5&&!layout.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.85&&Math.abs(z-o.z)<o.d/2+.85)&&!layout.lifts.some(l=>dist(l,[x,z])<1.3);
 const queue=[a],prev=new Map([[key(a),null]]);let found=false;
 for(let i=0;i<queue.length;i++){const p=queue[i];if(key(p)===key(b)){found=true;break;}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+dx,p[1]+dz];if(!prev.has(key(n))&&free(n)){prev.set(key(n),p);queue.push(n);}}}
 if(!found)throw Error('No ground path '+JSON.stringify({start,end}));
 const path=[];for(let p=b;p;p=prev.get(key(p)))path.push(p);path.reverse();
 const turns=[];for(let i=1;i<path.length-1;i++){const [x,z]=path[i];if(path[i-1][0]-x!==x-path[i+1][0]||path[i-1][1]-z!==z-path[i+1][1])turns.push(path[i]);}return [...turns,end];
}
async function move(p,keys,ms){for(const k of keys)await p.keyboard.down(k);try{await p.waitForTimeout(ms);}finally{for(const k of keys)await p.keyboard.up(k);}}
async function walk(p,x,z,tolerance=.35){
 for(let i=0;i<150;i++){const s=await snap(p);if(s.state==='puzzle')return s;assert.equal(s.state,'playing');const dx=x-s.pos[0],dz=z-s.pos[2];if(Math.hypot(dx,dz)<=tolerance)return s;
 const useX=Math.abs(dx)>Math.abs(dz),delta=useX?dx:dz,key=useX?(delta>0?'d':'a'):(delta>0?'s':'w');await move(p,[key,'Shift'],Math.min(500,Math.max(25,Math.abs(delta)*78)));}
 throw Error('Walk stalled '+JSON.stringify({pos:(await snap(p)).pos,target:[x,z]}));
}
async function ground(p,end){const s=await snap(p);for(const [x,z] of pathTo(s.layout,[s.pos[0],s.pos[2]],end)){await walk(p,x,z);if((await snap(p)).state==='puzzle')return;}}
async function upper(p,target){
 let s=await snap(p);const lift=[...s.layout.lifts].sort((a,b)=>dist(a,[target.x,target.z])-dist(b,[target.x,target.z]))[0];
 const dx=target.x-lift[0],dz=target.z-lift[1],len=Math.hypot(dx,dz);const approach=[Math.round(lift[0]-dx/len*2.5),Math.round(lift[1]-dz/len*2.5)];
 await ground(p,approach);s=await snap(p);
 // Approach the lift with ordinary keys, then continue towards the deck.
 for(let i=0;i<60&&!s.liftCooldown;i++){const x=lift[0]-s.pos[0],z=lift[1]-s.pos[2];const axis=Math.abs(x)>Math.abs(z);await move(p,[axis?(x>0?'d':'a'):(z>0?'s':'w')],Math.min(85,Math.max(25,Math.max(Math.abs(x),Math.abs(z))*100)));s=await snap(p);}
 assert.ok(s.liftCooldown>0,'lift did not launch');let peak=s.pos[1];
 for(let i=0;i<80&&s.state==='playing';i++){const x=target.x-s.pos[0],z=target.z-s.pos[2],keys=[];if(Math.abs(x)>.3&&Math.abs(x)>=Math.abs(z)*.55)keys.push(x>0?'d':'a');if(Math.abs(z)>.3&&Math.abs(z)>=Math.abs(x)*.55)keys.push(z>0?'s':'w');if(keys.length)keys.push('Shift');await move(p,keys,65);s=await snap(p);peak=Math.max(peak,s.pos[1]);}
 assert.equal(s.state,'puzzle',JSON.stringify({target,lift,position:s.pos,peak,grounded:s.grounded}));assert.ok(Math.abs(s.pos[1]-target.floor-1.7)<.1);console.log('UPPER TERMINAL',s.arena,'floor',target.floor,'peak',peak.toFixed(2),'landed',s.pos);
}
function solve(initial){const queue=[[initial,[]]],seen=new Set();for(let i=0;i<queue.length;i++){const [s,plan]=queue[i];const key=JSON.stringify([s.stage,s.values]);if(seen.has(key))continue;seen.add(key);for(const a of restorationActions(s)){if(a.disabled)continue;const n=applyRestorationAction(s,a.id);if(n.status==='complete')return [...plan,a.id];queue.push([n,[...plan,a.id]]);}}throw Error('Unsolvable puzzle');}
try{
 const p=await browser.newPage({viewport:{width:960,height:640}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
 await p.addInitScript(()=>{window.__ION_QA__=true;if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({settings:{motion:false,quality:'low',volume:0}}));});
 await p.goto(url);await p.locator('#restoration').waitFor({timeout:30000});
 for(const variant of variants){await p.locator('#restoration').click();for(let i=0;i<variant;i++)await p.locator('#restoreVariant').click();await p.locator('#restoreStart').click();
  for(let stage=0;stage<3;stage++){let s=await snap(p);assert.equal(s.restorationStage,stage);assert.equal(s.restoration.variant,variant);assert.equal(s.models.length,16);assert.ok(await p.locator('#explorationMap').isVisible());assert.equal(s.drones.length,0);const t=s.restorationTarget;
   if(t.elevated)await upper(p,t);else await ground(p,[t.x,t.z]);await p.locator('#puzzle-test').waitFor({timeout:5000});s=await snap(p);const credits=s.profile.researchCareer.credits;
   await p.locator('#puzzle-test').click();s=await snap(p);assert.equal(s.restoration.status,'playing');assert.equal(s.profile.researchCareer.credits,credits);assert.match(s.restoration.feedback,/Review the remaining targets/);
   for(const id of solve(s.restoration))await p.locator('#puzzle-'+id).click();s=await snap(p);assert.equal(s.restoration.status,'complete');assert.equal(s.profile.researchCareer.credits,credits+50);await p.waitForTimeout(150);assert.equal((await snap(p)).environmentProgress[stage],1);console.log('PASS',variant,s.arena,'moves',s.restoration.moves,'credits',s.profile.researchCareer.credits);
   if(stage<2)await p.locator('#nextRestoration').click();else await p.locator('#menu').click();
  }
  await p.reload();await p.locator('#restoration').waitFor();assert.equal((await snap(p)).profile.researchCareer.restored.filter(k=>Number(k)%4===(variant+1)%4).length,3);console.log('PERSISTED VARIANT',variant);
 }
 assert.deepEqual(errors,[]);console.log('PASS all requested variants; errors',errors.length);await p.close();
}finally{await browser.close();}
