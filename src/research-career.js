// Pure, bounded exploration career data. Persistence belongs to the caller.
const MAX_SECTORS=100, MAX_SECONDS=86400, MAX_SCORE=1000000000;
const arenas=['cargo','garden','observatory'];
const routes=['survey','frontier'];
const routeKeys=arenas.flatMap(a=>routes.map(r=>`${a}:${r}`));
// Four variants of the three authored restoration puzzles.
const sectorKeys=Array.from({length:12},(_,i)=>String(i+1));
const medals=['complete','bronze','silver','gold'];
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const validSeconds=v=>Number.isFinite(v)&&v>0&&v<=MAX_SECONDS;
const integer=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const sectorKey=v=>typeof v==='number'&&Number.isSafeInteger(v)?String(v):typeof v==='string'?v:'';
const freezeEntries=items=>Object.freeze(items.map(Object.freeze));

export const COSMETICS=freezeEntries([
 {id:'standard',name:'Station teal',credits:0,primary:0x4df9e8,secondary:0xffb96a},
 {id:'aurora',name:'Aurora',credits:100,primary:0x97f19a,secondary:0x65cfff},
 {id:'sunrise',name:'Sunrise',credits:250,primary:0xffc66e,secondary:0xfca5a5},
 {id:'starlight',name:'Starlight',credits:450,primary:0xc0a4ff,secondary:0x79cfff},
 {id:'spectral',name:'Spectral',credits:700,primary:0xf4a8ff,secondary:0xafffe3}
]);
export const MILESTONES=freezeEntries([
 {id:'first-restoration',name:'First restoration',metric:'restorations',target:1},
 {id:'facility-restored',name:'Facility researcher',metric:'restorations',target:3},
 {id:'field-specialist',name:'Field specialist',metric:'restorations',target:12},
 {id:'first-expedition',name:'First expedition',metric:'expeditions',target:1},
 {id:'route-explorer',name:'Route explorer',metric:'expeditions',target:3},
 {id:'survey-master',name:'Survey master',metric:'expeditions',target:6}
]);

function creditsFor(restored,expeditions){return restored.length*50+Object.keys(expeditions).length*75;}
function normalizeRouteRecord(value){
 const r=object(value);
 if(!validSeconds(r.bestTime)||!medals.includes(r.medal))return null;
 return {bestTime:r.bestTime,medal:r.medal};
}
function normalizeRunRecord(value){
 const r=object(value);
 if(!integer(r.sectors,MAX_SECTORS)||!validSeconds(r.seconds)||!integer(r.score,MAX_SCORE)||typeof r.completed!=='boolean')return null;
 return {sectors:r.sectors,seconds:r.seconds,score:r.score,completed:r.completed};
}

// Derive credits and unlocks from validated evidence, never trust saved totals.
export function migrateCareer(raw){
 const r=object(raw), restored=sectorKeys.filter(k=>Array.isArray(r.restored)&&r.restored.slice(0,256).includes(k));
 const expeditions={};
 for(const key of routeKeys){const record=normalizeRouteRecord(object(r.expeditions)[key]);if(record)expeditions[key]=record;}
 const runs={};
 for(const mode of ['short','endless']){const record=normalizeRunRecord(object(r.runs)[mode]);if(record)runs[mode]=record;}
 const credits=creditsFor(restored,expeditions);
 const selected=COSMETICS.some(c=>c.id===r.selected&&c.credits<=credits)?r.selected:'standard';
 const counts={restorations:restored.length,expeditions:Object.keys(expeditions).length};
 const milestones=MILESTONES.filter(m=>counts[m.metric]>=m.target).map(m=>m.id);
 return {version:1,credits,restored,expeditions,runs,selected,milestones};
}

export function unlockedCosmetics(raw){const {credits}=migrateCareer(raw);return COSMETICS.filter(c=>c.credits<=credits);}
export function selectCosmetic(raw,id){const career=migrateCareer(raw);if(unlockedCosmetics(career).some(c=>c.id===id))career.selected=id;return career;}
function changes(before,after){return {career:after,creditsEarned:after.credits-before.credits,newUnlocks:unlockedCosmetics(after).filter(c=>c.credits>before.credits).map(c=>c.id)};}

export function recordRestoration(raw,{sector}={}){
 const before=migrateCareer(raw), key=sectorKey(sector);
 const firstClear=sectorKeys.includes(key)&&!before.restored.includes(key);
 const career=firstClear?migrateCareer({...before,restored:[...before.restored,key]}):before;
 return {...changes(before,career),firstClear};
}

// Accept the completed state emitted by expedition.js, or a run summary.
// Route completion credits are keyed by arena + route, not by callback count.
export function recordExpedition(raw,state={}){
 const before=migrateCareer(raw), s=object(state);
 const key=`${s.arenaId}:${s.routeId}`;
 let career=before,recorded=false,firstClear=false;
 if(s.status==='complete'&&routeKeys.includes(key)&&validSeconds(s.elapsed)&&medals.includes(s.medal)){
  const old=before.expeditions[key];
  firstClear=!old;
  recorded=firstClear||s.elapsed<old.bestTime;
  if(recorded)career=migrateCareer({...before,expeditions:{...before.expeditions,[key]:{bestTime:s.elapsed,medal:s.medal}}});
 }else if(['short','endless'].includes(s.mode)){
  const record=normalizeRunRecord(s), old=before.runs[s.mode];
  if(record&&(s.mode!=='short'||record.sectors<=3)&&record.sectors>0){
   recorded=!old||(s.mode==='short'?(record.completed&&!old.completed||(record.completed===old.completed&&(record.sectors>old.sectors||(record.sectors===old.sectors&&record.seconds<old.seconds)))):(record.sectors>old.sectors||(record.sectors===old.sectors&&record.score>old.score)));
   if(recorded)career=migrateCareer({...before,runs:{...before.runs,[s.mode]:record}});
  }
 }
 return {...changes(before,career),recorded,firstClear};
}
