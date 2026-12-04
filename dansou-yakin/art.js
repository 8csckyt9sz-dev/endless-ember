/* Original street and character artwork for 夜間復旧班. CSS-pixel canvas coordinates. */
(() => {
'use strict';
const tau=Math.PI*2;
const path=(c,p,fill,stroke,width=1)=>{
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
};
const disk=(c,x,y,rx,ry,fill,stroke=null,width=1)=>{
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
};
const line=(c,p,stroke,width)=>path(c,p,null,stroke,width);
const mod=(n,m)=>((n%m)+m)%m;
function rng(seed){return()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}}
let pavement,halo,edge;
function make(size,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 draw(canvas.getContext('2d'),size);return canvas;
}
function textures(){
 if(pavement)return;
 pavement=make(256,(c,s)=>{
  c.fillStyle='#162125';c.fillRect(0,0,s,s);const roll=rng(82325);
  for(let j=0;j<370;j++){
   const a=roll(),x=roll()*s,y=roll()*s;
   c.fillStyle=a<.50?'#0d161957':a<.77?'#47616924':'#81929712';
   c.fillRect(x,y,2+roll()*12,roll()<.15?2:1);
  }
  for(let j=0;j<6;j++){
   const x=roll()*s,y=roll()*s;
   disk(c,x,y,11+roll()*30,2+roll()*4,'#59798011');
   line(c,[x-8,y+1,x+12,y+1],'#b4cbd220',1);
  }
 });
 halo=make(128,(c,s)=>{const g=c.createRadialGradient(64,64,2,64,64,64);
  g.addColorStop(0,'#f6b85c44');g.addColorStop(.35,'#cd863329');g.addColorStop(1,'#c2680000');
  c.fillStyle=g;c.fillRect(0,0,s,s);
 });
 edge=make(160,(c,s)=>{const g=c.createRadialGradient(80,80,25,80,80,78);
  g.addColorStop(0,'#080e1200');g.addColorStop(.8,'#080e1200');g.addColorStop(1,'#080e1240');
  c.fillStyle=g;c.fillRect(0,0,s,s);
 });
}
function street(c,w,h,cameraX=0,cameraY=0,t=0){
 textures();
 const x0=cameraX-w/2,y0=cameraY-h/2;
 c.save();c.fillStyle='#152225';c.fillRect(0,0,w,h);
 const ox=mod(-x0,256),oy=mod(-y0,256);
 for(let y=oy-256;y<h;y+=256)for(let x=ox-256;x<w;x+=256)c.drawImage(pavement,Math.round(x),Math.round(y));
 c.lineJoin='round';c.lineCap='round';
 const roadway=360;
 for(let i=Math.floor(x0/roadway);i<=Math.floor((x0+w)/roadway)+1;i++){
  const x=i*roadway-x0;
  const edgeX=x-114;
  c.fillStyle='#0d191a56';c.fillRect(edgeX-18,0,21,h);
  line(c,[edgeX,0,edgeX,h],'#8295952f',1.1);line(c,[edgeX+4,0,edgeX+4,h],'#080e14b0',1);
  for(let j=Math.floor(y0/62);j<=(y0+h)/62+1;j++){
   const y=j*62-y0;
   c.fillStyle='#bcaa7451';c.fillRect(x-2,y,2,24);
   c.fillStyle='#0a14178d';c.fillRect(edgeX-13,y,9,11);line(c,[edgeX-11,y+2,edgeX-11,y+8,edgeX-8,y+8,edgeX-8,y+2],'#77969c2a',1);
  }
  for(let j=Math.floor(y0/272);j<=Math.floor((y0+h)/272)+1;j++){
   const y=j*272-y0+35;
   c.drawImage(halo,edgeX-66,y-51,146,142);
   line(c,[edgeX-10,y,edgeX-10,y-14,edgeX+1,y-14],'#0d1619',3);
   c.fillStyle='#b08150';c.fillRect(edgeX-4,y-17,11,4);c.fillStyle='#fee0a3';c.fillRect(edgeX-3,y-14,9,2);
   for(let k=0;k<8;k++){
    const flick=(Math.sin(t*2.2+k*2.33)+1)*.5;
    c.fillStyle=k%2?'#cc935331':'#e6bd783b';
    const dx=Math.sin(k*17)*11; c.globalAlpha=.55+flick*.25;c.fillRect(edgeX+2+dx-k*.7,y+6+k*4,6+k*1.7,1);
   }
   c.globalAlpha=1;
   for(let k=0;k<4;k++)line(c,[edgeX+9+k*6,y+44,edgeX+12+k*6,y+29],'#ba833c5c',2);
  }
 }
 const tile=150;
 for(let j=Math.floor(y0/tile);j<=Math.floor((y0+h)/tile)+1;j++)
 for(let i=Math.floor(x0/tile);i<=Math.floor((x0+w)/tile)+1;i++){
  const r=rng(Math.imul(i,277803737)^Math.imul(j,1597334677)^1021);
  if(r()<.47)continue;
  const x=i*tile-x0+24+r()*74,y=j*tile-y0+32+r()*98;
  const a=[x-31,y-18,x-16,y-5,x-8,y-7,x+2,y+5,x+15,y+7,x+29,y+14];
  line(c,a,'#0b1117',2.1);line(c,[x-7,y-7,x+5,y-20,x+21,y-23],'#0b1016c0',1);
  line(c,[x+1,y+6,x+12,y+9,x+26,y+16],'#a167392b',1);
  if(r()<.23){line(c,[x-8,y-8,x+1,y+4,x+12,y+7],'#d5824b38',1.6);disk(c,x+1,y+5,8,3,'#dc713318')}
 }
 c.drawImage(edge,0,0,w,h);
 // Sparse quick rain streaks. No noise over the combat detail.
 c.lineWidth=1;
 for(let i=0;i<(w*h>500000?62:38);i++){
  const x=mod(i*73.137-t*(75+(i%4)*11),w),y=mod(i*49.127+t*(230+(i%6)*38),h);
  const len=5+i%7;c.strokeStyle=i%8===0?'#adcfd35c':'#83a9b238';
  c.beginPath();c.moveTo(x,y);c.lineTo(x-len*.35,y+len);c.stroke();
 }
 c.restore();
}
const outline='#0d171c',strap='#dfa050',silver='#aabac2';
function workMark(c,x,y,r=4){
 path(c,[x-r,y-2,x+r,y-3,x+r,y-1,x-r,y+1],strap);
 line(c,[x-r,y-2,x+r,y-3],'#f2cb86',.6);
}
function boots(c,wide,walk,skin='#293238'){
 for(let s of [-1,1]){
  const dx=s*(wide?6:4),b=walk*s;
  path(c,[dx-3,11,dx+3,11,dx+4,21+b,dx-4,22+b],skin,outline,1);
  path(c,[dx-4,20+b,dx+3,20+b,dx+6,24+b,dx-5,24+b],'#141b20','#65727a',.7);
 }
}
function gantetsu(c,t,walk,ability){
 boots(c,true,walk,'#383733');
 const hit=ability===true||ability?.active; 
 c.save();c.translate(7,-9);c.rotate(hit?-.58+Math.sin(t*23)*.20:-.57);
 path(c,[-24,-2,15,-2,16,1,-25,2],'#8b644b','#1b211d',1.25);
 for(let i=-12;i<4;i+=4)line(c,[i,-2,i+1,1],'#ac987c',.75);
 path(c,[10,-8,22,-8,25,-5,24,5,20,8,9,6,8,-5],'#504d46','#172026',1.4);
 path(c,[11,-7,22,-7,24,-5,14,-3],'#8d8577');
 line(c,[15,-5,13,-1,17,0,14,4],'#c29877ab',.75);line(c,[21,-5,20,1,23,4],'#1c2123',1);
 c.restore();
 path(c,[-11,-8,-16,-2,-14,9,-12,17,-4,16,0,12,6,16,14,17,15,2,11,-6,5,-8,-5,-10],'#414648',outline,1.6);
 path(c,[-12,-5,-7,-9,-4,-3,-5,14,-12,16],'#566064');
 path(c,[3,-7,8,-7,14,-2,14,13,9,15,6,9],'#33383a');
 path(c,[-7,1,-4,4,2,7,4,11,1,16,-3,13],'#b9aa89');
 path(c,[-10,5,11,6,11,9,-10,8],'#332d27');path(c,[0,6,4,6,4,9,0,9],'#c5a574');
 workMark(c,-10,2,3.9);workMark(c,11,4,3.2);
 disk(c,-14,5,2.1,3.1,'#a87d62',outline,.8);disk(c,13,6,2.5,3.2,'#a87d62',outline,.8);
 disk(c,0,-10,6.4,7.6,'#332d2b',outline,1);
 path(c,[1,-16,5,-14,5,-9,3,-5,0,-5,1,-10],'#b3896b');
 path(c,[-7,-13,-5,-15,-8,-20,-3,-17,1,-15,0,-8,-5,-7,-7,-10],'#8c5140','#23191c',.8);
 line(c,[-4,-14,-3,-12,-5,-10,-3,-8],'#d3936d',.75);
 line(c,[1,-10,4,-11],'#362927',.8);line(c,[0,-6,3,-6],'#48332b',1.2);
}
function shade(c,t,walk,ability){
 boots(c,false,walk,'#3b414c');
 const flap=walk*.38;
 path(c,[-5,-10,-10,-3,-9,5,-13,17+flap,-3,21,2,15,10,20,13,14-flap,8,5,8,-4,4,-10],'#313d4d',outline,1.5);
 path(c,[-5,-7,-7,4,-5,11,-7,18,-1,18,3,9,3,-4],'#536173');
 path(c,[1,-2,5,-5,8,1,9,11,5,16,3,7],'#273442');
 line(c,[-9,14,-8,8,-7,4],'#adb9be5a',.75);
 workMark(c,5,10,3.2);
 path(c,[-6,-9,-6,-15,-2,-19,3,-18,7,-13,6,-8,3,-5,-3,-6],'#283440','#a3b2ba',.65);
 path(c,[-3,-14,1,-15,4,-13,3,-8,0,-7,-2,-9],'#b8aa9b');line(c,[-2,-12,2,-13],'#3d4851',1);
 c.save();c.translate(-9,-7);c.rotate(ability===true?-.24:.06+Math.sin(t*2.7)*.03);
 line(c,[4,13,-2,-9,-4,-16],'#aebac1',1.2);line(c,[4,12,5,14,3,16],'#455b68',1.5);
 path(c,[-19,-13,-17,-20,-12,-25,-6,-27,2,-26,10,-22,14,-16,14,-13,8,-15,3,-13,-3,-15,-9,-12,-14,-14],'#253540',outline,1.4);
 path(c,[-17,-20,-12,-25,-6,-27,-9,-15,-14,-14,-19,-13],'#43566a');
 path(c,[-6,-27,2,-26,10,-22,14,-16,14,-13,8,-15,4,-24],'#526576');
 for(const rib of [[-6,-27,-12,-23,-15,-19,-19,-13],[-6,-27,-8,-22,-9,-12],[-6,-27,-4,-21,-3,-15],[-6,-27,0,-24,3,-20,3,-13],[-6,-27,2,-25,5,-22,8,-15],[-6,-27,4,-25,10,-22,14,-13]])line(c,rib,silver,.65);
 line(c,[-19,-13,-14,-14,-9,-12,-3,-15,3,-13,8,-15,14,-13],'#e2edf09e',.7);
 c.restore();
}
function io(c,t,walk,ability){
 boots(c,false,walk,'#50474b');
 const flare=walk*.5;
 path(c,[-5,-11,-9,-6,-16,1,-11,7,-8,5,-11,17+flare,-4,20,0,17,5,20,12,16-flare,8,5,15,3,14,-1,7,-7,3,-10],'#484047',outline,1.45);
 path(c,[-4,-7,2,-7,5,9,4,18,-2,20,-5,15,-2,6],'#b6a99b');
 path(c,[-8,-7,-10,0,-5,3,-3,9,-5,13,-3,16,-7,19,-10,17,-7,8],'#5d4a52');
 path(c,[8,-5,12,-1,12,4,8,4,7,8,11,16,7,18,4,10],'#5c4853');
 line(c,[-7,7,-3,5,3,5,8,7],'#a34443',2);
 workMark(c,-10,5,2.5);
 disk(c,0,-12,7,8,'#28282b',outline,1.15);
 path(c,[-3,-17,3,-18,6,-13,4,-8,1,-6,-2,-7,-5,-11],'#e3d9c5','#9d8982',.75);
 line(c,[-3,-13,-1,-12,0,-13],'#48393c',.65);line(c,[2,-13,4,-14],'#48393c',.65);line(c,[0,-9,2,-9],'#9d6e6a',.65);
 for(let i=0;i<2;i++)line(c,[-5,-17,-10,-18-i*3,-13,-15-i*2,-12,-9+i*3],'#a75053',.95);
 for(const x of [-6,6]){
  disk(c,x,7,2.8,3.5,'#972f39','#d88876',.6);
  line(c,[x-2,6,x+2,7,x-2,8,x+2,9],'#e28c7a',.55);
 }
 const reach=ability===true?21:13,wave=Math.sin(t*6);
 c.beginPath();c.moveTo(-7,7);c.quadraticCurveTo(1,20+wave*2,reach,4+wave);c.quadraticCurveTo(reach+2,-1,13,0);
 c.strokeStyle='#df635e';c.lineWidth=.85;c.stroke();
 line(c,[13,0,reach+4,-6],'#acb8bf',.9);
}
function hero(c,id,x,y,facing=0,t=0,moving=false,ability=false){
 if(!Number.isFinite(x+y))return;
 c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
 disk(c,0,13,id==='gantetsu'?18:15,7,'#070c12a8');
 // The shared work lamp ties the three otherwise distinct silhouettes together.
 disk(c,0,13,12,3.6,'#f3bd6b12');
 const walk=moving?Math.sin(t*18)*2.8:0,bob=moving?Math.abs(walk)*-.35:Math.sin(t*3)*.25;
 c.scale(Math.cos(facing)<-.12?-1:1,1);c.translate(0,bob-4);
 if(id==='shigure')shade(c,t,walk,ability);else if(id==='io')io(c,t,walk,ability);else gantetsu(c,t,walk,ability);
 c.restore();
}
function enemy(c,kind,x,y,r=12,facing=0,t=0,flash=false){
 if(!Number.isFinite(x+y+r)||r<=0)return;
 c.save();c.translate(x,y);
 const s=Math.max(.5,Math.min(2.35,r/12)),b=Math.sin(t*9+x*.11)*.9;
 c.scale(s,s);c.lineJoin='round';c.lineCap='round';disk(c,0,8,13,4.6,'#070d12a0');c.translate(0,b);
 const light=!!flash,look=Math.cos(facing)<-.12?-1:1;c.scale(look,1);
 if(kind==='brute'){
  path(c,[-13,10,-16,1,-13,-7,-8,-10,-6,-15,4,-15,9,-10,14,-8,16,0,14,11,7,12,2,9,-4,12,-9,12],light?'#c1a39b':'#555256','#101722',1.5);
  path(c,[-13,-6,-9,-9,-5,-2,-8,5,-14,7,-16,1],light?'#efc7a6':'#777072');
  path(c,[8,-8,12,-7,16,0,14,9,9,7,8,0],light?'#d5b18e':'#6f6668');
  path(c,[-6,-11,-3,-14,5,-13,7,-8,5,-3,-3,-1,-6,-5],'#303237','#b8a5a0',.9);
  line(c,[-4,-7,0,-8,2,-5,5,-7],'#e68c63',1.15);
  line(c,[-7,0,-2,2,0,8,4,3,7,3],'#ab6856',.9);
 }else if(kind==='shooter'){
  path(c,[-10,8,-11,0,-8,-6,-7,-10,0,-15,6,-11,7,-5,12,-2,11,7,4,11,0,8,-5,12],light?'#b7d3d1':'#3e555b','#142126',1.4);
  path(c,[-7,-8,1,-13,7,-8,6,-3,1,-1,-5,-3],'#293842','#76939d',.9);
  disk(c,1,-6,3.1,2.4,'#8caead');disk(c,1,-6,1.3,1.3,'#d4e9df');
  path(c,[4,0,11,-2,13,0,13,4,5,5],'#525d5e','#9da5a0',.7);
  disk(c,10,1,1.7,1.4,'#a4b7b1');
 }else{
  path(c,[-11,7,-11,1,-8,-2,-6,-8,-3,-11,3,-10,7,-6,9,-3,12,5,9,9,5,5,-5,8,-9,11],light?'#d5baa2':'#51585b','#131b20',1.4);
  path(c,[-5,-5,-2,-9,4,-8,8,-4,5,0,-1,1,-5,-1],'#676967','#a9978b',.75);
  line(c,[-3,-4,0,-3,3,-4,6,-3],'#eeaa73',1.1);
  line(c,[-8,4,-10,9,-14,9, -11,6],'#79838a',.85);line(c,[7,2,12,5,14,7],'#838c91',1);
 }
 c.restore();
}
window.CrewArt=Object.freeze({street,hero,enemy});
})();
