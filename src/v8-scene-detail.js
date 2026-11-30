import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Original geometric stencil alphabet, avoiding canvas/font dependencies.
const glyphs = {
  A:['01110','10001','11111','10001','10001'],
  B:['11110','10001','11110','10001','11110'],
  C:['01111','10000','10000','10000','01111'],
  D:['11110','10001','10001','10001','11110'],
  E:['11111','10000','11110','10000','11111'],
  F:['11111','10000','11110','10000','10000'],
  G:['01111','10000','10111','10001','01111'],
  H:['10001','10001','11111','10001','10001'],
  I:['111','010','010','010','111'],
  L:['10000','10000','10000','10000','11111'],
  M:['10001','11011','10101','10001','10001'],
  N:['10001','11001','10101','10011','10001'],
  O:['01110','10001','10001','10001','01110'],
  P:['11110','10001','11110','10000','10000'],
  R:['11110','10001','11110','10100','10011'],
  S:['01111','10000','01110','00001','11110'],
  T:['11111','00100','00100','00100','00100'],
  U:['10001','10001','10001','10001','01110'],
  V:['10001','10001','10001','01010','00100'],
  Y:['10001','01010','00100','00100','00100'],
};

const themes = {
  cargo:{base:0x40515f,frame:0x263645,mark:0xc5aa7a,sign:0xf5dfb8,labels:['CARGO','RELAY','TRANSFER'],path:0x54636b},
  garden:{base:0x506b60,frame:0x29483f,mark:0x90bca4,sign:0xe1f5d6,labels:['GARDEN','RELAY','NURSERY'],path:0x59796b},
  observatory:{base:0x535571,frame:0x30334a,mark:0xa5a3ce,sign:0xe5e2ff,labels:['STAR LAB','RELAY','OBSERVE'],path:0x62647c},
};

/**
 * Static per-sector scenery; attach once to the arena group. All floor graphics
 * are planes, boundary panels sit beyond movement bounds, and overhead details
 * begin at y=10.5. The caller owns arena visibility; no quality or motion update
 * is needed. dispose() removes the root and releases its own resources.
 */
export function attachV8SceneDetail(parent,layout) {
  const root=new T.Group();
  root.name='v8-scene-detail';
  const theme=themes[layout.id];
  if(!theme) throw new RangeError('Unknown scene detail sector: '+layout.id);
  const materials={}, batches=new Map();
  for(const key of ['base','frame','mark','sign','path']){
    materials[key]=key==='base'||key==='frame'
      ? new T.MeshLambertMaterial({color:theme[key]})
      : new T.MeshBasicMaterial({color:theme[key]});
  }
  const plane=new T.PlaneGeometry(1,1),cube=new T.BoxGeometry(1,1,1);
  const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
  function add(key,shape,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    matrix.compose(p.set(x,y,z),q.setFromEuler(new T.Euler(rx,ry,rz)),s.set(w,h,d));
    const geo=shape.clone().applyMatrix4(matrix);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(geo);
  }
  const floor=(key,x,z,w,d,y=.045,angle=0)=>add(key,plane,x,y,z,w,d,1,-Math.PI/2,0,angle);
  const box=(key,x,y,z,w,h,d)=>add(key,cube,x,y,z,w,h,d);
  // Pixel rows are merged into runs to keep the stencil triangle count small.
  function label(text,x,z,size,angle=0){
    const widths=[...text].map(c=>glyphs[c]?.[0].length??3);
    const total=widths.reduce((a,b)=>a+b+1,0)-1;
    let cursor=-total/2;
    const c=Math.cos(angle),sin=Math.sin(angle);
    for(const [i,char] of [...text].entries()){
      const rows=glyphs[char];
      if(rows) for(let r=0;r<5;r++){
        const row=rows[r];
        for(let j=0;j<row.length;){
          if(row[j]==='0'){j++;continue;}
          let end=j+1;while(row[end]==='1')end++;
          const dx=(cursor+(j+end)/2)*size,dz=(r-2)*size;
          floor('sign',x+dx*c+dz*sin,z-dx*sin+dz*c,(end-j)*size*.98,size*.88,.061,angle);
          j=end;
        }
      }
      cursor+=widths[i]+1;
    }
  }
  // Line between floor coordinates: use for sector-specific wayfinding.
  function stripe(key,x1,z1,x2,z2,width,y=.052){
    floor(key,(x1+x2)/2,(z1+z2)/2,width,Math.hypot(x2-x1,z2-z1),y,
      Math.atan2(x2-x1,z2-z1));
  }
  // Rear-wall lettering is actual geometry, visible from the starting aisle.
  // The plane sits outside the walkable z limit, above the existing wall.
  function wallLabel(text,x,y,size){
    const widths=[...text].map(c=>glyphs[c]?.[0].length??3);
    let cursor=-(widths.reduce((a,b)=>a+b+1,0)-1)/2;
    for(const [i,ch] of [...text].entries()){
      const rows=glyphs[ch];
      if(rows)for(let r=0;r<5;r++)for(let j=0;j<rows[r].length;){
        if(rows[r][j]==='0'){j++;continue;}
        let end=j+1;while(rows[r][end]==='1')end++;
        add('sign',plane,x+(cursor+(j+end)/2)*size,y+(2-r)*size,-31.59,
          (end-j)*size*.98,size*.9,1);
        j=end;
      }
      cursor+=widths[i]+1;
    }
  }
  if(layout.id==='cargo'){
    // A freight apron with directional chevrons and separated service lanes.
    for(const side of [-1,1]){
      const x=side*9;
      floor('path',x,1,2.4,25);
      for(const z of [-9,-2,5,12]){
        stripe('mark',x-1,z+.7,x,z-.4,.18);
        stripe('mark',x,z-.4,x+1,z+.7,.18);
      }
      floor('mark',side*22,11,.18,28,.052);
      label('TRANSFER',side*9,15,.13);
    }
    box('base',0,7,-31.95,23,3,.5);
    box('frame',0,7,-31.68,21,2.45,.12);
    wallLabel('CARGO TRANSFER',0,7,.23);
    box('base',0,12.1,-8,22,.6,1.15);
    box('frame',0,11.65,-8,21,.3,.72);
    for(const x of [-8,-4,0,4,8])box('mark',x,11.45,-8,1.8,.1,.32);
  }else if(layout.id==='garden'){
    // Branching irrigation map leads outward to the two research beds.
    for(const side of [-1,1]){
      stripe('path',side*2,12,side*6,7,1.1,.045);
      stripe('path',side*6,7,side*16,3,1.1,.045);
      stripe('mark',side*2,12,side*6,7,.12);
      stripe('mark',side*6,7,side*16,3,.12);
      stripe('mark',side*16,3,side*20,-7,.12);
      label('NURSERY',side*10,10,.14);
      box('base',side*16,7,-31.95,12,2.8,.5);
      box('frame',side*16,7,-31.68,11,2.2,.12);
      wallLabel('NURSERY',side*16,7,.21);
    }
    for(const x of [-22,22])for(const z of [-19,19]){
      box('base',x,12.1,z,5,.5,7);
      box('frame',x,11.7,z,4.5,.25,6.5);
      for(const d of [-2,0,2])box('mark',x,11.48,z+d,4,.1,.28);
    }
  }else{
    // Sparse meridians and sightlines point toward the authored telescope.
    for(const side of [-1,1]){
      stripe('path',side*3,14,side*11,7,.55,.045);
      stripe('mark',side*3,14,side*11,7,.09);
      stripe('mark',side*11,7,side*22,-3,.09);
      for(let i=0;i<5;i++)floor('mark',side*(5+i*3),11-i*2,.9,.12,.052);
      label('OBSERVE',side*10,15,.14);
    }
    // Low rear-wall horizon panels preserve the open planet view.
    for(const x of [-20,20]){
      box('base',x,6,-31.95,12,2,.5);
      box('frame',x,6,-31.68,11,1.6,.12);
      wallLabel('STAR LAB',x,6,.17);
    }
    for(const x of [-19,19])for(const z of [-16,16]){
      box('base',x,12.3,z,7,.65,2.4);
      box('frame',x,11.8,z,6.4,.3,1.8);
      for(const d of [-2,0,2])box('mark',x+d,11.55,z,1.1,.1,1.2);
    }
  }
  plane.dispose();cube.dispose();
  // Planes and boxes have compatible indexed attributes; one draw per material.
  for(const [key,geos] of batches){
    const merged=mergeGeometries(geos);
    geos.forEach(g=>g.dispose());
    if(!merged)throw new Error('Cannot merge scenery batch '+key);
    merged.computeBoundingBox();merged.computeBoundingSphere();
    const mesh=new T.Mesh(merged,materials[key]);
    mesh.name='v8-'+key;
    root.add(mesh);
  }
  parent.add(root);
  let disposed=false;
  return {root,dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    for(const child of root.children)child.geometry.dispose();
    for(const material of Object.values(materials))material.dispose();
    root.clear();
  }};
}
