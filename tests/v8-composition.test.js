import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARENA_LAYOUTS} from '../src/arena-layouts.js';
import {restorationStation} from '../src/exploration-height.js';
import {attachV8Composition,compositionPlacements} from '../src/v8-composition.js';

function fitted(model,w,h,d){
  const g=model.clone(true),b=new T.Box3().setFromObject(g),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  g.position.set(-c.x,-b.min.y,-c.z);
  const p=new T.Group();p.add(g);p.scale.set(w/s.x,h/s.y,d/s.z);return p;
}

test('actual GLBs create bounded eye-level facades and preserve deck terminals and shared resources',async()=>{
  const models=new Map();
  const loader=new GLTFLoader();
  for(const layout of ARENA_LAYOUTS){
    const placements=compositionPlacements(layout);
    assert.equal(placements.length,2);
    assert.equal(placements.filter(p=>p.foreground).length,1);
    assert.equal(placements.find(p=>p.foreground).model,'v8-'+layout.id+'-foreground');
    const parent=new T.Group();
    const shared=new Set();
    for(const {model:key} of placements){
      const bytes=readFileSync(new URL('../public/models/'+key+'.glb',import.meta.url));
      const asset=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
      models.set(key,asset.scene);
      asset.scene.traverse(m=>{if(m.isMesh){shared.add(m.geometry);shared.add(m.material);}});
    }
    let sharedDisposals=0;
    for(const r of shared)r.addEventListener('dispose',()=>sharedDisposals++);
    const {root,dispose}=attachV8Composition(parent,layout,{models,fitted});
    assert.equal(root.parent,parent);
    root.updateMatrixWorld(true);
    const bounds=placements.map(({obstacle:o})=>new T.Box3(new T.Vector3(o.x-o.w/2,0,o.z-o.d/2),new T.Vector3(o.x+o.w/2,o.h,o.z+o.d/2)).expandByScalar(.0001));
    for(const {obstacle:o} of placements){
      assert.ok(!o.landmarkCollider);
      for(let v=2;v<4;v++){
        const station=restorationStation(layout,0,v);
        assert.ok(station.x!==o.x||station.z!==o.z);
      }
    }
    let triangles=0,draws=0;
    root.traverse(m=>{
      if(!m.isMesh)return;
      draws++;
      const g=m.geometry,p=g.attributes.position;
      triangles+=(g.index?.count??p.count)/3;
      for(let i=0;i<p.count;i++){
        const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
        assert.ok(bounds.some(b=>b.containsPoint(v)),layout.id+' outside collision footprint: '+v.toArray());
      }
    });
    assert.ok(draws<=18);
    assert.ok(triangles<35000);
    const owned=root.children.filter(m=>m.isMesh).flatMap(m=>[m.geometry,m.material]);
    let disposed=0;
    for(const r of owned)r.addEventListener('dispose',()=>disposed++);
    dispose();dispose();
    assert.equal(disposed,owned.length);
    assert.equal(sharedDisposals,0);
    assert.equal(parent.children.length,0);
    console.log(layout.id+': '+draws+' draws; '+triangles+' triangles');
  }
});
