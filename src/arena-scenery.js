import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addV5Architecture } from './v5-visuals.js';

// Static scenery only: all ground-level collision remains in arena-layouts.
// One call per arena group; the caller controls group visibility.
export function addArenaScenery(group, layout) {
  const scenery = new T.Group();
  group.add(scenery);
  const accent = new T.MeshBasicMaterial({ color: layout.theme.primary });
  const trim = new T.MeshBasicMaterial({ color: layout.theme.secondary });
  const metal = new T.MeshLambertMaterial({ color: 0x52636a });
  const green = new T.MeshLambertMaterial({ color: 0x498e56 });
  const pale = new T.MeshLambertMaterial({ color: 0x9fceb3 });
  const cube = new T.BoxGeometry(1,1,1);
  const sphere = new T.IcosahedronGeometry(1,1);
  function mesh(geometry, material, x,y,z, sx=1,sy=1,sz=1) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x,y,z); m.scale.set(sx,sy,sz); scenery.add(m); return m;
  }
  const box = (m,x,y,z,w,h,d) => mesh(cube,m,x,y,z,w,h,d);
  const line = (m,x,z,w,d) => box(m,x,.035,z,w,.015,d);
  addV5Architecture(layout,mesh,box,line);
  // The two advanced restoration decks have a real, level visible top matching
  // the existing collision height, rather than an invisible bounding-box floor.
  const researchDecks=new Set([layout.obstacles[0],layout.obstacles[3]]);
  const deckMat=new T.MeshLambertMaterial({color:layout.id==='garden'?0x789b89:layout.id==='observatory'?0x545879:0x596e7c});
  for(const o of researchDecks){
    box(deckMat,o.x,o.h-.09,o.z,o.w,.18,o.d);
    for(const side of [-1,1]){
      box(accent,o.x+side*(o.w/2-.11),o.h+.012,o.z,.12,.024,o.d-.22);
      box(accent,o.x,o.h+.012,o.z+side*(o.d/2-.11),o.w-.22,.024,.12);
    }
    const landing=mesh(new T.RingGeometry(.85,.98,32),trim,o.x,o.h+.028,o.z);
    landing.rotation.x=-Math.PI/2;landing.material=trim.clone();landing.material.side=T.DoubleSide;
  }
  if (layout.id === 'cargo') {
    // Parallel loading aisles, overhead transfer rails and bay indicators.
    for (const x of [-12,12]) {
      line(trim,x,0,.13,53);
      box(metal,x,8.6,0,.8,.7,52);
      box(accent,x,8.18,0,.13,.12,51);
    }
    for (const z of [-17,2,20]) {
      box(metal,0,9.2,z,25,.65,.75);
      box(trim,0,8.84,z,9,.1,.18);
    }
    for (const o of layout.obstacles.filter(o=>!o.landmarkCollider&&!researchDecks.has(o))) {
      box(trim,o.x,o.h+.06,o.z,o.w*.8,.12,.15);
    }
  } else if (layout.id === 'garden') {
    // Low planted beds and suspended irrigation banks form a greenhouse gallery.
    for (const o of layout.obstacles.filter((o,i)=>!o.landmarkCollider&&i!==6)) {
      const horizontal = o.w > o.d;
      const count = Math.min(5,Math.floor(Math.max(o.w,o.d)/2.8));
      for(let i=0;i<count;i++) {
        const t=(i-(count-1)/2)*2.2;
        const x=o.x+(horizontal?t:0),z=o.z+(horizontal?0:t);
        if(researchDecks.has(o)&&Math.hypot(x-o.x,z-o.z)<2.8)continue;
        mesh(sphere,green,x,o.h+.42,z,.85,.48,.72);
        mesh(sphere,pale,x,o.h+.75,z,.45,.43,.45);
      }
    }
    for (const z of [-18,18]) {
      box(metal,0,8.6,z,49,.35,.65);
      for(const x of [-18,-9,9,18]) {
        box(metal,x,7.9,z,7,.3,3.2);
        box(accent,x,7.7,z,6.8,.09,2.7);
      }
    }
    for(const x of [-4.5,4.5]) line(accent,x,0,.1,54);
  } else if (layout.id === 'observatory') {
    // Four elevated observation stations around a suspended celestial instrument.
    const ring = new T.TorusGeometry(1,.018,8,64);
    for (let i=0;i<3;i++) {
      const m=mesh(ring,i===1?trim:accent,0,9.3,0,4+i*.75,4+i*.75,4+i*.75);
      m.rotation.set(Math.PI/2+i*.16,i*.85,0);
    }
    mesh(sphere,pale,0,9.3,0,1.1,1.1,1.1);
    for(const o of layout.obstacles.filter(o=>o.w===9)) {
      const offset=researchDecks.has(o)?Math.sign(o.x)*2.9:0;
      const sx=o.x+offset,scale=researchDecks.has(o)?.65:1;
      mesh(new T.CylinderGeometry(1.5,2.1,.25,16),metal,sx,o.h+.15,o.z,scale,1,scale);
      mesh(sphere,trim,sx,o.h+.67,o.z,.55,.55,.55);
      const r=mesh(ring,accent,sx,o.h+.65,o.z,1.9*scale,1.9*scale,1.9*scale);
      r.rotation.x=Math.PI/2;
    }
    for(const radius of [8,24]) {
      const r=mesh(new T.RingGeometry(radius-.04,radius+.04,64),accent,0,.039,0);
      r.rotation.x=-Math.PI/2;
      r.material=accent.clone(); r.material.side=T.DoubleSide;
    }
  }
  // Bake static local transforms and batch compatible geometry by material.
  const batches=new Map(), originals=new Set();
  for(const m of scenery.children) {
    m.updateMatrix(); originals.add(m.geometry);
    const key=m.material.uuid+':'+!!m.geometry.index;
    if(!batches.has(key)) batches.set(key,{material:m.material,meshes:[]});
    batches.get(key).meshes.push(m);
  }
  for(const {material,meshes} of batches.values()) {
    const geometries=meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrix));
    const merged=mergeGeometries(geometries);
    geometries.forEach(g=>g.dispose());
    if(!merged) continue;
    meshes.forEach(m=>scenery.remove(m));
    scenery.add(new T.Mesh(merged,material));
  }
  for(const geometry of originals) if(!scenery.children.some(m=>m.geometry===geometry)) geometry.dispose();
  return scenery;
}
