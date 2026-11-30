// Pure, untimed research puzzles. The caller owns presentation and persistence.
const definitions=[
 {id:'circuit',title:'Cargo power routing',description:'Connect the supply to the return through every junction.'},
 {id:'budget',title:'Hydroponics energy balance',description:'Share limited energy between three research systems.'},
 {id:'signal',title:'Observatory signal alignment',description:'Synchronize linked signal channels to the reference.'}
];
export function restorationPuzzles(){return definitions.map(p=>({...p}));}
const junctions=['Supply junction','Transfer junction','Return junction'];
const systems=['Irrigation','Lighting','Climate'];
const channels=['Alpha','Beta','Gamma'];
const circuitTargets=[[1,2],[2,0],[0,1],[2,1]];
const budgetTargets=[[2,1,2],[1,2,2],[2,2,1],[1,1,3]];
const signalTargets=[[1,2,1],[2,1,0],[0,2,2],[2,0,1]];
const signalFinal=[[2,0,2],[0,2,1],[1,1,0],[0,1,2]];
const budgetWeights=[[3,2,1],[1,3,2],[2,1,3],[2,3,1]];
const budgetOutput=[16,17,15,14];
const mod=(n,m)=>((n%m)+m)%m;
export function createRestoration(id,variant=0){
 const def=definitions.find(p=>p.id===id);
 if(!def)throw new RangeError('Unknown restoration puzzle');
 if(!Number.isSafeInteger(variant)||variant<0)throw new RangeError('Invalid variant');
 const v=variant%4;
 const common={id,variant:v,title:def.title,status:'playing',moves:0,feedback:'Choose an adjustment to begin.'};
 if(id==='circuit')return {...common,objective:'Connect supply to return. Match each output color to the next input. Turning a junction also turns the following junction. Test when all four joins connect.',values:[0,0,0],targets:[...circuitTargets[v]],stage:0};
 if(id==='budget')return {...common,objective:'Meet every minimum demand, reach the required research output, and keep at least two energy units in reserve. Different systems produce different output per unit.',values:[0,0,0],targets:[...budgetTargets[v]],budget:9,weights:[...budgetWeights[v]],requiredOutput:budgetOutput[v],stage:0};
 return {...common,objective:'Calibrate the reference signal, then lock the second reference. Each shift advances its own channel and the next channel together. Test each stage.',values:[0,0,0],targets:[...signalTargets[v]],stage:0};
}
const directions=['Amber','Teal','Violet'];
const phases=['Low','Mid','High'];
const used=s=>s.values.reduce((a,b)=>a+b,0);
const output=s=>s.values.reduce((sum,value,i)=>sum+value*s.weights[i],0);
// A junction can select any input color; its output advances one color except
// the transfer junction, which advances two. All four cable joins must match.
const out=(s,i)=>mod(s.values[i]+(i===1?(s.variant===3?0:2):1),3);
const circuitChecks=s=>[s.values[0]===s.targets[0],out(s,0)===s.values[1],out(s,1)===s.values[2],out(s,2)===s.targets[1]];
const budgetChecks=s=>[s.values.every((v,i)=>v>=s.targets[i]),output(s)>=s.requiredOutput,s.budget-used(s)>=2];
const checks=s=>s.id==='circuit'?circuitChecks(s):s.id==='budget'?budgetChecks(s):s.values.map((v,i)=>v===s.targets[i]);
const ready=s=>checks(s).every(Boolean);
const progress=s=>{
 const c=checks(s),n=c.filter(Boolean).length;
 if(ready(s))return 'All requirements met. Test restoration to confirm.';
 if(s.id==='circuit')return n+' of 4 cable joins connected.';
 if(s.id==='budget')return n+' of 3 requirements met. '+(s.budget-used(s))+' energy units remain.';
 return n+' of 3 channels match.';
};
export function restorationBoard(s){
 if(s.id==='circuit')return [{label:'Supply / return',value:directions[s.targets[0]]+' / '+directions[s.targets[1]]},...junctions.map((label,i)=>({label,value:directions[s.values[i]]+' in / '+directions[out(s,i)]+' out'})),{label:'Cable joins',value:circuitChecks(s).filter(Boolean).length+' / 4 connected'}];
 if(s.id==='budget')return [...systems.map((label,i)=>({label,value:s.values[i]+' units (min '+s.targets[i]+', output '+s.weights[i]+'/unit)'})),{label:'Reserve',value:(s.budget-used(s))+' units (min 2)'},{label:'Research output',value:output(s)+' / '+s.requiredOutput+' required'}];
 return [{label:'Calibration stage',value:(s.stage+1)+' / 2'},...channels.map((label,i)=>({label,value:phases[s.values[i]]+' / reference '+phases[s.targets[i]]}))];
}
export function restorationActions(s){
 const done=s.status==='complete';
 let actions;
 if(s.id==='circuit')actions=junctions.map((name,i)=>({id:'turn-'+i,label:'Turn '+name,detail:'Cycle this and '+junctions[(i+1)%3],disabled:done}));
 else if(s.id==='budget')actions=systems.flatMap((name,i)=>[
  {id:'add-'+i,label:'Add to '+name,detail:'+1 energy / +'+s.weights[i]+' output',disabled:done||used(s)>=s.budget||s.values[i]>=5},
  {id:'remove-'+i,label:'Remove from '+name,detail:'Return one unit to reserve',disabled:done||s.values[i]===0}
 ]);
 else actions=channels.map((name,i)=>({id:'shift-'+i,label:'Shift '+name,detail:'Advance '+name+' and '+channels[(i+1)%3],disabled:done}));
 return [...actions,{id:'test',label:'Test restoration',detail:'Check all systems',disabled:done}];
}
export function applyRestorationAction(s,actionId){
 if(s.status!=='playing')return s;
 const action=restorationActions(s).find(a=>a.id===actionId);
 if(!action||action.disabled)return {...s,feedback:'That adjustment is unavailable. Choose another control.'};
 const values=[...s.values],moves=s.moves+1;
 if(actionId==='test'){
  if(!ready(s))return {...s,moves,feedback:progress(s)+' Review the remaining targets.'};
  if(s.id==='signal'&&s.stage===0)return {...s,moves,stage:1,targets:[...signalFinal[s.variant]],feedback:'Reference calibrated. Match the second reference to finish.'};
  return {...s,moves,status:'complete',feedback:'Restoration complete. All systems are stable.'};
 }
 const [kind,indexText]=actionId.split('-'),i=Number(indexText);
 if(kind==='turn'){values[i]=mod(values[i]+1,3);values[(i+1)%3]=mod(values[(i+1)%3]+1,3);}
 if(kind==='add')values[i]++;
 if(kind==='remove')values[i]--;
 if(kind==='shift'){values[i]=mod(values[i]+1,3);values[(i+1)%3]=mod(values[(i+1)%3]+1,3);}
 const next={...s,values,moves};
 return {...next,feedback:progress(next)};
}
