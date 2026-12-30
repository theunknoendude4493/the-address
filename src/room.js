'use strict';
/* ROOM: textures, geometry, live state, and rendering of the bedroom. */
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.g=c.getContext('2d',{willReadFrequently:true});return c};
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const T={}; // canvases by name
function tx(name,w,h,fn,seed=7){const c=cv(w,h);fn(c.g,seeded(seed),w,h);T[name]=c;E.texture(name,c);return c}
function grain(g,w,h,a,r=Math.random){const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(r()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
const fill=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};

let FACE,FACEBG; // cut-out face, and the full picture
function faceSetup(img){FACEBG=cv(360,400);FACEBG.g.drawImage(img,0,0);
  const c=cv(165,316);c.g.drawImage(img,84,40,165,316,0,0,165,316);const d=c.g.getImageData(0,0,165,316),p=d.data,W=165,H=316,seen=new Uint8Array(W*H),st=[];
  for(let x=0;x<W;x++)st.push(x,x+(H-1)*W);for(let y=0;y<H;y++)st.push(y*W,y*W+W-1);
  while(st.length){const i=st.pop();if(seen[i]||p[i*4]>26)continue;seen[i]=1;p[i*4+3]=0;const x=i%W,y=i/W|0;if(x)st.push(i-1);if(x<W-1)st.push(i+1);if(y)st.push(i-W);if(y<H-1)st.push(i+W)}
  c.g.putImageData(d,0,0);FACE=c;
  tx('face',64,120,g=>{g.imageSmoothingQuality='high';g.drawImage(FACE,0,0,64,120)})}
/* bury the face in another picture so that you only notice it later */
function hideFace(g,x,y,w,h,a,mode='soft-light'){g.save();g.globalAlpha=a;g.globalCompositeOperation=mode;g.drawImage(FACE,x,y,w,h);g.restore()}

function textures(){
  tx('wall',128,128,(g,r)=>{fill(g,'#59616d',0,0,128,128);for(let x=0;x<128;x+=16){fill(g,'#515966',x,0,7,128);fill(g,'#6a6f76',x+11,0,1,128)}
    for(let i=0;i<26;i++){g.fillStyle=`rgba(58,46,34,${r()*.12})`;g.beginPath();g.ellipse(r()*128,r()*128,4+r()*18,6+r()*26,0,0,7);g.fill()}grain(g,128,128,18,r)});
  tx('stain',128,128,(g,r)=>{g.drawImage(T.wall,0,0);for(let i=0;i<9;i++){g.fillStyle='rgba(38,28,20,.10)';g.beginPath();g.ellipse(64+(r()-.5)*30,60+(r()-.5)*40,14+r()*20,20+r()*26,0,0,7);g.fill()}hideFace(g,40,14,48,96,.5,'multiply');hideFace(g,40,14,48,96,.3)});
  tx('floor',64,64,(g,r)=>{fill(g,'#4a4c57',0,0,64,64);for(let i=0;i<900;i++)fill(g,pick(['#434552','#52545f','#3f3d45','#565560']),r()*64|0,r()*64|0,1,2);grain(g,64,64,14,r)});
  tx('rug',64,64,(g,r)=>{fill(g,'#4b3530',0,0,64,64);g.strokeStyle='#75624c';g.lineWidth=2;for(let i=4;i<30;i+=7)g.strokeRect(i,i,64-2*i,64-2*i);grain(g,64,64,26,r)});
  tx('ceil',64,64,(g,r)=>{fill(g,'#6f7074',0,0,64,64);grain(g,64,64,30,r)});
  const wood=(n,a,b,s)=>tx(n,64,64,(g,r)=>{fill(g,a,0,0,64,64);for(let i=0;i<34;i++){g.strokeStyle=b;g.globalAlpha=.15+r()*.4;g.beginPath();const x=r()*64;g.moveTo(x,0);g.bezierCurveTo(x+r()*6-3,20,x+r()*8-4,44,x+r()*4-2,64);g.stroke()}g.globalAlpha=1;grain(g,64,64,12,r)},s);
  wood('wood','#7a5f45','#4a3524',3);wood('dark','#4d3a2c','#291c14',5);
  tx('doorT',64,128,(g,r)=>{g.drawImage(T.wood,0,0,64,128);fill(g,'rgba(210,205,190,.42)',0,0,64,128);for(const[x,y,w,h]of[[9,9,20,48],[35,9,20,48],[9,68,20,50],[35,68,20,50]]){fill(g,'rgba(20,15,12,.5)',x,y,w,h);fill(g,'rgba(160,150,132,.55)',x+2,y+2,w-3,h-3)}grain(g,64,128,12,r)});
  tx('wdoor',64,128,(g,r)=>{g.drawImage(T.dark,0,0,64,128);g.strokeStyle='#1c130d';g.lineWidth=2;g.strokeRect(6,6,52,116);for(let y=14;y<56;y+=5)fill(g,'rgba(12,8,6,.75)',12,y,40,2);hideFace(g,16,60,32,60,.13);grain(g,64,128,10,r)});
  tx('beige',32,32,(g,r)=>{fill(g,'#a39d8b',0,0,32,32);grain(g,32,32,14,r)});
  tx('plastic',32,32,(g,r)=>{fill(g,'#34353a',0,0,32,32);grain(g,32,32,12,r)});
  tx('towerF',32,64,(g,r)=>{g.drawImage(T.beige,0,0,32,64);fill(g,'#6d695d',4,5,24,7);fill(g,'#48463e',5,8,22,1);fill(g,'#6d695d',4,15,24,7);fill(g,'#827d6f',8,27,16,4);fill(g,'#d7c98d',13,38,6,6);fill(g,'#5a5',22,40,2,2);for(let y=48;y<62;y+=3)fill(g,'#6d695d',5,y,22,1)});
  tx('keys',64,24,(g,r)=>{fill(g,'#8f8a79',0,0,64,24);for(let y=2;y<20;y+=5)for(let x=2;x<60;x+=4)fill(g,r()>.1?'#c1bba7':'#a59f8c',x,y,3,4);fill(g,'#c1bba7',16,18,26,4)});
  tx('blanket',64,64,(g,r)=>{fill(g,'#3b4763',0,0,64,64);for(let i=0;i<64;i+=16){fill(g,'rgba(120,110,105,.35)',i,0,5,64);fill(g,'rgba(24,26,44,.45)',0,i,64,6)}grain(g,64,64,18,r)});
  tx('sheet',32,32,(g,r)=>{fill(g,'#8d8f96',0,0,32,32);grain(g,32,32,18,r)});
  tx('cloth',32,64,(g,r)=>{for(let x=0;x<32;x++)fill(g,`rgb(${52+18*Math.sin(x*.9)|0},${56+18*Math.sin(x*.9)|0},${76+20*Math.sin(x*.9)|0})`,x,0,1,64);grain(g,32,64,10,r)});
  tx('chair',32,32,(g,r)=>{fill(g,'#2f3446',0,0,32,32);grain(g,32,32,22,r)});
  tx('white',4,4,g=>fill(g,'#fff',0,0,4,4));tx('black',4,4,g=>fill(g,'#000',0,0,4,4));
  tx('hood',32,32,(g,r)=>{fill(g,'#5a3b3d',0,0,32,32);grain(g,32,32,20,r)});tx('hair',32,32,(g,r)=>{fill(g,'#2a2019',0,0,32,32);for(let x=0;x<32;x+=2)fill(g,'#3a2c22',x,0,1,32);grain(g,32,32,16,r)});
  tx('skin',16,16,(g,r)=>{fill(g,'#a38776',0,0,16,16);grain(g,16,16,10,r)});tx('jean',16,16,(g,r)=>{fill(g,'#333d55',0,0,16,16);grain(g,16,16,16,r)});
  tx('res',32,64,(g,r)=>{fill(g,'#2b2a2c',0,0,32,64);for(let i=0;i<24;i++){g.strokeStyle=r()>.5?'#4b484a':'#100f11';g.beginPath();const x=r()*32;g.moveTo(x,0);g.lineTo(x+r()*4-2,64);g.stroke()}grain(g,32,64,20,r)});
  tx('night',128,96,(g,r)=>{const k=g.createLinearGradient(0,0,0,96);k.addColorStop(0,'#090c16');k.addColorStop(.7,'#141a28');k.addColorStop(1,'#05060a');fill(g,k,0,0,128,96);
    for(let i=0;i<16;i++){const x=r()*128;g.strokeStyle='#04050a';g.lineWidth=1+r()*3;g.beginPath();g.moveTo(x,96);g.lineTo(x+r()*10-5,20+r()*50);g.stroke();for(let j=0;j<5;j++){g.lineWidth=1;g.beginPath();const y=40+r()*40;g.moveTo(x,y);g.lineTo(x+r()*24-12,y-r()*20);g.stroke()}}
    const l=g.createRadialGradient(96,58,0,96,58,9);l.addColorStop(0,'rgba(200,150,80,.8)');l.addColorStop(1,'rgba(200,150,80,0)');fill(g,l,80,40,32,36);fill(g,'#04050a',0,78,128,18);grain(g,128,96,7,r)});
  const poster=(n,fn,s)=>{for(const f of[0,1])tx(n+(f?'x':''),64,96,(g,r)=>{fn(g,r,f);grain(g,64,96,16,r);g.globalAlpha=.25;fill(g,'#000',31,0,1,96);fill(g,'#000',0,48,64,1)},s)};
  poster('p1',(g,r,f)=>{fill(g,'#28333f',0,0,64,96);for(let y=40;y<84;y+=5){g.strokeStyle=`rgba(150,160,160,${.2+y/200})`;g.beginPath();for(let x=0;x<=64;x+=4)g.lineTo(x,y+Math.sin(x*.2+y)*2.5);g.stroke()}
    if(f)g.drawImage(FACE,18,14,28,62);else{g.fillStyle='#b9b49c';g.beginPath();g.arc(32,30,11,0,7);g.fill();hideFace(g,22,34,20,44,.22,'lighten')}
    g.fillStyle='#cbc4a8';g.font='bold 9px Arial';g.textAlign='center';g.fillText('LOW TIDES',32,11);g.font='6px Arial';g.fillText(f?'HOME NOW':'AUTUMN 2002',32,92)},11);
  poster('p2',(g,r,f)=>{fill(g,'#3d2f28',0,0,64,96);g.fillStyle='#8c6a42';g.beginPath();g.ellipse(32,46,20,28,0,0,7);g.fill();for(let i=0;i<60;i++)fill(g,pick(['#5d452c','#a07c50']),14+r()*36,26+r()*44,2,1);
    for(const x of[24,40]){g.fillStyle='#d8c27a';g.beginPath();g.arc(x,36,6,0,7);g.fill();g.fillStyle='#0b0805';g.beginPath();g.arc(x,36,f?6:3,0,7);g.fill()}g.fillStyle='#231710';g.beginPath();if(f)g.ellipse(32,56,8,15,0,0,7);else{g.moveTo(29,42);g.lineTo(35,42);g.lineTo(32,50)}g.fill();
    g.fillStyle='#d6c7a0';g.font='bold 8px Times New Roman';g.textAlign='center';g.fillText(f?'WHO':'TAWNY OWL',32,86)},12);
  poster('p3',(g,r,f)=>{fill(g,'#0f1220',0,0,64,96);for(let i=0;i<40;i++)fill(g,'#8d94a8',r()*64,r()*96,1,1);g.strokeStyle='#6d7288';for(const q of[10,18,26]){g.beginPath();g.arc(32,44,q,0,7);g.stroke()}
    g.fillStyle='#b98b4c';g.beginPath();g.arc(32,44,5,0,7);g.fill();g.fillStyle='#8a5544';g.beginPath();g.arc(42,44,2,0,7);g.fill();g.fillStyle='#7388a8';g.beginPath();g.arc(19,57,3,0,7);g.fill();if(f)hideFace(g,16,8,34,74,.85,'lighten');
    g.fillStyle='#c9c7b8';g.font='7px Arial';g.textAlign='center';g.fillText(f?'YOU ARE HERE':'THE SYSTEM',32,90)},13);
}
const DYN={mon:cv(256,192),tv:cv(96,72),clock:cv(64,28),inner:cv(160,120)};

/* ---------- geometry ---------- */
const MX=-2.185; // mirror plane
const G={};
function geometry(){
  const s=G.room=new Mesh(),W=.17,sl={solid:false};
  s.quad('floor',[-2.2,0,2.1],[2.2,0,2.1],[2.2,0,-2.1],[-2.2,0,-2.1],[0,0,5,5],.105);
  s.quad('ceil',[-2.2,2.5,-2.1],[2.2,2.5,-2.1],[2.2,2.5,2.1],[-2.2,2.5,2.1],[0,0,4,4],.3);
  const wl=(a,b,y0,y1,t='wall')=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);s.quad(t,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],t=='wall'?[0,y0/1.25,L/1.25,y1/1.25]:undefined,W)};
  wl([-2.2,-2.1],[2.2,-2.1],0,2.5);                                  // north
  wl([-2.2,2.1],[-2.2,-2.1],0,2.5);                                  // west
  wl([2.2,2.1],[1.85,2.1],0,2.5);wl([1.85,2.1],[1.05,2.1],2,2.5);wl([1.05,2.1],[-1.2,2.1],0,2.5);wl([-1.2,2.1],[-2.2,2.1],0,1.1);wl([-1.2,2.1],[-2.2,2.1],1.1,2.3,'stain');wl([-1.2,2.1],[-2.2,2.1],2.3,2.5); // south
  wl([2.2,-2.1],[2.2,-.35],0,2.5);wl([2.2,.75],[2.2,2.1],0,2.5);wl([2.2,-.35],[2.2,.75],0,.95);wl([2.2,-.35],[2.2,.75],2,2.5); // east
  E.blockers.push([2.22,0,-3,2.3,4,-.35],[2.22,0,.75,2.3,4,4],[2.22,0,-1,2.3,.95,2],[2.22,2,-1,2.3,4,2]);
  // skirting
  for(const b of[[-2.2,0,-2.1,4.4,.09,.02],[-2.2,0,2.08,3.2,.09,.02],[-2.2,0,-2.1,.02,.09,4.2],[2.18,0,-2.1,.02,.09,4.2]])s.box('dark',...b,{...sl,cell:.4});
  // window frame and curtains
  for(const b of[[2.16,.9,-.4,.08,.06,1.2],[2.17,1.99,-.38,.06,.05,1.16],[2.17,.95,-.38,.05,1.05,.05],[2.17,.95,.73,.05,1.05,.05],[2.18,.95,.18,.035,1.05,.04],[2.18,1.5,-.35,.035,.035,1.1]])s.box('ceil',...b,{cell:.3});
  s.box('cloth',2.08,.75,-.72,.07,1.42,.36,{cell:.2});s.box('cloth',2.08,.75,.76,.07,1.42,.34,{cell:.2});s.box('dark',2.06,2.17,-.8,.05,.04,2,{cell:.4,solid:false});
  for(let i=0;i<7;i++)s.box('beige',2.07,.15,-.3+i*.15,.1,.55,.11,{cell:.3,tint:[.8,.8,.8]});
  // hallway beyond the door
  const H=(a,b,y0,y1)=>s.quad('wall',[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],[0,0,2,2],.4,[.35,.33,.33]);
  H([2,3.8],[.8,3.8],0,2.3);H([2,2.12],[2,3.8],0,2.3);H([.8,3.8],[.8,2.12],0,2.3);s.quad('floor',[.8,0,3.8],[2,0,3.8],[2,0,2.1],[.8,0,2.1],[0,0,2,2],.4,[.4,.4,.4]);
  E.blockers.push([1.85,0,2.12,3,3,2.2],[-3,0,2.12,1.05,3,2.2],[1.05,2,2.12,1.85,3,2.2]);
  for(const b of[[1,0,2.05,.05,2.05,.05],[1.85,0,2.05,.05,2.05,.05],[1,2,2.05,.9,.05,.05]])s.box('wood',...b,{...sl,cell:.4});
  s.box('beige',.86,1.14,2.08,.08,.12,.02,sl);s.box('white',.89,1.18,2.07,.02,.04,.015,{...sl,tint:[.8,.78,.7]});
  // desk
  s.box('wood',-1.15,.7,-2.1,1.7,.035,.82,{cell:.11,s:1.4});s.box('wood',-1.13,0,-2.08,.04,.7,.72,{cell:.2});s.box('wood',.49,0,-2.08,.04,.7,.72,{cell:.2});s.box('dark',-1.1,.25,-2.09,1.6,.45,.02,{cell:.3});
  s.box('wood',.1,.45,-2,.38,.24,.62,{cell:.2});s.box('dark',.26,.56,-1.38,.07,.02,.02,sl);
  // monitor
  s.at(-.3,.735,-1.8,0,m=>{m.box('beige',-.13,0,-.13,.26,.045,.27,{cell:.1});m.box('beige',-.24,.05,-.02,.48,.42,.22,{cell:.09,skip:'F',tint:[1,.98,.92]});m.box('beige',-.18,.09,-.26,.36,.34,.24,{cell:.12});
    const q=(x0,y0,x1,y1,z=.2)=>m.quad('beige',[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],undefined,.08);q(-.24,.05,.24,.12);q(-.24,.39,.24,.47);q(-.24,.12,-.18,.39);q(.18,.12,.24,.39);
    m.box('plastic',.15,.066,.2,.035,.02,.008,sl)});
  // keyboard, mouse, clutter
  s.at(-.3,.737,-1.4,.03,m=>m.box('beige',-.2,0,-.075,.4,.02,.15,{cell:.1,tex:{T:'keys'}}));s.box('beige',.06,.737,-1.42,.055,.025,.09,{cell:.1});s.box('plastic',.0,.736,-1.47,.2,.003,.18,sl);
  s.tube('sheet',[[.36,.735,-1.72,.036],[.36,.83,-1.72,.04]],8,{tint:[.7,.5,.45]});s.at(-.72,.737,-1.5,.35,m=>{m.box('sheet',-.1,0,-.14,.2,.012,.28);m.box('blanket',-.09,.012,-.12,.18,.02,.25)});
  for(let i=0;i<5;i++)s.at(.3,.735+i*.012,-1.95,.1*i,m=>m.box('plastic',-.07,0,-.06,.14,.011,.12,{...sl,tint:[1+.3*(i%2),1,1.2]}));
  // lamp
  s.tube('plastic',[[-.95,.737,-1.88,.08],[-.95,.755,-1.88,.07]],8);s.tube('plastic',[[-.95,.755,-1.88,.012],[-1,1,-1.86,.012],[-.9,1.22,-1.74,.012]],5);s.tube('chair',[[-.9,1.24,-1.74,.03],[-.88,1.2,-1.72,.06],[-.86,1.14,-1.7,.1]],8,{tint:[1.3,1.6,1.4]});
  // tower
  s.box('beige',.66,0,-2,.2,.46,.46,{cell:.14,tex:{F:'towerF'}});
  // telephone cable: tower -> across the carpet -> wardrobe
  [[.76,-2.02],[1,-1.9],[1.02,-1.2],[.9,-.3],[1,.5],[.72,1.15],[.36,1.44],[.3,1.62]].reduce((a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L*.009,nz=(b[0]-a[0])/L*.009;
    s.quad('sheet',[a[0]+nx,.012,a[1]+nz],[b[0]+nx,.012,b[1]+nz],[b[0]-nx,.012,b[1]-nz],[a[0]-nx,.012,a[1]-nz],undefined,.4,[.85,.85,.8]);s.quad('sheet',[a[0]-nx,.012,a[1]-nz],[b[0]-nx,.012,b[1]-nz],[b[0]+nx,.012,b[1]+nz],[a[0]+nx,.012,a[1]+nz],undefined,.4,[.85,.85,.8]);return b});
  s.box('sheet',1.22,.26,-2.1,.08,.1,.015,sl);s.box('black',1.245,.29,-2.085,.03,.03,.003,sl);
  // rug
  s.quad('rug',[-.95,.008,1.2],[.55,.008,1.2],[.55,.008,.1],[-.95,.008,.1],undefined,.11);
  // television
  s.at(1.72,0,-1.68,-.67,m=>{m.box('dark',-.36,0,-.24,.72,.5,.46,{cell:.16});m.box('black',-.3,.1,.221,.6,.22,.004,sl);m.box('plastic',-.24,.14,.2,.4,.07,.03,{...sl,tint:[1.4,1.4,1.4]});
    m.box('plastic',-.32,.5,-.2,.64,.52,.4,{cell:.12,skip:'F',tint:[1.2,1.15,1.1]});const q=(a,b,c,d)=>m.quad('plastic',[a,b,.2],[c,b,.2],[c,d,.2],[a,d,.2],undefined,.12,[1.2,1.15,1.1]);q(-.32,.5,.32,.58);q(-.32,.97,.32,1.02);q(-.32,.58,-.27,.97);q(.19,.58,.32,.97);
    m.box('beige',.225,.86,.2,.05,.05,.02,sl);m.box('beige',.225,.77,.2,.05,.05,.02,sl);
    m.tube('sheet',[[0,1.02,0,.006],[-.22,1.42,-.04,.004]],4);m.tube('sheet',[[0,1.02,0,.006],[.2,1.45,-.02,.004]],4)});
  // bed
  s.box('dark',-2.18,.1,.05,1,.25,2.03,{cell:.18});s.box('sheet',-2.17,.35,.08,.97,.12,1.96,{cell:.16});s.box('blanket',-2.185,.36,.06,1.01,.135,1.4,{cell:.13,s:2});s.box('dark',-2.19,0,2.02,1.02,.9,.06,{cell:.2});
  s.ball('sheet',-1.7,.52,1.78,.34,.075,.19,8,5,[1.15,1.15,1.15]);
  // bedside table
  s.box('wood',-1.09,0,1.68,.36,.46,.4,{cell:.15});s.box('dark',-1.05,.27,1.672,.28,.13,.01,sl);s.box('plastic',-1.05,.46,1.8,.29,.17,.12,{cell:.1});
  // wardrobe carcass with something inside it
  s.at(-.15,0,1.8,0,m=>{m.box('dark',-.55,0,-.28,.03,2.05,.58,{cell:.2});m.box('dark',.52,0,-.28,.03,2.05,.58,{cell:.2});m.box('dark',-.55,2.02,-.28,1.1,.05,.58,{cell:.2});m.box('dark',-.55,0,-.28,1.1,.07,.58,{cell:.2});m.box('dark',-.55,0,.27,1.1,2.05,.02,{cell:.2});
    m.box('wood',-.5,.62,-.1,1,.03,.36,{cell:.2});m.box('beige',-.2,.65,-.02,.4,.38,.26,{cell:.12,skip:'B',solid:false});
    const q=(a,b,c,d)=>m.quad('beige',[c,b,-.02],[a,b,-.02],[a,d,-.02],[c,d,-.02],undefined,.1);q(-.2,.65,.2,.7);q(-.2,.97,.2,1.03);q(-.2,.7,-.155,.97);q(.155,.7,.2,.97);
    m.tube('sheet',[[-.5,1.85,0,.012],[.5,1.85,0,.012]],5);for(const[x,t]of[[-.38,'hood'],[-.24,'jean'],[.33,'chair'],[.42,'cloth']])m.box(t,x,1.12,-.13,.07,.68,.3,{...sl,cell:.25})});
  // mirror frame
  s.at(-2.2,0,-.9,0,m=>{for(const b of[[0,.44,-.36,.04,.06,.72],[0,1.9,-.36,.04,.06,.72],[0,.44,-.36,.04,1.5,.06],[0,.44,.3,.04,1.5,.06]])m.box('dark',...b,{...sl,cell:.2})});
  // ceiling lamp
  s.tube('dark',[[0,2.5,.1,.01],[0,2.3,.1,.01]],4);s.tube('sheet',[[0,2.36,.1,.05],[0,2.22,.1,.2]],10,{tint:[1.3,1.2,1]});
  // chair is separate: it can move
  G.cb=[E.blockers.length];const c=G.chair=new Mesh();c.at(-.3,0,-.62,0,m=>{m.box('chair',-.23,.42,-.22,.46,.07,.44,{cell:.12});m.box('chair',-.2,.6,.2,.4,.36,.05,{cell:.12});m.box('plastic',-.03,.4,.18,.06,.3,.03,sl);m.box('plastic',-.03,.08,-.03,.06,.34,.06,{cell:.2});m.box('plastic',-.25,.05,-.03,.5,.04,.06,{cell:.2});m.box('plastic',-.03,.05,-.25,.06,.04,.5,{cell:.2})});
  G.cb[1]=E.blockers.length;s.bake(V.I,true).up();c.bake(V.I).up();
  // moving parts
  const D=G.door=new Mesh();D.box('doorT',-.8,0,-.02,.8,2,.04,{cell:.2,solid:false});D.box('beige',-.75,.96,-.08,.05,.05,.06,{solid:false});D.bake(V.model(1.85,0,2.1,0)).up();
  const A=G.wl=new Mesh();A.box('wdoor',0,.07,-.02,.53,1.95,.025,{cell:.2,solid:false});A.box('beige',.47,1,-.04,.02,.1,.02,{solid:false});A.bake(V.model(-.68,0,1.51,0)).up();
  const B=G.wr=new Mesh();B.box('wdoor',-.53,.07,-.02,.53,1.95,.025,{cell:.2,solid:false});B.box('beige',-.49,1,-.04,.02,.1,.02,{solid:false});B.bake(V.model(.38,0,1.51,0)).up();
  const one=(t,...q)=>{const m=new Mesh();m.quad(t,...q);return m.bake().up()};
  const post=(n,a,b,y0,y1)=>G[n]=one(n,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],undefined,.15);
  post('p1',[.55,-2.09],[1.05,-2.09],1.25,2);post('p2',[-2.19,1.35],[-2.19,.85],1.2,1.95);post('p3',[-1.75,-2.09],[-1.27,-2.09],1.25,1.97);
  G.mon=one('mon',[-.48,.855,-1.598],[-.12,.855,-1.598],[-.12,1.125,-1.598],[-.48,1.125,-1.598],undefined,.06);
  G.inner=one('inner',[.005,.7,1.785],[-.305,.7,1.785],[-.305,.97,1.785],[.005,.97,1.785],undefined,.1);
  const tm=new Mesh();tm.at(1.72,0,-1.68,-.67,m=>m.quad('tv',[-.27,.58,.198],[.19,.58,.198],[.19,.97,.198],[-.27,.97,.198],undefined,.1));G.tv=tm.bake().up();
  G.clock=one('clock',[-.775,.48,1.797],[-1.035,.48,1.797],[-1.035,.61,1.797],[-.775,.61,1.797],undefined,.3);
  G.night=one('night',[5,-1,-4],[5,-1,5],[5,4.5,5],[5,4.5,-4],undefined,.8);
  G.mirror=one('white',[MX,.5,-.6],[MX,.5,-1.2],[MX,1.9,-1.2],[MX,1.9,-.6],undefined,.2);
  const cam=G.cam=new Mesh();cam.ball('beige',-.3,1.245,-1.66,.035,.035,.035,8,6);cam.box('beige',-.33,1.2,-1.69,.06,.02,.06,{solid:false});cam.tube('black',[[-.3,1.245,-1.632,.016],[-.3,1.245,-1.62,.016]],6);cam.quad('black',[-.312,1.233,-1.62],[-.288,1.233,-1.62],[-.288,1.257,-1.62],[-.312,1.257,-1.62]);cam.bake().up();
  G.led=one('white',[-.281,1.262,-1.63],[-.272,1.262,-1.63],[-.272,1.271,-1.63],[-.281,1.271,-1.63]);G.monled=one('white',[-.143,.806,-1.588],[-.133,.806,-1.588],[-.133,.812,-1.588],[-.143,.812,-1.588]);
  const bl=G.lump=new Mesh();bl.ball('blanket',-1.68,.5,.95,.22,.2,.62,8,8);bl.ball('blanket',-1.68,.5,1.5,.15,.17,.17,8,6);bl.bake().up();
  // the player, facing +z in model space
  const body=(sit)=>{const m=new Mesh();const y=sit?.5:.92;
    m.tube('hood',[[0,y,0,.15],[0,y+.2,.0,.16],[0,y+.42,-.01,.17],[0,y+.52,0,.07]],8,{flat:.75});m.ball('hair',0,y+.68,-.01,.1,.135,.115,8,7);m.ball('skin',0,y+.655,.035,.082,.11,.085,8,6,[.72,.7,.7]);m.ball('hair',0,y+.735,.045,.085,.06,.075,8,5);for(const q of[-1,1]){m.box('black',q*.034-.011,y+.665,.1,.022,.011,.014,{solid:false,tint:[1,1,1]});m.box('hair',q*.034-.014,y+.684,.1,.028,.006,.014,{solid:false})}m.box('jean',-.018,y+.603,.1,.036,.006,.012,{solid:false,tint:[.9,.5,.4]});m.box('skin',-.009,y+.63,.11,.018,.035,.02,{solid:false,tint:[.9,.88,.88]});m.ball('hood',0,y+.53,-.07,.12,.08,.07,8,5);
    for(const q of[-1,1]){if(sit){m.tube('hood',[[q*.17,y+.43,0,.06],[q*.24,y+.2,.06,.05],[q*.13,y+.24,.32,.04]],6);m.ball('skin',q*.12,y+.245,.36,.035,.025,.05,6,4);m.tube('jean',[[q*.09,y,0,.08],[q*.11,y+.0,.38,.065],[q*.11,.08,.42,.05]],6)}
      else{m.tube('hood',[[q*.18,y+.43,0,.06],[q*.23,y+.15,.02,.05],[q*.22,y-.08,.07,.04]],6);m.ball('skin',q*.22,y-.12,.08,.035,.06,.035,6,4);m.tube('jean',[[q*.08,y,0,.085],[q*.09,.5,.01,.07],[q*.09,.03,0,.05]],6)}m.ball('plastic',q*.1,.04,sit?.47:.05,.05,.04,.11,6,4)}
    return m.bake(V.model(-.3,0,-.7,Math.PI)).up()};G.sit=body(true);G.stand=body(false);
  // the Resident: never the same shape twice
  const r=seeded(91);G.res=[0,1,2,3,4].map(k=>{const m=new Mesh(),a=(r()-.5),b=(r()-.5),h=1.62+k*.05,ti=[1,1,1];
    m.tube('res',[[a*.1,.92,0,.1],[a*.2,1.2,.02,.11],[a*.12,h-.1,.04,.16],[0,h+.03,.06,.09],[b*.04,h+.16,.09,.055]],8,{flat:.6,tint:ti});
    for(const q of[-1,1]){m.tube('res',[[q*.07,.95,0,.07],[q*(.09+a*.1),.5,.04*k-.05,.045],[q*.1,0,0,.04]],6);
      const e=q*(.22+r()*.12);m.tube('res',[[q*.15,h-.08,.04,.05],[e,1.12+r()*.1,.02,.032],[e+q*.02,.62+r()*.12,.1,.026],[e,.42,.14,.03]],6);
      for(let f=0;f<4;f++)m.tube('res',[[e+(f-1.5)*.018,.46,.14,.009],[e+(f-1.5)*.03+(r()-.5)*.03,.2+r()*.08,.17,.004]],4)}
    const X=b*.06,Y=h+.05,HW=.15,HH=.56+k*.02,N=7,M=9; // head: the photograph wrapped on a curved, stretched patch
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const P=(u,v)=>{const x=(u-.5)*2;return[X+x*HW+Math.sin(v*3)*a*.1,Y+v*HH,.08+.1*Math.sqrt(Math.max(0,1-x*x))+(1-v)*-.02]};m.quad('face',P(i/N,j/M),P((i+1)/N,j/M),P((i+1)/N,(j+1)/M),P(i/N,(j+1)/M),[i/N,j/M,(i+1)/N,(j+1)/M],1,[1.5,1.5,1.5])}
    return m.bake(V.model(0,0,0,0)).up()});
}

/* ---------- live state ---------- */
let R;
const FRESH=()=>({monOn:true,lamp:true,ceil:false,tv:false,tvFace:0,door:0,doorT:0,ward:0,wardT:0,inner:0,cam:false,led:false,ledLook:0,lump:false,posters:{},clock:null,mirrorMe:true,mirrorFig:null,phase:0,power:1,
  fig:null,seated:true,chair:0,monPage:{t:'',c:null,face:0,desk:false},dim:1});
R=FRESH();
const flick={mon:1,tv:1,lamp:1};
function lightCols(o={}){const p=R.power*R.dim,mo=(o.mon??R.monOn)?flick.mon:0,L=[[1.15,1.5,1.9],[2.1,1.3,.68],[.5,.66,1.05],[1.0,1.18,1.3],[1.25,1.12,.86],[.9,1.2,1.5]];
  const k=[mo*R.dim,(R.lamp?flick.lamp:0)*p,1,(R.tv?flick.tv:0)*R.dim,(R.ceil?flick.lamp:0)*p,R.inner];return new Float32Array(L.flatMap((c,i)=>c.map(v=>v*k[i])))}
function figPlace(f,rebake=true){const m=V.model(f.x,f.y||0,f.z,f.ry);if(rebake)G.res[f.pose].bake(m);f.m=m;return f}
function faceTo(f,x,z){f.ry=Math.atan2(x-f.x,z-f.z);return f}

const TARGETS={main:null,mirror:null,snap:null};
let FOV=1.08;
/* draw everything once from one camera; o:{me, fig, mirrorTex, reflect, fov, photo} */
function pass(t,eye,yaw,pitch,o={}){
  gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);gl.clearColor(.005,.006,.01,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const P=SCENE;gl.useProgram(P.p);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  let v=o.vm||V.view(eye,yaw,pitch);if(o.reflect){const m=new Float32Array(V.I);m[0]=-1;m[12]=2*MX;v=V.mul(v,m)}gl.frontFace(o.reflect?gl.CW:gl.CCW);
  gl.uniformMatrix4fv(P.u.uV,false,v);gl.uniformMatrix4fv(P.u.uPr,false,o.pm||V.persp(o.fov||FOV,t.w/t.h,.05,14));
  gl.uniform3fv(P.u.uL,o.lights||lightCols());gl.uniform3fv(P.u.uAmb,o.amb||[.115*R.dim+.014,.125*R.dim+.016,.165*R.dim+.024]);gl.uniform2f(P.u.uRes,t.w,t.h);gl.uniform1f(P.u.uSnap,o.vm?1:lerp(1,.62,CFG.fx));gl.uniform1f(P.u.uAff,o.vm?.3:.7);gl.uniform1f(P.u.uClip,o.reflect?MX+.002:-99);
  gl.activeTexture(gl.TEXTURE0);gl.uniform1i(P.u.uT,0);
  G.room.draw(P);G.chair.draw(P,V.model(R.chair,0,R.chair*.3+(R.chairZ||0),0));
  G.door.draw(P,V.model(1.85,0,2.1,-R.door*1.45));G.wl.draw(P,V.model(-.68,0,1.51,R.ward*1.9));G.wr.draw(P,V.model(.38,0,1.51,-R.ward*1.7));
  for(const n of['p1','p2','p3'])G[n].draw(P,V.I,{swap:R.posters[n]?{[n]:n+'x'}:null});
  G.night.draw(P,V.I,{unlit:1});
  G.mon.draw(P,V.I,{unlit:R.monOn?1:0,tint:R.monOn?[flick.mon,flick.mon,flick.mon]:[.4,.4,.4]});G.tv.draw(P,V.I,{unlit:R.tv?1:0,tint:R.tv?[1,1,1]:[.5,.5,.5]});
  G.clock.draw(P,V.I,{unlit:1});G.inner.draw(P,V.I,{unlit:R.inner?1:0,tint:R.inner?[1,1,1]:[0,0,0]});
  if(R.cam){G.cam.draw(P);G.led.draw(P,V.I,{unlit:1,tint:R.led?[1,.1,.05]:[.1,.02,.02]})}G.monled.draw(P,V.I,{unlit:1,tint:R.monOn?[.3,1,.3]:[.9,.5,.1]});
  if(R.lump)G.lump.draw(P);
  gl.disable(gl.CULL_FACE);
  if(o.me)G[o.me.vr?'bust':o.me.sit?'sit':'stand'].draw(P,V.model(o.me.x,o.me.y||0,o.me.z,o.me.ry));
  if(o.hands)for(const h of o.hands)h.g.draw(P,h.m);
  for(const f of[o.fig,o.fig2])if(f)G.res[f.pose].draw(P,f.m,{tint:f.tint||[1,1,1]});
  gl.enable(gl.CULL_FACE);
  if(o.mirrorTex)G.mirror.draw(P,V.I,{unlit:1,scr:o.mirrorTex,tint:[.82,.88,.86]});
  gl.bindVertexArray(null)}
/* a "photograph" of the room exactly as it is now */
function snap(eye,yaw,pitch,o={}){const S=TARGETS.snap||(TARGETS.snap=E.target(320,240)),d=R.dim,cz=R.chairZ;if(o.bright)R.dim=1;R.chairZ=0;if(o.me&&o.me.vr)o={...o,me:Math.hypot(o.me.x+.3,o.me.z+.95)<.5?{sit:true,x:-.3,z:-.7,ry:Math.PI}:{x:o.me.x,z:o.me.z,ry:o.me.ry}};pass(S,eye,yaw,pitch,{fov:.95,...o});R.dim=d;R.chairZ=cz;
  const p=new Uint8Array(320*240*4);gl.readPixels(0,0,320,240,gl.RGBA,gl.UNSIGNED_BYTE,p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const c=cv(320,240),im=c.g.createImageData(320,240),b=o.gain||1.5;for(let y=0;y<240;y++)for(let x=0;x<320;x++){const i=(y*320+x)*4,j=((239-y)*320+x)*4,n=(Math.random()-.5)*20,k=1.15-Math.hypot(x/320-.5,y/240-.5)*.8;
      for(let q=0;q<3;q++)im.data[j+q]=(255*Math.pow(p[i+q]/255,.72)*b+n)*k;im.data[j+3]=255}
  c.g.putImageData(im,0,0);if(o.flip){const f=cv(320,240);f.g.scale(-1,1);f.g.drawImage(c,-320,0);return f}return c}
