(() => {
"use strict";
const quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU=Math.PI*2,pi=Math.PI,sin=Math.sin,cos=Math.cos;
const bright="#fff5dc",silver="#d7eef8";
const clamp=n=>Math.max(0,Math.min(1,n)),ease=x=>1-(1-clamp(x))**3;
const atlas=new Image();atlas.src="./crew-punch-v19.webp";
const slots={stake:0,crack:0,umbrella:1,blade:1,stitch:2,arc:3,saw:4,burst:5,relicBurst:5,fusion:5};
const clip=(g,x,y,rx,ry,co,w=0,a=0,b=TAU)=>{
 g.beginPath();g.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,a,b);
 if(w){g.strokeStyle=co;g.lineWidth=w;g.stroke();}
 else{g.fillStyle=co;g.fill();}
};
function poly(g,p,color){
 g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(...p[i]):g.moveTo(...p[i]);
 g.closePath();g.fillStyle=color;g.fill();
}
function line(g,x,y,tx,ty,color,w){
 g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.lineWidth=w;g.strokeStyle=color;g.stroke();
}
function sprite(g,id,x,y,w,h,a,opacity=1,blend=false){
 if(!atlas.complete||!atlas.naturalWidth)return false;
 g.save();g.translate(x,y);g.rotate(a);g.globalAlpha*=opacity;
 if(blend)g.globalCompositeOperation="screen";
 g.drawImage(atlas,id%3*256,Math.floor(id/3)*208,256,208,-w/2,-h/2,w,h);
 g.restore();return true;
}
function glint(g,x,y,r,col,stretch=1){
 if(r<1)return;
 g.save();g.translate(x,y);g.scale(stretch,1);
 poly(g,[[0,-r],[r*.13,-r*.16],[r,0],[r*.12,r*.13],[0,r],[-r*.13,r*.14],[-r,0],[-r*.15,-r*.16]],col);
 poly(g,[[0,-r*.67],[r*.13,0],[0,r*.52],[-r*.13,0]],bright);
 g.restore();
}
function dust(g,x,y,r,colors){
 const grad=g.createRadialGradient(x,y,0,x,y,Math.max(1,r));
 grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);
 clip(g,x,y,r,r,grad);
}
function layer(g,f,x,y,u){
 const id=slots[f.shape];if(id==null)return;
 const tier=f.stage||0,base=f.r||34,hot=f.color||(id===0?"#ff9e48":id===1?"#80deff":id===2?"#ee5280":id===3?"#bbe573":"#ffc697");
 const alpha=Math.min(1,(1-u)**1.3*1.29)*(quiet?.68:1);
 const reach=Math.hypot((f.tx??f.x)-f.x,(f.ty??f.y)-f.y),a=reach?Math.atan2(f.ty-f.y,f.tx-f.x):(f.angle||0);
 g.save();g.globalAlpha*=alpha;
 if(f.shape==="crack"||f.shape==="blade"){
  const count=f.shape==="blade"?1+Math.floor(tier/2):2+Math.floor(tier/2),q=reach*ease((u+.17)*2.3);
  for(let i=0;i<count;i++){
   const path=Math.max(0,q-i*25);
   if(path<12)continue;
   sprite(g,id,x+cos(a)*path,y+sin(a)*path,37+tier*7,31+tier*5,a,.76,true);
  }
 }else if(id===0){
  const r=Math.max(28,base*(1.28+.27*ease(u)+tier*.066));
  dust(g,x,y,r*.7,["#6f493c6c","#48374500"]);
  sprite(g,0,x+cos(a)*r*.05,y-7-u*12,2*r,1.44*r,a*.23,1,false);
  if(tier>2)sprite(g,0,x-cos(a)*r*.71,y-sin(a)*r*.57,1.27*r,1.02*r,a*.4,.45,true);
 }else if(id===1){
  const r=base*(.78+.22*ease(u));
  sprite(g,1,x+cos(a)*r*.52,y+sin(a)*r*.52,r*(1.02+tier*.08),r*(1.34+tier*.10),a-.08+u*.14,.94,true);
 }else if(id===2||id===3){
  const q=reach>3?reach*(.64+.36*ease((u+.16)*2)):rFallback(base);
  const tx=x+cos(a)*q,ty=y+sin(a)*q;
  sprite(g,id,x+cos(a)*q*.48,y+sin(a)*q*.48,q*1.22,(id===3?39:30)+tier*8,a,.87,true);
  if(u<.6)glint(g,tx,ty,(11+tier*3)*(1-u),hot,.85);
 }else if(id===4){
  const q=reach*ease((u+.11)*2.37),sx=x+cos(a)*q,sy=y+sin(a)*q;
  sprite(g,4,sx,sy,37+tier*7,37+tier*7,quiet?.2:u*7,1,false);
 }else{
  const q=base*(.61+.52*ease(u)),burst=f.shape==="fusion";
  sprite(g,5,x,y,q*(burst?1.76:1.27),q*(burst?1.05:.93),quiet?.23:u*.7,.80,true);
 }
 g.restore();
}
const rFallback=base=>Math.max(28,base);
function contact(g,o,x,y,u){
 const hot=o.color||"#e9a063",r=o.r;
 g.save();g.globalAlpha*=Math.min(1,(1-u)*1.65)*(quiet?.70:1);
 const a=o.a,d=(o.tier+2)*2+u*6;
 if(u<.61){
  const n=(o.killed?23:13)+(o.tier||0)*5;
  if(!sprite(g,5,x+cos(a)*3,y+sin(a)*3,n*(1+.24*u),n, a,.86,true))
   glint(g,x,y,n*.55*(1-u),hot);
  clip(g,x,y,r*(.54+u*1.52),r*(.36+u*.91),hot+"a0",1.15);
 }
 for(let i=0;i<(o.killed?10:5);i++){
  const ang=a+(i%2?1:-1)*(i*.27+.12),q=r*.45+ease(u)*(8+(i%5)*4),s=(1-u)*d;
  const px=x+cos(ang)*q,py=y+sin(ang)*q-u*(i%3)*3;
  line(g,px,py,px-cos(ang)*s,py-sin(ang)*s,i%3?hot:bright,1.3);
 }
 g.restore();
}
function windup(g,p,x,y,u){
 if(u<0||u>.8||quiet)return;
 const a=p.angle,n=(1-u)*(.43+.48*ease(u*3)),k=p.shape==="umbrella"?17:11;
 g.save();g.globalAlpha*=n;g.translate(x,y-14);g.rotate(a);
 for(let i=0;i<3;i++)line(g,-k-i*2,-5+i*5,5+u*8,-4+i*5,p.shape==="stitch"?"#ff658d":"#aabac4",1.15);
 g.restore();
}
function fall(g,art,o,x,y,u,t){
 const e=o.e,r=e.r||11;
 g.save();g.globalAlpha*=(1-u)**1.55*(quiet?.63:.92);
 const d=ease(u)*(quiet?3:8+o.tier*5),a=o.a;
 g.translate(x+cos(a)*d,y+sin(a)*d);
 g.rotate(quiet?0:sin(u*1.5)*.23*(cos(a)<0?-1:1));
 g.scale(1+u*.13,1-u*.45);
 if(u<.63&&art?.enemy)art.enemy(g,e.kind,0,0,r,e.face,t,u<.18?.14:0);
 g.restore();
}
function orbit(g,o,x,y,time){
 const r=o.r,col=o.color,outer=o.id==="steel1",a=o.angle,dir=outer?-1:1,spin=quiet?.16:time*16*dir;
 g.save();g.translate(x,y);
 if(!quiet)clip(g,0,0,r,r,col+"31",.85);
 for(let i=0;i<o.n;i++){
  const angle=a+TAU*i/o.n,w=9+(o.tier||0)*.85;
  const from=angle-dir*.56,to=angle;
  clip(g,0,0,r,r,col+"59",w*.70,Math.min(from,to),Math.max(from,to));
  clip(g,0,0,r,r,col+"b4",1.8,Math.min(from,to),Math.max(from,to));
  g.save();g.translate(cos(angle)*r,sin(angle)*r);
  if(!sprite(g,4,0,0,w*3.6,w*3.6,spin,.94,false)){
   g.rotate(spin);
   const tooth=Array.from({length:24},(_,j)=>{const q=j*TAU/24,v=w*(j%3?.79:1);return [v*cos(q),v*sin(q)];});
   poly(g,tooth,silver);clip(g,0,0,w*.71,w*.71,"#4a5962");clip(g,0,0,w*.24,w*.24,col);
  }
  g.restore();
 }
 g.restore();
}
window.CrewPunch={layer,contact,windup,fall,orbit,atlas};
})();
