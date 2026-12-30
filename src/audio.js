'use strict';
/* AUDIO: everything is synthesised. Sounds have positions in the room. */
const A={ctx:null,buf:{},bed:null,loops:{},
  init(){if(A.ctx){A.ctx.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{A.ctx=new C()}catch{return}const c=A.ctx;c.resume();
    A.master=c.createGain();A.master.gain.value=CFG.vol;const k=c.createDynamicsCompressor();A.master.connect(k);k.connect(c.destination);
    A.lp=c.createBiquadFilter();A.lp.type='lowpass';A.lp.frequency.value=9000;A.lp.connect(A.master);A.bed=c.createGain();A.bed.connect(A.master);A.make();
    // short room reverb
    const n=c.sampleRate*.7|0,ir=c.createBuffer(2,n,c.sampleRate);for(let q=0;q<2;q++){const d=ir.getChannelData(q);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,4)}
    A.rev=c.createConvolver();A.rev.buffer=ir;const rg=c.createGain();rg.gain.value=.22;A.rev.connect(rg);rg.connect(A.lp);
    // beds: hum, mains buzz, breathing, static
    const osc=(f,t,g,o)=>{const a=c.createOscillator(),b=c.createGain();a.frequency.value=f;a.type=t;b.gain.value=g;a.connect(b);b.connect(o);a.start();return a};
    const hum=c.createGain();hum.gain.value=.5;hum.connect(A.bed);osc(41,'sine',.32,hum);osc(41.6,'sine',.28,hum);osc(82.5,'triangle',.05,hum);const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.06;lg.gain.value=.16;l.connect(lg);lg.connect(hum.gain);l.start();A.hum=hum;
    A.loop('air','noise',.018,{f:240});A.loop('buzz','buzz',.02,{pos:[-.3,1,-1.7]});A.loop('breath','breath',0,{pos:[0,1.4,1]});A.loop('static','static',0,{pos:[1.6,.8,-1.5]});A.loop('drone','drone',0,{})},
  gen(n,dur,fn){const r=22050,b=A.ctx.createBuffer(1,dur*r|0,r),d=b.getChannelData(0),s={};for(let i=0;i<d.length;i++)d[i]=fn(i/r,i,s,dur);A.buf[n]=b;return d},
  make(){const N=()=>Math.random()*2-1,S=Math.sin,X=Math.exp,g=A.gen;
    const lp=(s,x,a,k='l')=>s[k]=(s[k]||0)+((x-(s[k]||0))*a);
    g('noise',3,()=>N()*.8);g('static',2,(t,i,s)=>{if(i%9==0)s.a=Math.random();return N()*(.3+.4*s.a)});
    g('buzz',2,t=>(((t*120)%1)*2-1)*.35+S(t*6.283*240)*.2+S(t*6.283*7800)*.03);
    g('knock',.35,(t,i,s)=>S(t*6.283*(110-60*t))*X(-t*26)*.9+lp(s,N(),.2)*X(-t*60)*1.2);
    g('step',.4,(t,i,s)=>S(t*6.283*58)*X(-t*18)*.8+lp(s,N(),.06)*X(-t*14)*1.6);
    g('creak',1.5,(t,i,s)=>{s.p=(s.p||0)+(38+26*S(t*2.4)+14*S(t*9))/22050;const c=X(-((s.p%1)*9));s.y=(s.y||0)*.86+(s.x||0)*-.5+c*.5;s.x=s.y;return s.y*S(t/1.5*3.14)*.9+c*S(t*6.283*640)*.18*S(t/1.5*3.14)});
    g('chair',.6,(t,i,s)=>{s.p=(s.p||0)+(70+50*t)/22050;return X(-((s.p%1)*7))*S(t*6.283*910)*.3*S(t/.6*3.14)+lp(s,N(),.1)*X(-t*9)*.4});
    g('click',.05,t=>N()*X(-t*160)*.7);g('key',.06,t=>(N()*X(-t*120)+S(t*6.283*190)*X(-t*70))*.4);
    g('switch',.09,t=>N()*X(-t*200)*.8+(t>.03?N()*X(-(t-.03)*180)*.5:0));
    g('err',.55,t=>((t*440%1<.5?1:-1)*.16+S(t*6.283*330)*.25)*X(-t*5));
    g('ding',.7,t=>(S(t*6.283*523)+S(t*6.283*659)*.6)*X(-t*6)*.25);
    g('thunk',.6,(t,i,s)=>S(t*6.283*(70-30*t))*X(-t*9)*.9+N()*X(-t*70)*.3);
    g('off',.5,t=>S(t*6.283*(9000*X(-t*9)))*X(-t*8)*.12+S(t*6.283*50)*X(-t*20)*.6);
    g('scrape',2,(t,i,s)=>{if(i%800==0)s.v=.3+Math.random()*.7;s.w=(s.w||0)*.999+(s.v||0)*.001;return lp(s,N(),.12)*s.w*S(t/2*3.14)*1.8});
    g('breath',4.6,(t,i,s)=>{const e=t<1.7?Math.pow(S(t/1.7*3.14),1.6):t<2.1?0:t<4.3?Math.pow(S((t-2.1)/2.2*3.14),1.3)*.8:0;const n=N(),a=t<2?.22:.11;lp(s,n,a);lp(s,s.l,a,'m');return(s.m)*e*2.4*(1+.35*S(t*6.283*23))});
    g('drone',8,(t)=>(S(t*6.283*55)+S(t*6.283*58.25)*.8+S(t*6.283*82.375)*.5+S(t*6.283*116.5+S(t*6.283*.25)*3)*.3)*.25);
    g('modem',7,t=>{const f=[697,1209,770,1336,852,1477,941,1209];if(t<1.6){const k=(t/.2|0)%4*2;return t%.2<.12?(S(t*6.283*f[k])+S(t*6.283*f[k+1]))*.15:0}if(t<2.6)return S(t*6.283*2100)*.16;if(t<3.8)return(S(t*6.283*(t*30%2<1?1200:2400))+S(t*6.283*980))*.1;return N()*.12*(1+S(t*6.283*7))*.8+S(t*6.283*1800)*.05});
    g('hit',2.4,(t,i,s)=>(S(t*6.283*(46-6*t))*.7+S(t*6.283*49.3)*.5)*X(-t*1.6)+lp(s,N(),.04)*X(-t*3)*1.2);
    // speech-shaped sound, then reversed. It has never contained words.
    for(let k=0;k<3;k++){const d=g('voice'+k,2.6,(t,i,s)=>{if(i%2400==0){const v=pick([[730,1090,2440],[270,2290,3010],[300,870,2240],[530,1840,2480],[570,840,2410]]);s.T=v;s.e=Math.random()>.22?.4+Math.random()*.6:0;s.F=s.F||v.slice()}
        const f0=(84+k*16)+S(t*2.2)*14;s.p=(s.p||0)+f0/22050;const src=(s.p%1<.35?1:-.3)*.5+N()*.12;s.E=(s.E||0)+(s.e-(s.E||0))*.0012;let o=0;
        for(let j=0;j<3;j++){s.F[j]+=(s.T[j]-s.F[j])*.0009;const w=6.283*s.F[j]/22050,R=.985,y=src*(1-R)*2+2*R*Math.cos(w)*(s['a'+j]||0)-R*R*(s['b'+j]||0);s['b'+j]=s['a'+j]||0;s['a'+j]=y;o+=y*[1,.6,.3][j]}
        return Math.tanh(o*s.E*1.4)*.8});d.reverse()}},
  node(pos){const p=A.ctx.createPanner();p.panningModel='HRTF';p.refDistance=1;p.rolloffFactor=.8;A.setp(p,pos);p.connect(A.lp);p.connect(A.rev);return p},
  setp(p,v){if(p.positionX){p.positionX.value=v[0];p.positionY.value=v[1];p.positionZ.value=v[2]}else p.setPosition(...v)},
  play(n,o={}){if(!A.ctx||!A.buf[n])return;const s=A.ctx.createBufferSource(),g=A.ctx.createGain();s.buffer=A.buf[n];s.playbackRate.value=(o.rate||1)*(o.exact?1:rand(.94,1.06));g.gain.value=o.g??.6;s.connect(g);g.connect(o.pos?A.node(o.pos):A.lp);s.start(A.ctx.currentTime+(o.at||0));return s},
  loop(n,b,g,o){const s=A.ctx.createBufferSource(),q=A.ctx.createGain();s.buffer=A.buf[b];s.loop=true;q.gain.value=g;let x=s;if(o.f){const f=A.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=o.f;s.connect(f);x=f}x.connect(q);
    if(o.pos){const p=A.ctx.createPanner();p.panningModel='HRTF';A.setp(p,o.pos);q.connect(p);p.connect(A.bed);A.loops[n]={q,p}}else{q.connect(A.bed);A.loops[n]={q}}s.start()},
  level(n,v,t=1){if(A.ctx)A.loops[n].q.gain.setTargetAtTime(v,A.ctx.currentTime,t/3)},
  move(n,p){if(A.ctx)A.setp(A.loops[n].p,p)},
  silence(s){if(!A.ctx)return;const t=A.ctx.currentTime,g=A.bed.gain;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.04);if(s<900)g.setTargetAtTime(1,t+s,1.2)},
  sound(){if(!A.ctx)return;const t=A.ctx.currentTime,g=A.bed.gain;g.cancelScheduledValues(t);g.setTargetAtTime(1,t,.4)},
  listen(e,f){if(!A.ctx)return;const l=A.ctx.listener;if(l.positionX){l.positionX.value=e[0];l.positionY.value=e[1];l.positionZ.value=e[2];l.forwardX.value=f[0];l.forwardY.value=f[1];l.forwardZ.value=f[2];l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(...e);l.setOrientation(...f,0,1,0)}},
  vol(v){if(A.master)A.master.gain.value=v},
  hush(b){if(A.ctx)b?A.ctx.suspend():A.ctx.resume()}
};
