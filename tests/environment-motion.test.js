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
    assert.ok(draws<=19);
    let released=0;
    resources.forEach(r=>r.addEventListener('dispose',()=>released++));
    env.dispose();
    env.dispose();
    assert.equal(released,resources.size);
    assert.equal(parent.children.length,0);
    env.update(.1);
  }
});

test('eye-level displays change pixels, remain visible on low, and dispose textures',()=>{
  for(const id of ['cargo','garden','observatory']){
    const parent=new Group();
    const env=attachEnvironmentMotion(parent,{anchors:environmentAnchors(id)});
    const panels=[];
    env.root.traverse(o=>{if(o.name==='restoration-status')panels.push(o);});
    assert.equal(panels.length,2);
    const initial=panels.map(p=>p.material.map.image.data.slice());
    panels.forEach(p=>assert.equal(p.userData.restorationState,'OFFLINE'));
    env.update(.1,{restorationProgress:1});
    panels.forEach((p,i)=>{
      assert.equal(p.userData.restorationState,'RESTORING');
      assert.notDeepEqual(p.material.map.image.data,initial[i]);
    });
    env.update(0,{quality:'low',reducedMotion:true});
    let disposed=0;
    panels.forEach(p=>{
      assert.equal(p.visible,true);
      assert.equal(p.userData.restorationState,'RESTORED');
      p.material.map.addEventListener('dispose',()=>disposed++);
    });
    env.setRestoration(0,{immediate:true});
    env.update(0);
    panels.forEach((p,i)=>assert.deepEqual(p.material.map.image.data,initial[i]));
    env.dispose();env.dispose();
    assert.equal(disposed,2);
    assert.equal(parent.children.length,0);
  }
});

test('anchor allocation remains bounded',()=>{
  const parent=new Group();
  const anchors=Array.from({length:100},()=>({kind:'cargo',position:[0,8,0]}));
  const env=attachEnvironmentMotion(parent,{anchors});
  assert.equal(env.root.children.filter(o=>o.isGroup).length,12);
  env.dispose();
});

test('offline equipment parks, restored equipment operates, and reset restores standby',()=>{
  for(const id of ['cargo','garden','observatory']){
    const env=attachEnvironmentMotion(new Group(),{anchors:environmentAnchors(id)});
    const car=env.root.getObjectByName('cargo-carriage');
    const primary=env.root.getObjectByName('observatory-primary');
    const calibration=env.root.getObjectByName('observatory-calibration');
    const spray=[];
    env.root.traverse(o=>{if(o.isPoints&&o.parent.name==='greenhouse')spray.push(o);});
    const tick=()=>{for(let i=0;i<40;i++)env.update(.1);};
    const initialPrimary=primary?.rotation.y;
    const initialCalibration=calibration?.rotation.y;
    tick();
    if(car)assert.equal(car.position.z,0);
    spray.forEach(p=>assert.equal(p.visible,false));
    if(primary){
      assert.ok(Math.abs(primary.rotation.y-initialPrimary)<.1);
      assert.equal(calibration.rotation.y,initialCalibration);
    }
    env.setRestoration(1);tick();
    if(car)assert.ok(Math.abs(car.position.z)>5);
    spray.forEach(p=>{assert.equal(p.visible,true);assert.ok(p.material.opacity>.6);});
    if(calibration)assert.ok(Math.abs(calibration.rotation.y-initialCalibration)>.5);
    const parked=car?.position.z, angle=calibration?.rotation.y;
    const positions=spray.map(p=>p.geometry.attributes.position.array.slice());
    env.update(.1,{reducedMotion:true});
    if(car)assert.equal(car.position.z,parked);
    if(calibration)assert.equal(calibration.rotation.y,angle);
    spray.forEach((p,i)=>assert.deepEqual(p.geometry.attributes.position.array,positions[i]));
    env.update(0,{quality:'low'});
    spray.forEach(p=>assert.equal(p.visible,false));
    env.setRestoration(0,{immediate:true});
    env.update(0,{quality:'high',reducedMotion:false});
    if(car)assert.equal(car.position.z,0);
    if(primary)assert.equal(primary.rotation.y,initialPrimary);
    if(calibration)assert.equal(calibration.rotation.y,initialCalibration);
    spray.forEach(p=>assert.equal(p.visible,false));
    env.dispose();
  }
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
