'use strict';
/* LOCOMOTION: move by pushing off surfaces with your hands. No engine or XR code in here, so it can be tested alone.
   A hand that touches something is pinned there; the body moves instead. Let go while moving and you keep the speed. */
const LOCO={hand:.05,maxV:4.2,limit:.35,boost:1.15,room:[-2.18,0,-2.08,2.18,2.5,2.08],body:[[0,.13,0],[-.25,.14,.5],[-.47,.15,1]], // [height below head, radius, how much it trails the head]
  make:()=>({P:[0,0,0],v:[0,0,0],f:[null,null],touch:[false,false],hist:[],A:null,ground:false,t:0,at:[-1,-1],hv:[0,0],h0:[null,null]}),
  /* push a sphere out of anything it is inside */
  free(p,r,boxes){p=p.slice();const R=LOCO.room,n=[0,0,0];for(let it=0;it<4;it++){let moved=false;
      for(const b of boxes){let best=1e9,ax=-1,to=0;for(let i=0;i<3;i++){const lo=p[i]-(b[i]-r),hi=b[i+3]+r-p[i];if(lo<=0||hi<=0){ax=-2;break}
          if(lo<best&&b[i]-r>R[i]){best=lo;ax=i;to=b[i]-r-1e-3}if(hi<best&&b[i+3]+r<R[i+3]){best=hi;ax=i;to=b[i+3]+r+1e-3}}
        if(ax>=0){n[ax]=Math.sign(to-p[ax]);p[ax]=to;moved=true}}
      for(let i=0;i<3;i++){if(p[i]<R[i]+r){p[i]=R[i]+r+1e-3;n[i]=1;moved=true}else if(p[i]>R[i+3]-r){p[i]=R[i+3]-r-1e-3;n[i]=-1;moved=true}}if(!moved)break}return{p,n}},
  /* move a sphere from a towards b and stop at the first surface */
  sweep(a,b,r,boxes){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],R=LOCO.room;let t=1,ax=-1;
    for(let i=0;i<3;i++){if(d[i]<0){const k=(R[i]+r-a[i])/d[i];if(k<t){t=Math.max(0,k);ax=i}}else if(d[i]>0){const k=(R[i+3]-r-a[i])/d[i];if(k<t){t=Math.max(0,k);ax=i}}}
    for(const q of boxes){let n=-1e9,x=1e9,m=-1;for(let i=0;i<3;i++){const lo=q[i]-r,hi=q[i+3]+r;if(Math.abs(d[i])<1e-9){if(a[i]<=lo||a[i]>=hi){n=1e9;break}continue}
        let u=(lo-a[i])/d[i],w=(hi-a[i])/d[i];if(u>w){const z=u;u=w;w=z}if(u>n){n=u;m=i}if(w<x)x=w}
      if(m>=0&&n<=x&&n>-1e-6&&n<t){t=Math.max(0,n);ax=m}}
    const p=[0,1,2].map(i=>a[i]+d[i]*t);if(ax>=0)p[ax]-=Math.sign(d[ax])*1e-3;return{p,hit:ax>=0}},
  /* head and hands are offsets from the rig position s.P, already turned to face the right way */
  step(s,dt,head,hands,boxes){const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(...a);if(dt<=0)return s;s.t+=dt;hands.forEach((h,i)=>{if(h&&s.h0[i])s.hv[i]=len(sub(h,s.h0[i]))/dt+Math.max(0,-s.v[1])*.5;s.h0[i]=h});
    const P0=s.P,events=[];s.v[1]-=9.8*dt;s.P=add(s.P,s.v.map(x=>x*dt));const mv=[],pinned=[null,null];
    hands.forEach((h,i)=>{if(!h){s.f[i]=null;s.touch[i]=false;return}const want=add(s.P,h);let f=s.f[i];if(!f||len(sub(f,want))>.45)f=s.f[i]=LOCO.free(want,LOCO.hand,boxes).p;
      const c=LOCO.sweep(f,want,LOCO.hand,boxes);if(c.hit){pinned[i]=c.p;mv.push(sub(c.p,want))}});
    if(mv.length){s.P=add(s.P,mv.length==2?mv[0].map((x,i)=>(x+mv[1][i])/2):mv[0]);s.v=[0,0,0]}
    // body: the torso hangs under the head but trails it, so you can lean over a desk
    const H=add(s.P,head);if(!s.A)s.A=[H[0],H[2]];else{s.A[0]+=s.P[0]-P0[0];s.A[1]+=s.P[2]-P0[2]}
    let ax=s.A[0]-H[0],az=s.A[1]-H[2],al=Math.hypot(ax,az),leash=len(s.v)>.6?.12:.32;if(al>leash){const k=lerpTo(al,leash,dt)/al;ax*=k;az*=k}s.A=[H[0]+ax,H[2]+az];s.ground=false;
    for(let k=0;k<5;k++)for(const[y,r,t]of LOCO.body){const c=[s.P[0]+head[0]+ax*t,s.P[1]+head[1]+y,s.P[2]+head[2]+az*t],q=LOCO.free(c,r,boxes),d=sub(q.p,c);
      for(let i=0;i<3;i++)if(d[i]){s.P[i]+=d[i];if(s.v[i]*d[i]<0)s.v[i]=0;if(i==1&&d[i]>0)s.ground=true}}
    // wedged somewhere a body cannot fit: go back to the last place it did
    const hc=add(s.P,head);if(boxes.some(q=>hc.every((v,i)=>v>q[i]-.02&&v<q[i+3]+.02))){if(s.good){s.P=sub(s.good,head);s.v=[0,0,0]}}else s.good=hc;
    s.A=[s.P[0]+head[0]+ax,s.P[2]+head[2]+az];if(s.ground){const k=Math.exp(-dt*6);s.v[0]*=k;s.v[2]*=k}
    hands.forEach((h,i)=>{if(!h)return;const want=add(s.P,h),from=pinned[i]||s.f[i],c=LOCO.sweep(from,want,LOCO.hand,boxes);const now=!!pinned[i]||c.hit;if(now){if(s.t-s.at[i]>.14)events.push({i,p:c.p,speed:s.hv[i]});s.at[i]=s.t}s.touch[i]=now;s.f[i]=c.hit?(pinned[i]||c.p):want});
    s.hist.push({d:sub(s.P,P0),dt});let T=0,D=[0,0,0];for(let i=s.hist.length-1;i>=0;i--){T+=s.hist[i].dt;D=add(D,s.hist[i].d);if(T>.075){s.hist.splice(0,i);break}}
    if(mv.length){const a=D.map(x=>x/T),l=len(a);if(l>LOCO.limit){const k=Math.min(LOCO.maxV,l*LOCO.boost)/l;s.v=a.map(x=>x*k)}}
    s.events=events;return s}};
const lerpTo=(a,b,dt)=>b+(a-b)*Math.exp(-dt*8);
