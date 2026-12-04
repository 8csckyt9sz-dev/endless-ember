/* The wet street is a material, not a backdrop: opaque chips, reflected highlights and steel. */
(() => {
'use strict';
const TAU=2*Math.PI, sin=Math.sin, cos=Math.cos, PI=Math.PI;
const sat=a=>Math.max(0,Math.min(1,a));
const ease=a=>1-(1-sat(a))**3;
const mix=(a,b,t)=>a+(b-a)*t;
const noise=(k,s)=>{let z=Math.imul(k+371,0x9e3779b1)^s;z=Math.imul(z^(z>>>16),0x45d9f3b);return ((z^(z>>>16))>>>0)/4294967296;};
const seed=f=>(f.x*137+f.y*911+f.until*397)|0;
const lightMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function stroke(g,paint,weight){g.strokeStyle=paint;g.lineWidth=weight;g.stroke()}
function fill(g,paint){g.fillStyle=paint;g.fill()}
function path(g,points,close=false){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath()}
function oval(g,x,y,rx,ry,paint){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);fill(g,paint)}
function reflection(g,r,strength,red=false){
 if(strength<=.01)return;
 g.save();g.globalAlpha*=strength;
 const l=g.createRadialGradient(0,0,1,0,0,r); l.addColorStop(0,red?'#cf243d64':'#ffc48477');l.addColorStop(.52,red?'#8a112d56':'#cf7b3b44');l.addColorStop(1,'#0000');
 oval(g,0,0,r,r,l);g.restore();
}
function rubble(g,f,a,q){
 const r=f.r,s=seed(f),front=ease(a),reach=r*(.12+front*.88);
 g.lineJoin='bevel';reflection(g,r*.83,(1-a)**2*(f.life>.45?.82:.51));
 for(let i=0;i<(f.life>.45?9:6);i++){
  const angle=i*TAU/9+noise(i,s)*1.05;
  const len=reach*(.54+noise(i+96,s)*.46), cap=noise(i+11,s)>.6;
  g.save();g.rotate(angle);g.globalAlpha*=q;
  const k=(noise(i+19,s)-.5)*len*.28;
  path(g,[[3,0],[len*.27,k*.7],[len*.42,k*.44],[len*.67,k-3],[len*.81,k+2],[len,k]],false);
  stroke(g,'#070a0cdb',1.9+q*1.5);
  if(cap){path(g,[[len*.4,k*.44],[len*.57,k*1.9],[len*.68,k*2.12]]);stroke(g,'#151311',1.5);}
  path(g,[[5,1],[len*.27,k*.7+1],[len*.42,k*.44+1],[len*.67,k-2],[len*.81,k+3]]);
  stroke(g,'#ad865da0',.75);
  g.restore();
 }
 if(a<.48){
  g.save();g.globalAlpha*=1-a/.48;
  for(let i=0;i<9;i++){
   const j=i*TAU/9+noise(140+i,s)*.27;
   g.beginPath();g.arc(0,0,Math.max(1,reach),j,j+.18+noise(i+56,s)*.35);
   stroke(g,i%2?'#ffe7bfaa':'#bccbd1ab',1+a*4);
  }
  g.restore();
 }
 if(a<.30){
  g.save();g.globalAlpha*=(1-a/.30)*.8;
  oval(g,0,0,7+15*a,2.4+4*a,'#fff4d0');g.restore();
 }
 for(let i=0;i<(lightMotion?8:24);i++){
  const ang=i*2.399+noise(i,s)*.8, v=(.34+noise(i+32,s)*.66)*r;
  const x=cos(ang)*v*front,y=sin(ang)*v*front,up=sin(PI*a)*r*(.10+noise(i+75,s)*.33);
  const d=.6+noise(i+40,s)*3.1, spin=ang+a*(i%2?8:-8);
  g.save();g.translate(x,y-up);g.rotate(spin);g.globalAlpha*=q;
  path(g,[[-d,-d*.25],[d*.18,-d],[d,d*.10],[d*.38,d*.72],[-d*.73,d*.54]],true);
  fill(g,i%3===0?'#bd9980':'#534941');stroke(g,i%3===0?'#e9bc8a':'#76685d',.65);
  g.restore();
 }
}
function fault(g,f,dx,dy,a,q,s){
 const len=Math.hypot(dx,dy);if(len<.25)return;
 g.rotate(Math.atan2(dy,dx));const n=8, pts=[[0,0]];
 for(let i=1;i<=n;i++){
  const t=i/n, lead=ease(a*2.5);
  if(t>lead){const prev=pts.at(-1),k=(lead-(i-1)/n)*n;pts.push([len*lead,mix(prev[1],i===n?0:(noise(i,s)-.5)*16,k)]);break;}
  pts.push([len*t,i===n?0:(noise(i,s)-.5)*16]);
 }
 g.globalAlpha*=q;
 path(g,pts);stroke(g,'#0b0909da',7);stroke(g,'#754726',3.5);
 const x=len*ease(a*2.5);
 const grad=g.createLinearGradient(Math.max(0,x-42),0,x+.5,0);
 grad.addColorStop(0,'#c9793000');grad.addColorStop(.82,'#ecaf6fc9');grad.addColorStop(1,'#ffe8ab');
 stroke(g,grad,1.8);
 for(let i=0;i<7;i++){
  const l=x-i*6;if(l<0)break;
  const y=(noise(i+62,s)-.5)*25*ease(a*2);
  g.beginPath();g.moveTo(l,y);g.lineTo(l-2.5,y+2.7);stroke(g,i%3?'#d39b67aa':'#ffe3ac',1.3);
 }
}
function sweptSteel(g,f,a,q,s){
 const r=f.r, center=f.angle+f.arc*(a*.74-.28);
 const start=Math.max(f.angle-f.arc*.5,center-f.arc*.29);
 const end=Math.min(f.angle+f.arc*.5,center+f.arc*.14);
 if(end<=start)return;
 g.rotate(center);
 const from=start-center,to=end-center;
 const r1=r*(.91+.09*sin(a*PI));
 const grad=g.createLinearGradient(r1*cos(from),r1*sin(from),r1*cos(to)+.1,r1*sin(to));
 grad.addColorStop(0,'#3c506200');grad.addColorStop(.41,'#647c9299');grad.addColorStop(.78,'#a4bacee8');grad.addColorStop(1,'#fff4d6');
 g.globalAlpha*=q;
 g.beginPath(); g.arc(0,0,r1,from,to);g.quadraticCurveTo(r1*.78*cos(to+.05),r1*.78*sin(to+.05),r1*.62*cos(to-.11),r1*.62*sin(to-.11));
 g.quadraticCurveTo(r1*.70*cos((to+from)/2),r1*.70*sin((to+from)/2),r1*cos(from),r1*sin(from));g.closePath();
 fill(g,grad);
 g.beginPath();g.arc(0,0,r1,from,to);stroke(g,grad,1.65);
 g.beginPath();g.arc(0,0,r1*.71,from*.67,to-.074);stroke(g,'#c9dce0a0',.7);
 for(let i=0;i<12;i++){
  const ang=mix(from,to,noise(i,s)), rad=r1*(.69+noise(i+40,s)*.47);
  g.beginPath();g.arc(0,0,rad,ang-.018-a*.075,ang+.012);stroke(g,i%3===0?'#f0ceb4c2':'#d7e3f4ab',.7+noise(i-44,s));
 }
}
function blade(g,dx,dy,a,q,s){
 const len=Math.hypot(dx,dy);if(len<.25)return;
 g.rotate(Math.atan2(dy,dx));const x=mix(5,len,ease(a));
 const tail=Math.max(0,x-(16+18*q));
 g.globalAlpha*=q*q;
 const grad=g.createLinearGradient(tail,0,Math.max(tail+1,x),0);
 grad.addColorStop(0,'#63889e00');grad.addColorStop(.74,'#9ac8dab0');grad.addColorStop(1,'#fff6db');
 path(g,[[tail,0],[x-6,-2.4],[x+2,-.7],[x-5,2.7]],true);fill(g,grad);
 path(g,[[tail+2,0],[x-3,0]]);stroke(g,grad,1);
}
function thread(g,f,dx,dy,a,q,s){
 const len=Math.hypot(dx,dy);if(len<.25)return;
 g.rotate(Math.atan2(dy,dx));
 const dst=len*ease(a*3), tight=1-sat(a*4), slack=sin(a*PI*3.1)*(1-a)*4;
 g.globalAlpha*=q**.62;
 const def=(shift)=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(dst*.3,shift+slack+7*tight,dst*.64,-shift*.5-slack, dst,0)};
 def(1);stroke(g,'#140810ed',3.8);stroke(g,'#960e33',2.25);
 def(-1.15);stroke(g,'#ff566e',1.25);
 def(2.4);stroke(g,'#ffa59aba',.65);
 const travel=(.24+.76*a)*dst;
 g.beginPath();g.moveTo(Math.max(0,travel-14),.6);g.lineTo(travel,.1);stroke(g,'#ffd9b6e5',1.1);
 g.save();g.translate(dst,0);g.globalAlpha*=ease(a*3);
 for(let i=0;i<3;i++){g.save();g.rotate(i*PI/3+.4);g.beginPath();g.ellipse(0,0,3+a*1.6,1,0,0,TAU);stroke(g,i%2?'#f56576':'#b31c43',.8);g.restore()}
 g.restore();
}
function trim(g,f,a,q,s){
 // Pressure throws off a handful of rain lines rather than a solid aura.
 g.globalAlpha*=q*q;
 for(let i=0;i<22;i++){
  const n=noise(i,s),ang=i*2.399+n*.28,r=f.r*mix(.62,.99,ease(a))+n*8;
  const x=cos(ang)*r,y=sin(ang)*r, l=2+noise(i+50,s)*7;
  path(g,[[x,y],[x-l*cos(ang-.3),y-l*sin(ang-.3)]]);
  stroke(g,i%6?'#bed2de91':'#f7d7a9c6',i%6?.7:1.35);
 }
}
function reel(g,f,a,q,s){
 reflection(g,f.r*.62,q*.64,true);g.globalAlpha*=q*q;
 for(let i=0;i<15;i++){
  const th=i*TAU/15,r=f.r*(.18+.50*ease(a))*mix(.52,1,noise(i,s));
  g.beginPath();g.arc(0,0,r,th+a*1.2,th+a*1.2+.21+noise(i+4,s)*.55);
  stroke(g,i%4===0?'#ffba9f':'#de3157d4',i%4===0?1.05:.7);
 }
}
function effect(g,hero,f,x,y,dx,dy,a){
 if(f.kind==='text')return false;
 const s=seed(f),q=(1-a)**.85;
 g.save();g.translate(x,y);g.lineCap='round';
 if(f.kind==='ring'){
  if(f.color==='#ff5d76'){
   g.globalAlpha*=q*q;g.strokeStyle='#b33843';
   for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,18+a*16,i*TAU/3+.5,i*TAU/3+1.5);stroke(g,'#c54553',1.7);}
  }else if(hero==='gantetsu')rubble(g,f,a,q);
  else if(hero==='shigure')trim(g,f,a,q,s);
  else reel(g,f,a,q,s);
 }else if(f.kind==='slash')sweptSteel(g,f,a,q,s);
 else if(f.kind==='line'){
  if(hero==='gantetsu')fault(g,f,dx,dy,a,q,s);
  else if(hero==='shigure')blade(g,dx,dy,a,q,s);
  else thread(g,f,dx,dy,a,q,s);
 }else if(f.kind==='spark'){
  const k=ease(a),yy=f.dy*k-sin(a*PI)*5;
  g.globalAlpha*=q;path(g,[[f.dx*k,yy],[f.dx*k-f.dx*.11,yy-f.dy*.12]]);
  stroke(g,f.color,1.25+q*1.15);
 }else{g.restore();return false;}
 g.restore();return true;
}
function guard(g,x,y,r,progress,time,face){
 // Skim the rim of the umbrella already in the character sprite.
 g.save();
 const flip=cos(face)<0?-1:1;
 g.translate(x-3*flip,y-49);g.scale(flip,1);
 const opening=ease(progress*5),timeShift=lightMotion?0:time*10;
 for(let i=0;i<3;i++){
  const a=-2.8+i*.39,b=a+.37+opening*.12;
  const width=18+i*4+opening*2;
  g.beginPath();g.ellipse(0,0,width,width*.65,.39,a,b);
  stroke(g,i===1?'#e7e9dddf':'#93b7c499',i===1?1.4:.95);
 }
 for(let i=0;i<(lightMotion?5:10);i++){
  const u=((i*.618+timeShift*.032)%1),a=-2.95+i*.217;
  const inner=19+u*19,xx=cos(a)*inner,yy=sin(a)*inner*.70;
  path(g,[[xx,yy],[xx+cos(a)*2.7,yy+sin(a)*4.6]]);
  stroke(g,i%3===0?'#e8cca6ce':'#b9d4df96',.7+u*.7);
 }
 g.restore();
}
function anchor(g,hero,x,y,t,born,until){
 const a=sat((t-born)*8),fade=sat((until-t)*3.4);
 g.save();g.translate(x,y);g.globalAlpha*=fade;
 if(hero==='gantetsu'){
  oval(g,1,2,9,3.4,'#080808c0');const y=-10+(1-a)*12;
  path(g,[[-2,2],[-3,y],[1,y-1.4],[3,y+.4],[2,2]],true);fill(g,'#4d443d');stroke(g,'#a5927d',.8);
  path(g,[[-3,y],[-1,y-2],[3,y-1.5],[4,y+.4],[1,y+1]],true);fill(g,'#b59e83');stroke(g,'#e2c49a',.7);
 }else{
  oval(g,0,1.2,6.7,2.5,'#1d080c9e');
  g.rotate(.76);for(let i=0;i<2;i++){g.beginPath();g.ellipse(0,0,5.2,1.8,i*PI/2,0,TAU);stroke(g,i?'#ff7182':'#a62746',1.05);}
  oval(g,0,0,1.2,1.15,'#ffad9b');
 }
 g.restore();
}
function link(g,anchors,cx,cy,loop){
 const n=anchors.length;
 g.save();g.lineCap='round';
 for(let i=0;i<n-(loop?0:1);i++){
  const a=anchors[i],b=anchors[(i+1)%n],x=a.x+cx,y=a.y+cy,dx=b.x-a.x,dy=b.y-a.y;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.54,y+dy*.54+3.5,x+dx,y+dy);
  stroke(g,'#160911b9',2.6);stroke(g,'#de3a5aad',1.15);
 }
 g.restore();
}
function onGround(hero,f){
 return (hero==='gantetsu' && (f.kind==='line'||(f.kind==='ring'&&f.color!=='#ff5d76'))) ||
        (hero==='io' && (f.kind==='line'||(f.kind==='ring'&&f.color!=='#ff5d76')));
}
window.CrewFX=Object.freeze({effect,guard,anchor,link,onGround});
})();
