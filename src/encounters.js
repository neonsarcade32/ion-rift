// Authored arcade mission beats. No renderer or DOM dependencies.
const plans=[
 {kind:'sweep',name:'Calibration',detail:'Deactivate the practice drones',count:5,interval:1.0,bonus:250},
 {kind:'relay',name:'Relay recovery',detail:'Collect three power cells',count:4,interval:1.3,cells:3,bonus:400},
 {kind:'charge',name:'Reactor restart',detail:'Charge the central relay',count:5,interval:1.2,seconds:8,bonus:500},
 {kind:'sweep',name:'Signal storm',detail:'Clear the roaming drones',count:9,interval:.75,bonus:600},
 {kind:'relay',name:'Data recovery',detail:'Collect four power cells',count:6,interval:1.0,cells:4,bonus:700},
 {kind:'charge',name:'Restore the core',detail:'Charge the central relay',count:7,interval:.9,seconds:12,bonus:900}
];
export function planFor(wave){
 if(!Number.isInteger(wave)||wave<1)throw new RangeError('wave must be positive');
 const cycle=Math.floor((wave-1)/plans.length),p=plans[(wave-1)%plans.length];
 return {...p,count:Math.min(24,p.count+cycle*3),interval:Math.max(.45,p.interval-cycle*.08),bonus:p.bonus+cycle*150,seconds:p.seconds?Math.min(18,p.seconds+cycle*2):0};
}
export function createMission(wave){const p=planFor(wave);return {...p,done:0,elapsed:0};}
export function advanceMission(m,dt,{cells=0,inZone=false}={}){
 m.elapsed+=dt;
 if(m.kind==='relay')m.done=Math.min(m.cells,m.done+cells);
 if(m.kind==='charge'&&inZone)m.done=Math.min(m.seconds,m.done+dt);
 return m;
}
export function missionComplete(m,remaining){return remaining===0&&(m.kind==='sweep'||(m.kind==='relay'?m.done>=m.cells:m.done>=m.seconds));}
export function missionLabel(m,remaining){if(m.kind==='relay')return 'Cells '+m.done+'/'+m.cells+' · '+remaining+' drones';if(m.kind==='charge')return 'Relay '+Math.floor(m.done)+'/'+m.seconds+'s · '+remaining+' drones';return remaining+' drones remaining';}
export function missionProgress(m,remaining){const drone=Math.max(0,1-remaining/m.count);if(m.kind==='sweep')return drone;const objective=m.done/(m.kind==='relay'?m.cells:m.seconds);return (drone+objective)/2;}

