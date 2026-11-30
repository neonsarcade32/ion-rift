import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { attachEnvironmentMotion, environmentAnchors } from '../src/environment-motion.js';

test('all arena effects construct, animate, freeze, and respect quality', () => {
  for (const id of ['cargo','garden','observatory']) {
    const parent = new Group();
    const env = attachEnvironmentMotion(parent,{anchors:environmentAnchors(id)});
    assert.equal(env.root.parent,parent);
    const snapshot = () => {
      const values=[];
      env.root.traverse(o=>{
        values.push(...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray());
        if(o.isPoints) values.push(...o.geometry.attributes.position.array);
      });
      return values;
    };
    const initial=snapshot();
    env.update(.1);
    assert.notDeepEqual(snapshot(),initial);
    const moving=snapshot();
    env.update(.1,{reducedMotion:true});
    assert.deepEqual(snapshot(),moving);
    env.update(.1,{quality:'low'});
    env.root.traverse(o=>{if(o.isPoints) assert.equal(o.visible,false);});
    env.update(.1,{quality:'high',reducedMotion:false});
    assert.notDeepEqual(snapshot(),moving);
    let draws=0;
    const resources=new Set();
    env.root.traverse(o=>{if(o.isMesh||o.isPoints){draws++;resources.add(o.geometry);resources.add(o.material);}});
    assert.ok(draws<=18);
    let released=0;
    resources.forEach(r=>r.addEventListener('dispose',()=>released++));
    env.dispose();
    env.dispose();
    assert.equal(released,resources.size);
    assert.equal(parent.children.length,0);
    env.update(.1);
  }
});

test('anchor allocation remains bounded',()=>{
  const parent=new Group();
  const anchors=Array.from({length:100},()=>({kind:'cargo',position:[0,8,0]}));
  const env=attachEnvironmentMotion(parent,{anchors});
  assert.equal(env.root.children.filter(o=>o.isGroup).length,12);
  env.dispose();
});

test('restoration changes visible status smoothly and respects accessibility',()=>{
  for(const id of ['cargo','garden','observatory']){
    const env=attachEnvironmentMotion(new Group(),{anchors:environmentAnchors(id)});
    const light=env.root.getObjectByName('restoration-light');
    assert.equal(light.intensity,0);
    const material=(()=>{let found;env.root.traverse(o=>{if(o.material?.color?.getHex()===0xa77948)found=o.material;});return found;})();
    assert.ok(material);
    const initial=material.color.clone();
    env.setRestoration(1);
    let previous=0;
    for(let i=0;i<30;i++){
      env.update(.1);
      assert.ok(env.restorationProgress>=previous);
      assert.ok(env.restorationProgress<=1);
      previous=env.restorationProgress;
    }
    assert.equal(env.restorationProgress,1);
    assert.equal(light.intensity,4);
    assert.notDeepEqual(material.color,initial);
    env.setRestoration(0,{immediate:true});
    env.update(0);
    assert.equal(light.intensity,0);
    env.update(.1,{restorationProgress:1,reducedMotion:true,quality:'low'});
    assert.equal(env.restorationProgress,1);
    assert.equal(light.visible,false);
    assert.equal(material.color.getHex(),0x8fffe0);
    env.dispose();
  }
});
