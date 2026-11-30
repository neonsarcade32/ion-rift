// Game-space altitude for fictional floating maintenance units. The same
// platform data drives both visible clearance and the floor marker.
export function surfaceHeight(x,z,obstacles,radius=0){
  let height=0;
  for(const o of obstacles)if(Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius)height=Math.max(height,o.h);
  return height;
}

export function stepHover(position,next,playerHeight,obstacles,dt){
  const clearance=1.15;
  const currentFloor=surfaceHeight(position.x,position.z,obstacles,.7);
  const nextFloor=surfaceHeight(next.x,next.z,obstacles,.7);
  const target=Math.max(1.65,playerHeight,currentFloor+clearance,nextFloor+clearance);
  const y=position.y+Math.max(-5*dt,Math.min(5*dt,target-position.y));
  // Climb first, then cross. Do not clip through the side of a deck.
  const canCross=y>=nextFloor+clearance-.001;
  const x=canCross?next.x:position.x,z=canCross?next.z:position.z;
  return {x,y:Math.max(y,currentFloor+clearance),z,floor:surfaceHeight(x,z,obstacles)};
}
