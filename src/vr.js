'use strict';
/* VR: a WebXR mode for the same game. The story code runs unchanged; this file supplies head, hands, pointer and drawing.
   Web pages cannot be shown inside a headset, so the live page is painted onto the 3D monitor (and menus onto a panel). */
class Painter{
  constructor(root,w,h){this.c=cv(w,h);this.g=this.c.g;this.w=w;this.h=h;this.ops=[];this.hits=[];this.dirty=true;this.built=0;if(root)this.use(root)}
  use(root){if(this.root==root)return;this.root=root;this.dirty=true;this.mo&&this.mo.disconnect();this.mo=new MutationObserver(l=>{if(l.some(m=>m.target.id!='flood'))this.dirty=true});this.mo.observe(root,{subtree:true,childList:true,characterData:true,attributes:true})}
  build(){this.dirty=false;this.built=performance.now();this.ops=[];this.hits=[];this.live=false;const r=this.root.getBoundingClientRect();if(!r.width)return;this.k=this.w/r.width;this.o=r;this.walk(this.root,[0,0,this.w,this.h])}
  R(r){return[(r.left-this.o.left)*this.k,(r.top-this.o.top)*this.k,r.width*this.k,r.height*this.k]}
  walk(el,clip){const s=getComputedStyle(el);if(s.display=='none'||s.visibility=='hidden')return;const[x,y,w,h]=this.R(el.getBoundingClientRect()),id=el.id,k=this.k;
    if(w<3&&h<3||y>clip[3]||y+h<clip[1])return;const op=fn=>this.ops.push({clip,fn});
    if(id=='flood'){op(g=>{const a=+el.style.opacity||0;if(a>.01){g.globalAlpha=a;g.drawImage(el,x,y,w,h);g.globalAlpha=1}});return}
    const bg=el.classList.contains('title')?'#2c4070':id=='bar'?'#22345c':s.backgroundColor;if(bg!='rgba(0, 0, 0, 0)'&&bg!='transparent')op(g=>fill(g,bg,x,y,w,h));
    for(const[n,a,b,c,d]of[['Top',x,y,w,0],['Bottom',x,y+h,w,1],['Left',x,y,0,h],['Right',x+w,y,1,h]]){const q=parseFloat(s['border'+n+'Width'])*k;if(q&&s['border'+n+'Style']!='none'){const col=s['border'+n+'Color'];op(g=>n=='Top'?fill(g,col,a,b,c,q):n=='Bottom'?fill(g,col,a,b-q,c,q):n=='Left'?fill(g,col,a,b,q,d):fill(g,col,a-q,b,q,d))}}
    if(el.matches('a,button,input')&&!el.disabled){const T=Math.max(y,clip[1]),B=Math.min(y+h,clip[3]);if(B>T)this.hits.push({el,x,y:T,w,h:B-T})}
    if(el.tagName=='CANVAS'){const ld=el.closest('.load');if(ld&&!el._t0){el._t0=performance.now();el._d=id=='x'?0:ld.id=='cor'?5600:ld.classList.contains('slow')?5000:1700}
      if(ld)this.live=true;op(g=>{const f=ld?clamp(Math.floor((performance.now()-el._t0)/el._d*18)/18,.001):1;g.imageSmoothingEnabled=!el.classList.contains('av')&&id!='logo';g.drawImage(el,0,0,el.width,el.height*f,x,y,w,h*f)});return}
    if(el.tagName=='INPUT'){op(g=>{if(el.type=='checkbox'){fill(g,'#d6d3c4',x,y,w,h);fill(g,'#0b0d14',x+3,y+3,w-6,h-6);if(el.checked)fill(g,'#c9a45c',x+8,y+8,w-16,h-16)}else{fill(g,'#565c6b',x,y+h/2-3,w,6);const f=(el.value-el.min)/(el.max-el.min);fill(g,'#c9a45c',x+f*(w-16),y+h/2-14,16,28)}});return}
    if(/auto|scroll|hidden|clip/.test(s.overflowY))clip=[Math.max(clip[0],x),Math.max(clip[1],y),Math.min(clip[2],x+w),Math.min(clip[3],y+h)];
    for(const n of el.childNodes)if(n.nodeType==1)this.walk(n,clip);else if(n.nodeType==3&&n.data.trim()){
      const f=`${s.fontStyle} ${s.fontWeight} ${parseFloat(s.fontSize)*k}px ${s.fontFamily}`,col=s.color,ul=s.textDecorationLine.includes('underline'),words=[],re=/\S+/g,q=document.createRange();let m;
      while(m=re.exec(n.data)){q.setStart(n,m.index);q.setEnd(n,m.index+m[0].length);const r=this.R(q.getBoundingClientRect());if(r[1]<clip[3]&&r[1]+r[3]>clip[1])words.push([m[0],...r])}
      if(words.length)this.ops.push({clip,fn:g=>{g.font=f;g.fillStyle=col;g.textBaseline='middle';g.textAlign='left';for(const[t,X,Y,W,H]of words){g.fillText(t,X,Y+H*.53,W+2);if(ul)g.fillRect(X,Y+H*.87,W,Math.max(1,k))}g.textBaseline='alphabetic'}})}}
  paint(bg,hover){if(this.dirty&&performance.now()-this.built>180)this.build();const g=this.g;fill(g,bg,0,0,this.w,this.h);
    for(const o of this.ops){g.save();g.beginPath();g.rect(o.clip[0],o.clip[1],o.clip[2]-o.clip[0],o.clip[3]-o.clip[1]);g.clip();o.fn(g);g.restore()}
    if(hover){g.strokeStyle='#d98a2b';g.lineWidth=3;g.strokeRect(hover.x-2,hover.y-2,hover.w+4,hover.h+4)}}
  at(u,v){const x=u*this.w,y=v*this.h;for(let i=this.hits.length-1;i>=0;i--){const h=this.hits[i],p=4;if(x>=h.x-p&&x<=h.x+h.w+p&&y>=h.y-p&&y<=h.y+h.h+p)return h}return null}
  click(u,v){this.build();const h=this.at(u,v);if(!h)return false;const e=h.el;if(e.type=='range'){e.value=+e.min+(e.max-e.min)*clamp((u*this.w-h.x)/h.w);e.dispatchEvent(new Event('input',{bubbles:true}))}else e.click();this.dirty=true;this.built=0;return true}
}

const VR={on:false,yaw:0,s:LOCO.make(),headL:[0,0,0],headYaw:0,hand:[null,null],press:[null,null],snapped:false,btn:{},capYaw:0,capKey:'',vig:0,t:[],last:0,lastMode:'',lookAway:0,
  chairZ:-.36,seat:[-.3,1.125,-.98],
  async enter(){A.init();try{await gl.makeXRCompatible();const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']});VR.session=s;VR.layer=new XRWebGLLayer(s,gl,{antialias:false});
      s.updateRenderState({baseLayer:VR.layer,depthNear:.04,depthFar:20});VR.ref=await s.requestReferenceSpace('local');VR.start(s)}
    catch(e){$('#vrnote').hidden=false;$('#vrnote').textContent='The headset did not start: '+(e&&e.message||e)}},
  start(s){unlock();VR.on=true;VR.placed=false;VR.lastMode='';VR.s=LOCO.make();VR.last=0;game.classList.add('vr');$('#bVR').textContent=$('#bVR2').textContent='Leave VR';keysHelp();
    if(!VR.scr){VR.scr=new Painter($('#pc'),960,720);VR.pan=new Painter($('#title'),1000,800);VR.cap=cv(1024,240);VR.meshes()}VR.scr.dirty=VR.pan.dirty=true;
    s.addEventListener('end',()=>{VR.on=false;VR.session=null;R.chairZ=0;game.classList.remove('vr');$('#bVR').textContent=$('#bVR2').textContent='Enter VR';keysHelp();Object.assign(C,{x:SEAT[0],y:SEAT[1],z:SEAT[2],pitch:0});if(mode=='walk'||mode=='pc')setMode('seat');if(mode!='title')pause(true);size();drawMon();syncPC()});
    s.addEventListener('visibilitychange',()=>{if(s.visibilityState!='visible')pause(true)});
    s.addEventListener('selectstart',e=>VR.down(VR.side(e.inputSource)));s.addEventListener('selectend',e=>VR.up(VR.side(e.inputSource)));s.requestAnimationFrame(VR.frame)},
  leave(){VR.session&&VR.session.end()},
  side:i=>i.handedness=='left'?0:1,
  meshes(){const q=(t)=>{const m=new Mesh();m.quad(t,[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],undefined,9);return m.up()};G.ui=q('vrui');G.capq=q('vrcap');
    E.texture('vrui',VR.pan.c,true);E.texture('vrcap',VR.cap,true);
    const b=new Mesh();b.box('white',-.5,-.5,-1,1,1,1,{solid:false,cell:9});G.beam=b.up();const d=new Mesh();d.ball('white',0,0,0,1,1,1,6,4);G.ball=d.up();
    G.hands=[-1,1].map(s=>{const m=new Mesh();m.ball('skin',0,0,-.01,.042,.022,.05,7,5);for(let i=0;i<4;i++){const x=(i-1.5)*.02;m.tube('skin',[[x,.004,-.045,.0105],[x*1.15,0,-.08-.006*(i==1||i==2),.0095],[x*1.2,-.016,-.108-.008*(i==1||i==2),.006]],5)}
      m.tube('skin',[[-s*.034,0,-.005,.012],[-s*.056,-.004,-.035,.011],[-s*.056,-.012,-.06,.007]],5);m.tube('hood',[[0,0,.035,.034],[0,0,.07,.042],[0,-.005,.24,.05]],7);return m.bake().up()});
    const v=G.bust=new Mesh();v.tube('hood',[[0,-.66,0,.13],[0,-.46,0,.16],[0,-.25,-.01,.17],[0,-.14,0,.07]],8,{flat:.75});v.ball('hair',0,.0,-.01,.1,.135,.115,8,7);v.ball('skin',0,-.025,.035,.082,.11,.085,8,6,[.72,.7,.7]);v.ball('hair',0,.055,.045,.085,.06,.075,8,5);for(const s of[-1,1])v.box('black',s*.034-.011,-.015,.1,.022,.011,.014,{solid:false});v.box('jean',-.018,-.077,.1,.036,.006,.012,{solid:false,tint:[.9,.5,.4]});v.bake(V.model(-.3,1.1,-.9,Math.PI)).up()},
  boxes(){return E.blockers.map((b,i)=>i>=G.cb[0]&&i<G.cb[1]?[b[0],b[1],b[2]+VR.chairZ,b[3],b[4],b[5]+VR.chairZ]:b).concat([[-.7,.07,1.485,.4,2.05,1.55]])},
  rig(){return V.model(...VR.s.P,-VR.yaw)},
  turn(p){const c=Math.cos(-VR.yaw),s=Math.sin(-VR.yaw);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]},
  /* put the player's head at a spot, facing yaw */
  place(x,y,z,yaw){VR.yaw=yaw-VR.headYaw;const h=VR.turn(VR.headL);const s=VR.s=LOCO.make();s.P=[x-h[0],y-h[1],z-h[2]];fade=0;VR.capYaw=yaw},
  toSeat(){VR.place(...VR.seat,0)},
  frozen:()=>paused||mode=='title'||mode=='script'||endingRun,
  head(){const h=VR.turn(VR.headL);return[0,1,2].map(i=>VR.s.P[i]+h[i])},
  me(){return{vr:1,x:C.x,y:C.y,z:C.z,ry:Math.PI-C.yaw}},
  buzz(i,a,ms){const s=VR.src&&VR.src[i],h=s&&s.gamepad&&s.gamepad.hapticActuators&&s.gamepad.hapticActuators[0];try{h&&h.pulse&&h.pulse(a,ms)}catch{}},

  /* pointing */
  panelOpen(){return paused||mode=='title'},
  aimAt(i){const h=VR.hand[i];if(!h||!h.ray)return null;const o=h.ray.o,d=h.ray.d;
    if(VR.panelOpen()){const p=VR.panel;if(!p)return null;const n=[Math.sin(p.ry),0,Math.cos(p.ry)],den=V.dot(n,d);if(den>-1e-4)return null;const t=V.dot(n,V.sub(p.p,o))/den;if(t<0)return null;const q=V.sub(o.map((v,k)=>v+d[k]*t),p.p),u=(q[0]*Math.cos(p.ry)-q[2]*Math.sin(p.ry))/1.25+.5,v=.5-q[1]/1;return u>=0&&u<=1&&v>=0&&v<=1?{t,ui:VR.pan,u,v}:null}
    if(mode=='script'||endingRun)return null;
    if(d[2]<-1e-4){const t=(-1.598-o[2])/d[2],x=o[0]+d[0]*t,y=o[1]+d[1]*t;if(t>0&&t<1.6&&x>-.48&&x<-.12&&y>.855&&y<1.125)return{t,ui:VR.scr,u:(x+.48)/.36,v:(1.125-y)/.27}}
    const r=ray(d,9,o,1.7);return r?{t:r.t,obj:r.o}:null},
  down(i){const a=VR.aimAt(i);VR.press[i]=a&&a.ui?{ui:a.ui,v:a.v,m:0}:null;if(a){VR.buzz(i,.25,20);if(a.obj)a.obj.f()}},
  up(i){const p=VR.press[i];VR.press[i]=null;if(!p||p.m>.03)return;const a=VR.aimAt(i);if(a&&a.ui==p.ui&&(a.ui!=VR.scr||R.monOn))a.ui.click(a.u,a.v)},
  scroll(ui,dy){const e=ui==VR.scr?$('#body'):ui.root;const b=e.scrollTop;e.scrollTop+=dy;if(e.scrollTop!=b){ui.dirty=true}},

  frame(t,f){const s=f.session;s.requestAnimationFrame(VR.frame);const pose=f.getViewerPose(VR.ref);if(!pose)return;let dt=Math.min(.05,(t-VR.last)/1000||0);VR.last=t;
    const m=pose.transform.matrix;VR.headL=[m[12],m[13],m[14]];VR.headYaw=Math.abs(m[9])>.95?VR.headYaw:Math.atan2(-m[8],m[10]);R.chairZ=VR.chairZ;
    if(mode!=VR.lastMode||!VR.placed){if(mode=='title')VR.place(1,1.3,1.25,-.62);else if(!VR.placed)VR.toSeat();VR.lastMode=mode;VR.placed=true;VR.panel=null}
    // controllers or tracked hands
    VR.src=[null,null];const loc=[null,null];for(const q of s.inputSources){if(q.targetRayMode!='tracked-pointer')continue;const i=VR.side(q),g=q.gripSpace&&f.getPose(q.gripSpace,VR.ref),r=f.getPose(q.targetRaySpace,VR.ref);VR.src[i]=q;loc[i]={g:g&&g.transform.matrix,r:r&&r.transform.matrix};if(q.gamepad)VR.pad(q.gamepad,i,dt)}
    const H=VR.turn(VR.headL),off=loc.map(l=>{if(!l||!l.g)return null;let p=VR.turn([l.g[12],l.g[13],l.g[14]]);const d=V.sub(p,H),n=Math.hypot(...d);if(n>1.05)p=H.map((v,k)=>v+d[k]/n*1.05);return p});
    const S0=VR.s;if(!VR.frozen()&&dt>0){const bx=VR.boxes(),n=Math.max(1,Math.ceil(dt/.016)),pre=VR.offs||off;for(let k=1;k<=n;k++){const u=k/n,mix=(a,b)=>b&&(a?b.map((v,j)=>lerp(a[j],v,u)):b);LOCO.step(S0,dt/n,mix(VR.preH,H)||H,[mix(pre[0],off[0]),mix(pre[1],off[1])],bx);
        for(const e of S0.events){A.play('step',{pos:e.p,g:clamp(e.speed*.09,.04,.4),rate:1.5});VR.buzz(e.i,clamp(e.speed*.2,.1,.8),35)}}}
    else{S0.v=[0,0,0];S0.f=[null,null]}VR.offs=off;VR.preH=H;
    const M=VR.rig();VR.hand=loc.map((l,i)=>{if(!l||!l.g)return null;const g=V.mul(M,l.g),fp=S0.f[i];if(fp){g[12]=fp[0];g[13]=fp[1];g[14]=fp[2]}let ry=null;if(l.r){const r=V.mul(M,l.r);ry={o:[r[12],r[13],r[14]],d:V.norm([-r[8],-r[9],-r[10]])}}return{m:g,ray:ry}});
    const h=V.mul(M,m);C.x=h[12];C.y=h[13];C.z=h[14];C.yaw=Math.atan2(-h[8],h[10]);C.pitch=Math.asin(clamp(-h[9],-1,1));
    // shut the door by slapping it
    if(R.doorT>0&&R.door>.04&&!VR.frozen()){const a=R.door*1.45,dx=-Math.cos(a)*.8,dz=-Math.sin(a)*.8;for(const q of S0.f)if(q){const u=clamp(((q[0]-1.85)*dx+(q[2]-2.1)*dz)/.64);if(q[1]<2&&Math.hypot(q[0]-1.85-dx*u,q[2]-2.1-dz*u)<.11){doorUse();break}}}
    if(!VR.frozen()){const d=Math.hypot(C.x+.3,C.y-1,C.z+1.6),fc=facing([-.3,.99,-1.6]),pc=d<1.05&&C.z>-1.6&&fc>(mode=='pc'?.72:.84);if(pc&&mode!='pc'){setMode('pc');if(S.desk&&now-VR.lookAway>.6)newWall();syncPC()}else if(!pc&&mode!='walk'){if(mode=='pc')VR.lookAway=now;setMode('walk')}lean=mode=='pc'?1:0}
    VR.lastMode=mode;frame++;if(!paused)update(dt);else fade+=(.3-fade)*Math.min(1,dt*6);
    VR.press.forEach((p,i)=>{if(!p)return;const a=VR.aimAt(i);if(a&&a.ui==p.ui){const d=a.v-p.v;p.m+=Math.abs(d);p.v=a.v;if(p.m>.03)VR.scroll(p.ui,-d*p.ui.h/(p.ui.k||1))}});
    VR.aims=[0,1].map(VR.aimAt);VR.textures();VR.render(pose,M,dt)},
  pad(g,i,dt){const x=g.axes[2]??g.axes[0]??0,y=g.axes[3]??g.axes[1]??0,B=(n,k)=>{const d=!!(g.buttons[n]&&g.buttons[n].pressed),o=VR.btn[k+i];VR.btn[k+i]=d;return d&&!o};
    if(i==1){if(Math.abs(x)>.7&&!VR.snapped&&!VR.frozen()){VR.snapped=true;const h=VR.head();VR.yaw+=Math.sign(x)*Math.PI/6;const n=VR.turn(VR.headL);VR.s.P=[0,1,2].map(k=>h[k]-n[k]);VR.s.f=[null,null];VR.offs=null;VR.preH=null;VR.capYaw+=Math.sign(x)*Math.PI/6}if(Math.abs(x)<.4)VR.snapped=false}
    const a=VR.aims&&VR.aims[i];if(Math.abs(y)>.25&&a&&a.ui)VR.scroll(a.ui,y*dt*520);
    if(B(4,'a')&&!VR.frozen())VR.toSeat();if(B(5,'b')&&mode!='title'){if(!$('#settings').hidden)closeSettings();else pause(!paused)}},

  textures(){const hov=u=>{for(const a of VR.aims)if(a&&a.ui==u)return u.at(a.u,a.v);return null},pn=VR.panelOpen();
    if(pn){const r=[...document.querySelectorAll('.scr')].find(e=>!e.hidden)||$('#title');VR.pan.use(r);const h=hov(VR.pan),k=h&&h.el;if(VR.pan.dirty||k!=VR.ph||frame%30==0){VR.ph=k;VR.pan.paint('#07080d',h);E.texture('vrui',VR.pan.c,true)}
      if(!VR.panel){const f=V.fwd(C.yaw,0);VR.panel={p:[C.x+f[0]*1.35,C.y-.05,C.z+f[2]*1.35],ry:-C.yaw}}}else VR.panel=null;
    const h=hov(VR.scr),k=h&&h.el,live=VR.scr.live||S.timer||R.monPage.face||+$('#flood').style.opacity;if(k!=VR.sh||VR.scr.dirty&&frame%6==0||live&&frame%8==0||frame%45==0){VR.sh=k;const P=VR.scr,g=P.g;
      if(!R.monOn){if(frame%45==0&&mode=='pc')reflect();fill(g,'#050607',0,0,P.w,P.h);g.globalAlpha=.55;g.drawImage($('#off'),0,0,P.w,P.h);g.globalAlpha=1}
      else if(R.monPage.c&&!(+$('#flood').style.opacity))g.drawImage(R.monPage.c,0,0,P.w,P.h);else{P.paint('#a8a598',h);if(R.monPage.face){g.globalAlpha=R.monPage.face*.9;fill(g,'#000',0,0,P.w,P.h);g.drawImage(FACEBG,CFG.calm?0:rand(-20,20),-160,P.w,P.h*1.6);g.globalAlpha=1}}
      E.texture('mon',P.c,true)}
    // subtitles float low in view
    const ls=[$('#chap').classList.contains('on')?['#d6d3c4',$('#chap').textContent]:0,VR.aims.map(a=>a&&a.obj).filter(Boolean).map(o=>['#e8d9a8',o.n])[0]||0,['#efeddf',$('#say').textContent],['#93a3b8',$('#cap').textContent]].filter(l=>l&&l[1]),key=pn?'':ls.map(l=>l[1]).join('|');
    if(key!=VR.capKey){VR.capKey=key;const g=VR.cap.g;g.clearRect(0,0,1024,240);g.textAlign='center';g.textBaseline='middle';let y=30;for(const[c,t]of ls){g.font='44px VT323,monospace';const L=[''];for(const w of t.split(' ')){if(g.measureText(L[L.length-1]+' '+w).width>960)L.push('');L[L.length-1]+=(L[L.length-1]?' ':'')+w}for(const l of L){const w=g.measureText(l).width;fill(g,'#07080d',512-w/2-14,y-23,w+28,46);g.fillStyle=c;g.fillText(l,512,y+2);y+=47}}g.textBaseline='alphabetic';E.texture('vrcap',VR.cap,true)}
    if(frame%10==0)VR.hand.forEach((q,i)=>{if(!q)return;const pr=VR.probe||(VR.probe=(()=>{const m=new Mesh();m.g.x={v:[0,0,0,0,0,1,1,1],n:[0,1,0],i:[]};return m})());pr.bake(V.model(q.m[12],q.m[13]+.03,q.m[14],0));const l=pr.g.x.l;for(const t in G.hands[i].g){const a=G.hands[i].g[t];for(let n=0;n<a.l.length;n+=6){const w=.75+.35*a.n[n/2+1];for(let j=0;j<6;j++)a.l[n+j]=l[j]*w}gl.bindBuffer(gl.ARRAY_BUFFER,a.lb);gl.bufferSubData(gl.ARRAY_BUFFER,0,a.l)}})},

  render(pose,M,dt){const L=VR.layer,iv=V.rigidInv(M),spd=VR.frozen()?0:Math.hypot(...VR.s.v);VR.vig+=((CFG.edge?clamp((spd-.7)/2.6):0)-VR.vig)*Math.min(1,dt*7);const dy=Math.atan2(Math.sin(C.yaw-VR.capYaw),Math.cos(C.yaw-VR.capYaw));if(Math.abs(dy)>.3)VR.capYaw+=dy*Math.min(1,dt*3);
    const title=mode=='title',me=title?{sit:true,x:-.3,z:-.7+VR.chairZ,ry:Math.PI}:null,hands=VR.hand.map((h,i)=>h&&{m:h.m,g:G.hands[i]}).filter(Boolean),mv=facing(PL.mirror)>-.25;
    pose.views.forEach((v,n)=>{const vp=L.getViewport(v);if(!vp||!vp.width)return;const h=Math.min(720,vp.height/2.3|0),w=h*vp.width/vp.height|0,k='vr'+n;if(!TARGETS[k]||TARGETS[k].w!=w||TARGETS[k].h!=h){E.free(TARGETS[k]);E.free(TARGETS[k+'m']);TARGETS[k]=E.target(w,h);TARGETS[k+'m']=E.target(w,h)}
      const vm=V.mul(v.transform.inverse.matrix,iv),pm=v.projectionMatrix,o={vm,pm,fig:R.fig,hands};if(mv)pass(TARGETS[k+'m'],null,0,0,{...o,reflect:true,me:title?me:R.mirrorMe?VR.me():null,hands:R.mirrorMe?hands:null,fig2:R.mirrorFig});
      pass(TARGETS[k],null,0,0,{...o,me,mirrorTex:mv?TARGETS[k+'m'].t:null});
      gl.bindFramebuffer(gl.FRAMEBUFFER,L.framebuffer);if(!n){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}gl.viewport(vp.x,vp.y,vp.width,vp.height);
      blit(TARGETS[k],vp.width,vp.height,{vr:1,cx:.5-pm[8]*.5,cy:.5-pm[9]*.5,vig:VR.vig});
      // sharp layer: the monitor when you are at it, menus, pointer, subtitles
      const P=SCENE;gl.useProgram(P.p);gl.uniform1i(P.u.uT,0);gl.uniformMatrix4fv(P.u.uV,false,vm);gl.uniformMatrix4fv(P.u.uPr,false,pm);gl.uniform2f(P.u.uRes,vp.width,vp.height);gl.uniform1f(P.u.uSnap,8);gl.uniform1f(P.u.uAff,0);gl.uniform1f(P.u.uClip,-99);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
      const near=!VR.panelOpen()&&Math.hypot(C.x+.3,C.y-1,C.z+1.6)<1.3&&C.z>-1.45,fd=clamp(fade),pan=VR.panel;if(near)G.mon.draw(P,V.I,{unlit:1,tint:[1,1,1].map(x=>x*fd*(R.monOn?flick.mon:.6))});
      if(pan){const q=V.model(...pan.p,pan.ry);q[0]*=1.25;q[2]*=1.25;G.ui.draw(P,q,{unlit:1})}
      const lt=lightCols().map(x=>x*fd*1.7);gl.uniform3fv(P.u.uL,lt);gl.uniform3fv(P.u.uAmb,pan?[.55,.55,.6]:[.2*fd,.21*fd,.27*fd]);if(near||pan)for(const q of hands)q.g.draw(P,q.m);
      VR.aims.forEach((a,i)=>{const q=VR.hand[i];if(!a||!q||!q.ray)return;const d=q.ray.d,ry=Math.atan2(-d[0],-d[2]),z=[-d[0],-d[1],-d[2]],x=[Math.cos(ry),0,-Math.sin(ry)],y=V.cross(z,x),w=.0022,o=q.ray.o,t=Math.max(.02,a.t-.004);
        G.beam.draw(P,new Float32Array([x[0]*w,x[1]*w,x[2]*w,0,y[0]*w,y[1]*w,y[2]*w,0,z[0]*t,z[1]*t,z[2]*t,0,...o,1]),{unlit:1,tint:[.75,.62,.36]});const b=V.model(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t,0),r=.004+a.t*.003;for(const j of[0,5,10])b[j]*=r;G.ball.draw(P,b,{unlit:1,tint:[1,.85,.5]})});
      if(VR.capKey){gl.disable(gl.DEPTH_TEST);const f=V.fwd(VR.capYaw,0),at=mode=='pc',q=at?V.model(-.3,1.3,-1.56,0):V.model(C.x+f[0]*1.15,C.y-(mode=='script'?.72:.42),C.z+f[2]*1.15,-VR.capYaw),w=at?.62:.96;for(const j of[0,2])q[j]*=w;q[5]*=w*.234;G.capq.draw(P,q,{unlit:1})}
      gl.bindVertexArray(null)})}
};
if(navigator.xr&&navigator.xr.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(y=>{$('#bVR').hidden=$('#bVR2').hidden=!y;if(y){$('#vrnote').hidden=false}}).catch(()=>{if(/OculusBrowser|Quest|Pico/i.test(navigator.userAgent)){$('#vrnote').hidden=false;$('#vrnote').textContent='This site does not allow VR. Open the game from your own web address to play it in the headset.'}});
$('#bVR').onclick=$('#bVR2').onclick=()=>VR.on?VR.leave():VR.enter();
