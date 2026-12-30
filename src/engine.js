'use strict';
/* ENGINE: a very small PS1-flavoured WebGL2 renderer.
   Vertices snap to the pixel grid, textures are mapped (mostly) affinely, and
   shadows are baked per vertex for each of six lights so lights can change live. */
const V={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
  persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
  fwd(y,p){return[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)]},
  view(e,y,p){const f=V.fwd(y,p),r=[Math.cos(y),0,Math.sin(y)],
    u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);
    return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,d(r),d(u),-d(f),1])},
  model(x,y,z,ry){const c=Math.cos(ry),s=Math.sin(ry);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,x,y,z,1])},
  pt(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]},
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  norm(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},
  rigidInv(m){const t=[m[12],m[13],m[14]],d=i=>-(m[i]*t[0]+m[i+1]*t[1]+m[i+2]*t[2]);return new Float32Array([m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,d(0),d(4),d(8),1])},
  I:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

const glc=document.getElementById('gl');
const gl=glc.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'});
const E={tex:{},blockers:[],
  prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);
      gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(h);
      if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    ['aP','aU','aC','aA','aB'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);
    const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}
    return{p,u}},
  texture(name,src,smooth){const t=E.tex[name]||(E.tex[name]=gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    const f=smooth?gl.LINEAR:gl.NEAREST;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);return t},
  target(w,h){const f=gl.createFramebuffer(),t=gl.createTexture(),d=gl.createRenderbuffer();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
    for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);return{f,t,d,w,h}},
  free(t){if(t){gl.deleteFramebuffer(t.f);gl.deleteTexture(t.t);gl.deleteRenderbuffer(t.d)}},
  hit(o,d,max){ // is the segment o + d*[0..max] blocked by any box?
    for(const b of E.blockers){let a=1e-4,z=max;for(let i=0;i<3;i++){const inv=1/(d[i]||1e-9);let t0=(b[i]-o[i])*inv,t1=(b[i+3]-o[i])*inv;
        if(t0>t1){const q=t0;t0=t1;t1=q}if(t0>a)a=t0;if(t1<z)z=t1;if(a>z)break}
      if(a<=z)return true}return false}
};

const LIGHTS=[ // monitor, desk lamp, moon, television, ceiling, wardrobe
  {p:[-.3,1,-1.5],d:[0,-.05,1],k:.55,r:.13,n:5},
  {p:[-.86,1.12,-1.7],d:[.25,-1,.45],k:1.1,r:.03,n:3,cone:.1},
  {p:[4.5,3.3,1],k:0,r:.05,n:3},
  {p:[1.42,.78,-1.33],d:[-.62,0,.78],k:.5,r:.12,n:4},
  {p:[.1,2.3,.1],k:.16,r:.1,n:4},
  {p:[-.15,1.05,1.42],d:[0,0,-1],k:.5,r:.1,n:4}
];

class Mesh{
  constructor(){this.g={};this.T=null}
  at(x,y,z,ry,fn){const o=this.T,m=V.model(x,y,z,ry);this.T=o?V.mul(o,m):m;fn(this);this.T=o;return this}
  grp(t){return this.g[t]||(this.g[t]={v:[],n:[],i:[]})}
  tp(p){return this.T?V.pt(this.T,p):p}
  quad(t,a,b,c,d,uv=[0,0,1,1],cell=.3,tint=[1,1,1]){
    [a,b,c,d]=[a,b,c,d].map(p=>this.tp(p));const g=this.grp(t),n=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));
    const nu=Math.max(1,Math.ceil(Math.hypot(...V.sub(b,a))/cell)),nv=Math.max(1,Math.ceil(Math.hypot(...V.sub(d,a))/cell)),s=g.v.length/8;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=[0,1,2].map(k=>lerp(lerp(a[k],b[k],u),lerp(d[k],c[k],u),v));
      g.v.push(...p,lerp(uv[0],uv[2],u),lerp(uv[1],uv[3],v),...tint);g.n.push(...n)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=s+j*(nu+1)+i,w=nu+1;g.i.push(q,q+1,q+w+1,q,q+w+1,q+w)}
    return this}
  /* box from min corner; o:{s: texture repeats per metre, cell, tint, skip:'faces', tex:{face:name}, solid:true casts shadow} */
  box(t,x,y,z,w,h,d,o={}){const X=x+w,Y=y+h,Z=z+d,F={
      F:[[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],w,h],B:[[X,y,z],[x,y,z],[x,Y,z],[X,Y,z],w,h],
      R:[[X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z],d,h],L:[[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],d,h],
      T:[[x,Y,Z],[X,Y,Z],[X,Y,z],[x,Y,z],w,d],D:[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],w,d]};
    for(const k in F){if(o.skip&&o.skip.includes(k))continue;const f=F[k],ot=o.tex&&o.tex[k];
      this.quad(ot||t,f[0],f[1],f[2],f[3],o.s&&!ot?[0,0,f[4]*o.s,f[5]*o.s]:undefined,o.cell||.25,o.tint)}
    if(o.solid!==false){const c=[];for(const a of[x,X])for(const b of[y,Y])for(const e of[z,Z])c.push(this.tp([a,b,e]));
      E.blockers.push([0,1,2].map(i=>Math.min(...c.map(p=>p[i]))).concat([0,1,2].map(i=>Math.max(...c.map(p=>p[i])))))}
    return this}
  tube(t,pts,seg=6,o={}){ // pts: [x,y,z,radius]
    const g=this.grp(t),s=g.v.length/8,tint=o.tint||[1,1,1],N=pts.length;
    pts.forEach((p,k)=>{const dir=V.norm(V.sub(pts[Math.min(N-1,k+1)],pts[Math.max(0,k-1)])),
        a=V.norm(V.cross(dir,Math.abs(dir[1])>.8?[0,0,1]:[0,1,0])),b=V.cross(dir,a);
      for(let i=0;i<=seg;i++){const w=i/seg*6.2832,c=Math.cos(w),q=Math.sin(w),fl=o.flat||1,n=[0,1,2].map(j=>a[j]*c+b[j]*q*fl);
        const P=this.tp([0,1,2].map(j=>p[j]+n[j]*p[3])),O=this.tp([p[0],p[1],p[2]]);
        g.v.push(...P,i/seg*(o.us||1),k/(N-1),...tint);g.n.push(...V.norm(V.sub(P,O)))}});
    for(let k=0;k<N-1;k++)for(let i=0;i<seg;i++){const q=s+k*(seg+1)+i,w=seg+1;g.i.push(q,q+1,q+w+1,q,q+w+1,q+w)}
    return this}
  ball(t,x,y,z,rx,ry,rz,seg=8,rings=6,tint=[1,1,1]){const g=this.grp(t),s=g.v.length/8;
    for(let k=0;k<=rings;k++)for(let i=0;i<=seg;i++){const a=k/rings*Math.PI,b=i/seg*6.2832,n=[Math.sin(a)*Math.sin(b),-Math.cos(a),Math.sin(a)*Math.cos(b)];
      const P=this.tp([x+n[0]*rx,y+n[1]*ry,z+n[2]*rz]);g.v.push(...P,i/seg,k/rings,...tint);g.n.push(...V.norm(V.sub(P,this.tp([x,y,z]))))}
    for(let k=0;k<rings;k++)for(let i=0;i<seg;i++){const q=s+k*(seg+1)+i,w=seg+1;g.i.push(q,q+1,q+w+1,q,q+w+1,q+w)}return this}
  /* work out how much of each light reaches each vertex */
  bake(mat=V.I,ao=false){for(const t in this.g){const g=this.g[t],N=g.v.length/8,L=g.l||(g.l=new Float32Array(N*6));
      for(let i=0;i<N;i++){const p=V.pt(mat,[g.v[i*8],g.v[i*8+1],g.v[i*8+2]]),n0=[g.n[i*3],g.n[i*3+1],g.n[i*3+2]],
          n=[mat[0]*n0[0]+mat[8]*n0[2],n0[1],mat[2]*n0[0]+mat[10]*n0[2]],o=[p[0]+n[0]*.025,p[1]+n[1]*.025,p[2]+n[2]*.025];
        LIGHTS.forEach((l,j)=>{let s=0;for(let k=0;k<l.n;k++){const a=k*2.4,r=l.r*Math.sqrt(k/l.n)*1.3,q=[l.p[0]+Math.cos(a)*r,l.p[1]+Math.sin(a)*r,l.p[2]+Math.sin(a*1.7)*r*(l.d&&!l.cone?0:.7)];
            const dv=V.sub(q,o),D=Math.hypot(...dv),u=[dv[0]/D,dv[1]/D,dv[2]/D];let c=V.dot(n,u)*.85+.15;if(c<=0)continue;
            if(l.d){const e=-V.dot(u,V.norm(l.d));c*=l.cone!==undefined?clamp((e-l.cone)*1.6)+.07:clamp(e*.9+.25)}
            if(c>0&&!E.hit(o,u,D-.01))s+=c/(1+l.k*D*D*2)}
          L[i*6+j]=s/l.n});
        if(ao){let h=0;const K=9;for(let k=0;k<K;k++){const a=k*2.399,z=1-(k+.5)/K*.9,r=Math.sqrt(1-z*z);let v=[Math.cos(a)*r,Math.sin(a)*r,z];
            const up=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],tx=V.norm(V.cross(up,n)),ty=V.cross(n,tx);v=[0,1,2].map(q=>tx[q]*v[0]+ty[q]*v[1]+n[q]*v[2]);
            const e=o.map((x,q)=>x+v[q]*.55);if(E.hit(o,v,.55)||Math.abs(e[0])>2.2||Math.abs(e[2])>2.1||e[1]<0||e[1]>2.5)h++}
          const f=1-h/K*.62;for(let q=5;q<8;q++)g.v[i*8+q]*=f}}
      if(g.lb){gl.bindBuffer(gl.ARRAY_BUFFER,g.lb);gl.bufferSubData(gl.ARRAY_BUFFER,0,L)}}
    return this}
  up(){for(const t in this.g){const g=this.g[t];g.vao=gl.createVertexArray();gl.bindVertexArray(g.vao);
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.v),gl.STATIC_DRAW);
      [[0,3,0],[1,2,12],[2,3,20]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o)});
      g.lb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.lb);gl.bufferData(gl.ARRAY_BUFFER,g.l||new Float32Array(g.v.length/8*6),gl.DYNAMIC_DRAW);
      [[3,4,0],[4,2,16]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,24,o)});
      const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.i),gl.STATIC_DRAW);g.c=g.i.length}
    gl.bindVertexArray(null);return this}
  draw(P,m=V.I,o={}){gl.uniformMatrix4fv(P.u.uM,false,m);gl.uniform1f(P.u.uUnlit,o.unlit||0);gl.uniform1i(P.u.uScr,o.scr?1:0);gl.uniform3fv(P.u.uTint,o.tint||[1,1,1]);
    for(const t in this.g){gl.bindTexture(gl.TEXTURE_2D,o.scr||E.tex[(o.swap&&o.swap[t])||t]);gl.bindVertexArray(this.g[t].vao);gl.drawElements(gl.TRIANGLES,this.g[t].c,gl.UNSIGNED_SHORT,0)}}
}

const SCENE=E.prog(`in vec3 aP;in vec2 aU;in vec3 aC;in vec4 aA;in vec2 aB;
uniform mat4 uM,uV,uPr;uniform vec3 uL[6];uniform vec3 uAmb;uniform vec2 uRes;uniform float uSnap;
out vec3 vU;out vec2 vUp;out vec3 vL;out vec3 vW;out float vD;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vec4 c=uPr*uV*w;vD=c.w;
 if(c.w>.02){vec2 g=uRes*.5*uSnap;c.xy=floor(c.xy/c.w*g+.5)/g*c.w;}
 vU=vec3(aU*c.w,c.w);vUp=aU;
 vL=aC*(uAmb+uL[0]*aA.x+uL[1]*aA.y+uL[2]*aA.z+uL[3]*aA.w+uL[4]*aB.x+uL[5]*aB.y);gl_Position=c;}`,
`in vec3 vU;in vec2 vUp;in vec3 vL;in vec3 vW;in float vD;uniform sampler2D uT;uniform float uUnlit,uClip,uAff;uniform vec3 uTint;uniform vec2 uRes;uniform bool uScr;out vec4 o;
void main(){if(vW.x<uClip)discard;vec2 uv=uScr?gl_FragCoord.xy/uRes:mix(vUp,vU.xy/vU.z,uAff);vec4 t=texture(uT,uv);if(t.a<.5)discard;
 vec3 c=t.rgb*uTint*mix(min(vL,vec3(.95)+.12*vL),vec3(1.),uUnlit);c*=mix(1.,.72,clamp((vD-1.5)/5.,0.,1.));o=vec4(c,1.);}`);

const POST=E.prog(`in vec3 aP;out vec2 v;void main(){v=aP.xy*.5+.5;gl_Position=vec4(aP.xy,0,1);}`,
`in vec2 v;uniform sampler2D uT;uniform vec2 uRes,uOut;uniform float uTime,uFx,uGlitch,uNoise,uBright,uFade,uLow,uVig;uniform vec2 uCen;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bay(vec2 p){ivec2 q=ivec2(p)&3;int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return float(b[q.y*4+q.x])/16.;}
void main(){vec2 c=v-uCen;vec2 uv=v+c*dot(c,c)*.05*uFx;
 float ln=floor(uv.y*uRes.y);float t=floor(uTime*12.);
 float tear=step(1.-uGlitch*.5,h(vec2(floor(ln/7.),t)));uv.x+=tear*(h(vec2(ln,t))-.5)*.09*uGlitch;
 float off=(.0007+.006*uGlitch)*uFx;
 vec3 k=vec3(texture(uT,uv+vec2(off,0)).r,texture(uT,uv).g,texture(uT,uv-vec2(off,0)).b);
 k=pow(k*uBright,vec3(.82));float g=dot(k,vec3(.3,.59,.11));k=mix(vec3(g),k,.82);
 vec2 lp=floor(uv*uRes);k+=(h(lp+fract(uTime)*91.)-.5)*(.045*uFx+uNoise);
 k=mix(k,vec3(h(lp+t)),uNoise*.35);
 k=floor(k*24.+bay(lp))/24.;
 float px=uOut.y/uRes.y;k*=1.-uFx*.2*step(.5,fract(uv.y*uRes.y))*step(1.9,px);
 k*=1.-dot(c,c)*(.9+uLow);k*=1.-uVig*smoothstep(.16,.36,length(c));k*=uFade;
 if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)k=vec3(0);o=vec4(k,1);}`);
const FSQ=new Mesh();FSQ.quad('x',[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],undefined,9);FSQ.up();
