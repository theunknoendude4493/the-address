'use strict';
/* GAME: input, camera, events, chapters and endings. */
const game=$('#game'),SEAT=[-.3,1.17,-.78];
const C={x:SEAT[0],y:SEAT[1],z:SEAT[2],yaw:0,pitch:-.06},K={},stick={x:0,y:0};
let mode='title',ch=0,now=0,timers=[],polls=[],unseenQ=[],lean=0,glitch=0,noise=0,fade=1,fadeT=1,goalText='',busy=false,locked=false,noLock=false,touch=false,script=null,clues=new Set(),exposure=0,PAD={d:.3},endingRun=false;

/* ---------- time (stops when paused) ---------- */
const after=(s,fn)=>timers.push({t:now+s,fn});
const wait=s=>new Promise(r=>after(s,r));
const until=(fn,max=1e9)=>new Promise(r=>polls.push({fn,end:now+max,r}));
const whenUnseen=(p,fn)=>unseenQ.push({p,fn});
const dirTo=p=>V.norm([p[0]-C.x,p[1]-C.y,p[2]-C.z]);
const facing=p=>V.dot(dirTo(p),V.fwd(C.yaw,C.pitch));
const unseen=p=>mode=='pc'&&lean>.9?p[2]>-1.2||Math.abs(p[0]+.3)>1.4:facing(p)<.45;
const looking=(p,a=.95)=>mode!='pc'&&facing(p)>a;

/* ---------- words ---------- */
let sayT=0,capT=0;
function say(t,s){$('#say').textContent=t;sayT=now+(s||2.6+t.length*.05)}
function cap(t){if(!CFG.caps)return;$('#cap').textContent='['+t+']';capT=now+3.2}
function goal(t){goalText=t}
function chapter(n,t){ch=n;store.set('ch',Math.max(n,1));const c=$('#chap');c.textContent=`Chapter ${n}: ${t}`;c.classList.add('on');after(5,()=>c.classList.remove('on'))}
const status=h=>$('#status').innerHTML=h;
function zap(v=1,s){glitch=Math.max(glitch,CFG.calm?v*.3:v);if(s)A.play(s)}

/* ---------- places and things ---------- */
const PL={door:[1.45,1,2.1],window:[2.2,1.45,.2],tv:[1.6,.78,-1.52],mirror:[-2.19,1.2,-.9],clock:[-.9,.52,1.8],ward:[-.15,1.1,1.5],bed:[-1.7,.5,1],cam:[-.3,1.24,-1.65],behind:[-.3,1.2,.6]};
const OBJ=[
 {n:'Computer',b:[-.56,.74,-2,-.04,1.21,-1.3],f:()=>{sit();leanIn()},seat:1,vr:false},
 {n:'Monitor power',b:[-.17,.785,-1.61,-.1,.835,-1.55],vr:true,f:()=>power()},
 {n:'Camera',b:[-.36,1.2,-1.72,-.24,1.3,-1.58],on:()=>R.cam,seat:1,f:()=>{S.camSeen=1;say(pick(['There is no cable on it.','I never bought a camera.','It is warm.']))}},
 {n:'Desk lamp',b:[-1.05,.74,-1.95,-.74,1.28,-1.6],seat:1,f:()=>{R.lamp=!R.lamp;A.play('switch',{pos:[-.9,1,-1.8]})}},
 {n:'Computer tower',b:[.62,0,-2.02,.9,.5,-1.5],seat:1,f:tower},
 {n:'Television',b:[1.25,.5,-2.05,2.15,1.05,-1.2],f:()=>{R.tv=!R.tv;R.tvFace=0;A.play(R.tv?'thunk':'off',{pos:PL.tv});if(!R.tv)S.tvOff=1}},
 {n:'Mirror',b:[-2.2,.44,-1.26,-2.12,1.96,-.54],f:()=>say(R.mirrorMe?'I look tired.':'The chair is there. The bed is there. I am not.')},
 {n:'Bed',b:[-2.2,0,.05,-1.15,.75,2.05],f:()=>{if(R.lump){say('Somebody is lying very still under there.');A.play('breath',{pos:PL.bed,g:.5});whenUnseen(PL.bed,()=>R.lump=false)}else say(ch>2?'I would not hear anything coming, asleep.':'Not yet. One more page.')}},
 {n:'Alarm clock',b:[-1.09,.4,1.7,-.72,.66,2],f:()=>{S.clockSeen=1;say(R.clock?`${R.clock}. That is not a time.`:'School in the morning.')}},
 {n:'Wardrobe',b:[-.72,0,1.48,.42,2.08,2.1],f:wardrobe},
 {n:'Door',b:[1,0,1.95,1.95,2.05,2.2],f:doorUse},
 {n:'Light switch',b:[.82,1.08,2,.98,1.32,2.1],f:()=>{A.play('switch',{pos:[.9,1.2,2.1]});if(S.bulb){say('The bulb is dead.')}else R.ceil=!R.ceil}},
 {n:'Window',b:[2.05,.9,-.4,2.25,2.05,.8],f:()=>say(ch>2?'My own reflection is not in the glass.':'Upstairs window. Garden, then nothing.')},
 {n:'Poster',b:[.55,1.25,-2.1,1.05,2,-2.05],f:()=>say(R.posters.p1?'There was a moon on this one.':'Low Tides, autumn 2002. I had a cold and went anyway.')},
 {n:'Poster',b:[-2.2,1.2,.85,-2.14,1.95,1.35],f:()=>say(R.posters.p2?'It used to say what kind of owl it was.':'Free with a magazine. Tawny owl.')},
 {n:'Poster',b:[-1.75,1.25,-2.1,-1.27,1.97,-2.05],f:()=>say(R.posters.p3?'I do not want to look at it properly.':'The planets, not to scale.')},
 {n:'Telephone cable',b:[.62,0,-1.4,1.08,.07,1.35],f:()=>{clue('cable');say('From the tower, across the carpet, under the wardrobe door. It never goes near the wall.',6)}},
 {n:'Telephone socket',b:[1.18,.2,-2.1,1.34,.42,-2],f:()=>{clue('socket');say('Nothing is plugged in. There is dust in the holes.')}}
];
function clue(c){if(!clues.has(c)){clues.add(c);if(clues.size==2)after(6,()=>say('Then what have I been connected to?'))}}
function tower(){A.play('click',{pos:[.76,.3,-1.6]});if(S.final&&!endingRun)return endOffline();if(ch<2)return say('Beige, loud, second-hand.');clue('tower');say(ch==5?'The modem light is off. The page says it is still closing.':'The modem light is off. I do not think it has ever been on.')}
function doorUse(){if(R.doorT>0){R.doorT=0;A.play('creak',{pos:PL.door,g:.4,rate:1.4});after(.45,()=>A.play('thunk',{pos:PL.door}));S.doorShut=1;return}
  A.play('knock',{pos:PL.door,g:.3});say(ch<3?'Everyone is asleep.':pick(['It is quieter with it shut.','Something on the other side turned the handle back.']))}
function wardrobe(){if(endingRun)return;if(ch>=4&&clues.size>=2)return endNever();A.play('creak',{pos:PL.ward,g:.25,rate:1.5});say(ch>=4&&clues.size?'Something hums in there. Where does that cable go?':R.ward>.03?'It will not close. Something is behind the coats.':'It sticks. It has always stuck.')}
function ray(d,max,from,reach){const o=from||[C.x,C.y,C.z];let best=null,bt=max;for(const x of OBJ){if(x.on&&!x.on()||x.vr===!VR.on)continue;const b=x.b;let a=0,z=9;for(let i=0;i<3;i++){const v=1/(d[i]||1e-9);let p=(b[i]-o[i])*v,q=(b[i+3]-o[i])*v;if(p>q)[p,q]=[q,p];a=Math.max(a,p);z=Math.min(z,q)}
    if(a<=z&&a<(reach||(mode=='seat'?1.5:1.9))&&a<bt){bt=a;best=x}}return from?best&&{o:best,t:bt}:best}
let aim=null;
function use(o=aim){if(paused||mode=='pc'||mode=='script'||mode=='title')return;if(o)o.f();else if(mode=='seat'&&facing([-.3,1,-1.6])>.6)leanIn()}

/* ---------- posture ---------- */
function setMode(m){mode=m;game.classList.toggle('pcmode',m=='pc');game.classList.toggle('script',m=='script');game.classList.toggle('menu',m=='title'||paused);$('#bSit').textContent=m=='walk'?'Sit':'Stand'}
function leanIn(){if(VR.on||mode!='seat')return;if(S.desk)newWall();setMode('pc');unlock();reflect();syncPC();A.play('chair',{pos:[-.3,.5,-.6],g:.25})}
function leanBack(relock=true){if(mode!='pc'||S.hold)return;setMode('seat');C.pitch=-.05;A.play('chair',{pos:[-.3,.5,-.6],g:.35});if(relock)lock()}
function stand(){if(VR.on)return;if(mode=='pc')leanBack();if(mode!='seat')return;setMode('walk');C.tx=.38;C.tz=-.35;C.walkIn=.45;R.chair=.06;A.play('chair',{pos:[-.3,.4,-.6],g:.5})}
function sit(){if(VR.on||mode!='walk')return;setMode('seat');R.chair=0;A.play('chair',{pos:[-.3,.4,-.6],g:.4})}
function power(){if(mode=='script'||mode=='title')return;R.monOn=!R.monOn;A.play(R.monOn?'thunk':'off',{pos:[-.3,1,-1.6]});if(!R.monOn)S.offAt=now;reflect();syncPC();drawMon()}
/* with the monitor off, its glass shows what is behind you */
function reflect(){if(!R.monOn){const c=snap([-.3,1.02,-1.4],Math.PI,.12,{me:R.mirrorMe?me():null,fig:R.reflFig||R.fig,flip:true,gain:1.7,fov:1.1,bright:true});$('#off').getContext('2d').drawImage(c,0,0)}}
const me=()=>VR.on&&mode!='title'?VR.me():mode=='walk'||mode=='script'&&script&&script.stand?{x:C.x,z:C.z,ry:Math.PI-C.yaw}:{sit:true,x:-.3,z:-.7,ry:Math.PI};
function syncPC(){$('#off').hidden=R.monOn;$('#desk').hidden=!S.desk;$('#bPower').textContent=R.monOn?'Monitor off':'Monitor on';$('#wled').classList.toggle('on',R.led);if(S.desk&&S.wall)$('#desk canvas').getContext('2d').drawImage(S.wall,0,0)}
const BEHIND=[-.05,1.62,1.36];
function photoRoom(o={}){return snap(BEHIND,-.03,-.2,{me:me(),bright:true,gain:1.75,fov:1.05,...o})}
function makeFig(x,z,o={}){const f=faceTo({x,z,pose:o.pose??(Math.random()*5|0),y:o.y||0},o.tx??C.x,o.tz??C.z);return figPlace(f)}
function newWall(){S.wallN=(S.wallN||0)+1;const n=S.wallN,p=n==2?[.98,-1.02]:n==3?[.6,-.5]:n>3?[.12,-.32]:null;const g=R.fig;S.wall=photoRoom({fig:p?makeFig(p[0],p[1],{tx:BEHIND[0],tz:BEHIND[2]}):null,me:{sit:true,x:-.3,z:-.7,ry:Math.PI}});if(g)figPlace(g);S.wallSeen=n;
  $('#dmsg').textContent=['Connection lost. Looking for you.','Connection lost. Found the room.','Nearly there.','Do not turn round. It spoils the picture.'][Math.min(3,n-1)];syncPC();drawMon()}

/* ---------- input ---------- */
function lock(){if(VR.on||touch||noLock||mode=='pc'||mode=='title'||mode=='script'||paused||locked)return;try{const p=glc.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch{noLock=true}}
function unlock(){if(document.pointerLockElement){S.selfUnlock=true;document.exitPointerLock()}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===glc;if(locked)S.everLocked=1;if(!locked&&!S.selfUnlock&&!paused&&(mode=='seat'||mode=='walk'))pause(true);S.selfUnlock=false});
document.addEventListener('pointerlockerror',()=>{if(!S.everLocked)noLock=true});
document.addEventListener('mousemove',e=>{if(locked&&!paused){C.yaw+=clamp(e.movementX,-120,120)*.0022*CFG.sens;C.pitch=clamp(C.pitch-e.movementY*.0022*CFG.sens,-1.3,1.2)}});
const ptr={};
glc.addEventListener('pointerdown',e=>{if(paused||mode=='title')return;if(e.pointerType!='mouse'&&!touch){touch=true;game.classList.add('touch');keysHelp()}
  if(e.pointerType=='mouse'&&locked){if(e.button==0)use();return}if(e.pointerType=='mouse'&&!noLock)lock();
  const r=$('#stick').getBoundingClientRect(),js=touch&&e.pointerType!='mouse'&&e.clientX<r.right+50&&e.clientY>r.top-50;ptr[e.pointerId]={x:e.clientX,y:e.clientY,m:0,t:performance.now(),js,r};try{glc.setPointerCapture(e.pointerId)}catch{}if(js)joy(e)});
function joy(e){const p=ptr[e.pointerId],r=p.r;let x=(e.clientX-r.left-60)/50,y=(e.clientY-r.top-60)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;$('#stick i').style.transform=`translate(${x*35}px,${y*35}px)`}
glc.addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(!p||locked)return;if(p.js)return joy(e);const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.m+=Math.abs(dx)+Math.abs(dy);if(mode=='seat'||mode=='walk'){const k=.0052*CFG.sens*(touch?1:.8);C.yaw-=dx*k*(touch?-1:-1);C.pitch=clamp(C.pitch-dy*k,-1.3,1.2)}});
const endPtr=e=>{const p=ptr[e.pointerId];if(!p)return;delete ptr[e.pointerId];if(p.js){stick.x=stick.y=0;$('#stick i').style.transform=''}else if(p.m<10&&performance.now()-p.t<350&&(touch||noLock)&&e.type=='pointerup'){
    const b=glc.getBoundingClientRect(),nx=(p.x/b.width*2-1),ny=1-p.y/b.height*2,t=Math.tan(FOV/2),f=V.fwd(C.yaw,C.pitch),r=[Math.cos(C.yaw),0,Math.sin(C.yaw)],u=V.cross(r,f),a=b.width/b.height;const o=ray(V.norm([0,1,2].map(i=>f[i]+r[i]*nx*t*a+u[i]*ny*t)),9);if(o)use(o)}};
for(const n of['pointerup','pointercancel'])glc.addEventListener(n,endPtr);
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();if(k=='escape'||k=='p'){if(!$('#settings').hidden)closeSettings();else if(mode!='title'&&$('#end').hidden){if(paused&&performance.now()-S.pausedAt<300)return;pause(!paused);e.preventDefault()}return}
  if(mode=='title'||paused||!$('#end').hidden)return;if(e.repeat&&!'wasd'.includes(k)&&!k.startsWith('arrow'))return;K[k]=true;
  if(mode=='pc'){if(k=='s'||k=='backspace')leanBack();else if(k=='m')power();else if(k=='f')full();return}
  if(k=='e'||k=='enter'){e.preventDefault();use()}else if(k=='m'){if(mode=='seat'||Math.hypot(C.x+.3,C.z+1.6)<1.9)power()}else if(k=='f')full();else if(mode=='seat'&&'wasd'.includes(k)&&!e.repeat)stand();
  if(k.startsWith('arrow')||k==' ')e.preventDefault()});
addEventListener('keyup',e=>{K[e.key.toLowerCase()]=false});addEventListener('blur',()=>{for(const k in K)K[k]=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!VR.on&&mode!='title'&&$('#end').hidden)pause(true)});
$('#pc').addEventListener('contextmenu',e=>{e.preventDefault();leanBack()});glc.addEventListener('contextmenu',e=>e.preventDefault());
$('#bPower').onclick=power;$('#bLean').onclick=()=>leanBack();$('#bUse').onclick=()=>use();$('#bSit').onclick=()=>mode=='walk'?sit():stand();$('#bPause').onclick=()=>pause(true);
$('#pc').addEventListener('click',e=>{const a=e.target.closest('[data-go],[data-act]');if(!a)return;e.preventDefault();if(!R.monOn||S.frozen||paused)return;if(a.dataset.go){const[p,x]=a.dataset.go.split(':');go(p,x);return}act(...a.dataset.act.split(':'))});
function full(){const d=document;try{if(d.fullscreenElement)d.exitFullscreen();else{const r=(game.requestFullscreen||game.webkitRequestFullscreen)?.call(game);if(r&&r.catch)r.catch(()=>{})}}catch{}}

/* ---------- what the website's buttons do ---------- */
function act(n,x){A.play('click',{g:.35});
  if(n=='home')return go('home');if(n=='back'){const h=S.hist.pop();if(h)go(h[0],h[1],true);return}
  if(n=='sign'){$('#sign').innerHTML='<p class="com"><b>wren</b> hello</p><p>'+(S.v?'You have already signed. Four times tonight.':'Thank you, wren. You were already on the list.')+'</p>';return}
  if(n=='reply'){const r=S.replies[+x];S.msgs.push({me:1,t:r.t});S.replies=[];render();busyType(r.a,r.next);return}
  if(n=='answer'){const last=S.answers==2;S.answers++;if(S.answers>=2)S.addr=1;if(last)S.addr=2;A.play('key');render();if(!last)zap(.25);return}
  if(n=='pick'){const p=S.puzzle.set[+x];if(p.room){p.gone=1;A.play('thunk',{g:.5});zap(.4);const k=S.puzzle.set.filter(q=>q.gone).length;say(['','My alarm clock. That was taken standing by the bed.','My bed.','The light switch. He was at the door.'][p.room]);if(k==3){S.puzzle.done=1;A.silence(4);after(2,()=>say('It went quiet.'))}render()}
    else{exposure++;zap(1,'err');say('No. That one was found. He liked that.');haunt(1)}return}
  if(n=='leave'){S.leaving=true;render();return}
  if(n=='stay'&&!endingRun)endResident()}
function busyType(t,next){status('sender is typing');let i=0;const tick=()=>{A.play('key',{pos:[-.15,1.2,1.4],g:.35});if(++i<9)after(.13+Math.random()*.2,tick);else{status('Done');message(t,next)}};after(1.4,tick);cap('typing, from the wrong side of the room')}

/* ---------- the Resident in the room ---------- */
const CORNERS=[[1.85,1.35],[1.45,2.45],[-1.75,-.3],[-1.65,-1.75],[.85,1.75],[1.85,-.55]];
let ghost=null;
function haunt(s=0){ghost={next:now+s,on:false}}
function hauntTick(dt){if(!ghost)return;if(!ghost.on){if(now>ghost.next&&mode!='script'){const o=CORNERS.filter(p=>unseen([p[0],1.4,p[1]])&&Math.hypot(p[0]-C.x,p[1]-C.z)>1);if(o.length){const p=pick(o);if(p[1]>2.2&&R.door<.1)return;R.fig=makeFig(p[0],p[1]);ghost.on=true;ghost.t=now;ghost.pose=now}}return}
  const f=R.fig;if(!f){ghost.on=false;ghost.next=now+15;return}if(now>ghost.pose){ghost.pose=now+rand(.12,1.8);const np=!VR.on||Math.random()<.25;if(np)f.pose=Math.random()*5|0;f.x+=rand(-.03,.03);faceTo(f,C.x,C.z);figPlace(f,np)}
  if(mode!='pc'&&facing([f.x,1.7,f.z])>.93){R.fig=null;ghost.on=false;ghost.next=now+rand(9,22)-ch*1.2;zap(.35);A.play('static',{pos:[f.x,1.5,f.z],g:.12});if(!S.saidGhost){S.saidGhost=1;say('Someone was standing there until I looked.')}}
  else if(now-ghost.t>26){R.fig=null;ghost.on=false;ghost.next=now+rand(8,18)}}

/* ---------- small, random unease ---------- */
let scareAt=30;const SC=[
 [1,()=>{A.play('knock',{pos:[-2.3,1,rand(-1,1)],g:.35});after(.4,()=>A.play('knock',{pos:[-2.3,1,.2],g:.3}));cap('knocking, inside the wall')}],
 [1,()=>{A.play('chair',{pos:PL.behind,g:.3});cap('something shifts behind you')}],
 [1,()=>{for(let i=0;i<5;i++)A.play('step',{pos:[2-i*.25,.1,3.4],g:.35-i*.03,at:i*.62});cap('footsteps on the landing')}],
 [1,()=>{let n=6;const f=()=>{flick.lamp=n%2?1:.35;if(n--)after(rand(.04,.16),f);else flick.lamp=1};if(!CFG.calm)f();else{flick.lamp=.6;after(1,()=>flick.lamp=1)}A.play('static',{pos:[-.9,1,-1.8],g:.06})}],
 [1,()=>{const p=pick(['p1','p2','p3']),q={p1:[.8,1.6,-2.1],p2:[-2.2,1.5,1.1],p3:[-1.5,1.6,-2.1]}[p];whenUnseen(q,()=>{R.posters[p]=!R.posters[p]})}],
 [1,()=>{if(S.page=='home'&&mode=='pc'){const o=$('#online');if(o)o.textContent=pick(['2, including you','1, not including you','2, both in the same chair'])}else status(pick(['Waiting for you to finish','1 item remaining: you','Done looking? He is not']))}],
 [2,()=>{A.play('voice'+(Math.random()*3|0),{pos:[rand(-2,2),1.5,2.4],g:.16});cap('a voice, going backwards')}],
 [2,()=>{A.silence(7);cap('silence')}],
 [2,()=>whenUnseen(PL.bed,()=>{R.lump=!R.lump;if(R.lump)A.play('scrape',{pos:PL.bed,g:.12})})],
 [2,()=>whenUnseen(PL.ward,()=>{R.wardT=pick([0,.08,.16]);A.play('creak',{pos:PL.ward,g:.14});cap('a hinge')})],
 [2,()=>{A.play('breath',{pos:[C.x+Math.sin(C.yaw+3)*.5,1.3,C.z-Math.cos(C.yaw+3)*.5],g:.35});cap('breathing, close')}],
 [3,()=>{if(!R.tv){R.tv=true;R.tvFace=.5;A.play('thunk',{pos:PL.tv,g:.4});cap('the television turns on')}}],
 [3,()=>{A.play('scrape',{pos:[0,2.6,.5],g:.3});cap('something is dragged across the loft')}],
 [3,()=>{if(R.mirrorFig)return;R.mirrorFig=makeFig(1.2,.6,{tx:-2.2,tz:-.9});after(25,()=>R.mirrorFig=null)}]
];
function scares(){if(now<scareAt||ch<1||ch>4||busy||mode=='script'||endingRun)return;scareAt=now+rand(17,38)-ch*2;pick(SC.filter(s=>s[0]<=ch))[1]()}

/* ---------- chapters ---------- */
async function ch1(){chapter(1,'Welcome');goal('Look through the pictures on FOUNDYOU.NET.');say('Eleven at night. A few more pictures, then bed.');A.play('modem',{pos:[.76,.3,-1.7],g:.22});cap('a modem connects');
  after(9,()=>{if(mode!='pc'&&!S.viewed.size)say(VR.on?'Point at the screen and pull the trigger to click. Lean in to read.':touch?'Tap the computer to use it.':'Click the computer, or press E, to use it.')});
  await until(()=>S.viewed.has('porch')||S.viewed.size>=3);if(S.viewed.has('porch'))after(3,()=>say('There is somebody standing by the trees.'));
  await until(()=>S.viewed.size>=4);await wait(5);S.room=photoRoom({me:null,lights:null});S.room=age(S.room,'family',5);
  status('A picture was added tonight: <a href="#" data-go="room">untitled_room.jpg</a>');A.play('ding',{pos:[-.3,1,-1.6]});if(S.page=='home')render();goal('Open the picture that was added tonight, untitled_room.jpg.');
  await until(()=>S.page=='room');await wait(5.5);say('That is almost my room.');await wait(4);S.avatar=0;const p=popup('You have seen this room before.');after(1.2,()=>{A.play('chair',{pos:PL.behind,g:.7});cap('a small sound behind your chair')});await p;status('Done');
  whenUnseen(PL.ward,()=>R.wardT=.1);goal('Something moved behind you. Lean back and look.');say('That came from behind my chair.');await until(()=>mode!='pc'&&facing([-.3,1.2,1.5])>.75,45);
  if(mode!='pc'){A.silence(5);say('Nothing. The wardrobe was shut, though.')}await wait(7);ch2()}

const CHAT=[{t:'Who is this?',a:'You left the photograph blank, so I used mine. It is still loading.',next:[{t:'Where are you?',a:'How far is your chair from the wardrobe?'},{t:'I am logging off.',a:'You have to be on something to get off it.'}]},{t:'I never signed up.',a:'You sat down.',next:[{t:'Leave me alone.',a:'You have never been alone. That is what the pictures are for.'}]}];
async function ch2(){chapter(2,'The Address');S.addrOn=true;S.avatar=1;message('Thank you for looking. We have a listing for you.',CHAT);status('<a href="#" data-go="msgs">You have 1 private message</a>');goal('Read your message, then open "Your address" on the site.');say('A message. I never made an account.');
  after(35,()=>{if(S.page!='addr'&&ch==2)status('<a href="#" data-go="addr">Your address is incomplete</a>')});
  await until(()=>S.page=='addr');await wait(1.5);say('That is my street.');A.play('voice1',{pos:[1.5,1.4,2.6],g:.12});goal('The listing wants three answers.');
  await until(()=>S.answers>=3);if(S.page!='addr')go('addr');status('Loading picture, 1 of 1');goal('Watch the picture load.');await wait(1);
  const c=corrupted();const h=$('#cor');if(h){const k=cv(320,240);k.getContext('2d').drawImage(c,0,0);h.append(k);h.scrollIntoView({block:'end'})}S.frozen=true;if(!R.monOn)power();clearInterval(S.timer);A.level('drone',.35,5);await wait(5.5);
  S.hold=mode=='pc';A.silence(4);const fl=$('#flood'),fg=fl.getContext('2d');fg.drawImage(corrupted(320,240,1.05),0,0);fl.style.opacity=1;R.monPage.c=corrupted(256,192,1.05);drawMon();zap(1,'hit');cap('the computer stops responding');S.avatar=2;
  for(const t of['We found the room.','We found the screen.','We are looking through it.','There should only be one of you.']){await wait(2.6);$('#freeze').textContent=t;A.play('key',{g:.7});A.play('voice0',{pos:[-.3,1,-1.7],g:.1});if(!CFG.calm){fg.drawImage(corrupted(320,240,1.05+Math.random()*.12),0,0)}R.monPage.c=corrupted(256,192,1.1);drawMon()}
  await wait(3);R.cam=true;R.led=true;syncPC();A.play('click',{pos:PL.cam,g:.8});cap('a click, above the screen');A.level('drone',0,2);S.hold=false;say('A light came on above the screen. I never installed a camera.',6);goal('Lean back and look at the top of the monitor.');
  await until(()=>S.camSeen||mode!='pc'&&facing(PL.cam)>.9&&lean<.2||VR.on&&facing(PL.cam)>.975,40);await wait(3.5);if(mode!='pc'&&!S.camSeen)say('That is not mine.');await wait(4);ch3()}

async function ch3(){chapter(3,'Something Is Wrong With the Room');S.v=1;S.frozen=false;S.avatar=2;S.desk=true;S.wallN=0;R.cam=R.led=true;R.monPage.c=null;$('#flood').style.opacity=0;$('#freeze').textContent='';$('#pop').hidden=true;newWall();S.wallN=0;render();A.play('off',{pos:[-.3,1,-1.6]});
  const D=S.found=new Set(),got=(k,t)=>{if(D.has(k))return;D.add(k);if(t)say(t);const n=5-D.size;goal(n>0?`Things in the room are changing. Find what is different (${D.size} of 5).`:'Go back to the computer.')};goal('Things in the room are changing. Find what is different (0 of 5).');
  S.doorShut=0;S.tvOff=0;S.clockSeen=0;S.wallSeen=0;after(1.5,()=>say('It dropped the connection.'));
  const watch=(k,p,a,t,ok=()=>true)=>{let h=0;until(()=>{h=looking(p,a)&&ok()?h+1/60:0;return h>.55||D.size>=5||ch!=3}).then(()=>{if(ch==3&&D.size<5)got(k,t)})};
  whenUnseen(PL.door,()=>{R.doorT=.17;A.play('creak',{pos:PL.door,g:.55});cap('the door, behind you');until(()=>S.doorShut).then(()=>ch==3&&got('door','I shut it. I know I shut it earlier.'))});
  until(()=>S.wallSeen>0&&mode=='pc').then(()=>got('wall','That is me. That is right now. Taken from behind my chair.'));
  await wait(12);R.clock='3:72';watch('clock',PL.clock,.965,'3:72. Clocks do not go that high.');until(()=>S.clockSeen).then(()=>got('clock'));A.play('click',{pos:PL.clock,g:.4});
  await wait(9);whenUnseen(PL.mirror,()=>{R.mirrorMe=false;watch('mirror',PL.mirror,.94,'The mirror has the whole room in it, except me.')});
  await wait(11);R.tv=true;R.tvFace=.35;A.play('thunk',{pos:PL.tv,g:.7});cap('the television turns itself on');until(()=>!R.tv).then(()=>ch==3&&got('tv','It is not even plugged in.'));
  await wait(9);whenUnseen(PL.window,()=>{R.fig=makeFig(3.05,.2,{y:-.32,tx:-.3,tz:-.8});R.fig.tint=[2.2,2.2,2.4];let h=0;A.play('knock',{pos:PL.window,g:.35});cap('a tap on the glass');until(()=>{h=looking([3,1.5,.2],.95)?h+1/60:0;return h>.12||!R.fig}).then(()=>{R.fig=null;zap(.4);got('window','There was someone outside. This is upstairs.')})});
  await until(()=>D.size>=5,170);busy=false;await wait(5);R.clock='88:88';R.fig=null;A.silence(5);await wait(4);A.play('ding',{pos:[-.3,1,-1.6],g:.8});cap('the computer');say('The computer has found it again.');goal('Go back to the computer.');ch4()}

function makePuzzle(){const V1=[[[-.95,.85,1.05],Math.PI,-.36,1,.6],[[-.75,1.35,.35],-2.45,-.55,2,.85],[[.85,1.4,1.2],Math.PI,-.22,3,.7]].map(([e,y,p,n,f])=>({room:n,c:age(snap(e,y,p,{fov:f,bright:true,gain:1.9,lights:lightCols()}),'family',n)}));
  const ids=['mill','stairwell','sitting','motel','child','field','porch','birthday'].sort(()=>Math.random()-.5).slice(0,6).map(i=>({c:photo(i,0)}));return{set:[...V1,...ids].sort(()=>Math.random()-.5),done:0}}
async function ch4(){chapter(4,'The Visitor');S.v=2;S.avatar=3;S.desk=false;S.addrOn=true;S.addr=3;S.answers=3;S.frozen=false;R.cam=R.led=true;R.mirrorMe=true;R.clock='88:88';R.monPage.c=null;$('#flood').style.opacity=0;$('#freeze').textContent='';
  const c=R.ceil;R.ceil=true;S.puzzle=makePuzzle();R.ceil=c;S.page='home';S.hist=[];syncPC();message('There. That is a good picture of me.',[{t:'What do you want?',a:'I want you to keep looking. It holds me still. I do not enjoy being held still.'},{t:'Are you in my house?',a:'You are in mine.'}]);status('The archive has been rearranged');goal('Read the page about the Resident, then sort the nine new pictures.');haunt(14);
  until(()=>S.page=='puzzle').then(()=>{after(8,()=>{A.play('step',{pos:[.4,.1,1],g:.5});after(.9,()=>A.play('step',{pos:[.2,.1,.6],g:.55}));cap('two steps, inside the room')})});
  after(40,()=>{if(ch==4){R.mirrorFig=makeFig(1,.4,{tx:-2.2,tz:-.9});until(()=>looking(PL.mirror,.93),60).then(()=>{zap(.5);after(.5,()=>{R.mirrorFig=null;say('In the mirror. Not in the room.')})})}});
  await until(()=>S.puzzle.done);goal('Choose "Leave the archive".');await until(()=>S.leaving);ch5()}

/* the last chapter: things happen, and each has one right answer */
const EVT={
 screen:{time:11,hint:'He is on the screen. Turn it off.',goal:'He is on the screen. Turn the monitor off.',start(){S.f0=now;A.play('static',{pos:[-.3,1,-1.6],g:.3});cap('a hiss from the monitor')},tick(){R.monPage.face=clamp((now-S.f0)/9)},ok:()=>!R.monOn,end(){R.monPage.face=0},async won(){R.reflFig=makeFig(.5,.8,{tx:-.3,tz:-1.6});reflect();await wait(3.2);R.reflFig=null;A.play('ding',{pos:[-.3,1,-1.6],g:.35});cap('the hiss stops');say('Quiet. It should be safe to turn it back on.')}},
 tv:{time:19,hint:'The television. He uses screens.',goal:'He is on the television. Turn it off.',start(){R.tv=true;R.tvFace=.2;A.play('thunk',{pos:PL.tv,g:.8});cap('the television turns on')},tick(){R.tvFace=Math.min(1,R.tvFace+.0009)},ok:()=>!R.tv,end(){R.tv=false}},
 door:{time:19,hint:'The door. Shut it.',goal:'The door is opening. Shut it.',start(){R.doorT=.75;A.play('creak',{pos:PL.door,g:.9});cap('the bedroom door opens');R.fig=makeFig(1.45,2.65)},tick(){if(R.fig&&Math.random()<.02){R.fig.pose=Math.random()*5|0;figPlace(R.fig)}},ok:()=>R.doorT==0,end(){R.doorT=0;R.fig=null}},
 dark:{time:13,hint:'I need a light on.',goal:'Get a light on: the desk lamp, or the switch by the door.',start(){R.lamp=R.ceil=false;A.play('switch',{pos:[-.9,1,-1.8],g:.9});cap('the lamp clicks off');R.fig=makeFig(.4,1.15)},tick(){if(now>(S.dk||0)){S.dk=now+2.4;if(R.fig){R.fig=makeFig(lerp(R.fig.x,C.x,.22),lerp(R.fig.z,C.z,.22));A.play('step',{pos:[R.fig.x,.1,R.fig.z],g:.6})}}},ok:()=>R.lamp||R.ceil,end(){R.lamp=true;R.fig=null}},
 glass:{time:9,quiet:1,hint:'It has gone silent. Do not look in the mirror.',goal:'Everything is silent. Do not look in the mirror.',start(){A.silence(11);cap('complete silence');S.lie=pick(['LOOK IN THE MIRROR','He is in the mirror. Check the mirror.','You left something in the mirror']);if(S.page=='leave')render();R.mirrorFig=makeFig(-.7,-.3,{tx:-2.2,tz:-.9});S.gl=0},tick(dt){S.gl=looking([-2.19,1.2,-.9],.9)?S.gl+dt:0},bad:()=>S.gl>.6,ok:()=>false,end(){R.mirrorFig=null;S.lie='';if(S.page=='leave')render()}}
};
async function runEvent(n){const e=EVT[n];if(!S.taught[n]){S.taught[n]=1;say(e.hint,5)}goal(e.goal);S.ev=n;e.start();const t0=now,stop=now+e.time;let last=now;
  await until(()=>{const dt=now-last;last=now;e.tick(dt);return e.ok()||e.bad&&e.bad()||now>stop});const good=e.quiet?!e.bad():e.ok();if(e.bad&&e.bad())exposure+=0;e.end();if(!good)await caught();else if(e.won)await e.won();S.ev=null;goal('Wait for the archive to finish closing. Keep him away from the screens, the door and the dark.')}
async function caught(){exposure++;A.silence(3);fade=0;fadeT=0;flick.lamp=flick.mon=.2;await wait(.7);A.play('hit',{g:.8});A.play('breath',{pos:[C.x+Math.sin(C.yaw+2.8)*.35,1.4,C.z-Math.cos(C.yaw+2.8)*.35],g:.8});cap('breathing, against your ear');
  if(!CFG.calm&&mode!='pc'){const f=V.fwd(C.yaw,0);R.fig=makeFig(clamp(C.x+f[0]*1,-1.9,1.9),clamp(C.z+f[2]*1,-1.8,1.8));fade=.75;zap(1);await wait(.22);R.fig=null;fade=0}await wait(.5);flick.lamp=flick.mon=1;fadeT=1;say(['','He is nearer than he was.','I can feel where he is standing.','Not again. Once more and I am in there with him.'][Math.min(3,exposure)]||'')}
async function ch5(){chapter(5,'Disconnect');S.v=2;S.avatar=3;S.desk=false;S.addrOn=true;S.addr=3;S.answers=3;S.taught={};S.progress=0;S.leaving=true;S.frozen=false;S.final=false;exposure=0;ghost=null;R.fig=null;R.mirrorFig=null;R.cam=R.led=true;R.clock='00:00';R.tv=false;R.doorT=0;R.posters={p1:1,p2:1,p3:1};R.monPage={t:'',c:null,face:0};S.puzzle=S.puzzle||makePuzzle();S.puzzle.done=1;S.page='leave';render();syncPC();
  goal('Wait for the archive to finish closing. Keep him away from the screens, the door and the dark.');say('Closing. I only have to keep him out until it is done.',5);A.level('breath',.12,8);status('Closing. Do not switch off.');
  const lies=['The door is open.','He has gone. You can stop.','Your chair is not empty.','There is one behind you.','We are the only light you have.'];let bag=[];await wait(8);
  while(S.progress<100){if(!bag.length)bag=['screen','door','tv','dark','glass'].sort(()=>Math.random()-.5);if(exposure==0&&!S.first){S.first=1;bag=['screen',...bag.filter(x=>x!='screen')]}await runEvent(bag.shift());if(exposure>=4)return endResident();if(Math.random()<.5){S.lie=pick(lies);if(S.page=='leave')render();A.play('err',{pos:[-.3,1,-1.6],g:.3})}await wait(rand(4,8));S.lie=''}
  S.final=true;S.page='leave';render();status('Closed');R.monOn=true;syncPC();drawMon();A.silence(6);await wait(1);A.play('ding',{pos:[-.3,1,-1.6]});say('It says the line is still open. The tower. I have to do it by hand.',6);goal('Switch the computer off at the tower, to the right of the desk.');
  await wait(25);if(!endingRun)say('Or follow the cable, and see where the line goes.',5)}

/* ---------- endings ---------- */
function wipe(){timers=[];polls=[];unseenQ=[];ghost=null;endingRun=true;S.hold=false;S.ev=null;R.monPage.face=0;R.mirrorFig=null;R.fig=null;unlock()}
function glide(x,y,z,yaw,pitch,k=1.2,st){C.yaw=Math.atan2(Math.sin(C.yaw),Math.cos(C.yaw));if(yaw-C.yaw>Math.PI)yaw-=2*Math.PI;if(C.yaw-yaw>Math.PI)yaw+=2*Math.PI;script={x,y,z,yaw,pitch,k,stand:st};setMode('script');if(VR.on)VR.place(x,Math.max(y,1.05),z,yaw)}
async function endOffline(){wipe();A.play('switch',{pos:[.76,.3,-1.6],g:1});A.play('off',{pos:[-.3,1,-1.6]});R.monOn=false;R.led=false;R.tv=false;R.doorT=0;R.wardT=0;R.clock='';R.posters={};R.lump=false;syncPC();drawMon();A.silence(999);A.level('breath',0,.1);glide(...SEAT,0,-.1,1);
  await wait(4);say('Off.');await wait(5);R.cam=false;R.clock='04:10';say('It is just my room.');await wait(6);const p=photoRoom({me:null});R.clock=null;await wait(3);A.play('thunk',{pos:[-.3,1,-1.6],g:.8});cap('the computer turns itself on');R.monOn=true;R.monPage.c=p;drawMon();await wait(3);glide(-.3,1,-1.2,0,-.01,.35);await wait(7);fadeT=0;await wait(2.5);
  finish(1,'OFFLINE','You closed the connection and the room went quiet. Then the computer came back by itself, with one picture on it. The chair in the picture is empty. You are still sitting in it.',p)}
async function endResident(){wipe();A.play('hit');zap(1);fade=0;fadeT=0;A.level('breath',0,.3);await wait(2.5);for(let i=0;i<3;i++)A.play('voice'+i,{g:.12,at:i*.7});const r=Object.assign({},R),f=makeFig(.5,.8,{tx:-.3,tz:-1.6});
  const p=age(snap([-.3,1.05,-1.42],Math.PI,.13,{me:{sit:true,x:-.3,z:-.7,ry:Math.PI},fig:f,bright:true,gain:1.45,fov:1.2}),'family',9);S.room=p;S.v=0;S.desk=false;S.page='room';R.monOn=true;R.monPage.c=null;$('#body').scrollTop=0;
  PAGES.room2=()=>PAGES.room().replace('untitled_room.jpg','new_resident.jpg').replace('Submitted tonight. No name, no note. The computer in the picture is on.','Submitted tonight. 14 Vesper Close, upstairs, back bedroom. Occupant looking at a computer.').replace('Somebody is up late.','They look settled.').replace('Does anybody recognise this room?','Listing complete.');S.page='room2';render();status('Done');$('#url').textContent='http://www.foundyou.net/new_resident.jpg';
  mode='seat';lean=.96;setMode('pc');if(VR.on)VR.toSeat();syncPC();S.frozen=true;S.hold=true;fadeT=1;A.sound();await wait(12);cap('a chair creaks');A.play('chair',{pos:[-.3,.5,-.6]});await wait(3);fadeT=0;await wait(2);finish(2,'NEW RESIDENT','The archive has a new picture tonight. It shows somebody sitting at a computer, taken from inside the screen. The comments are kind. Nobody recognises you yet.',p)}
async function endNever(){wipe();if(mode=='seat')setMode('walk');const by=[C.x,C.y,C.z];glide(-.15,1.32,.62,Math.PI,-.24,1.1,true);A.silence(999);R.tv=false;R.lamp=true;say('The cable goes in under the door.');await wait(3.5);A.play('creak',{pos:PL.ward,g:.9});R.wardT=1;R.inner=.25;await wait(2);R.inner=1;S.inner=1;A.play('thunk',{pos:PL.ward,g:.5});cap('a second computer, behind the coats');A.sound();
  await wait(4);say('It is on. It has always been on.');await wait(5);say('FOUNDYOU.NET. The page is being written while I watch.',5);A.play('key',{pos:PL.ward,g:.7});for(let i=0;i<10;i++)A.play('key',{pos:PL.ward,g:.5,at:.4+i*.17});await wait(6);const p=snap([-.35,1.55,-1.25],Math.PI+.08,-.12,{me:me(),fig:makeFig(.85,.1,{tx:-.35,tz:-1.25}),bright:true,gain:1.9,fov:.9});S.innerPic=p;zap(.6);glide(-.15,1.0,1.12,Math.PI,-.1,.4,true);
  say('Nobody ever dialled anything. It was coming from in here.',5);await wait(7);A.silence(999);A.play('breath',{pos:[.5,1.4,.6],g:.7});cap('breathing, close');await wait(3);fadeT=0;await wait(2);finish(3,'YOU WERE NEVER ONLINE','The cable never reached the wall. The archive, the readers and the messages all came from a second computer at the back of your wardrobe. The keyboard is worn. The chair in front of it is still warm.',p)}
function finish(n,t,d,p){const f=new Set(store.get('ends',[]));f.add(n);store.set('ends',[...f]);$('#endT').textContent=`Ending ${n}: ${t}`;$('#endD').textContent=d+` You have found ${f.size} of 3 endings.`;$('#endpic').getContext('2d').drawImage(p,0,0,320,240);A.silence(999);$('#end').hidden=false;$('#end').scrollTop=0;setMode('title');game.classList.add('menu');$('#pc').classList.remove('on');$('#pcbar').classList.remove('on')}

/* ---------- start, pause, settings ---------- */
function resetAll(){timers=[];polls=[];unseenQ=[];ghost=null;script=null;now=0;scareAt=38;lean=0;glitch=noise=0;fade=0;fadeT=1;exposure=0;clues.clear();endingRun=false;busy=false;paused=false;for(const k in K)K[k]=false;R=FRESH();S.reset();
  Object.assign(S,{addrOn:false,frozen:false,hold:false,leaving:false,wall:null,wallN:0,ev:null,lie:'',first:0,camSeen:0,saidGhost:0,replies:[],inner:0,innerPic:null,offAt:0});Object.assign(C,{x:SEAT[0],y:SEAT[1],z:SEAT[2],yaw:.55,pitch:0});flick.lamp=flick.mon=flick.tv=1;
  for(const i of['#flood'])$(i).style.opacity=0;$('#freeze').textContent='';$('#pop').hidden=true;for(const i of['#say','#cap','#label'])$(i).textContent='';status('Done');A.sound();if(A.ctx){A.level('drone',0,.2);A.level('breath',0,.2);A.level('static',0,.1)}render();syncPC()}
function begin(n){A.init();A.hush(false);resetAll();for(const i of['title','pause','settings','end'])$('#'+i).hidden=true;setMode('seat');if(VR.on)VR.toSeat();lock();if(n>2)S.room=photoRoom({me:null});[ch1,ch2,ch3,ch4,ch5][n-1]()}
function toTitle(){resetAll();ch=0;$('#end').hidden=$('#pause').hidden=true;$('#title').hidden=false;setMode('title');A.hush(true);titleText()}
function titleText(){const e=store.get('ends',[]),c=store.get('ch',0);$('#bCont').hidden=!(c>1);$('#bCont').textContent='Continue from chapter '+c;$('#found').hidden=!e.length;$('#found').textContent=`Endings found: ${e.length} of 3`}
function pause(b){if(mode=='title'||!$('#end').hidden||!$('#settings').hidden)return;if(b)S.pausedAt=performance.now();paused=b;$('#pause').hidden=!b;game.classList.toggle('menu',b);$('#goal').textContent=goalText;if(b){unlock();for(const k in K)K[k]=false;A.hush(true)}else{A.hush(false);lock()}}
let setFrom='title';function openSettings(f){setFrom=f;$('#'+f).hidden=true;$('#settings').hidden=false}
function closeSettings(){$('#settings').hidden=true;$('#'+setFrom).hidden=false}
for(const[i,k]of[['sVol','vol'],['sBri','bright'],['sFx','fx'],['sSen','sens']]){const e=$('#'+i);e.value=CFG[k];e.oninput=()=>{CFG[k]=+e.value;store.set('cfg',CFG);A.vol(CFG.vol);$('#pc').style.setProperty('--sl',CFG.fx*.2)}}
for(const[i,k]of[['sCap','caps'],['sCalm','calm'],['sEdge','edge']]){const e=$('#'+i);e.checked=CFG[k];e.onchange=()=>{CFG[k]=e.checked;store.set('cfg',CFG)}}
$('#bNew').onclick=()=>begin(1);$('#bCont').onclick=()=>begin(store.get('ch',1));$('#bSet').onclick=()=>openSettings('title');$('#bSet2').onclick=()=>openSettings('pause');$('#bBack').onclick=closeSettings;$('#bFull').onclick=$('#bFull2').onclick=full;
$('#bRes').onclick=()=>pause(false);$('#bRe').onclick=()=>begin(Math.max(1,ch));$('#bQuit').onclick=toTitle;$('#bTitle').onclick=toTitle;$('#bAgain').onclick=()=>begin(1);$('#bCh5').onclick=()=>begin(5);
function keysHelp(){$('#keys').innerHTML=(VR.on?[['Push off with your hands','move: floor, walls, bed, desk, anything solid'],['Throw yourself forward','jump'],['Trigger or pinch','click the screen, use things'],['Trigger and drag','scroll (or use the stick)'],['Right stick','turn'],['A or X','back to the chair'],['B or Y','pause'],['Slap a door','shut it']]:touch?[['Drag','look around'],['Stick','walk'],['Tap or Use','use what you are looking at'],['Stand / Sit','leave or return to the chair']]:[['Mouse','look around'],['Click or E','use, or lean in to the computer'],['S or right-click','lean back from the computer'],['W A S D','stand up and walk'],['M','monitor on or off'],['F','fullscreen'],['Esc or P','pause']]).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
if(matchMedia('(pointer:coarse)').matches){touch=true;game.classList.add('touch')}keysHelp();

function logo(){const c=$('#logo'),g=c.getContext('2d'),t=cv(240,120);t.g.fillStyle='#e4dfcb';t.g.font='bold 30px "Times New Roman",Times,serif';t.g.fillText('THE',2,30);t.g.font='bold 47px "Times New Roman",Times,serif';t.g.fillText('ADDRESS',1,70,236);
  // letters pulled downwards, like the face
  for(let x=0;x<240;x++){const k=1+Math.pow(Math.max(0,Math.sin(x*.021+.4)),6)*.72+Math.max(0,Math.sin(x*.9))*.05;g.drawImage(t,x,0,1,36,x,0,1,36);g.drawImage(t,x,37,1,34,x,37,1,34*k)}
  const d=g.getImageData(0,0,240,120),p=d.data;for(let i=0;i<p.length;i+=4){const y=(i/4/240|0),a=p[i+3]>120?1:0;const s=1-(y/170)-(Math.random()<.12?.3:0);p[i]*=s;p[i+1]*=s;p[i+2]*=s;p[i+3]=a*255}g.putImageData(d,0,0)}

/* ---------- frame ---------- */
const SOLID=[[-1.2,-2.1,.6,-1.25],[.6,-2.1,.95,-1.5],[1.15,-2.1,2.2,-1.15],[-2.2,0,-1.12,2.1],[-1.15,1.62,-.7,2.1],[-.75,1.45,.45,2.1],[2,-.4,2.2,.8],[-.55,-.85,-.05,-.35]];
function walk(dt){let f=(K.w||K.arrowup?1:0)-(K.s||K.arrowdown?1:0)-stick.y,s=(K.d?1:0)-(K.a?1:0)+stick.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}const v=1.35*dt,sx=Math.sin(C.yaw),cx=Math.cos(C.yaw);const nx=C.x+(sx*f+cx*s)*v,nz=C.z+(-cx*f+sx*s)*v,r=.17;
  const ok=(x,z)=>x>-2.2+r&&x<2.2-r&&z>-2.1+r&&z<2.1-r&&!SOLID.some(b=>x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r);if(ok(nx,C.z))C.x=nx;if(ok(C.x,nz))C.z=nz;
  if(l>.1){C.bob=(C.bob||0)+dt*l*6.5;if(Math.sin(C.bob)<-.95&&!C.st){C.st=1;A.play('step',{g:.12})}if(Math.sin(C.bob)>0)C.st=0}C.y+=(1.52+Math.sin(C.bob||0)*.014-C.y)*Math.min(1,dt*6)}
let W=0,H=0;
function size(){W=game.clientWidth;H=game.clientHeight;const dpr=Math.min(devicePixelRatio||1,2),k=Math.min(1,900/H/dpr*1);glc.width=Math.max(2,W*dpr*k|0);glc.height=Math.max(2,H*dpr*k|0);const a=W/H,h=a>1?240:Math.min(440,240/a),w=a>1?Math.min(600,240*a):240;
  for(const n of['main','mirror']){E.free(TARGETS[n]);TARGETS[n]=E.target(w|0,h|0)}FOV=a>1?1.08:clamp(1.08+(1-a)*.75,1.08,1.45);
  const bar=54,short=H<480;let ph,pw;if(a>1.15){ph=Math.min(H-bar-(short?8:44),(W-24)*.75);pw=Math.min(W-24,ph*(short?1.7:4/3))}else{pw=W-16;ph=Math.min(H-bar-162,Math.max(pw*.75,H*.66))}
  const top=a>1.15?Math.max(4,(H-bar-ph)/2-(short?0:8)):66,e=$('#pc');Object.assign(e.style,{width:pw+'px',height:ph+'px',left:(W-pw)/2+'px',top:top+'px'});{const b=$('#pcbar').style,q=$('#words').style,wide=a>1.15;b.top=top+ph+6+'px';b.left=b.right=wide?(W-pw)/2+'px':0;b.justifyContent=wide?'space-between':'center';q.setProperty('--wt',top+ph+(wide?2:bar+12)+'px');q.setProperty('--wp',wide?(W-pw)/2+130+'px':'16px');$('#chap').style.setProperty('--cw',wide?(W-pw)/2-34+'px':'80vw');$('#chap').classList.toggle('tight',wide&&(W-pw)/2<130)}Object.assign($('#wled').style,{left:W/2-4+'px',top:Math.max(2,top-14)+'px'});
  const vis=a>1.15?ph:pw*.75;PAD.d=.27*H/(2*Math.tan(FOV/2)*vis);PAD.y=.99+((top+ph/2)/H-.5)*2*Math.tan(FOV/2)*PAD.d;if(short&&a>1.15)e.style.fontSize='13px';else e.style.fontSize=''}
addEventListener('resize',size);
function screens(fr){if(fr%3==0&&(R.tv||S.tvD)){S.tvD=R.tv;const c=DYN.tv,g=c.g;if(!R.tv)fill(g,'#0a0d0e',0,0,96,72);else{const d=g.createImageData(96,72);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*150+20*Math.sin((i/384|0)*.4+now*5);d.data[i]=v*.85;d.data[i+1]=v*.95;d.data[i+2]=v*1.05;d.data[i+3]=255}g.putImageData(d,0,0);
      const a=R.tvFace*(.55+.45*Math.sin(now*2.1));if(a>.05){g.globalAlpha=clamp(a*.75);g.globalCompositeOperation='multiply';g.drawImage(FACEBG,-6+rand(-2,2),-18,108,124);g.globalCompositeOperation='lighten';g.globalAlpha=clamp(a*.6);g.drawImage(FACEBG,-6,-18,108,124);g.globalCompositeOperation='source-over';g.globalAlpha=1}flick.tv=.75+Math.random()*.35}E.texture('tv',c)}
  if(fr%20==0){let t=R.clock;if(t==null){const m=23*60+7+(now/20|0);t=`${(m/60|0)%24}:${String(m%60).padStart(2,'0')}`}if(t!=S.ck){S.ck=t;const g=DYN.clock.g;fill(g,'#120303',0,0,64,28);g.fillStyle='#ff3b22';g.font='bold 24px "Courier New",monospace';g.textAlign='center';g.fillText(t,32,22,60);E.texture('clock',DYN.clock)}}
  if(fr%30==0&&mode!='title'||fr%60==0||R.monPage.face)drawMon();
  if(S.inner&&fr%8==0){const g=DYN.inner.g;fill(g,'#c9c5b4',0,0,160,120);fill(g,'#33424f',0,0,160,20);g.fillStyle='#e6e0c8';g.font='bold 13px "Times New Roman"';g.fillText('FOUNDYOU.NET',6,15);if(S.innerPic)g.drawImage(S.innerPic,8,26,144,88);else{g.fillStyle='#222';const s='he is opening the wardrobe now he is reading this he is ',n=(now*9|0)%60;g.font='11px "Courier New"';for(let i=0;i<5;i++)g.fillText(s.slice(i*22,Math.min(s.length,i*22+22,n+22)),6,38+i*14)}E.texture('inner',DYN.inner,true)}}
function blit(t,w,h,o){const P=POST,u=P.u,fx=o.vr?0:CFG.fx;gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u.uT,0);gl.uniform2f(u.uRes,t.w,t.h);gl.uniform2f(u.uOut,w,h);gl.uniform2f(u.uCen,o.cx,o.cy);gl.uniform1f(u.uVig,o.vig);
  gl.uniform1f(u.uTime,now%60);gl.uniform1f(u.uFx,fx);gl.uniform1f(u.uGlitch,o.vr?glitch*.35:glitch);gl.uniform1f(u.uNoise,noise*(o.vr?.5:1)+(o.vr?.012*CFG.fx:0));gl.uniform1f(u.uBright,CFG.bright*1.25);gl.uniform1f(u.uFade,clamp(fade));gl.uniform1f(u.uLow,o.vr?-.5:.3);gl.bindVertexArray(FSQ.g.x.vao);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null)}
let lastT=0,frame=0;
function tick(t){requestAnimationFrame(tick);if(VR.on)return;let dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;if(W!=game.clientWidth||H!=game.clientHeight)size();if(paused||mode!='title'&&!$('#settings').hidden)return;frame++;update(dt);draw2D()}
function update(dt){if(CFG.speed)dt*=CFG.speed;now+=dt;
  if(mode=='title'){if($('#end').hidden&&!VR.on){const s=now*.12;Object.assign(C,{x:1.0+Math.sin(s)*.12,y:1.5,z:1.35,yaw:-.62+Math.sin(s*.7)*.06,pitch:-.17})}}
  else{const due=timers.filter(x=>x.t<=now);if(due.length){timers=timers.filter(x=>x.t>now);due.forEach(x=>x.fn())}
    const ps=polls;polls=[];for(const p of ps){if(p.fn()||now>p.end)p.r();else polls.push(p)}
    if(frame%6==0){const u=unseenQ;unseenQ=[];for(const q of u)unseen(q.p)?q.fn():unseenQ.push(q)}
    const k=Math.min(1,dt*7);
    if(VR.on){}else if(mode=='seat'||mode=='pc'){lean+=((mode=='pc'?1:0)-lean)*Math.min(1,dt*6);if(mode=='pc'){C.yaw=Math.atan2(Math.sin(C.yaw),Math.cos(C.yaw));C.yaw+=-C.yaw*k;C.pitch+=-C.pitch*k}const L=lean;C.x+=(SEAT[0]-C.x)*k;C.y+=(lerp(SEAT[1],PAD.y,L)-C.y)*Math.min(1,dt*12);C.z+=(lerp(SEAT[2],-1.598+PAD.d,L)-C.z)*Math.min(1,dt*12);
      if(mode=='seat'&&Math.hypot(stick.x,stick.y)>.5)stand();if(mode=='seat'){if(K.arrowleft)C.yaw-=dt*1.8;if(K.arrowright)C.yaw+=dt*1.8}}
    else if(mode=='walk'){lean=0;if(C.walkIn>0){C.walkIn-=dt;C.x+=(C.tx-C.x)*k;C.z+=(C.tz-C.z)*k}else walk(dt);if(K.arrowleft)C.yaw-=dt*1.8;if(K.arrowright)C.yaw+=dt*1.8}
    else if(mode=='script'){lean=0;const q=Math.min(1,dt*script.k*1.6);for(const a of['x','y','z','yaw','pitch'])C[a]+=(script[a]-C[a])*q}
    const on=mode=='pc'&&lean>.93;$('#pc').classList.toggle('on',on);$('#pcbar').classList.toggle('on',on&&!endingRun);
    const fl=$('#flood');if(on&&R.monPage.face){if(frame%6==0){const g=fl.getContext('2d');fill(g,'#000',0,0,320,240);g.drawImage(FACEBG,CFG.calm?0:rand(-8,8),-60,320,400)}fl.style.opacity=R.monPage.face*.9;S.fl=1}else if(S.fl){S.fl=0;fl.style.opacity=0}
    if(on&&S.leaving&&!S.final||S.leaving&&!S.final&&ch==5){if(R.monOn&&!(R.monPage.face>0))S.progress=Math.min(100,S.progress+dt*.72);const b=$('#bar');if(b){b.style.width=S.progress+'%';$('#pct').textContent=(S.progress|0)+'% closed'}}
    hauntTick(dt);scares();
    if(sayT&&now>sayT){$('#say').textContent='';sayT=0}if(capT&&now>capT){$('#cap').textContent='';capT=0}
    if(mode=='seat'||mode=='walk'){aim=ray(V.fwd(C.yaw,C.pitch),9);$('#dot').classList.toggle('on',!!aim);const lb=aim?aim.n:'';if($('#label').textContent!=lb)$('#label').textContent=lb}else if(aim){aim=null;$('#label').textContent=''}
    A.listen([C.x,C.y,C.z],V.fwd(C.yaw,C.pitch));if(A.ctx&&frame%15==0){A.level('static',R.tv?.16:0,.2);A.level('buzz',R.monOn?.03:0,.1);if(ch>=4&&!endingRun){A.level('breath',.05+exposure*.06+(R.fig?.12:0),3);if(R.fig)A.move('breath',[R.fig.x,1.6,R.fig.z])}}}
  R.door+=(R.doorT-R.door)*Math.min(1,dt*2.2);R.ward+=(R.wardT-R.ward)*Math.min(1,dt*1.6);glitch*=Math.exp(-dt*2.4);fade+=(fadeT-fade)*Math.min(1,dt*2.4);noise+=((R.fig&&ch>3?.05:0)-noise)*Math.min(1,dt);if(!CFG.calm&&frame%4==0&&flick.mon>.5)flick.mon=.96+Math.random()*.06;
  screens(frame)}
function draw2D(){
  const eye=[C.x,C.y,C.z],mv=mode!='pc'&&facing(PL.mirror)>.1,F=R.fig;
  if(mv)pass(TARGETS.mirror,eye,C.yaw,C.pitch,{reflect:true,me:mode=='title'?{sit:true,x:-.3,z:-.7,ry:Math.PI}:R.mirrorMe?me():null,fig:F,fig2:R.mirrorFig});
  pass(TARGETS.main,eye,C.yaw,C.pitch,{fig:F,mirrorTex:mv?TARGETS.mirror.t:null,me:mode=='title'?{sit:true,x:-.3,z:-.7,ry:Math.PI}:null});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);blit(TARGETS.main,glc.width,glc.height,{cx:.5,cy:.5,vig:0});$('#black').style.opacity=mode=='pc'?1-clamp(fade):0}

const img=new Image();img.onload=()=>{faceSetup(img);textures();for(const n in DYN)E.texture(n,DYN[n]);fill(DYN.tv.g,'#0a0d0e',0,0,96,72);E.texture('tv',DYN.tv);geometry();size();resetAll();logo();titleText();$('#pc').style.setProperty('--sl',CFG.fx*.2);requestAnimationFrame(tick)};img.src=SENDER_SRC;
