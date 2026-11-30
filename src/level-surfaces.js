import * as T from 'three';
// Original, repeatable surface artwork. No external textures.
export function createLevelSurface(id){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 const garden=id==='garden',obs=id==='observatory';
 const colors=garden?['#9ca99c','#82968b','#c0c7b8','#657d71']:obs?['#343747','#232838','#65728c','#44495e']:['#59616b','#353d46','#909ca6','#697682'];
 g.fillStyle=colors[0];g.fillRect(0,0,512,512);
 const gradient=g.createLinearGradient(0,0,512,512);gradient.addColorStop(0,colors[2]);gradient.addColorStop(.15,colors[0]);gradient.addColorStop(.85,colors[0]);gradient.addColorStop(1,colors[1]);g.fillStyle=gradient;g.fillRect(5,5,502,502);
 g.strokeStyle=colors[1];g.lineWidth=8;g.strokeRect(4,4,504,504);
 g.strokeStyle=colors[3];g.lineWidth=2;g.strokeRect(13,13,486,486);
 if(garden){for(let y=28;y<512;y+=64){g.strokeStyle=colors[3];g.lineWidth=2;g.beginPath();g.moveTo(20,y);g.lineTo(492,y);g.stroke();}g.fillStyle='#728d78';g.fillRect(15,15,15,482);g.fillRect(482,15,15,482);}
 else if(obs){g.strokeStyle='#808da2';g.lineWidth=2;for(const r of [140,190,234]){g.beginPath();g.arc(256,256,r,0,Math.PI*2);g.stroke();}for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(256+Math.cos(a)*216,256+Math.sin(a)*216);g.lineTo(256+Math.cos(a)*236,256+Math.sin(a)*236);g.stroke();}}
 else{for(let i=0;i<7;i++){g.fillStyle=colors[1];g.fillRect(35,80+i*49,20,24);g.fillRect(457,80+i*49,20,24);}g.strokeStyle='#a5a79d';g.lineWidth=3;g.setLineDash([15,12]);g.strokeRect(70,70,372,372);g.setLineDash([]);}
 for(let i=0;i<1000;i++){const x=(i*137+i*i*17)%512,y=(i*91+i*i*13)%512;g.fillStyle=i%2?'#ffffff0c':'#0000000d';g.fillRect(x,y,3+(i%5),1);}
 for(const x of [19,493])for(const y of [19,493]){g.fillStyle=colors[1];g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(garden?12:obs?9:16,garden?12:obs?9:16);t.anisotropy=4;return t;
}
