// Optional fictional field research. Ground-level observations, no timer.
import {restorationStation} from './exploration-height.js';
const pairs=[[0,1],[2,3],[4,5],[1,4]];
const themes={
 cargo:{labels:['Freight manifest','Load sensor'],actions:['Inspect freight manifest','Verify load sensor']},
 garden:{labels:['Plant sample','Nutrient sample'],actions:['Collect plant sample','Collect nutrient sample']},
 observatory:{labels:['Reference beacon','Calibration beacon'],actions:['Observe reference signal','Align calibration signal']}
};
const keys=Object.keys(themes).flatMap(id=>pairs.map((_,i)=>id+':'+i));
export const FIELD_RADIUS=1.6;
export const FIELD_EYE_HEIGHT=1.7;
export const FIELD_HEIGHT_TOLERANCE=.6;

export function createFieldCommissioning(layout,variant=0){
 const theme=themes[layout?.id];
 if(!theme||!Number.isSafeInteger(variant)||variant<0)throw new RangeError('Unknown field sector or variant');
 const v=variant%pairs.length;
 const terminal=restorationStation(layout,Object.keys(themes).indexOf(layout.id),v);
 // Keep the two interaction circles disjoint, even for elevated terminals.
 const candidates=[...pairs[v],...layout.cellAnchors.map((_,i)=>i)];
 const selected=[...new Set(candidates)].filter(i=>{
  const p=layout.cellAnchors[i];
  return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.hypot(p[0]-terminal.x,p[1]-terminal.z)>3.25;
 }).slice(0,2);
 if(selected.length!==2)throw new RangeError('Insufficient field anchors clear of restoration terminal');
 const tasks=selected.map((anchor,i)=>{
  const p=layout.cellAnchors?.[anchor];
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw new RangeError('Missing field anchor');
  return {id:layout.id+'-'+i,label:theme.labels[i],action:theme.actions[i],x:p[0],z:p[1],y:0,visited:false};
 });
 return {arenaId:layout.id,variant:v,status:'active',tasks,feedback:'Optional field research: observe both marked stations in either order.'};
}

export function fieldCommissioningTargets(state){
 return state?.status==='active'?state.tasks.filter(t=>!t.visited):[];
}

// Coordinates use player eye height, consistent with the existing game pos.
// Standing close enough to the ground station records its observation.
export function advanceFieldCommissioning(state,{x,y,z}={}){
 if(state?.status!=='active'||![x,y,z].every(Number.isFinite))return state;
 const target=fieldCommissioningTargets(state).find(t=>Math.hypot(x-t.x,z-t.z)<=FIELD_RADIUS&&Math.abs(y-t.y-FIELD_EYE_HEIGHT)<=FIELD_HEIGHT_TOLERANCE);
 if(!target)return state;
 const tasks=state.tasks.map(t=>t.id===target.id?{...t,visited:true}:t);
 const count=tasks.filter(t=>t.visited).length;
 return {...state,tasks,status:count===tasks.length?'complete':'active',feedback:target.action+' recorded. '+count+'/'+tasks.length+' field observations.'+(count===tasks.length?' Finish restoration to earn the field distinction.':' Visit the other station or proceed to the terminal.')};
}

export function normalizeFieldRecords(raw){
 const entries=Array.isArray(raw?.cleared)?raw.cleared:[];
 return {version:1,cleared:keys.filter(k=>entries.includes(k))};
}

// Persist only following successful puzzle completion; visiting alone is not
// a completed commission. Existing career records and credits stay separate.
export function recordFieldCommissioning(raw,state,{restored=false}={}){
 const records=normalizeFieldRecords(raw);
 const key=state?.arenaId+':'+state?.variant;
 const valid=restored===true&&state?.status==='complete'&&keys.includes(key)&&state.tasks?.length===2&&state.tasks.every(t=>t.visited===true);
 const firstClear=Boolean(valid&&!records.cleared.includes(key));
 return {records:firstClear?normalizeFieldRecords({cleared:[...records.cleared,key]}):records,firstClear};
}
