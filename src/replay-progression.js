// Persistent research milestones. Pure functions; storage belongs to the caller.
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const increment=n=>Math.min(Number.MAX_SAFE_INTEGER,n+1);
const milestoneIds=['first-shift','field-research','route-specialist','alignment-specialist','quick-return','long-expedition'];
export function normalizeReplay(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 return {
  version:1,
  sectors:integer(r.sectors),
  routes:integer(r.routes),
  alignments:integer(r.alignments),
  quickShifts:integer(r.quickShifts),
  bestEndless:integer(r.bestEndless),
  milestones:milestoneIds.filter(id=>Array.isArray(r.milestones)&&r.milestones.includes(id))
 };
}
export function replaySummary(raw){
 const r=normalizeReplay(raw);
 const goals=[
  {id:'first-shift',name:'First restoration',current:r.sectors,target:1},
  {id:'field-research',name:'Field researcher',current:r.sectors,target:12},
  {id:'route-specialist',name:'Route specialist',current:r.routes,target:5},
  {id:'alignment-specialist',name:'Alignment specialist',current:r.alignments,target:5},
  {id:'quick-return',name:'Repeat visitor',current:r.quickShifts,target:3},
  {id:'long-expedition',name:'Long expedition',current:r.bestEndless,target:12}
 ];
 return {sectors:r.sectors,milestones:r.milestones.length,total:goals.length,goals:goals.map(g=>({...g,earned:r.milestones.includes(g.id)})),next:goals.find(g=>!r.milestones.includes(g.id))||null};
}
// Seed only confirmed legacy completions when no versioned replay exists.
// Legacy bestWave/endlessBestWave record attempts, not completed sectors.
export function migrateReplay(raw,legacy){
 if(raw&&typeof raw==='object'&&raw.version===1)return normalizeReplay(raw);
 const replay=normalizeReplay({sectors:legacy?.clears,quickShifts:legacy?.shortClears});
 replay.milestones=replaySummary(replay).goals.filter(g=>g.current>=g.target).map(g=>g.id);
 return replay;
}
// Invoke once per completed sector, before persisting the enclosing profile.
// Existing score and records remain independent.
export function completeReplaySector(raw,{mode,wave,mission}={}){
 const replay=normalizeReplay(raw);
 if(!['short','endless'].includes(mode)||!Number.isSafeInteger(wave)||wave<1||(mode==='short'&&wave>3)||!mission)return {replay,earned:[]};
 replay.sectors=increment(replay.sectors);
 if(mission.variant==='sequence')replay.routes=increment(replay.routes);
 if(mission.variant==='streak')replay.alignments=increment(replay.alignments);
 if(mode==='short'&&wave===3)replay.quickShifts=increment(replay.quickShifts);
 if(mode==='endless')replay.bestEndless=Math.max(replay.bestEndless,wave);
 const earned=replaySummary(replay).goals.filter(g=>!g.earned&&g.current>=g.target);
 replay.milestones.push(...earned.map(g=>g.id));
 return {replay,earned};
}
