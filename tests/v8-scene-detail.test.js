import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { ARENA_LAYOUTS, ARENA_BOUNDS } from '../src/arena-layouts.js';
import { attachV8SceneDetail } from '../src/v8-scene-detail.js';

test('sector details are batched and every triangle is outside navigable volume or a floor decal',()=>{
  const signatures=new Set();
  for(const layout of ARENA_LAYOUTS){
    const parent=new Group();
    const detail=attachV8SceneDetail(parent,layout);
    assert.equal(detail.root.parent,parent);
    assert.equal(detail.root.children.length,5);
    let triangles=0, floorTriangles=0;
    for(const mesh of detail.root.children){
      const {position}=mesh.geometry.attributes;
      const index=mesh.geometry.index;
      assert.ok(index);
      for(let i=0;i<index.count;i+=3){
        const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
        const xs=ids.map(j=>position.getX(j)),ys=ids.map(j=>position.getY(j)),zs=ids.map(j=>position.getZ(j));
        const floor=ys.every(y=>y>=.04&&y<=.062)&&Math.max(...ys)-Math.min(...ys)<1e-5;
        const boundary=xs.every(x=>x>ARENA_BOUNDS.x)||xs.every(x=>x<-ARENA_BOUNDS.x)||zs.every(z=>z<-ARENA_BOUNDS.z)||zs.every(z=>z>ARENA_BOUNDS.z);
        const overhead=ys.every(y=>y>=10.5);
        assert.ok(floor||boundary||overhead,layout.id+' unsafe triangle '+i);
        if(floor)floorTriangles++;
        triangles++;
      }
    }
    assert.ok(floorTriangles>50);
    assert.ok(triangles<4000);
    signatures.add(triangles);
    const resources=detail.root.children.flatMap(m=>[m.geometry,m.material]);
    let disposed=0;
    for(const r of resources)r.addEventListener('dispose',()=>disposed++);
    detail.dispose();detail.dispose();
    assert.equal(disposed,resources.length);
    assert.equal(parent.children.length,0);
    console.log(layout.id+': '+triangles+' triangles; 5 material batches; '+floorTriangles+' floor triangles');
  }
  assert.equal(signatures.size,ARENA_LAYOUTS.length);
});
