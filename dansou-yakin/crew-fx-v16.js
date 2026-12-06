(() => {
"use strict";
const TAU=Math.PI*2,PI=Math.PI,s=Math.sin,c=Math.cos;
const sat=n=>Math.min(1,Math.max(0,n)),ease=n=>1-(1-sat(n))**3;
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const P={
 stake:['#ff9b43','#ffe3a0','#582c26','#292326'],
 umbrella:['#77ddff','#effcff','#244c67','#222e42'],
 stitch:['#f54275','#ffe1e8','#62233e','#432238'],
 arc:['#a6f04b','#f3ffd0','#3f622c','#233731'],
 saw:['#ff7c32','#fff1b1','#64372b','#292531'],
 burst:['#faad5c','#fff1ce','#5a3a33','#322b39']
};
const tone=(f,key)=>{const p=P[key]||P.burst;return [f.color||p[0],p[1],p[2],p[3]];};
const jet=(f,n)=>{let a=Math.imul((f.x*.37+f.y*.65+f.until*147+(f.seed||0))|0,1597334677)^Math.imul(n+95,461845907);a=Math.imul(a^(a>>>13),2246822519);return ((a^(a>>>16))>>>0)/4294967296;};
function path(g,pts,closed=false){
 g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);if(closed)g.closePath();
}
function fill(g,pts,co){path(g,pts,true);g.fillStyle=co;g.fill();}
function line(g,pts,co,w){path(g,pts);g.strokeStyle=co;g.lineWidth=w;g.stroke();}
function ellipse(g,x,y,r,h,co){
 g.beginPath();g.ellipse(x,y,Math.max(.01,r),Math.max(.01,h),0,0,TAU);
 g.fillStyle=co;g.fill();
}
function glow(g,x,y,r,co,strength=.31){
 if(r<2)return;
 g.save();g.globalAlpha*=strength;
 const grad=g.createRadialGradient(x,y,1,x,y,r);
 grad.addColorStop(0,co);grad.addColorStop(1,co+"00");ellipse(g,x,y,r,r,grad);
 g.restore();
}
function burst(g,f,x,y,rad,n,u,p,stone=false){
 if(rad<2)return;
 const [ink,white,deep]=p;n=Math.min(n,quiet?8:24);
 g.save();g.translate(x,y);
 for(let i=0;i<n;i++){
  const j=jet(f,i),a=i*2.399+j*.6, d=rad*(.22+.78*jet(f,i+31))*ease(u+.1);
  const lift=(stone?19:11)*s(u*PI)*(j+.15);
  const x=c(a)*d,y=s(a)*d*.66-lift,sz=(2.5+j*(stone?8:5))*(1-u*.7);
  g.save();g.translate(x,y);g.rotate(a+u*(stone?6:1));
  if(stone){
    fill(g,[[-sz,-sz*.13],[-sz*.3,-sz*.7],[sz*.7,-sz*.4],[sz,sz*.27],[-sz*.4,sz*.6]],deep);
    fill(g,[[-sz,-sz*.13],[-sz*.3,-sz*.7],[sz*.7,-sz*.4],[sz*.31,-sz*.12]],i%3?ink:white);
  }else fill(g,[[-sz*3,0],[0,-sz*.25],[sz*.6,0],[0,sz*.25]],i%4?ink:white);
  g.restore();
 }
 g.restore();
}
function hotStar(g,x,y,r,ink,white,angle=0){
 if(r<2)return;g.save();g.translate(x,y);g.rotate(angle);
 fill(g,[[0,-r],[r*.16,-r*.15],[r*.72,0],[r*.17,r*.13],[0,r],[-r*.14,r*.17],[-r*.72,0],[-r*.16,-r*.15]],ink);
 fill(g,[[0,-r*.58],[r*.13,-r*.08],[r*.37,0],[r*.12,r*.09],[0,r*.58],[-r*.12,.09*r],[-r*.38,0],[-r*.12,-r*.09]],white);
 g.restore();
}
function crescent(g,r,half,width,co,spin,shift=0){
 if(r<2||r<=width)return;
 g.save();g.rotate(spin);g.translate(shift,0);
 const points=[];for(let i=0;i<=18;i++){const a=-half+i*half/9;points.push([c(a)*r,s(a)*r]);}
 for(let i=18;i>=0;i--){const a=-half+i*half/9,inn=r-width*(.11+.89*s(i*PI/18));points.push([c(a)*inn,s(a)*inn]);}
 fill(g,points,co);g.restore();
}
function fault(g,f,u,tier,p){
 const [ink,white,deep,soil]=p,r=(f.r||42)*(.38+.66*ease(u*1.3+.20));
 g.rotate(f.angle||0);
 g.save();g.scale(1,.68);
 const rg=g.createRadialGradient(0,0,0,0,0,Math.max(2,r));
 rg.addColorStop(0,ink+"93");rg.addColorStop(.40,deep+"8a");rg.addColorStop(1,soil+"00");
 ellipse(g,0,0,r*1.12,r*1.12,rg);
 for(let i=0;i<1+Math.floor(tier/2);i++){
  const rr=r-i*9;if(rr<4)continue;
  g.beginPath();for(let j=0;j<30;j++){const a=j*TAU/30,q=rr*(.91+.15*jet(f,j+17*i));j?g.lineTo(q*c(a),q*s(a)):g.moveTo(q*c(a),q*s(a));}
  if(tier<1&&i===0){
   // At low rank the impact ring breaks apart rather than looking like a spell boundary.
   const q=rr*.94;
   for(let j=0;j<6;j++)if(j%3!==2){
    const a=j*TAU/6;
    g.beginPath();g.arc(0,0,q,a+.19,a+.80);g.strokeStyle=ink+"a0";g.lineWidth=2+u*3;g.stroke();
   }
  }else{g.closePath();g.strokeStyle=i===0?ink+"bd":white;g.lineWidth=i===0?2.6:1.10;g.stroke();}
 }
 g.restore();
 for(let i=0;i<5+tier*2;i++){
  const a=i*2.399+jet(f,i)*.37,q=r*(.53+.44*jet(f,40+i)),d=(jet(f,20+i)-.5)*q*.36;
  g.save();g.rotate(a);g.scale(1,.78);
  const pts=[[2,0],[q*.28,d],[q*.44,-d*.33],[q*.70,d*.62],[q,0]];
  line(g,pts,"#111319",5+u*3);line(g,pts,deep,3.6);line(g,pts,i%4?ink:white,1.55);
  if(tier>=2)line(g,[[q*.44,-d*.33],[q*.65,-d-5],[q*.87,-d*.68-5]],ink,1);
  g.restore();
 }
 burst(g,f,0,0,r*1.30,8+tier*4,u,p,true);
 if(!quiet&&u<.32)hotStar(g,0,0,14*(1-u)+tier*2,ink,white,.45);
}
function steel(g,f,u,tier,p){
 const [ink,white,deep]=p,range=f.r||72,half=(f.arc||PI*.95)/2;
 const reach=range*(.77+.25*ease(u*2)),sw=(u-.33)*.62,width=14+tier*3.4;
 g.rotate((f.angle||0)+sw);
 crescent(g,reach+6,half,width+9,deep+"b0",-.1);
 const steel=g.createLinearGradient(reach-width,0,reach,0);
 steel.addColorStop(0,deep);steel.addColorStop(.68,ink);steel.addColorStop(1,white);
 crescent(g,reach,half,width,steel,0);
 crescent(g,reach+.5,half*.94,2.9,white,0);
 for(let i=1;i<=tier;i++){
  const r=reach-i*(5+u*4);if(r<14)break;
  crescent(g,r,half*(1-i*.07),2.5+(i%2)*4,i%2?ink+"9e":white+"cc",-.045*i,-i*2);
 }
 const n=quiet?7:8+tier*2;
 for(let i=0;i<n;i++){
  const a=-half+(i+.5)*half*2/n,j=jet(f,i+3),r=reach*(.78+(.23+j*.22)*ease(u+.12)),wide=2+j*3+tier*.6;
  g.save();g.rotate(a);
  fill(g,[[r-16-j*10,-wide*.30],[r+8,-wide*.9],[r+3,wide*.75],[r-1,1]],deep);
  fill(g,[[r-15-j*10,-wide*.30],[r+8,-wide*.9],[r+3,0],[r-1,1]],i%3?ink:white);
  g.restore();
 }
}
function ray(g,f,u,tier,p,style){
 const [ink,white,deep]=p,dx=(f.tx??f.x)-f.x,dy=(f.ty??f.y)-f.y,len=Math.hypot(dx,dy);
 if(len<2)return;
 g.rotate(Math.atan2(dy,dx));
 if(style==="crack"){
  const q=len*ease((u+.13)*2.8),w=4+tier*1.6,pts=Array.from({length:11},(_,i)=>[q*i/10,(i===0||i===10)?0:(jet(f,17+i)-.5)*w*4.6]);
  line(g,pts,"#100d16",w*2.9);line(g,pts,deep,w*1.9);line(g,pts,ink,w*.75);line(g,pts,white,Math.max(1,w*.23));
  for(let i=2;i<pts.length-1;i+=2){
   const [x,y]=pts[i],abs=(jet(f,i+70)-.5)*20,d=20+tier*6;
   line(g,[[x,y],[x+d*.42,y+abs],[x+d,y+abs*1.1]],ink,1.6);
   burst(g,f,x,y,18+tier*4,3+tier,u,p,true);
  }
  hotStar(g,q,0,13+tier*3,ink,white,.76);return;
 }
 if(style==="blade"){
  const q=len*ease((u+.05)*2.8),w=7+tier*1.5;
  const n=tier>=3?3:tier>=1?2:1;
  for(let i=0;i<n;i++){
   const v=q-i*(22+tier),y=(i%2?1:-1)*i*w*.67;
   if(v<5)continue;
   const gl=g.createLinearGradient(v-58,y,v,y);
   gl.addColorStop(0,ink+"00");gl.addColorStop(.55,ink+"80");gl.addColorStop(1,white);
   fill(g,[[Math.max(0,v-59),y+3],[v-18,y-w*.7],[v+4,y-w*.25],[v-6,y+w*.48],[v-26,y+w]],gl);
   fill(g,[[v-19,y-w*.7],[v+4,y-w*.25],[v-9,y+w*.5],[v-15,y+w*.22]],white);
   burst(g,f,v,y,15+tier*7,6+tier*2,u,p);
  }
  return;
 }
 if(style==="saw"){
  const q=len*ease((u+.07)*2.4),r=9+(f.width||10)*.28+tier*1.14;
  fill(g,[[0,-3],[q-12,-r*.75],[q,-r],[q,r],[q-12,r*.75],[0,3]],deep+"89");
  line(g,[[0,0],[q,0]],ink,2.4+tier*.7);
  for(let i=0;i<1+(tier>=3?1:0);i++){
   g.save();g.translate(q-i*27,(i%2)*r*.35);g.rotate(quiet?.4:u*11+i);
   const teeth=Array.from({length:32},(_,j)=>{const a=j*TAU/32,rr=r*(j%4===0?.77:1);return [rr*c(a),rr*s(a)];});
   fill(g,teeth,white);ellipse(g,0,0,r*.68,r*.68,deep);ellipse(g,0,0,r*.23,r*.23,ink);
   for(let n=0;n<3;n++){g.rotate(TAU/3);fill(g,[[0,-2],[r*.64,-2],[r*.4,1.8]],ink);}
   g.restore();
  }
  burst(g,f,q,0,29+tier*7,10+tier*2,u,p);return;
 }
 const e=len*(style==="arc"?1:.63+.37*ease(u*2.9+.12)), thick=(style==="stitch"?4.7:style==="arc"?5.4:6.9)+(f.width||1)*.24+tier*1.95;
 const n=style==="arc"?Math.max(3,Math.min(12,Math.round(e/17))):9;
 const pts=Array.from({length:n+1},(_,i)=>{
  let y=0;const q=i/n;
  if(i>0&&i<n){
   if(style==="arc")y=(jet(f,i+19)-.5)*(21+tier*4.6)+(i%3===0?5:-3);
   else if(style==="stitch")y=s(q*PI*2+u*3)*s(q*PI)*(5+tier*2.3);
   else y=s(q*PI)*s(u*6)*3;
  }return [q*e,y];
 });
 line(g,pts,deep+"ba",thick*2.0);
 if(style==="stitch"&&tier>=2){
  for(let i=-1;i<=1;i+=2){
   const braid=pts.map(([x,y],j)=>[x,y+i*s(j*PI/n)*(4+tier*1.75)*s(j*.9+u*3)]);
   line(g,braid,ink,thick*.47);line(g,braid,white,Math.max(1.1,thick*.18));
  }
  line(g,pts,ink,thick*.36);
 }else{line(g,pts,ink,thick);line(g,pts,white,Math.max(1.1,thick*.22));}
 for(let j=1;j<=1+tier;j++){
  const yy=(j%2?1:-1)*(6+j*4.6)*(style==="stitch"?1.25:.84), w=j<3?1.65:1;
  g.beginPath();g.moveTo(e*.08,0);g.bezierCurveTo(e*.3,yy,e*.68,-yy,e,0);g.strokeStyle=j%2?ink:white;g.lineWidth=w;g.stroke();
 }
 if(style==="arc"&&tier>=2){
  for(let i=2;i<n;i+=3){
   const [x,y]=pts[i],j=jet(f,100+i),a=(j>.5?1:-1)*(11+tier*4);
   line(g,[[x,y],[x+e*.06,y+a*.55],[x+e*.08,y+a*.37],[x+e*.18,y+a]],ink,1.8);
  }
 }
 if(style==="stitch"&&tier>=2){
  for(let i=1;i<7+tier;i++){
   const x=e*i/(7+tier),y=s(x*.15+u*4)*4;
   fill(g,[[x-5,y],[x,y-6],[x+5,y],[x,y+6]],i%2?ink:white);
  }
 }
 hotStar(g,e,0,(style==="arc"?19:14)+tier*3.4,ink,white,u*.8);
 burst(g,f,e,0,23+tier*7,7+tier*3,u,p);
}
function other(g,f,u,tier,p){
 const [ink,white,deep]=p,rad=f.r||59,r=rad*(.29+.73*ease(u*1.5+.16));
 if(f.shape==="orbit"){
  const n=Math.max(2,Math.min(7,f.count||4)),r=rad*.78;
  g.save();g.scale(1,.88);
  for(let i=0;i<n;i++){g.save();g.rotate(i*TAU/n+(quiet?.6:u*3.3));crescent(g,r+10,.38,12+tier*2,deep,.12);crescent(g,r+8,.34,6+tier*1.4,ink,.06);hotStar(g,r,0,8+tier,white,ink,PI/4);g.restore();}
  g.restore();return;
 }
 if(f.shape==="fan"){
  const n=5+tier*2,half=(f.arc||1)/2;
  g.rotate(f.angle||0);
  crescent(g,r,half,18+tier*3,deep+"d3",0);
  crescent(g,r,half,8+tier*2,ink,0);
  for(let i=0;i<n;i++){const a=-half+2*half*i/(n-1);g.save();g.rotate(a);fill(g,[[r*.23,0],[r*.80,-3],[r+3,0],[r*.76,4]],i%3?ink:white);g.restore();}
  return;
 }
 const fire=f.shape==="fusion";
 g.save();g.scale(1,.72);
 for(let j=0;j<(fire?4:2+Math.floor(tier/2));j++){
  const d=r-j*(6+u*3);if(d<5)continue;
  g.beginPath();
  const n=fire?6:17;
  for(let i=0;i<=n;i++){const a=i*TAU/n+u*.24,x=d*c(a),y=d*s(a);i?g.lineTo(x,y):g.moveTo(x,y);}
  g.closePath();g.strokeStyle=j%2?white:ink;g.lineWidth=j===0?4:2;g.stroke();
 }
 g.restore();
 if(f.shape==="grid"){g.rotate(u*.35);for(let i=0;i<6;i++){g.rotate(TAU/6);line(g,[[r*.23,0],[r*.57,-5],[r*.75,4],[r,0]],ink,2.5);}}
 if(u<.40)hotStar(g,0,0,Math.min(34,r*.6)+tier*3,ink,white,u*.81);
 burst(g,f,0,0,r*1.14,(fire?17:9)+tier*3,u,p);
}
function draw(g,f,x,y,raw){
 const u=sat(raw),tier=Math.min(5,Math.max(0,f.stage??0)),p=tone(f,f.shape);
 g.save();g.translate(x,y);
 g.globalAlpha*=Math.min(1,(1-u)**.62*1.34)*(quiet?.84:1);
 if(f.shape==="stake")fault(g,f,u,tier,p);
 else if(f.shape==="umbrella")steel(g,f,u,tier,p);
 else if(["line","arc","stitch","saw","blade","crack"].includes(f.shape))ray(g,f,u,tier,p,f.shape);
 else other(g,f,u,tier,p);
 g.restore();
}
function relic(g,o,w,x,y,u){
 const ink=w.color,white="#fff4ce",deep="#273340",patterns=w.pattern,variant=o.seed||0;
 g.save();g.translate(x,y);
 if(patterns==="trail"){
  const len=o.span*.56;
  g.rotate(o.angle);g.globalAlpha*=Math.min(1,(2.3-u)*.85);
  fill(g,[[0,-o.r*.85],[len-7,-o.r*.51],[len+4,0],[len-8,o.r*.54],[0,o.r*.85]],deep);
  fill(g,[[0,-o.r*.66],[len-7,-o.r*.38],[len+4,0],[len-8,o.r*.42],[0,o.r*.66]],ink+"65");
  line(g,[[0,0],[len,0]],ink,2.6);
  for(let i=1;i<9;i++){const x=i*len/9;line(g,[[x-3,-o.r*.6],[x+5,o.r*.51]],i%3?ink:white,1.3);}
 }else if(patterns==="mine"||patterns==="guard"){
  const r=(patterns==="mine"?17:21)+o.r*.15,j=quiet?.5:.5+.5*s(u*5)**2;
  glow(g,0,0,r,ink,.25);
  g.save();g.rotate(u*1.65);
  for(let i=0;i<(variant%3+3);i++){g.rotate(TAU/(variant%3+3));crescent(g,r+j*2,.28,4,ink,0);}
  g.restore();
  if(patterns==="mine")fill(g,[[0,-12],[11,0],[0,11],[-11,0]],deep);
  else ellipse(g,0,0,12,12,deep);
  hotStar(g,0,0,9+5*j,ink,white,.3);
 }else{
  g.rotate(o.angle);
  const reach=patterns==="return"?42:29,r=8+variant%4;
  fill(g,[[-reach,0],[-9,-r*.72],[8,-r*.42],[13,0],[8,r*.42],[-9,r*.72]],ink+"9d");
  line(g,[[-reach*.7,0],[10,0]],ink,2.4);
  if(patterns==="bounce"){ellipse(g,0,0,r,r,ink);ellipse(g,1,-2,r*.53,r*.53,white);}
  else{g.rotate(quiet?.5:u*9);fill(g,[[-r,0],[0,-r*1.12],[r,0],[0,r*.85]],ink);fill(g,[[0,-r*1.12],[r,0],[0,r*.31]],white);}
 }
 g.restore();
}
window.CrewCombatFX={draw,relic};
})();
