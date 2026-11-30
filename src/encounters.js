// Authored arcade mission beats. No renderer or DOM dependencies.
const plans=[
 {kind:'sweep',name:'Calibration',detail:'Deactivate the practice drones',count:5,interval:1.0,bonus:250},
 {kind:'relay',name:'Relay recovery',detail:'Collect three power cells',count:4,interval:1.3,cells:3,bonus:400},
 {kind:'charge',name:'Reactor restart',detail:'Charge the central relay',count:5,interval:1.2,seconds:8,bonus:500},
 {kind:'sweep',name:'Signal storm',detail:'Clear the roaming drones',count:9,interval:.75,bonus:600},
 {kind:'relay',name:'Data recovery',detail:'Collect four power cells',count:6,interval:1.0,cells:4,bonus:700},
 {kind:'charge',name:'Restore the core',detail:'Charge the central relay',count:7,interval:.9,seconds:12,bonus:900}
];
// Later routes rotate objective rules as well as names. Keep the original
// introductory three sectors stable for Quick Shift and existing saves.
const routes=[
 {kind:'relay',variant:'sequence',name:'Survey route',detail:'Follow the highlighted cells in order',count:4,interval:1.3,cells:4,bonus:650},
 {kind:'charge',variant:'streak',name:'Signal alignment',detail:'Stay in the relay until alignment completes',count:4,interval:1.3,seconds:6,bonus:700},
 {kind:'relay',variant:'standard',name:'Archive recovery',detail:'Recover five archive cells',count:4,interval:1.3,cells:5,bonus:750},
 {kind:'charge',variant:'standard',name:'Power reserve',detail:'Build up charge across relay visits',count:5,interval:1.2,seconds:12,bonus:800},
 {kind:'relay',variant:'sequence',name:'Navigation circuit',detail:'Follow the highlighted cells in order',count:4,interval:1.3,cells:5,bonus:850},
 {kind:'charge',variant:'streak',name:'Observatory alignment',detail:'Maintain uninterrupted relay alignment',count:5,interval:1.2,seconds:8,bonus:900}
];
export function planFor(wave){
 if(!Number.isInteger(wave)||wave<1)throw new RangeError('wave must be positive');
 const cycle=Math.floor((wave-1)/plans.length),index=(wave-1)%plans.length;
 const p=cycle===0?plans[index]:routes[(index+(cycle-1)%routes.length)%routes.length];
 return {...p,variant:p.variant||'standard',seconds:p.seconds||0};
}
export function createMission(wave){const p=planFor(wave);return {...p,done:0,elapsed:0};}
export function advanceMission(m,dt,{cells=0,inZone=false}={}){
 m.elapsed+=dt;
 if(m.kind==='relay')m.done=Math.min(m.cells,m.done+cells);
 if(m.kind==='charge'&&inZone)m.done=Math.min(m.seconds,m.done+dt);
 if(m.kind==='charge'&&m.variant==='streak'&&!inZone&&m.done<m.seconds)m.done=0;
 return m;
}
// The renderer uses this before removing a cell; ordered routes expose only
// the next index as collectible. Other recovery missions remain unordered.
export function canCollectCell(m,index){return m.kind==='relay'&&(m.variant!=='sequence'||index===m.done);}
export function missionComplete(m,remaining){return remaining===0&&(m.kind==='sweep'||(m.kind==='relay'?m.done>=m.cells:m.done>=m.seconds));}
export function missionLabel(m,remaining){if(m.kind==='relay')return (m.variant==='sequence'?'Route ':'Cells ')+m.done+'/'+m.cells+' · '+remaining+' drones';if(m.kind==='charge')return (m.variant==='streak'?'Align ':'Relay ')+Math.floor(m.done)+'/'+m.seconds+'s · '+remaining+' drones';return remaining+' drones remaining';}
export function missionProgress(m,remaining){const drone=Math.max(0,1-remaining/m.count);if(m.kind==='sweep')return drone;const objective=m.done/(m.kind==='relay'?m.cells:m.seconds);return (drone+objective)/2;}

