import { AnimationClip, AnimationMixer, Group, LoopOnce, LoopRepeat, Quaternion, QuaternionKeyframeTrack, Euler, VectorKeyframeTrack } from 'three';

// Visual-only poses: the outer root remains available for world-facing rotation.
// Each pose is [time, vertical offset, pitch, roll, uniform scale].
const poses = {
  idle: [[0,0,0,0,1],[.65,.07,.025,-.035,1],[1.3,0,0,0,1],[1.95,-.04,-.025,.035,1],[2.6,0,0,0,1]],
  warning: [[0,0,0,0,1],[.16,.10,-.08,.045,1.025],[.36,.15,-.055,-.025,1.015],[.65,.12,-.045,0,1.02]],
  response: [[0,.12,-.045,0,1.02],[.12,.19,.035,.07,1.035],[.30,.08,-.025,-.04,1],[.58,0,0,0,1]],
  shutdown: [[0,0,0,0,1],[.18,.06,-.04,.04,1],[.46,-.12,.07,-.08,.94],[.8,-.28,.02,.03,.85],[1,-.31,0,0,.85]],
};

export function createRobotClips() {
  return Object.entries(poses).map(([name, frames]) => {
    const times = frames.map(frame => frame[0]);
    const rotations = frames.flatMap(([, , pitch, roll]) => new Quaternion().setFromEuler(new Euler(pitch, 0, roll)).toArray());
    return new AnimationClip(name, times[times.length - 1], [
      new VectorKeyframeTrack('.position', times, frames.flatMap(([, y]) => [0, y, 0])),
      new QuaternionKeyframeTrack('.quaternion', times, rotations),
      new VectorKeyframeTrack('.scale', times, frames.flatMap(([, , , , s]) => [s, s, s])),
    ]);
  });
}

/**
 * Wrap a fitted robot model; attach `root` to the scene/entity and retain
 * ownership of the model's materials, geometry, and world movement externally.
 * Call update(dtSeconds) each active frame. play('warning') holds its last pose;
 * response returns to idle automatically; shutdown holds and sets finished.
 * Call dispose() when the entity is removed. All animation is local to a pivot
 * so root translation/heading and model fitting are independent of the clips.
 */
export function createRobotMotion(model) {
  const root = new Group();
  const pivot = new Group();
  root.add(pivot);
  pivot.add(model);
  const mixer = new AnimationMixer(pivot);
  const actions = new Map(createRobotClips().map(clip => [clip.name, mixer.clipAction(clip)]));
  let current = null;
  let state = null;
  let finished = false;
  let disposed = false;

  function play(name, fade = .10) {
    const next = actions.get(name);
    if (!next || disposed || state === name || state === 'shutdown') return false;
    const previous = current;
    state = name;
    current = next;
    finished = false;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
    next.setLoop(name === 'idle' ? LoopRepeat : LoopOnce, name === 'idle' ? Infinity : 1);
    next.clampWhenFinished = name !== 'idle';
    next.play();
    if (previous && fade > 0) next.crossFadeFrom(previous, fade, false);
    else if (previous) previous.stop();
    return true;
  }

  function onFinished(event) {
    if (event.action !== current) return;
    if (state === 'response') play('idle');
    else if (state === 'shutdown') finished = true;
  }

  mixer.addEventListener('finished', onFinished);
  play('idle', 0);
  return {
    root,
    play,
    get state() { return state; },
    get finished() { return finished; },
    update(dt) { if (!disposed && Number.isFinite(dt) && dt > 0) mixer.update(dt); },
    dispose() {
      if (disposed) return;
      disposed = true;
      mixer.removeEventListener('finished', onFinished);
      mixer.stopAllAction();
      mixer.uncacheRoot(pivot);
    },
  };
}
