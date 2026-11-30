// Browser storage is untrusted. Migrate legacy records without spreading arbitrary values into UI.
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const integer = (value, fallback=0) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
const number = (value, fallback, low, high) => typeof value === 'number' && Number.isFinite(value) ? Math.max(low,Math.min(high,value)) : fallback;
const flag = (value, fallback) => typeof value === 'boolean' ? value : fallback;

export function normalizeSave(raw, defaultMotion=true) {
  const saved=object(raw), s=object(saved.settings);
  const best=integer(saved.best), bestWave=integer(saved.bestWave);
  const achievements=Array.isArray(saved.achievements) ? [...new Set(saved.achievements.filter(a=>typeof a==='string'&&a.length>0&&a.length<=80))].slice(0,50) : [];
  return {
    profile:{best,bestWave,clears:integer(saved.clears),achievements,
      shortBest:integer(saved.shortBest),shortClears:integer(saved.shortClears),
      shortBestTime:typeof saved.shortBestTime==='number'&&Number.isFinite(saved.shortBestTime)&&saved.shortBestTime>=0?saved.shortBestTime:null,
      endlessBest:integer(saved.endlessBest,best),endlessBestWave:integer(saved.endlessBestWave,bestWave),replay:saved.replay},
    settings:{volume:number(s.volume,.35,0,1),sensitivity:number(s.sensitivity,1,.3,2.5),quality:s.quality==='low'?'low':'high',
      damageFlash:flag(s.damageFlash,true),music:flag(s.music,false),motion:flag(s.motion,defaultMotion)}
  };
}
