import * as T from 'three';

// Anchors occupy overhead machinery or existing scenery footprints.
export function environmentAnchors(id) {
  switch (id) {
    case 'cargo': return [
      {kind:'cargo',position:[-12,8,0]},
      {kind:'cargo',position:[12,8,0],rotationY:Math.PI},
      {kind:'ambient',position:[0,12,-16],color:0xffb96a},
    ];
    case 'garden': return [
      ...[-18,18].flatMap(z=>[-18,-9,9,18].map(x=>({kind:'greenhouse',position:[x,7.5,z]}))),
      {kind:'ambient',position:[0,11,0],color:0x97f19a},
    ];
    case 'observatory': return [
      {kind:'observatory',position:[0,9.3,0]},
      {kind:'ambient',position:[0,13,-12],color:0xc0a4ff},
    ];
    default: return [];
  }
}

/**
 * Attach once per arena: attachEnvironmentMotion(group, {
 *   anchors: environmentAnchors(layout.id), quality: settings.quality,
 *   reducedMotion: !settings.motion
 * }).
 * Call controller.update(dtSeconds, {quality, reducedMotion}) for the active
 * arena only. Reduced motion freezes the scene; low quality removes atmospheric
 * and irrigation particles and reduces other detail. dispose() releases only
 * the resources owned by this controller. One optional soft local light;
 * no shadows or colliders. restorationProgress ranges from 0 to 1.
 */
export function attachEnvironmentMotion(parent, {
  anchors = [], quality = 'high', reducedMotion = false, restorationProgress = 0,
} = {}) {
  const root = new T.Group();
  root.name = 'environment-motion';
  const geometries = new Set(), materials = new Set(), actors = [];
  const clampProgress = value => Number.isFinite(value) ? T.MathUtils.clamp(value,0,1) : 0;
  let target = clampProgress(restorationProgress), restored = target;
  let elapsed = 0, disposed = false;
  const ownGeometry = g => (geometries.add(g), g);
  const ownMaterial = m => (materials.add(m), m);
  const cube = ownGeometry(new T.BoxGeometry(1,1,1));
  const metal = ownMaterial(new T.MeshLambertMaterial({color:0x536879}));
  const amber = ownMaterial(new T.MeshBasicMaterial({color:0xffb96a}));
  const cyan = ownMaterial(new T.MeshBasicMaterial({color:0x79e8ff}));
  const violet = ownMaterial(new T.MeshBasicMaterial({color:0xc0a4ff}));
  const ivory = ownMaterial(new T.MeshBasicMaterial({color:0xffdca0}));
  const statusMaterial = ownMaterial(new T.MeshBasicMaterial({color:0xa77948}));
  const standby = new T.Color(0xa77948), online = new T.Color(0x8fffe0);
  const ring = ownGeometry(new T.TorusGeometry(1,.035,6,48));
  const node = ownGeometry(new T.IcosahedronGeometry(.13,0));
  function mesh(group, geometry, material, position, scale=[1,1,1]) {
    const m = new T.Mesh(geometry,material);
    m.position.set(...position); m.scale.set(...scale); group.add(m);
    return m;
  }
  function particles(group,count,color,size,positionAt) {
    const data = new Float32Array(count*3);
    const geometry = ownGeometry(new T.BufferGeometry());
    const attr = new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',attr);
    const material = ownMaterial(new T.PointsMaterial({
      color,size,transparent:true,opacity:.65,depthWrite:false,
    }));
    const points = new T.Points(geometry,material);
    points.frustumCulled = false; group.add(points);
    return (time,low,progress) => {
      points.visible = !low;
      if (low) return;
      material.opacity = .22 + .43 * progress;
      for(let i=0;i<count;i++) positionAt(data,i,time);
      attr.needsUpdate = true;
    };
  }
  function observatory(g) {
    const a = new T.Group(), b = new T.Group(); g.add(a,b);
    mesh(a,ring,violet,[0,0,0],[3.45,3.45,3.45]);
    mesh(a,node,statusMaterial,[3.45,0,0],[2,2,2]);
    mesh(b,ring,ivory,[0,0,0],[2.65,2.65,2.65]);
    mesh(b,node,cyan,[0,2.65,0],[1.5,1.5,1.5]);
    return (t,low) => {
      a.rotation.set(.55,.25+t*.19,.2);
      b.rotation.set(1.1,-.6-t*.13,.8);
      b.visible = !low;
    };
  }
  function cargo(g) {
    const carriage = new T.Group(); g.add(carriage);
    mesh(carriage,cube,metal,[0,0,0],[.85,.35,1.2]);
    mesh(carriage,cube,amber,[0,-.21,0],[.7,.08,.85]);
    const status = mesh(carriage,cube,statusMaterial,[0,-.27,0],[.17,.04,.65]);
    return (t,low,progress) => {
      carriage.position.z = Math.sin(t*.16)*15;
      status.scale.z = .28+.37*progress;
      status.visible = true;
    };
  }
  function greenhouse(g) {
    const status = mesh(g,cube,statusMaterial,[0,.05,0],[2,.08,.16]);
    const spray = particles(g,24,0x8ee9ff,.075,(data,i,t)=>{
      const p = ((i*.173+t*.27)%1);
      data[i*3] = ((i*17)%23)/23*5.8-2.9;
      data[i*3+1] = -p*4.7;
      data[i*3+2] = ((i*13)%19)/19*1.8-.9;
    });
    return (t,low,progress) => {
      status.scale.x = 2+2*progress;
      spray(t,low,progress);
    };
  }
  function ambient(g,color) {
    return particles(g,36,color??0x8bd9ef,.11,(data,i,t)=>{
      const phase = i*2.399963+t*.065;
      const radius = 5+(i%9)*2;
      data[i*3] = Math.cos(phase)*radius;
      data[i*3+1] = (i%7)*.3+Math.sin(phase*2)*.25;
      data[i*3+2] = Math.sin(phase)*radius;
    });
  }
  // Cap allocation even if a caller accidentally supplies a long anchor list.
  const factories = {observatory,cargo,greenhouse,ambient};
  for (const anchor of anchors.slice(0,12)) {
    if (!anchor || !Object.hasOwn(factories,anchor.kind) ||
      !Array.isArray(anchor.position) || anchor.position.length!==3 ||
      !anchor.position.every(Number.isFinite)) continue;
    const g = new T.Group(); g.name = anchor.kind;
    g.position.set(...anchor.position);
    g.rotation.y = Number.isFinite(anchor.rotationY)?anchor.rotationY:0;
    g.scale.setScalar(Number.isFinite(anchor.scale)?Math.max(.1,Math.min(2,anchor.scale)):1);
    root.add(g);
    actors.push(factories[anchor.kind](g,anchor.color));
  }
  parent.add(root);
  // A single non-shadow-casting light adds a gentle local wash when restored.
  const light = new T.PointLight(0x8fffe0,0,15,2);
  light.name = 'restoration-light';
  light.position.set(0,5,0);
  root.add(light);
  function setRestoration(progress,{immediate=false}={}) {
    if (disposed || !Number.isFinite(progress)) return;
    target = clampProgress(progress);
    if (immediate || reducedMotion) restored = target;
  }
  function update(dt, options={}) {
    if (disposed) return;
    quality = options.quality ?? quality;
    reducedMotion = options.reducedMotion ?? reducedMotion;
    if (options.restorationProgress !== undefined) setRestoration(options.restorationProgress);
    const step = Number.isFinite(dt) && dt>0 ? Math.min(dt,.1) : 0;
    if (reducedMotion) restored = target;
    else {
      restored = T.MathUtils.damp(restored,target,3,step);
      if (Math.abs(restored-target)<.001) restored=target;
      elapsed += step*(.35+.65*restored);
    }
    statusMaterial.color.copy(standby).lerp(online,restored);
    light.visible = quality!=='low';
    light.intensity = 4*restored;
    for (const actor of actors) actor(elapsed,quality==='low',restored);
  }
  update(0);
  return {
    root, update, setRestoration,
    get restorationProgress() { return restored; },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      root.clear();
      light.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      geometries.clear(); materials.clear(); actors.length=0;
    },
  };
}
