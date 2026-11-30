import * as T from 'three';

// Deterministic, original panel texture. DataTexture works in browser and Node.
function panelTexture(kind) {
  const size=128, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const edge=Math.min(x,y,size-1-x,size-1-y);
    const seam=edge<3, bevel=edge<6;
    const bolt=[8,119].some(a=>[8,119].some(b=>(x-a)**2+(y-b)**2<6));
    const grain=((x*37+y*71+x*y*13)%19)-9;
    const pattern=kind==='cargo'?(y%16===0?-18:0):kind==='garden'?(x%32===0?-19:0):((x+y)%64===0?-16:0);
    const v=bolt?58:seam?45:bevel?170:Math.max(0,Math.min(255,135+grain+pattern));
    const i=(y*size+x)*4;data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;
  }
  const t=new T.DataTexture(data,size,size,T.RGBAFormat);
  t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

// All architectural solids are above lift headroom or behind movement bounds.
// Floor inlays are paper-thin; no new collision volumes are introduced.
export function addV5Architecture(layout, mesh, box, line) {
  const id=layout.id;
  const colors=id==='cargo'?[0x667e94,0x293b4a,0xd2a264]:id==='garden'?[0x91bbaa,0x284e49,0xc1d8b0]:[0x9c9ab5,0x35314f,0xa6a9db];
  const panel=new T.MeshLambertMaterial({color:colors[0],map:panelTexture(id)});
  const frame=new T.MeshLambertMaterial({color:colors[1]});
  const inset=new T.MeshLambertMaterial({color:colors[2]});
  const lamp=new T.MeshBasicMaterial({color:id==='cargo'?0xffd6a0:id==='garden'?0xe4ffce:0xd9d5ff});
  const dark=new T.MeshBasicMaterial({color:id==='garden'?0x193735:0x152131});
  const signal=new T.MeshBasicMaterial({color:layout.theme.primary});
  const tube=new T.CylinderGeometry(1,1,1,8);
  const beam=(m,a,b,w)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),c=p.clone().add(q).multiplyScalar(.5);
    const o=mesh(tube,m,c.x,c.y,c.z,w,d.length(),w);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
  };
  if(id==='cargo'){
    // Deep structural bays, enclosed roof panels, repeated truss silhouettes.
    for(const z of [-27,-18,-9,0,9,18,27]){
      for(const s of [-1,1]){
        box(panel,s*34.9,7.2,z,.65,13.8,8.5);
        box(frame,s*34.55,7,z,.3,14,1.05);
        box(dark,s*34.48,4.8,z,.12,2.1,5.8);
        box(inset,s*34.4,3.6,z,.12,.2,5.8);
        box(lamp,s*34.4,9.6,z,.15,.25,5.8);
        beam(frame,[s*35,13,z],[s*23,17,z],.48);
        beam(inset,[s*35,13,z],[s*23,17,z],.14);
      }
      box(frame,0,17,z,47,.8,1.2);
      box(panel,0,18,z,68,.45,8.5);
      for(const x of [-20,0,20]){box(frame,x,14,z,8,.65,1.2);box(lamp,x,13.6,z,7.6,.12,.65);}
    }
    for(const s of [-1,1]){
      for(const x of [-28,-14,0,14,28]){
        box(panel,x,7,s*32.15,13,13,.65);
        box(frame,x,6,s*31.77,1,12,.3);
        box(lamp,x,10,s*31.7,8,.24,.1);
      }
      for(let z=-27;z<=27;z+=3)line(inset,s*30,z,.42,1.1);
    }
  } else if(id==='garden'){
    // Botanical glasshouse: high curved ribs with open sky between them.
    for(const z of [-27,-18,-9,0,9,18,27]){
      const points=[];
      for(let i=0;i<=8;i++){const a=Math.PI*i/8;points.push([35*Math.cos(a),7+13*Math.sin(a),z]);}
      for(let i=1;i<points.length;i++)beam(frame,points[i-1],points[i],.35);
      for(const s of [-1,1]){
        box(panel,s*34.9,2.5,z,.65,4.5,8.5);
        box(frame,s*34.85,6,z,.5,12,.8);
        box(inset,s*34.5,5.8,z,.22,.35,8.5);
        box(lamp,s*34.45,6.3,z,.15,.2,6.5);
        beam(inset,[s*30,13,z],[s*23,16,z],.12);
      }
      for(const x of [-16,16]){
        box(frame,x,12,z,9,.45,2.3);box(lamp,x,11.73,z,8.5,.1,1.9);
      }
    }
    for(const x of [-23,0,23]){
      box(frame,x,x===0?20:16,0,.65,.65,62);
      box(signal,x,x===0?19.6:15.6,0,.12,.12,59);
    }
    for(const s of [-1,1])for(const x of [-27,-15,15,27]){
      box(panel,x,2.3,s*32.15,11.5,4.5,.65);
      box(frame,x,6.5,s*32.1,.55,13,.55);
      box(lamp,x,8.3,s*31.7,8,.22,.1);
    }
  } else {
    // Observatory: deep wall apertures and an open, segmented overhead dome.
    const n=16, r=34;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
      const p=[r*Math.cos(a),12,r*Math.sin(a)*.91],q=[r*Math.cos(b),12,r*Math.sin(b)*.91];
      beam(frame,p,q,.55);
      beam(lamp,[p[0],11.5,p[2]],[q[0],11.5,q[2]],.13);
      const top=[16*Math.cos(a),23,16*Math.sin(a)*.91];
      beam(frame,p,top,.4);
      beam(inset,[top[0],22.5,top[2]],[16*Math.cos(b),22.5,16*Math.sin(b)*.91],.22);
    }
    for(const s of [-1,1]){
      for(const z of [-25,-15,-5,5,15,25]){
        box(panel,s*34.95,2.8,z,.7,5.4,9.6);
        box(frame,s*34.9,7.2,z,.7,14.4,.9);
        box(dark,s*34.5,3,z,.12,2.1,7.8);
        box(lamp,s*34.4,4.3,z,.1,.16,7.8);
      }
      for(const x of [-28,-14,0,14,28]){
        box(panel,x,2.8,s*32.2,13.6,5.4,.7);
        box(frame,x,7,s*32.1,.8,14,.7);
        box(lamp,x,4.4,s*31.75,10,.16,.12);
      }
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      const o=line(signal,22*Math.cos(a),22*Math.sin(a),.13,1.1);o.rotation.y=-a;
    }
  }
}
