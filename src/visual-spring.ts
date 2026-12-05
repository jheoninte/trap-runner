export interface VisualSpring {value:number;velocity:number}

/** Exact underdamped solution: stable across render rates and long frame gaps. */
export function stepVisualSpring(s:VisualSpring,target:number,dt:number,stiffness=420,damping=16):void {
  if(!Number.isFinite(dt)||dt<=0)return;
  const a=damping/2,w=Math.sqrt(Math.max(.0001,stiffness-a*a));
  const x=s.value-target,v=s.velocity,b=(v+a*x)/w;
  const decay=Math.exp(-a*dt),c=Math.cos(w*dt),sn=Math.sin(w*dt);
  s.value=target+decay*(x*c+b*sn);
  s.velocity=decay*(v*c-(a*b+x*w)*sn);
  if(Math.abs(s.value-target)<.0001&&Math.abs(s.velocity)<.002){s.value=target;s.velocity=0;}
}
