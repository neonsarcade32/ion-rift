import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import './style.css';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const saved=(()=>{try{return JSON.parse(localStorage.getItem('ion-rift-v1'))||{}}catch{return {}}})();
const profile={best:0,bestWave:0,clears:0,achievements:[],...saved};
const settings={volume:.35,sensitivity:1,quality:'high',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,...saved.settings};
function persist(){try{localStorage.setItem('ion-rift-v1',JSON.stringify({...profile,settings}))}catch{}}
const scene=new T.Scene();scene.background=new T.Color(0x080d20);scene.fog=new T.FogExp2(0x080d20,.025);
const camera=new T.PerspectiveCamera(78,innerWidth/innerHeight,.08,110);
camera.rotation.order='YXZ';scene.add(camera);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){$('panel').textContent='WebGL is unavailable. Enable browser graphics acceleration and reload.';throw e;}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
$('game').append(renderer.domElement);
scene.add(new T.HemisphereLight(0x94cfff,0x28314c,2.1));
const sun=new T.DirectionalLight(0xd7e8ff,2.2);sun.position.set(12,18,8);scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({color:0x131d31}));ground.rotation.x=-Math.PI/2;scene.add(ground);
const grid=new T.GridHelper(80,40,0x28536a,0x20354e);grid.position.y=.015;scene.add(grid);
const mat=(color,emissive=0)=>new T.MeshLambertMaterial({color,emissive,emissiveIntensity:emissive?.8:0});
const wallMat=mat(0x23344e), trimMat=mat(0x125368,0x079baf), pinkMat=mat(0x6a2757,0xf22983);
const obstacles=[];
function box(w,h,d,x,y,z,m,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
function block(x,z,w,d,h){box(w,h,d,x,h/2,z,wallMat);box(w+.06,.12,d+.06,x,h+.06,z,trimMat);obstacles.push({x,z,w,d,h});}
for(const s of [-1,1]){
 box(70,5,1,0,2.5,s*32,wallMat);box(1,5,64,s*35,2.5,0,wallMat);
 box(70,.15,1.1,0,4.9,s*32,trimMat);box(1.1,.15,64,s*35,4.9,0,pinkMat);
 for(let k=-28;k<=28;k+=7){box(.25,4.3,.12,k,2.5,s*31.44,trimMat);box(.12,4.3,.25,s*34.44,2.5,k,pinkMat);}
}
for(const [x,z,w,d,h] of [[-13,-10,4,5,2.6],[13,-10,4,5,2.6],[-13,10,4,5,2.6],[13,10,4,5,2.6],[-23,0,5,3,3.2],[23,0,5,3,3.2],[0,-20,7,2,2.2],[0,20,7,2,2.2]])block(x,z,w,d,h);
for(let i=0;i<4;i++){const x=i%2?27:-27,z=i<2?-23:23;const r=new T.Mesh(new T.TorusGeometry(2,.075,8,48),i%2?pinkMat:trimMat);r.rotation.x=-Math.PI/2;r.position.set(x,.09,z);scene.add(r);box(.18,8,.18,x,4,z,i%2?pinkMat:trimMat);}
// Large architectural silhouettes and color-coded sector landmarks.
for(const side of [-1,1]){for(const z of [-23,0,23]){box(1.6,11,1.6,side*32,5.5,z,wallMat);box(.12,10,.12,side*31.15,5,z,side===1?pinkMat:trimMat);box(7,.55,1.6,side*29,10.7,z,wallMat);}}
for(const z of [-30,30]){box(10,1.1,1,0,8,z,wallMat);box(9,.12,1.1,0,8.65,z,trimMat);box(.55,5,1,-5,5.5,z,wallMat);box(.55,5,1,5,5.5,z,wallMat);}
for(let i=0;i<12;i++){const x=-29+i*5;box(2,.025,.22,x,.04,-30,trimMat);box(2,.025,.22,x,.04,30,pinkMat);}
// Batch static geometry by material, reducing arena draw calls.
const batches=new Map();for(const m of [...scene.children])if(m.isMesh&&m.geometry.type==='BoxGeometry'){m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix);if(!batches.has(m.material))batches.set(m.material,[]);batches.get(m.material).push(g);scene.remove(m);m.geometry.dispose();}for(const [material,geos] of batches){scene.add(new T.Mesh(mergeGeometries(geos),material));geos.forEach(g=>g.dispose());}
const stars=[];for(let i=0;i<220;i++){const a=i*2.39996;const radius=36+(i%13)*4;stars.push(Math.cos(a)*radius,12+(i*17%43),Math.sin(a)*radius);}const skyGeo=new T.BufferGeometry();skyGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));scene.add(new T.Points(skyGeo,new T.PointsMaterial({color:0x6488b9,size:.14,fog:false,sizeAttenuation:true})));
const center=new T.Mesh(new T.RingGeometry(5,5.12,64),new T.MeshBasicMaterial({color:0x4df9e8,side:T.DoubleSide}));center.rotation.x=-Math.PI/2;center.position.y=.035;scene.add(center);
const tools=[
 {name:'PULSE',capacity:12,delay:.24,power:1,color:0x4df9e8,range:48,desc:'Reliable single energy orb'},
 {name:'ARC',capacity:7,delay:.48,power:2,color:0xffb96a,range:36,desc:'Wide energy burst'},
 {name:'NOVA',capacity:20,delay:.12,power:.6,color:0xc48bff,range:42,desc:'Rapid light pulses'}
];
let state='menu',wave=1,score=0,combo=1,lastClear=0,shield=100,maxShield=100,selected=0,unlocked=1,charge=12,recharge=0,cooldown=0,power=1,speed=1,cleared=0,remaining=0,spawnTimer=0,elapsed=0,waveElapsed=0,objective='',noticeTimer=0,shieldCooldown=0,vy=0,yaw=0,pitch=0,held=false;
let drones=[],effects=[],keys=new Set(),joystick={x:0,y:0},lookId=null,stickId=null,fireId=null,peakCombo=1,waveStartShield=100,waveBonus=0,rechargeRate=1,comboWindow=3,hudClock=0;
const pos=new T.Vector3(0,1.7,9),direction=new T.Vector3(),ray=new T.Raycaster();
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const gadget=new T.Group();camera.add(gadget);
const shell=mat(0x263952),core=mat(0x4df9e8,0x22ddcc);
const body=box(.24,.16,.32,0,0,0,shell,gadget);const lens=new T.Mesh(new T.SphereGeometry(.085,16,12),core);lens.position.z=-.19;gadget.add(lens);for(const x of [-.15,.15])box(.045,.07,.22,x,.035,-.02,core,gadget);
const ring=new T.Mesh(new T.TorusGeometry(.115,.025,8,20),core);ring.position.z=-.17;gadget.add(ring);gadget.position.set(.42,-.39,-.75);
let ac;
function sound(kind){if(!settings.volume)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});const osc=ac.createOscillator(),gain=ac.createGain();const [f,end,dur,vol]=({pulse:[480,220,.1,.07],hit:[840,1100,.09,.09],clear:[520,1050,.18,.11],hurt:[115,55,.23,.11],upgrade:[440,880,.3,.1],recharge:[330,660,.15,.07]})[kind]||[400,200,.1,.06];osc.type=kind==='hurt'?'triangle':'sine';osc.frequency.setValueAtTime(f,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(end,ac.currentTime+dur);gain.gain.setValueAtTime(Math.max(.0001,settings.volume*vol),ac.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+dur);osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+dur);}catch{}}
const droneGeo=[new T.IcosahedronGeometry(.65,1),new T.OctahedronGeometry(.78,0),new T.DodecahedronGeometry(.85,0)],haloGeo=new T.TorusGeometry(.82,.045,8,28),orbGeo=new T.SphereGeometry(.21,12,8);
const droneMats=[mat(0x1e728d,0x126276),mat(0xa95a37,0xd46b15),mat(0x754eaa,0x9a38e1)];
const haloMats=[mat(0x4df9e8,0x4df9e8),mat(0xffb96a,0xff8c35),mat(0xd5a3ff,0xb25bff)];
function spawn(){
 const type=wave>2&&Math.random()<.26?2:wave>1&&Math.random()<.42?1:0;
 const g=new T.Group(),b=new T.Mesh(droneGeo[type],droneMats[type]),halo=new T.Mesh(haloGeo,haloMats[type]);g.add(b,halo);halo.rotation.x=Math.PI/2;halo.scale.setScalar(type===2?1.25:1);if(type===1)b.scale.set(1,.65,1);
 const orb=new T.Mesh(orbGeo,haloMats[type]);orb.position.z=.54;g.add(orb);
 let x,z;do{x=rand(-27,27);z=rand(-25,25);}while(Math.hypot(x-pos.x,z-pos.z)<11||blocked(x,z,.9));
 g.position.set(x,1.6,z);scene.add(g);
 drones.push({g,b,halo,type,integrity:[1,2,3][type]+Math.floor((wave-1)/5),speed:[2.5,4.2,1.65][type]+Math.min(wave*.13,2),phase:rand(0,7),timer:rand(.3,1),x,z});
}
function blocked(x,z,r=.45){return Math.abs(x)>34.5-r||Math.abs(z)>31.5-r||obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);}
function move(p,dx,dz,r){if(!blocked(p.x+dx,p.z,r))p.x+=dx;if(!blocked(p.x,p.z+dz,r))p.z+=dz;}
function announce(t){$('notice').textContent=t;noticeTimer=2;}
function achievement(name){if(!profile.achievements.includes(name)){profile.achievements.push(name);persist();announce('BADGE • '+name);}}
function waveStart(){state='playing';remaining=Math.min(38,4+wave*2);spawnTimer=.1;waveElapsed=0;peakCombo=1;waveStartShield=shield;waveBonus=0;objective=wave%3===0?'CHAIN • Reach ×2.5':wave%3===2?'RUSH • Under 40s':'GUARD • Keep 70% shield';announce('WAVE '+wave+' • '+objective.split(' • ')[0]);updateHUD();}
function clearScene(){for(const d of drones)scene.remove(d.g);drones=[];for(const e of effects){scene.remove(e.obj);e.obj.geometry.dispose();e.obj.material.dispose();}effects=[];}
function newRun(){clearScene();wave=1;score=0;combo=1;lastClear=-20;shield=maxShield=100;selected=0;unlocked=Math.max(1,Math.min(3,profile.bestWave>=5?3:profile.bestWave>=3?2:1));charge=tools[0].capacity;recharge=cooldown=elapsed=cleared=shieldCooldown=vy=0;power=speed=rechargeRate=1;comboWindow=3;joystick={x:0,y:0};fireId=null;core.color.setHex(tools[0].color);core.emissive.setHex(tools[0].color);pos.set(0,1.7,9);yaw=pitch=0;held=false;keys.clear();camera.position.copy(pos);camera.rotation.set(0,0,0);waveStart();hideOverlay();lock();sound('upgrade');}
function hideOverlay(){$('overlay').classList.add('hidden');$('hud').classList.remove('hidden');$('touch').classList.toggle('hidden',!touch);}
function overlay(html){$('overlay').classList.remove('hidden');$('panel').innerHTML=html;$('touch').classList.add('hidden');}
function buttons(actions){for(const [id,fn] of Object.entries(actions))$(id)?.addEventListener('click',fn);}
function menu(){state='menu';held=false;unlock();$('hud').classList.add('hidden');gadget.visible=false;clearScene();overlay('<div class="eyebrow">SECTOR 07 / ARCADE SURVIVAL</div><h1>ION <em>RIFT</em></h1><p>A neon arena full of rogue energy drones. Clear waves, build a loadout, and beat your record.</p><div class="stats"><div class="stat"><small>BEST SCORE</small><b>'+profile.best+'</b></div><div class="stat"><small>BEST WAVE</small><b>'+profile.bestWave+'</b></div><div class="stat"><small>BADGES</small><b>'+profile.achievements.length+'/5</b></div></div><div class="row"><button class="primary" id="start">ENTER ARENA</button><button id="settings">SETTINGS</button><button id="help">HOW TO PLAY</button></div><p class="instructions">WASD · Mouse · Click · Space · Shift · R · Q / 1–3 · Esc<br>Touch controls appear automatically on mobile.</p>');buttons({start:newRun,settings:()=>settingsMenu('menu'),help:helpMenu});}
function helpMenu(){overlay('<div class="eyebrow">FIELD GUIDE</div><h2>How to play</h2><p>Use energy gadgets to deactivate malfunctioning drones. Each wave offers a choice of three upgrades. Arc unlocks at wave 3 and Nova at wave 5. Chain clears quickly for a score multiplier. Every wave has a bonus goal worth extra points.</p><p class="instructions">WASD / arrows — move<br>Mouse — look around<br>Click / hold — pulse<br>Space — hop<br>Shift — dash<br>R — recharge<br>Q or 1–3 — swap gadget<br>Esc or pause button — pause<br>Touch — left joystick, right drag, action buttons</p><button id="back">BACK</button>');buttons({back:menu});}
function settingsMenu(back){overlay('<div class="eyebrow">OPTIONS</div><h2>Settings</h2><label class="setting">Sound volume <input id="vol" type="range" min="0" max="1" step=".05" value="'+settings.volume+'"></label><label class="setting">Look sensitivity <input id="sens" type="range" min=".3" max="2.5" step=".1" value="'+settings.sensitivity+'"></label><label class="setting">Graphics <select id="quality"><option value="high">High</option><option value="low">Performance</option></select></label><label class="setting">Motion effects <input id="motion" type="checkbox"></label><button id="back">BACK</button>');$('quality').value=settings.quality;$('motion').checked=settings.motion;for(const [id,key] of [['vol','volume'],['sens','sensitivity'],['quality','quality'],['motion','motion']])$(id).addEventListener('input',e=>{settings[key]=id==='motion'?e.target.checked:id==='quality'?e.target.value:Number(e.target.value);resetRenderScale();persist();});buttons({back:back==='pause'?pause:menu});}
function lock(){if(!touch&&document.pointerLockElement!==renderer.domElement){try{const p=renderer.domElement.requestPointerLock();p?.catch?.(()=>{});}catch{}}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
function pause(){if(!['playing','paused'].includes(state))return;state='paused';held=false;keys.clear();joystick={x:0,y:0};unlock();overlay('<div class="eyebrow">SIGNAL PAUSED</div><h2>Take a break</h2><p>Wave '+wave+' · Score '+score+'</p><div class="row"><button class="primary" id="resume">RESUME</button><button id="settings">SETTINGS</button><button id="restart">RESTART</button><button id="menu">MAIN MENU</button></div>');buttons({resume:()=>{state='playing';hideOverlay();lock();},settings:()=>settingsMenu('pause'),restart:newRun,menu});}
function record(){profile.best=Math.max(profile.best,score);profile.bestWave=Math.max(profile.bestWave,wave);persist();}
const upgrades=[{name:'Overcharge',desc:'Energy effect +20%',available:()=>power<3,fn:()=>power=Math.min(3,power*1.2)},{name:'Shield restore',desc:'Restore 40 shield and increase capacity by 10',fn:()=>{maxShield+=10;shield=Math.min(maxShield,shield+40)}},{name:'Flux boots',desc:'Movement speed +15%',available:()=>speed<1.8,fn:()=>speed=Math.min(1.8,speed*1.15)},{name:'Quick charge',desc:'Recharge 20% faster and restore 15 shield',available:()=>rechargeRate<2,fn:()=>{rechargeRate=Math.min(2,rechargeRate*1.2);shield=Math.min(maxShield,shield+15)}},{name:'Fortify',desc:'Maximum shield +25, restore 25',fn:()=>{maxShield+=25;shield+=25}},{name:'Flow state',desc:'Combo lasts 1 second longer',available:()=>comboWindow<6,fn:()=>comboWindow+=1}];
function nextWave(){state='upgrade';const met=wave%3===0?peakCombo>=2.5:wave%3===2?waveElapsed<=40:shield>=maxShield*.7;waveBonus=met?250*wave:0;score+=waveBonus;record();unlock();held=false;keys.clear();profile.clears++;persist();if(wave===1)achievement('First wave');if(wave===5)achievement('Rift runner');if(wave===10)achievement('Sector champion');const pool=upgrades.filter(u=>!u.available||u.available());for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}const options=pool.slice(0,3);overlay('<div class="eyebrow">WAVE '+wave+' COMPLETE</div><h2>Choose a boost</h2><p>Score '+score+' · '+Math.round(waveElapsed)+'s · '+(waveBonus?'BONUS +'+waveBonus:'Bonus missed')+'</p>'+options.map((u,i)=>'<button class="choice" id="upgrade'+i+'"><b>'+u.name+'</b><span>'+u.desc+'</span></button>').join(''));options.forEach((u,i)=>$('upgrade'+i).onclick=()=>{u.fn();wave++;if(wave===3||wave===5){unlocked=Math.max(unlocked,wave===3?2:3);select(unlocked-1);}waveStart();hideOverlay();lock();sound('upgrade');});}
function gameOver(){state='over';record();unlock();held=false;keys.clear();overlay('<div class="eyebrow">SIGNAL LOST</div><h2>Run complete</h2><div class="stats"><div class="stat"><small>SCORE</small><b>'+score+'</b></div><div class="stat"><small>WAVE</small><b>'+wave+'</b></div><div class="stat"><small>DRONES CLEARED</small><b>'+cleared+'</b></div></div><p>Personal best: '+profile.best+'</p><div class="row"><button id="retry" class="primary">PLAY AGAIN</button><button id="menu">MAIN MENU</button></div>');buttons({retry:newRun,menu});}
function select(i){if(i<0||i>=unlocked||i===selected)return;const fraction=charge/tools[selected].capacity;selected=i;charge=Math.floor(fraction*tools[i].capacity);cooldown=Math.max(cooldown,.25);core.color.setHex(tools[i].color);core.emissive.setHex(tools[i].color);announce(tools[i].name);}
function reload(){if(state==='playing'&&charge<tools[selected].capacity&&!recharge){recharge=.85/rechargeRate;sound('recharge');}}
function burst(p,color){const obj=new T.Mesh(new T.IcosahedronGeometry(.26,0),new T.MeshBasicMaterial({color,transparent:true}));obj.position.copy(p);scene.add(obj);effects.push({obj,life:.35,max:.35,grow:true});}
function fire(){if(state!=='playing'||cooldown>0||recharge>0)return;if(charge<=0){reload();return;}const t=tools[selected];charge--;cooldown=t.delay;sound('pulse');camera.updateMatrixWorld();camera.getWorldDirection(direction);ray.set(camera.position,direction);ray.far=t.range;
 const candidates=drones.map(d=>({d,dist:d.g.position.distanceTo(camera.position),angle:d.g.position.clone().sub(camera.position).normalize().dot(direction)})).filter(x=>x.dist<t.range&&x.angle>(selected===1?.982:.997)).sort((a,b)=>a.dist-b.dist);
 const end=camera.position.clone().addScaledVector(direction,Math.min(t.range,18));let hit=false;
 for(const c of candidates.slice(0,selected===1?3:1)){const d=c.d;d.integrity-=t.power*power;burst(d.g.position,t.color);end.copy(d.g.position);hit=true;if(d.integrity<=0){scene.remove(d.g);drones.splice(drones.indexOf(d),1);combo=elapsed-lastClear<comboWindow?Math.min(5,combo+.25):1;lastClear=elapsed;peakCombo=Math.max(peakCombo,combo);score+=Math.round((100+d.type*50)*combo);cleared++;sound('clear');if(cleared===1)achievement('First signal');if(combo>=3)achievement('Chain reaction');}}
 const start=new T.Vector3(.22,-.19,-.6).applyMatrix4(camera.matrixWorld);const line=new T.Line(new T.BufferGeometry().setFromPoints([start,end]),new T.LineBasicMaterial({color:t.color,transparent:true,opacity:.9}));scene.add(line);effects.push({obj:line,life:.10,max:.10});if(hit){sound('hit');$('reticle').classList.add('hit');}if(settings.motion)gadget.position.z=-.66;if(!charge)reload();}
function updateHUD(){$('wave').textContent='WAVE '+String(wave).padStart(2,'0');$('objective').textContent=objective+' · '+(remaining+drones.length)+' left'+(wave%3===2?' · '+Math.max(0,Math.ceil(40-waveElapsed))+'s':'');$('score').textContent=String(score).padStart(6,'0');$('combo').textContent='×'+combo.toFixed(2);$('hp').textContent=Math.ceil(shield);$('hpbar').style.width=(shield/maxShield*100)+'%';$('toolname').textContent=tools[selected].name;$('charge').textContent=charge+' / '+tools[selected].capacity;$('reloadstate').textContent=recharge?'RECHARGING…':(touch?'↻ • Recharge':'R • Recharge');}
function look(dx,dy){yaw-=dx*.0022*settings.sensitivity;pitch=clamp(pitch-dy*.0022*settings.sensitivity,-1.35,1.35);}
function tick(dt){
 elapsed+=dt;waveElapsed+=dt;cooldown=Math.max(0,cooldown-dt);if(recharge>0){recharge-=dt;if(recharge<=0){recharge=0;charge=tools[selected].capacity;}}if(elapsed-lastClear>comboWindow)combo=1;
 shieldCooldown=Math.max(0,shieldCooldown-dt);if(!shieldCooldown)shield=Math.min(maxShield,shield+dt*2.5);
 let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joystick.x,z=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joystick.y;
 const len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;const v=7*speed*(keys.has('shift')?1.55:1);move(pos,(x*Math.cos(yaw)+z*Math.sin(yaw))*v*dt,(-x*Math.sin(yaw)+z*Math.cos(yaw))*v*dt,.45);
 vy-=19*dt;pos.y+=vy*dt;if(pos.y<1.7){pos.y=1.7;vy=0;}camera.position.copy(pos);if(settings.motion&&Math.hypot(x,z)>.1)camera.position.y+=Math.sin(elapsed*10)*.035;camera.rotation.set(pitch,yaw,0);
 if(held)fire();gadget.position.z+=( -.75-gadget.position.z)*Math.min(1,dt*18);
 if(remaining>0){spawnTimer-=dt;if(spawnTimer<=0&&drones.length<Math.min(14,5+wave)){spawn();remaining--;spawnTimer=Math.max(.32,(wave%3===2?.65:1.1)-wave*.045);}}
 for(const d of drones){const dx=pos.x-d.x,dz=pos.z-d.z,dist=Math.hypot(dx,dz);if(dist>1.15){const p={x:d.x,z:d.z};const step=d.speed*dt;const a=Math.atan2(dz,dx);const swing=d.type===1?Math.sin(elapsed*3+d.phase)*.45:0;move(p,Math.cos(a+swing)*step,Math.sin(a+swing)*step,.7);if(Math.hypot(p.x-d.x,p.z-d.z)<step*.12)move(p,Math.cos(a+1.3)*step,Math.sin(a+1.3)*step,.7);d.x=p.x;d.z=p.z;}d.g.position.set(d.x,1.65+Math.sin(elapsed*3+d.phase)*.22,d.z);d.b.rotation.y+=dt;d.halo.rotation.z+=dt*1.5;d.timer-=dt;if(dist<1.8&&d.timer<=0){shield=Math.max(0,shield-(d.type===2?14:8)-Math.min(wave,8));shieldCooldown=4;d.timer=1.2;sound('hurt');if(settings.motion){$('hurt').style.opacity='.48';setTimeout(()=>$('hurt').style.opacity='0',130);}}}
 if(shield<=0){gameOver();return;}if(!remaining&&!drones.length){nextWave();return;}hudClock+=dt;if(hudClock>=.08){hudClock=0;updateHUD();}
}
let renderScale=1,frameCount=0,frameMs=0;function resetRenderScale(){renderScale=settings.quality==='low'?.75:Math.min(devicePixelRatio,1.25);renderer.setPixelRatio(renderScale);frameCount=frameMs=0;}let last=performance.now();function frame(now){requestAnimationFrame(frame);const actual=(now-last)/1000,dt=Math.min(.12,actual);last=now;if(state==='playing'){gadget.visible=true;let left=dt;while(left>0&&state==='playing'){const step=Math.min(.033,left);tick(step);left-=step;}frameCount++;frameMs+=actual*1000;if(frameCount>=20){const avg=frameMs/frameCount;const next=avg>28?Math.max(.5,renderScale*.8):avg<15&&settings.quality==='high'?Math.min(Math.min(devicePixelRatio,1.25),renderScale*1.08):renderScale;if(Math.abs(next-renderScale)>.02){renderScale=next;renderer.setPixelRatio(renderScale);}frameCount=frameMs=0;}}else if(state==='menu'){const angle=settings.motion?now*.00012:.5;camera.position.set(Math.sin(angle)*18,11,Math.cos(angle)*18);camera.lookAt(0,1,0);}if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0)$('notice').textContent='';}for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;if(e.life<=0){scene.remove(e.obj);e.obj.geometry.dispose();e.obj.material.dispose();effects.splice(i,1);}else{e.obj.material.opacity=e.life/e.max;if(e.grow)e.obj.scale.setScalar(1+(1-e.life/e.max)*4);}}if(cooldown<.1)$('reticle').classList.remove('hit');renderer.render(scene,camera);}
function jump(){if(state==='playing'&&pos.y<=1.71)vy=7;}
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&state==='playing')e.preventDefault();if(k==='escape'){if(state==='playing')pause();return;}if(state!=='playing')return;keys.add(k);if(k===' ')jump();if(k==='r')reload();if(k==='q')select((selected+1)%unlocked);if(['1','2','3'].includes(k))select(Number(k)-1);});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
document.addEventListener('mousemove',e=>{if(state==='playing'&&!touch&&(document.pointerLockElement===renderer.domElement||e.buttons===1))look(e.movementX,e.movementY);});
renderer.domElement.addEventListener('pointerdown',e=>{if(state==='playing'&&!touch&&e.button===0){lock();held=true;fire();}});
document.addEventListener('pointerup',e=>{if(!touch)held=false;});document.addEventListener('pointerlockchange',()=>{if(!touch&&!document.pointerLockElement&&state==='playing')pause();});
window.addEventListener('blur',()=>{if(state==='playing')pause();});
$('pauseBtn').onclick=pause;
const stick=$('stick');function stickMove(e){const b=stick.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*.35),y=(e.clientY-b.top-b.height/2)/(b.height*.35),m=Math.max(1,Math.hypot(x,y));joystick={x:x/m,y:y/m};stick.firstElementChild.style.transform='translate('+joystick.x*35+'px,'+joystick.y*35+'px)';}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);};stick.onpointermove=e=>{if(e.pointerId===stickId)stickMove(e);};stick.onpointerup=stick.onpointercancel=()=>{stickId=null;joystick={x:0,y:0};stick.firstElementChild.style.transform='';};
let lx=0,ly=0;const pad=$('lookpad');pad.onpointerdown=e=>{lookId=e.pointerId;lx=e.clientX;ly=e.clientY;pad.setPointerCapture(e.pointerId);};pad.onpointermove=e=>{if(e.pointerId===lookId){look((e.clientX-lx)*2,(e.clientY-ly)*2);lx=e.clientX;ly=e.clientY;}};pad.onpointerup=pad.onpointercancel=()=>lookId=null;
$('fire').onpointerdown=e=>{e.stopPropagation();$('fire').setPointerCapture(e.pointerId);fireId=e.pointerId;held=true;fire();};$('fire').onpointerup=$('fire').onpointercancel=$('fire').onlostpointercapture=e=>{if(e.pointerId===fireId){fireId=null;held=false;}};for(const [id,action] of [['jump',jump],['reload',reload],['swap',()=>select((selected+1)%unlocked)]]){const btn=$(id);btn.onpointerdown=e=>{e.preventDefault();action();};btn.onclick=e=>{if(e.detail===0)action();};}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
resetRenderScale();
if(import.meta.env.DEV)window.__ion={snapshot:()=>({state,wave,score,shield,charge,peakCombo,waveBonus,rechargeRate,comboWindow,renderScale,selected,unlocked,remaining,drones:drones.map(d=>({x:d.x,z:d.z,y:d.g.position.y,integrity:d.integrity})),pos:pos.toArray(),yaw,pitch,recharge,profile:{...profile}})};
menu();requestAnimationFrame(frame);

