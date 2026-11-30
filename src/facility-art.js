import * as T from 'three';

// Original vector artwork drawn at runtime; no external textures or network dependencies.
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
function sign(scene,position,rotation,code,title,subtitle){
 const tex=texture(512,128,(c,w,h)=>{
   c.fillStyle='#172329';c.fillRect(0,0,w,h);
   c.fillStyle='#e6b46b';c.fillRect(0,0,7,h);c.fillRect(16,12,72,4);
   c.font='700 15px monospace';c.fillStyle='#dfb576';c.fillText(code,20,39);
   c.font='bold 30px Arial';c.fillStyle='#eaf1ee';c.fillText(title,20,77);
   c.font='700 13px monospace';c.fillStyle='#9bb1b1';c.fillText(subtitle,20,105);
   c.fillStyle='#4ab8a6';for(let i=0;i<5;i++)c.fillRect(451+i*9,16,4,96);
 });
 const mesh=new T.Mesh(new T.PlaneGeometry(6.3,1.575),new T.MeshBasicMaterial({map:tex}));
 mesh.position.set(...position);mesh.rotation.y=rotation;scene.add(mesh);
}
function floorMark(scene,x,z,text){
 const tex=texture(512,256,(c,w,h)=>{
   c.strokeStyle='#bd9155';c.lineWidth=4;c.strokeRect(5,5,w-10,h-10);
   c.fillStyle='#bd9155';c.font='700 55px Arial';c.textAlign='center';c.fillText(text,w/2,123);
   c.font='700 16px monospace';c.fillText('ORBITAL RESEARCH DIVISION',w/2,168);
   for(let i=0;i<5;i++){c.fillRect(25+i*16,200,8,21);c.fillRect(w-33-i*16,200,8,21);}
 });
 const mesh=new T.Mesh(new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.75,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.04,z);scene.add(mesh);
}
export function decorateFacility(scene,obstacles){
 const shadowTex=texture(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,5,w/2,h/2,w/2);g.addColorStop(0,'rgba(4,9,15,.74)');g.addColorStop(.48,'rgba(4,9,15,.48)');g.addColorStop(1,'rgba(4,9,15,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const mat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
 for(const o of obstacles){const m=new T.Mesh(new T.PlaneGeometry(o.w+3,o.d+3),mat);m.rotation.x=-Math.PI/2;m.position.set(o.x,.016,o.z);scene.add(m);}
 sign(scene,[0,5.15,-25.05],0,'01 / OBSERVATION','OBSERVATION DECK','ORBITAL LABS  •  LEVEL A');
 sign(scene,[0,5.15,25.05],Math.PI,'02 / SERVICE','SERVICE ACCESS','MAINTENANCE  •  LEVEL A');
 sign(scene,[-33.51,5.25,0],Math.PI/2,'03 / RESEARCH','POWER SYSTEMS','AUTHORIZED RESEARCH STAFF');
 sign(scene,[33.51,5.25,0],-Math.PI/2,'04 / STORAGE','CARGO TRANSFER','SUPPLY AND DATA RELAY');
 floorMark(scene,-18,-8,'A / 03');floorMark(scene,18,8,'B / 04');
 const planet=new T.Mesh(new T.SphereGeometry(23,32,20),new T.MeshBasicMaterial({color:0x8495a5,fog:false}));
 // Directional bands and terminator rendered on an inexpensive stylized planet.
 planet.material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPlanet;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPlanet=normalize(position);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPlanet;').replace('#include <color_fragment>',`#include <color_fragment>
 vec3 n=normalize(vPlanet);
 float light=clamp(dot(n,normalize(vec3(-0.7,0.65,0.45)))*0.7+0.35,0.08,1.0);
 float band=0.5+0.5*sin(n.y*24.0+sin(n.x*7.0+n.z*4.0)*1.6);
 vec3 surface=mix(vec3(0.13,0.23,0.31),vec3(0.47,0.66,0.68),band);
 diffuseColor.rgb=surface*light;`);
 };
 planet.position.set(42,29,-73);scene.add(planet);return {planet};
}

