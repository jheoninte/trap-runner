import type { World } from '../sim';
/** Non-cryptographic deterministic fingerprint for same-build browser/Node replay comparison. */
export function traceWorld(w:World):string {
  let hash=2166136261;const bytes=new DataView(new ArrayBuffer(8));
  const word=(n:number)=>{hash=Math.imul(hash^(n|0),16777619);};
  const number=(n:number)=>{bytes.setFloat64(0,n,true);word(bytes.getUint32(0,true));word(bytes.getUint32(4,true));};
  for(const n of [w.x,w.y,w.vx,w.vy,w.t,w.gdir,w.face,+w.rev,+w.onGround,w.coyote,w.jbuf,+w.jumping,w.cool,+w.dead,+w.won,w.keyMask,w.runStage,w.runT,w.tripped])number(n);
  for(const a of [w.crumble,w.revealed,w.dpass,w.hspike,w.fstate,w.trapT,w.zt,w.tomb])for(const n of a)word(n);
  for(const a of [w.fy,w.fvy])for(const n of a)number(n);
  for(const char of w.stage.key(w.t))word(char.charCodeAt(0));
  return (hash>>>0).toString(16).padStart(8,'0');
}
