import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { restorationStation } from './exploration-height.js';

const SECTORS = {
  cargo: {
    model:'v7-cargo-wall', slots:[[1,Math.PI/2,true],[4,-Math.PI/2]],
    shell:0x344c59, cap:0x8299a4, edge:0xf0b35c
  },
  garden: {
    model:'v7-garden-alcove', slots:[[6,0,true],[1,0]],
    shell:0x36594e, cap:0xaac6b4, edge:0xc6ef9c
  },
  observatory: {
    model:'v7-observatory-bay', slots:[[4,Math.PI/2,true],[5,-Math.PI/2]],
    shell:0x393d56, cap:0x989cbb, edge:0xc5b5ec
  }
};

// The chosen existing blocks flank the player's central sightline. Deck
// terminals and colliders belonging to existing landmarks must stay intact.
export function compositionPlacements(layout) {
  const theme=SECTORS[layout.id];
  if(!theme)throw new RangeError('Unknown composition sector: '+layout.id);
  const terminals=[2,3].map(v=>restorationStation(layout,0,v));
  return theme.slots.flatMap(([index,yaw,foreground=false])=>{
    const obstacle=layout.obstacles[index];
    if(!obstacle||obstacle.landmarkCollider||terminals.some(t=>t.x===obstacle.x&&t.z===obstacle.z))return [];
    const turned=Math.abs(Math.sin(yaw))>.5;
    return [{obstacle,model:foreground?'v8-'+layout.id+'-foreground':theme.model,foreground,yaw,width:turned?obstacle.d:obstacle.w,depth:turned?obstacle.w:obstacle.d}];
  });
}

/**
 * Replace the visual mesh (not the collider) of compositionPlacements(layout).
 * The caller skips those generic obstacle meshes but preserves their shadows.
 * models is the loaded GLB Map; fitted(model,w,h,d) returns a bottom-centered
 * clone. All additions are inside the original collision prism, including top.
 * No update loop. Only generated casing resources are owned by dispose().
 */
export function attachV8Composition(group,layout,{models,fitted}) {
  const placements=compositionPlacements(layout);
  for(const p of placements)if(!models.get(p.model))throw new Error('Missing composition model: '+p.model);
  const theme=SECTORS[layout.id];
  const root=new T.Group();
  root.name='v8-eye-level-composition';
  const materials={
    shell:new T.MeshLambertMaterial({color:theme.shell}),
    cap:new T.MeshLambertMaterial({color:theme.cap}),
    edge:new T.MeshBasicMaterial({color:theme.edge})
  };
  const batches=new Map(),cube=new T.BoxGeometry(1,1,1);
  const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
  function box(key,p,x,y,z,w,h,d) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    position.set(p.obstacle.x+x*c+z*s,y,p.obstacle.z-x*s+z*c);
    rotation.setFromAxisAngle(new T.Vector3(0,1,0),p.yaw);
    matrix.compose(position,rotation,scale.set(w,h,d));
    const geo=cube.clone().applyMatrix4(matrix);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(geo);
  }
  for(const p of placements) {
    const {obstacle:o,width:w,depth:d}=p;
    if(p.foreground){
      const equipment=fitted(models.get(p.model),w,o.h,d);
      equipment.position.set(o.x,0,o.z);
      equipment.rotation.y=p.yaw;
      equipment.name=p.model;
      equipment.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
      root.add(equipment);
      continue;
    }
    const recess=Math.min(.24,d*.12), top=.10, frame=.12;
    const faceWidth=Math.min(w-2*frame,10);
    const faceHeight=o.h-2*top;
    const flank=(w-faceWidth)/2;
    // A continuous solid shell and full footprint deck surface make the
    // existing collision volume legible, even when the decorative face is recessed.
    box('shell',p,0,o.h/2,-recess/2,w,o.h,d-recess);
    box('cap',p,0,o.h-top/2,0,w,top,d);
    box('cap',p,0,top/2,d/2-recess/2,w,top,recess);
    for(const side of [-1,1]){
      box('shell',p,side*(w-flank)/2,o.h/2,d/2-recess/2,flank,o.h-2*top,recess);
      box('edge',p,side*(w/2-frame/2),o.h*.48,d/2-.015,frame*.36,o.h*.62,.025);
    }
    const face=fitted(models.get(p.model),faceWidth,faceHeight,recess);
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),z=d/2-recess/2;
    face.position.set(o.x+z*s,top,o.z+z*c);
    face.rotation.y=p.yaw;
    face.name='v8-facade-'+layout.id;
    face.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
    root.add(face);
  }
  cube.dispose();
  const owned=[];
  for(const [key,geometries] of batches){
    const geometry=mergeGeometries(geometries);
    geometries.forEach(g=>g.dispose());
    if(!geometry)throw new Error('Cannot merge composition casing');
    const mesh=new T.Mesh(geometry,materials[key]);
    mesh.name='v8-casing-'+key;mesh.receiveShadow=true;
    root.add(mesh);owned.push(geometry);
  }
  group.add(root);
  let disposed=false;
  return {root,dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();root.clear();
    owned.forEach(g=>g.dispose());
    Object.values(materials).forEach(m=>m.dispose());
  }};
}
