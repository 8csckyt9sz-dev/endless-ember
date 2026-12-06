(() => {
"use strict";
const TAU=Math.PI*2,pi=Math.PI,cos=Math.cos,sin=Math.sin;
const less=matchMedia("(prefers-reduced-motion: reduce)").matches;
const cap=n=>Math.max(0,Math.min(1,n)),ease=x=>1-(1-cap(x))**3;
const lit="#fff1ce",steel="#465964",black="#18232d";
const poly=(g,p,color)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill();};
const line=(g,p,color,w=1)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=w;g.stroke();};
const oval=(g,x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,Math.max(.02,a),Math.max(.02,b),0,0,TAU);g.fillStyle=c;g.fill();};
const arc=(g,x,y,a,b,start,end,c,w)=>{g.beginPath();g.ellipse(x,y,a,b,0,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke();};
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const outline=(g,p,edge,inside)=>{line(g,[...p,p[0]],edge,2);poly(g,p,inside);};
function polar(n,r,spin=0,alternating=1){
 return Array.from({length:n},(_,i)=>{const a=i*TAU/n+spin,k=i%2?alternating:1;return [r*k*cos(a),r*k*sin(a)];});
}
function gradient(g,x,y,r,co,hot=false){const a=g.createRadialGradient(x,y,0,x,y,Math.max(2,r));a.addColorStop(0,hot?lit:co+"bb");a.addColorStop(.37,co+"7d");a.addColorStop(1,co+"00");return a;}
function spray(g,x,y,rad,u,col,kind,n=12){
 const q=ease(u),move=less?.7:1;
 g.save();g.translate(x,y);
 for(let i=0;i<n;i++){
  const a=i*2.399+rad*.03,r=rad*(.45+((i*17)%23)/43)*q;
  const z=(2+((i*17)%5))*(1-u*.67);
  g.save();g.translate(r*cos(a)*move,r*sin(a)*.66*move-sin(u*pi)*8);g.rotate(a+(less?0:u*4));
  if(kind==="ice")poly(g,[[0,-z*1.8],[z*.7,-.4],[0,z*1.5],[-z*.4,0]],i%3?col:lit);
  else if(kind==="steel")poly(g,[[-z*2,0],[-z,-z],[z*.76,-z*.8],[z*1.2,z*.7]],i%3?col:lit);
  else if(kind==="stone")poly(g,[[-z,0],[-z*.2,-z],[z,-z*.52],[z*.8,z*.7],[-z*.45,z*.64]],i%3?col:lit);
  else line(g,[[-z*2,0],[z,0]],i%3?col:lit,1.2);
  g.restore();
 }
 g.restore();
}
function wheel(g,r,c,spin,teeth=12){
 g.save();g.rotate(spin);poly(g,polar(teeth*2,r,0,.80),lit);oval(g,0,0,r*.76,r*.76,steel);oval(g,0,0,r*.35,r*.35,c);
 for(let i=0;i<4;i++){g.rotate(pi/2);poly(g,[[2,-1],[r*.65,-1],[r*.55,2]],black);}
 oval(g,0,0,r*.13,r*.13,lit);g.restore();
}
function comet(g,x,y,len,w,c){
 poly(g,[[x-len,y],[x-8,y-w],[x+3,y-w*.4],[x+8,y],[x+2,y+w*.58],[x-8,y+w]],c+"79");
 poly(g,[[x-len*.67,y],[x-3,y-w*.42],[x+7,y],[x,y+w*.4]],c);
 oval(g,x,y,w*.5,w*.38,lit);
}
function object(g,id,r,c,ph){
 const dark="#263644",edge="#e6e2cd";r=Math.max(7,r);
 if(id<=5){
  if(id===1){outline(g,[[-r,-4],[r,0],[r*.48,5],[-r*.71,6]],dark,edge);poly(g,[[-r,-4],[r,0],[r*.35,2],[-r*.32,0]],c);}
  if(id===2){arc(g,0,-1,r*.78,r*.77,-pi*.55,pi*.88,dark,5);arc(g,0,-1,r*.78,r*.77,-pi*.55,pi*.88,edge,3);line(g,[[-4,5],[-r,9]],c,2);}
  if(id===3)wheel(g,r,c,ph,10);
  if(id===4){for(const k of [-1,1]){arc(g,0,0,r*.62,r*.63,k<0?-.4:pi-.4,k<0?pi+.4:TAU+.4,k<0?edge:c,4);g.translate(0,3);}}
  if(id===5){for(const k of [-1,1])poly(g,[[0,0],[-r,-k*r*.66],[-r*.35,-k*r],[-r*.12,-k*r*.58],[r*.59,-k*r*.23]],k<0?edge:c);}
 }else if(id<=10){
  if(id===6){line(g,[[-r-5,0],[r,0]],dark,5);line(g,[[-r-4,0],[r,0]],edge,2);poly(g,[[r-6,-4],[r+3,0],[r-6,4]],c);line(g,[[-r,-4],[-r,4]],edge,2);}
  if(id===7){rect(g,-r,-5,r*2,10,dark);rect(g,-r+2,-3,r*2-4,6,c);oval(g,r,0,4,6,edge);oval(g,r,0,2,4,black);}
  if(id===8){outline(g,[[r,-2],[r*.2,-r*.7],[-r*.55,-r*.35],[-r*.86,4],[0,r*.67]],dark,edge);line(g,[[r*.2,-r*.7],[-r*.2,2],[0,r*.67]],c,2);}
  if(id===9){rect(g,-r,-r*.43,r*1.45,r*.86,dark);rect(g,-r,-r*.3,r*1.2,r*.6,c);rect(g,-r*.2,-2,r*1.24,4,edge);rect(g,r*.86,-r*.6,3,r*1.2,edge);}
  if(id===10){for(let i=0;i<3;i++){g.rotate(TAU/3);line(g,[[1,1],[r*.56,-r*.45],[r*.72,0],[r,1]],edge,2);}}
 }else if(id<=15){
  if(id===11){rect(g,-r,-4,r*2,2,edge);rect(g,-r,3,r*2,2,c);}
  if(id===12)for(let i=0;i<6;i++){g.rotate(TAU/6);line(g,[[0,0],[r,0],[r*.72,-3]],i%2?edge:c,1.4);}
  if(id===13)for(let i=0;i<3;i++)poly(g,[[-r,-6+4*i],[-r*.5,-6+4*i],[r*.3,-4+4*i],[-r*.1,-4+4*i]],i%2?black:c);
  if(id===14)for(let i=0;i<11;i++){const a=i*2.39,q=(i%4)*r/4;oval(g,q*cos(a),q*sin(a),1.8,1,i%3?c:edge);}
  if(id===15){for(let i=-1;i<=1;i++)line(g,[[-r,i*3],[0,i*4],[r,i*3]],i===0?edge:c,1.5);}
 }else if(id<=20){
  if(id===16){outline(g,polar(6,r,pi/6),dark,c);poly(g,polar(6,r*.61,pi/6),black);line(g,[[2,-r*.60],[-4,0],[2,0],[-2,r*.64]],edge,2);}
  if(id===17){outline(g,[[-4,-r],[4,-r],[4,-r*.4],[r*.71,r*.24],[r*.5,r*.81],[-r*.53,r*.81],[-r*.80,r*.25],[-4,-r*.43]],dark,c);oval(g,0,r*.31,4,4,edge);}
  if(id===18){outline(g,[[-r,-r*.44],[-r*.55,-r*.72],[r*.65,-r*.55],[r,r*.42],[r*.48,r*.71],[-r,r*.46]],dark,c);line(g,[[-r*.8,1],[-3,-3],[3,4],[r*.72,0]],edge,2);}
  if(id===19){outline(g,polar(8,r),dark,edge);poly(g,polar(8,r*.76),c);for(let i=0;i<4;i++){g.rotate(pi/2);line(g,[[0,0],[r*.65,0],[r*.44,3]],edge,1.2);}}
  if(id===20){poly(g,[[0,-r],[r,r*.65],[-r,r*.65]],edge);poly(g,[[0,-r*.7],[r*.6,r*.4],[-r*.63,r*.4]],c);line(g,[[0,-r*.64],[0,r*.41]],dark,1.5);}
 }else{
  if(id===21){for(const x of [-r*.5,r*.5]){rect(g,x-3,-r*.55,6,r*1.1,c);rect(g,x-4,-r*.65,8,2,lit);}line(g,[[-r*.5,0],[0,-4],[r*.5,0]],lit,2);}
  if(id===22){oval(g,0,0,r,r*.70,steel);oval(g,0,0,r*.65,r*.48,edge);oval(g,0,0,3,4,c);}
  if(id===23){g.rotate(ph);for(let i=0;i<3;i++){g.rotate(TAU/3);poly(g,[[0,-2],[r*.65,-r*.45],[r,r*.13],[r*.52,r*.26]],i%2?c:edge);}oval(g,0,0,3,3,black);}
  if(id===24){for(let i=-1;i<=1;i++){const a=i*.5;arc(g,-5,0,r,r*.63,a-.2,a+.5,c,2.7);}arc(g,-5,0,r*.7,r*.48,-.8,.8,edge,2);}
  if(id===25){for(let i=0;i<4;i++){g.rotate(TAU/4);poly(g,[[2,-2],[r*.75,-4],[r,0],[r*.75,4],[2,2]],i%2?c:edge);}oval(g,0,0,2.3,2.3,lit);}
 }
}
function groundTrail(g,o,id,u,c){
 const len=o.span*.56,r=o.r,f=cap((2.35-u)*.9);
 g.globalAlpha*=f;
 if(id===11){
  for(const j of [-1,1]){const y=j*r*.61;
   line(g,[[0,y],[len,y]],black,5);line(g,[[0,y],[len,y]],c,2);
  }
  for(let i=1;i<10;i++){const x=len*i/10;line(g,[[x,-r*.61],[x+4,r*.61]],steel,3);}
 }else if(id===12){
  poly(g,[[0,0],[len*.12,-r],[len*.38,-r*.65],[len*.86,-r*.89],[len+3,0],[len*.85,r],[len*.51,r*.72],[len*.11,r*.78]],c+"7d");
  for(let i=0;i<9;i++){const x=len*i/9,q=(i%2?1:-1)*r;line(g,[[x,0],[x+6,q*.49],[x+4,q]],lit,1);}
 }else if(id===13){
  rect(g,-2,-r*.65,len,r*1.30,black);
  for(let i=0;i<10;i++){const x=len*i/10;poly(g,[[x,-r*.6],[x+6,-r*.6],[x+13,r*.6],[x+7,r*.6]],c);}
 }else if(id===14){
  for(let i=0;i<32;i++){const x=len*((i*7)%31)/31,y=r*((i*47%23)/11-1);oval(g,x,y,1+(i%5)*.51,1.2,i%2?c:"#583b34");}
 }else{
  for(let j=-1;j<=1;j++){
   const y=j*r*.53;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(len*.34,y+7,len*.7,y-7,len,y);
   g.strokeStyle=j?c:lit;g.lineWidth=j?2.1:1.2;g.stroke();
  }
  for(let i=0;i<8;i++){const x=len*i/8;poly(g,[[x-3,0],[x,-2],[x+3,0],[x,2]],c);}
 }
}
function relic(g,o,w,x,y,u){
 const id=+w.id.slice(1),c=w.color,r=7+o.r*.31,ph=less?.35:u;
 g.save();g.translate(x,y);g.rotate((w.pattern==="return"?o.vangle??o.angle:o.angle)||0);
 if(w.pattern==="trail")groundTrail(g,o,id,u,c);
 else if(w.pattern==="return"||w.pattern==="bounce"){
  const tail=o.phase?30:48,wid=id===3||id===9?7:4;
  for(let i=0;i<(id===4||id===5?3:2);i++){
   const h=(i%2?1:-1)*wid;
   poly(g,[[-tail-i*6,h*.25],[-tail*.45,-h*.4],[-4,-h],[-4,h*.75]],(i===0?c:lit)+"8a");
  }
  const spins=[2,3,5,8,10].includes(id);
  g.rotate(spins?(less?.4:ph*(id===3?12:7)):0);
  object(g,id,r,c,ph*5); 
 }else{
  const fire=Math.max(0,Math.min(1,(u-.07)*4)),j=less?.5:.5+.5*sin(u*(id%4+2))**2;
  const r2=w.pattern==="mine"?14+o.r*.16:19+o.r*.14;
  g.rotate(-(o.angle||0)/2);
  oval(g,0,0,r2*1.16,r2*.75,gradient(g,0,0,r2,c));
  const a=id%3+3;for(let i=0;i<a;i++){
   const th=i*TAU/a,rx=r2+j*4;
   if(id===18||id===20)poly(g,[[rx*cos(th),rx*sin(th)],[rx*cos(th+.18),rx*sin(th+.18)],[(rx-8)*cos(th+.13),(rx-8)*sin(th+.13)]],c+"b0");
   else arc(g,0,0,rx,rx*.62,th,th+.39,c+"a8",1.2);
  }
  g.scale(.89+.11*fire,.89+.11*fire);object(g,id,r,c,ph*3);
 }
 g.restore();
}
function ground(id){return id==="impact"||id==="lamp"||id==="steel";}
function attack(g,f,x,y,u){
 const id=f.source,tier=f.stage||0,r=f.r||38,col=f.color||"#f9b268",dx=(f.tx??f.x)-f.x,dy=(f.ty??f.y)-f.y,len=Math.hypot(dx,dy);
 if(!id)return false;
 const key=/^m([0-9]+)$/.exec(id),metal=key?+key[1]:0;
 if(!metal&&!["impact","steel","lamp","wire","flares"].includes(id))return false;
 g.save();g.translate(x,y);
 g.globalAlpha*=Math.min(1,(1-u)**.66*1.43);
 if(metal){
  const q=r*(.23+.79*ease(u*1.5+.14)),skin=metal===19||metal===12?"ice":metal===3||metal===16||metal===18?"stone":"steel";
  oval(g,0,0,q,q*.64,gradient(g,0,0,q,col,true));
  if(metal>=16&&metal<=20){
   const n=[6,5,4,8,3][metal-16],pts=polar(n,q,u*.22);
   const xp=pts.map(([a,b])=>[a,b*.63]);line(g,[...xp,xp[0]],col,3);
   if(tier>=2){const second=xp.map(([a,b])=>[a*.75,b*.75]);line(g,[...second,second[0]],lit,1.1);}
  }else if(metal>=21){
   for(let j=0;j<3;j++){const w=q-j*(5+tier),j2=j?1:.48;if(w>2)arc(g,0,0,w,w*.65,-j2,j2,j%2?lit:col,4-j);}
  }else{
   for(let i=0;i<5;i++){g.save();g.rotate(i*TAU/5);poly(g,[[3,0],[q*.48,-3],[q,0],[q*.6,3]],i%2?col:lit);g.restore();}
  }
  spray(g,0,0,q*1.24,u,col,skin,9+Math.min(8,tier*2));
 }else if(id==="impact"){
  const t=ease(u*2.2),qr=Math.max(6,r*t),rise=(1-Math.min(1,u/.29))**2*44;
  oval(g,0,0,qr,qr*.57,gradient(g,0,0,qr,col));
  g.save();g.translate(0,-rise);
  const w=13+tier*1.8,n=1+(tier>=3?2:0);
  for(let i=0;i<n;i++){const a=(i-(n-1)/2)*w*1.6;
   outline(g,[[a-w,-12],[a+w,-12],[a+w,4],[a+w*.64,11],[a-w*.65,11],[a-w,4]],black,steel);
   rect(g,a-w+2,-9,w*2-4,4,lit);rect(g,a-w+2,5,w*2-4,3,col);
  }
  g.restore();
  if(u>.14)spray(g,0,0,qr*1.35,u,col,"stone",12+tier);
 }else if(id==="steel"){
  g.scale(1,.88);const n=f.count||3,rad=r*.78;
  for(let i=0;i<n;i++){
   const a=i*TAU/n+(less?.5:u*3.4);
   arc(g,0,0,rad,rad,a-.56,a,"#dae8ef9f",3+tier*.6);
   g.save();g.rotate(a);g.translate(rad,0);g.rotate(less?.3:u*15);
   wheel(g,7+tier*.75,col,u*3,8);g.restore();
  }
 }else if(id==="lamp"){
  const q=r*(.48+.63*ease(u)),pulse=.89+.11*sin(u*8);
  g.rotate(pi/9);
  oval(g,0,0,q*1.3,q*.87,gradient(g,0,0,q,col,true));
  const points=[[-q,-q*.62],[q,-q*.62],[q,q*.62],[-q,q*.62]];
  line(g,[...points,points[0]],col,2);
  poly(g,[[-8,-12],[8,-12],[9,7],[-9,7]],black);rect(g,-6,-9,12,11,col);rect(g,-3,-8,6,9,lit);
  for(const k of [-1,1])poly(g,[[k*6,-5],[k*q*pulse,-q*.55],[k*q*pulse,q*.50],[k*5,7]],col+"48");
  spray(g,0,0,q,u,col,"spark",9+tier*2);
 }else if(id==="wire"){
  const pe=len*ease((u+.12)*2);
  g.rotate(Math.atan2(dy,dx));
  const fold=(1-ease(u*2.1))*(15+tier*3);
  for(const k of [-1,1]){
   g.beginPath();g.moveTo(0,k*4);g.bezierCurveTo(pe*.28,k*(fold+6),pe*.70,-k*(fold+3),pe,0);g.lineWidth=k>0?2.5:1.5;g.strokeStyle=k>0?col:lit;g.stroke();
  }
  for(let i=1;i<9;i++){const pos=pe*i/9;line(g,[[pos-3,-2],[pos+3,2]],col,1.15);}
  g.save();g.translate(pe,0);object(g,2,10+tier,col,u);g.restore();
 }else{
  g.rotate(Math.atan2(dy,dx));const q=len*ease((u+.04)*2.55),w=7+tier*1.3;
  comet(g,q,0,32+tier*5,w,col);
  for(let i=0;i<7+tier;i++){const p=q-i*6;comet(g,p,(i%2?1:-1)*((i*7)%13)*u,12,2.4,col);}
 }
 g.restore();return true;
}
window.CrewMotion={relic,attack,ground};
})();
