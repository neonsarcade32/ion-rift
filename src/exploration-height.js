// Keep exploration interaction volumes aligned with their visible floor.
export function reachesStation(position,target,radius=1.65){
 if(!position||!target)return false;
 const {x,y,z}=position, floor=target.floor??0;
 return [x,y,z,target.x,target.z,floor].every(Number.isFinite)&&
  Math.hypot(x-target.x,z-target.z)<=radius&&Math.abs(y-1.7-floor)<=.55;
}

// Advanced restoration routes use existing lift-accessible decks.
export function restorationStation(layout,stage,variant){
 if(variant>=2){
  const o=layout.obstacles[variant===2?0:Math.min(3,layout.obstacles.length-1)];
  return {x:o.x,z:o.z,floor:o.h,elevated:true};
 }
 const [x,z]=layout.cellAnchors[(stage+variant)%layout.cellAnchors.length];
 return {x,z,floor:0,elevated:false};
}
