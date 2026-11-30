// Renderer-independent geometry for fictional orbital facility exploration.
export const ARENA_BOUNDS = { x: 34.5, z: 31.5 };
const blocks = rows => rows.map(([x,z,w,d,h]) => ({x,z,w,d,h}));

export const ARENA_LAYOUTS = [
  {
    id: 'cargo', name: 'Cargo Exchange',
    theme: { primary: 0x4df9e8, secondary: 0xffb96a, background: 0x101a29 },
    obstacles: blocks([[-13,-10,4,5,2.6],[13,-10,4,5,2.6],[-13,10,4,5,2.6],[13,10,4,5,2.6],[-23,0,5,3,3.2],[23,0,5,3,3.2],[0,-20,7,2,2.2],[0,20,7,2,2.2]]),
    start: [0,9], relay: [0,0],
    cellAnchors: [[-8,0],[8,-4],[0,-13],[10,16],[-9,17],[21,-13]],
    lifts: [[-9,-10],[9,-10],[-9,10],[9,10]]
  },
  {
    id: 'garden', name: 'Hydroponics Gallery',
    theme: { primary: 0x97f19a, secondary: 0x65cfff, background: 0x142822 },
    obstacles: blocks([[-17,-15,5,9,2.1],[17,-15,5,9,2.1],[-17,15,5,9,2.1],[17,15,5,9,2.1],[-8,-22,4,3,2.5],[8,22,4,3,2.5],[-25,0,3,8,2.4],[25,0,3,8,2.4]]),
    start: [0,9], relay: [0,0],
    cellAnchors: [[-10,-8],[10,8],[0,-24],[0,24],[-27,-20],[27,20]],
    lifts: [[-12,-15],[12,-15],[-12,15],[12,15]]
  },
  {
    id: 'observatory', name: 'Starlight Observatory',
    theme: { primary: 0xc0a4ff, secondary: 0xffd17b, background: 0x211a35 },
    obstacles: blocks([[-10,-12,8,3,2.4],[10,-12,8,3,2.4],[-10,12,8,3,2.4],[10,12,8,3,2.4],[-22,-19,5,5,3.1],[22,19,5,5,3.1],[-24,9,3,7,2.2],[24,-9,3,7,2.2]]),
    start: [0,9], relay: [0,0],
    cellAnchors: [[-18,0],[18,0],[0,-24],[0,24],[-20,22],[20,-22]],
    lifts: [[-10,-8],[10,-8],[-10,8],[10,8]]
  }
];

export function getArenaLayout(index = 0) {
  if (!Number.isInteger(index)) throw new TypeError('Arena index must be an integer');
  return ARENA_LAYOUTS[((index % ARENA_LAYOUTS.length) + ARENA_LAYOUTS.length) % ARENA_LAYOUTS.length];
}

// Return diagnostic strings; empty array means all geometry checks passed.
export function validateArenaLayout(layout) {
  const errors = [];
  const { obstacles, start, relay, cellAnchors, lifts } = layout;
  const fits = (x,z,rx,rz) => Math.abs(x)+rx < ARENA_BOUNDS.x && Math.abs(z)+rz < ARENA_BOUNDS.z;
  const overlaps = (x,z,rx,rz,o) => Math.abs(x-o.x)<rx+o.w/2 && Math.abs(z-o.z)<rz+o.d/2;
  for (const [i,o] of obstacles.entries()) {
    if (![o.x,o.z,o.w,o.d,o.h].every(Number.isFinite) || Math.min(o.w,o.d,o.h)<=0 || !fits(o.x,o.z,o.w/2,o.d/2)) errors.push(`Invalid obstacle ${i}`);
    for (const [j,p] of obstacles.slice(0,i).entries()) if (overlaps(o.x,o.z,o.w/2,o.d/2,p)) errors.push(`Overlapping obstacles ${j}/${i}`);
  }
  const anchors = [['start',start,1],['relay',relay,3.8],...cellAnchors.map((p,i)=>[`cell ${i}`,p,1.28]),...lifts.map((p,i)=>[`lift ${i}`,p,1.1])];
  for (const [i,[name,p,r]] of anchors.entries()) {
    if (!Array.isArray(p) || p.length!==2 || !p.every(Number.isFinite)) { errors.push(`Invalid ${name}`); continue; }
    if (!fits(...p,r,r) || obstacles.some(o=>overlaps(...p,r,r,o))) errors.push(`Obstructed ${name}`);
    for (const [other,q,s] of anchors.slice(0,i)) if (Array.isArray(q) && Math.hypot(p[0]-q[0],p[1]-q[1])<r+s) errors.push(`Overlapping ${name}/${other}`);
  }
  if (cellAnchors.length<4) errors.push('At least four cell anchors required');
  return errors;
}
