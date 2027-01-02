// The tracking camera from my CAD, drawn as a line drawing. It turns to follow the pointer.
(async()=>{
const cv=document.getElementById('cam'),hero=cv.closest('.open');
const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const buf=await(await fetch('camera.bin')).arrayBuffer();
const [nv,ni]=new Uint32Array(buf,0,2),P=8,N=P+nv*6,I=N+nv*4;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return p};
// Pass 1 stores the surface direction, depth and part number. Pass 2 draws a line wherever those change.
const A=prog(`attribute vec3 p;attribute vec4 n;uniform vec4 s;uniform vec3 R,U,D;uniform vec3 a;varying vec3 q;varying float d,k;
vec3 rz(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 rx(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
void main(){vec3 v=p/100.,m=n.xyz;float g=floor(n.w/32.);k=n.w-g*32.;
const vec3 T=vec3(0,0,95),G=vec3(0,-70.15,0);
if(g==2.){v=rx(v-T,a.y)+T;m=rx(m,a.y);}
if(g==3.){v=rz(v-G,a.z)+G;m=rz(m,a.z);}
if(g>0.){v=rz(v,a.x);m=rz(m,a.x);}
v.z+=82.;d=dot(v,D);float w=1.-d/1500.;q=vec3(dot(m,R),dot(m,U),dot(m,D));
gl_Position=vec4(dot(v,R)*s.x+s.z*w,dot(v,U)*s.y+s.w*w,-d/400.*w,w);}`,
`precision highp float;varying vec3 q;varying float d,k;void main(){vec3 m=normalize(q);if(m.z<0.)m=-m;gl_FragColor=vec4(m.xy*.5+.5,d/640.+.5,(k+.5)/32.);}`);
const B=prog(`attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}`,
`precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 e;uniform float w;
float df(vec4 a,vec4 b){float i=step(.5/32.,abs(a.a-b.a))*(1.-step(17.9/32.,min(a.a,b.a))*step(max(a.a,b.a),19.9/32.));return max(i,max(smoothstep(.16,.3,length(a.xy-b.xy)),smoothstep(.02,.035,abs(a.b-b.b))));}
void main(){vec4 o=vec4(0);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 c=u+(vec2(i,j)-.5)*e;vec2 r=e*w*.5;
vec4 s=texture2D(t,c);float l=max(df(texture2D(t,c-r),texture2D(t,c+r)),df(texture2D(t,c+vec2(-r.x,r.y)),texture2D(t,c+vec2(r.x,-r.y))));
float in_=step(.001,s.a),k=floor(s.a*32.);vec2 m=s.xy*2.-1.;float z=sqrt(max(0.,1.-dot(m,m)));
float li=clamp(dot(vec3(m,z),normalize(vec3(-.5,.75,.5))),0.,1.);
vec3 f=mix(vec3(.083,.13,.243),vec3(.17,.25,.43),li*li);if(k>=18.&&k<20.)f=vec3(.83,.89,.97);
o+=mix(vec4(f,1)*in_,vec4(.83,.89,.97,1),l);}gl_FragColor=o*.25;}`);
const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(buf,P,nv*10),gl.STATIC_DRAW);
const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(buf,I,ni*2),gl.STATIC_DRAW);
const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const un=(p,...k)=>Object.fromEntries(k.map(x=>[x,gl.getUniformLocation(p,x)])),ua=un(A,'s','R','U','D','a'),ub=un(B,'t','e','w'),an=gl.getAttribLocation(A,'n');
const tex=gl.createTexture(),rb=gl.createRenderbuffer(),fb=gl.createFramebuffer();
let W=0,H=0,X=0,Y=0,scale=1,dirty=true;
const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=Math.round(r.width*d);H=Math.round(r.height*d);if(!W)return;cv.width=W;cv.height=H;X=W*2;Y=H*2;
gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,X,Y,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,X,Y);
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
scale=Math.min(W/d/385,H/d/488);dirty=true};
// Viewpoint
const az=.5,el=.42,D=[Math.sin(az)*Math.cos(el),-Math.cos(az)*Math.cos(el),Math.sin(el)],R=[Math.cos(az),Math.sin(az),0],U=[-Math.sin(az)*Math.sin(el),Math.cos(az)*Math.sin(el),Math.cos(el)];
let pan=.5,tilt=-.3,vp=0,vt=0,tp=pan,tt=tilt,last=-1e9,seen=true,prev=0;
const look=(dx,dy)=>{const v=[0,1,2].map(i=>D[i]*300+R[i]*dx+U[i]*dy);tp=Math.atan2(v[0],-v[1]);tt=-Math.max(-.45,Math.min(.95,Math.atan2(v[2],Math.hypot(v[0],v[1]))))};
const point=e=>{const r=cv.getBoundingClientRect(),d=Math.cos(el)*177*scale;look((e.clientX-r.left-r.width/2)/scale,-(e.clientY-r.top-r.height/2+d)/scale);last=performance.now()};
addEventListener('pointermove',point,{passive:true});addEventListener('pointerdown',point,{passive:true});
const draw=()=>{dirty=false;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,X,Y);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
gl.useProgram(A);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,4,gl.BYTE,false,0,nv*6);
const c=cv.clientWidth,h=cv.clientHeight;gl.uniform4f(ua.s,2*scale/c,2*scale/h,0,0);gl.uniform3fv(ua.R,R);gl.uniform3fv(ua.U,U);gl.uniform3fv(ua.D,D);gl.uniform3f(ua.a,pan,tilt,pan*6);
gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_SHORT,0);
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(an);gl.useProgram(B);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
gl.uniform1i(ub.t,0);gl.uniform2f(ub.e,1/X,1/Y);gl.uniform1f(ub.w,2.9*W/c);gl.drawArrays(gl.TRIANGLES,0,3)};
const tick=t=>{if(seen&&W){const s=Math.min(.04,(t-prev)/1e3);if(!still&&t-last>3500)look(300*Math.sin(t/2600),150*Math.sin(t/3700)+60);
if(still){if(pan!=tp||tilt!=tt){pan=tp;tilt=tt;dirty=true}}else{vp+=((tp-pan)*70-vp*15)*s;vt+=((tt-tilt)*70-vt*15)*s;pan+=vp*s;tilt+=vt*s;if(Math.abs(vp)+Math.abs(vt)>.0006)dirty=true}
if(dirty)draw()}prev=t;requestAnimationFrame(tick)};
new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(cv);
size();draw();hero.classList.add('live');requestAnimationFrame(tick);
})().catch(()=>{});
