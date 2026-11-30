// Navigation display for exploration modes only; never receives drone state.
import {ARENA_BOUNDS} from './arena-layouts.js';
export function projectPoint(x,z,width=160,height=146){
 const inset=6;
 return [inset+(x+ARENA_BOUNDS.x)/(2*ARENA_BOUNDS.x)*(width-2*inset),inset+(z+ARENA_BOUNDS.z)/(2*ARENA_BOUNDS.z)*(height-2*inset)];
}
export function createExplorationMap(container){
 const canvas=document.createElement('canvas'),caption=document.createElement('div');
 canvas.width=320;canvas.height=292;canvas.style.width='100%';canvas.setAttribute('aria-hidden','true');
 caption.className='map-caption';container.replaceChildren(canvas,caption);container.hidden=true;
 const g=canvas.getContext('2d'),w=160,h=146;let lastCaption='';
 function update({layout,position,yaw,target,fieldPoints=[]}){
  if(!layout||!position||!target){container.hidden=true;return;}
  container.hidden=false;g.setTransform(2,0,0,2,0,0);g.fillStyle='#0a1924';g.fillRect(0,0,w,h);g.strokeStyle='#476975';g.strokeRect(6,6,w-12,h-12);
  for(const o of layout.obstacles){const [a,b]=projectPoint(o.x-o.w/2,o.z-o.d/2,w,h),[c,d]=projectPoint(o.x+o.w/2,o.z+o.d/2,w,h);g.fillStyle='#526573';g.fillRect(a,b,c-a,d-b);}
  for(const [x,z] of layout.lifts){const [a,b]=projectPoint(x,z,w,h);g.fillStyle='#81c9e7';g.fillRect(a-2,b-2,4,4);}
  for(const point of fieldPoints){if(!Number.isFinite(point.x)||!Number.isFinite(point.z))continue;const [a,b]=projectPoint(point.x,point.z,w,h);g.strokeStyle=point.visited?'#819f91':'#8decc7';g.fillStyle='#8decc7';g.lineWidth=1.4;g.beginPath();g.rect(a-3,b-3,6,6);if(point.visited)g.fill();else g.stroke();}
  const [tx,tz]=projectPoint(target.x,target.z,w,h);g.strokeStyle='#ffdc89';g.lineWidth=1.5;g.beginPath();g.arc(tx,tz,4,0,Math.PI*2);g.stroke();
  const [px,pz]=projectPoint(position.x,position.z,w,h);g.save();g.translate(px,pz);g.rotate(-yaw);g.fillStyle='#d5ffe9';g.beginPath();g.moveTo(0,-5);g.lineTo(3.5,3);g.lineTo(-3.5,3);g.closePath();g.fill();g.restore();
  const text=`Deck ${Math.max(0,position.y-1.7).toFixed(1)}m | ${target.floor>0?'Upper terminal':'Ground objective'}`;
  if(text!==lastCaption){caption.textContent=text;lastCaption=text;}
 }
 return {update,hide:()=>{container.hidden=true;},dispose:()=>{container.replaceChildren();container.hidden=true;}};
}
