// Timed research expeditions. No renderer, storage, or input dependencies.
const checkpoint=(point,label)=>({x:point[0],z:point[1],label});
export const EXPEDITION_RADIUS=1.6;

export function expeditionRoutes(layout){
 const c=layout.cellAnchors;
 return [
  {id:'survey',name:'Survey circuit',checkpoints:[checkpoint(c[0],'Survey beacon'),checkpoint(c[1],'Signal beacon'),checkpoint(c[2],'Research beacon'),checkpoint(layout.relay,'Return relay')],medals:{gold:24,silver:36,bronze:55}},
  {id:'frontier',name:'Frontier circuit',checkpoints:[checkpoint(c[4],'Outer beacon'),checkpoint(c[2],'Research beacon'),checkpoint(c[5],'Far beacon'),checkpoint(c[3],'Return beacon'),checkpoint(layout.relay,'Return relay')],medals:{gold:42,silver:60,bronze:90}}
 ];
}

export function createExpedition(layout,routeId='survey'){
 const route=expeditionRoutes(layout).find(r=>r.id===routeId);
 if(!route)throw new RangeError('Unknown expedition route');
 return {arenaId:layout.id,routeId:route.id,routeName:route.name,checkpoints:route.checkpoints,medals:route.medals,index:0,elapsed:0,status:'running',medal:null};
}

export function expeditionTarget(state){
 return state.status==='running'?state.checkpoints[state.index]||null:null;
}

function medalFor(elapsed,medals){
 return elapsed<=medals.gold?'gold':elapsed<=medals.silver?'silver':elapsed<=medals.bronze?'bronze':'complete';
}

// Advance only while actively playing. A frame can collect at most one beacon.
export function advanceExpedition(state,dt,{x,y=1.7,z}={}){
 if(state.status!=='running'||!Number.isFinite(dt)||dt<=0)return state;
 const elapsed=state.elapsed+dt;
 const target=expeditionTarget(state);
 const reached=target&&Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)&&Math.hypot(x-target.x,z-target.z)<=EXPEDITION_RADIUS&&Math.abs(y-1.7-(target.floor??0))<=.55;
 const index=state.index+(reached?1:0);
 const complete=index===state.checkpoints.length;
 return {...state,elapsed,index,status:complete?'complete':'running',medal:complete?medalFor(elapsed,state.medals):null};
}

const validMedals=new Set(['gold','silver','bronze','complete']);
export function normalizeExpeditionRecords(raw){
 const records={};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return records;
 for(const [key,value] of Object.entries(raw)){
  if(!/^[a-z][a-z0-9-]*:(survey|frontier)$/.test(key)||!value||!Number.isFinite(value.bestTime)||value.bestTime<=0||!validMedals.has(value.medal))continue;
  records[key]={bestTime:value.bestTime,medal:value.medal};
 }
 return records;
}

export function recordExpedition(raw,state){
 const records=normalizeExpeditionRecords(raw);
 if(state?.status!=='complete'||!Number.isFinite(state.elapsed)||state.elapsed<=0||!validMedals.has(state.medal))return {records,improved:false};
 const key=state.arenaId+':'+state.routeId;
 if(!/^[a-z][a-z0-9-]*:(survey|frontier)$/.test(key))return {records,improved:false};
 const improved=!records[key]||state.elapsed<records[key].bestTime;
 if(improved)records[key]={bestTime:state.elapsed,medal:state.medal};
 return {records,improved};
}
