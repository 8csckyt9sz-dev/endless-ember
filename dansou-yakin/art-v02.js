/* Production lighting and matched concept character sheets, CSS logical pixels. */
(() => {
'use strict';
const fallback=window.CrewArt,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tau=Math.PI*2, mod=(a,n)=>((a%n)+n)%n;
const asset=(src)=>{
 const img=new Image();
 const promise=new Promise(resolve=>{img.onload=resolve;img.onerror=resolve});
 img.src=src;
 return {img,promise};
};
const crew=asset('crew-field-v02.webp'), rubble=asset('rubble-field-v02.webp'),road=asset('wet-road-v02.webp');
const valid=x=>x.img.complete&&x.img.naturalWidth>0;
let mirrored=null,grade=null,gradeSize='',glow=null;
function ellipse(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
}
function create(width,height){
 const c=document.createElement('canvas');c.width=width;c.height=height;return c;
}
function roadAtlas(){
 let w=road.img.naturalWidth,h=road.img.naturalHeight;
 const tile=create(w*2,h*2),c=tile.getContext('2d');
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){
  c.save();c.translate((x?2:0)*w,(y?2:0)*h);c.scale(x?-1:1,y?-1:1);c.drawImage(road.img,0,0);c.restore()
 }
 return tile;
}
function lighting(w,h){
 const size=w+':'+h;
 if(gradeSize===size&&grade)return grade;
 gradeSize=size;
 const tile=create(150,200),c=tile.getContext('2d'),g=c.createRadialGradient(75,98,32,75,98,119);
 g.addColorStop(0,'rgba(6,14,20,0)');g.addColorStop(.49,'rgba(5,12,20,.02)');g.addColorStop(.88,'rgba(5,11,18,.41)');g.addColorStop(1,'rgba(4,9,14,.72)');
 c.fillStyle=g;c.fillRect(0,0,150,200);grade=tile;return grade;
}
function glowMap(){
 if(glow)return glow;
 glow=create(128,128);const c=glow.getContext('2d'),a=c.createRadialGradient(64,64,0,64,64,64);
 a.addColorStop(0,'#f3aa5080');a.addColorStop(.39,'#d58c3d3a');a.addColorStop(1,'#b7732400');c.fillStyle=a;c.fillRect(0,0,128,128);return glow;
}
function street(c,w,h,x=0,y=0,t=0){
 if(!valid(road))return fallback.street(c,w,h,x,y,t);
 if(!mirrored)mirrored=roadAtlas();
 const tw=456,th=684,x0=x-w/2,y0=y-h/2;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.fillStyle='#171e26';c.fillRect(0,0,w,h);
 const ox=mod(-x0-tw*.5,tw*2),oy=mod(-y0,th*2);
 for(let a=ox-tw*2;a<w;a+=tw*2)for(let b=oy-th*2;b<h;b+=th*2)c.drawImage(mirrored,a,b,tw*2+.25,th*2+.25);
 c.fillStyle='#0a202a22';c.fillRect(0,0,w,h);
 // Pools of amber light continue to line the pavement as the camera moves.
 const g=glowMap();
 for(let i=Math.floor((x0-112)/tw);i<=Math.ceil((x0+w+112)/tw);i++)for(let s of [-1,1]){
  const xx=i*tw-x0+s*tw*.411;
  if(xx< -120||xx>w+120)continue;
  for(let j=Math.floor((y0-150)/322);j<=Math.ceil((y0+h+150)/322);j++){
   const yy=j*322-y0+(s===1?126:0)+((j&1)?24:0);
   if(yy< -110||yy>h+110)continue;
   c.globalAlpha=.55+(reduced?.05:.06*Math.sin(t*2.25+j*.91));
   c.drawImage(g,xx-79,yy-99,158,198);
   c.globalAlpha=.75;c.fillStyle='#ffe0a6';c.fillRect(xx-2,yy-19,4,2);
   c.globalAlpha=.33;ellipse(c,xx+3,yy+12,12,2,'#eaca93');ellipse(c,xx-.8,yy+30,6,1.5,'#dca361');
  }
 }
 c.globalAlpha=1;c.drawImage(lighting(w,h),0,0,w,h);
 // Sparse joint motion of rain and glints; no high-contrast haze over gameplay.
 c.lineWidth=.8;
 const moment=reduced?0:t;
 for(let i=0;i<(w*h>325000?63:42);i++){
  const ra=mod(i*83.172-moment*(65+i%5*6),w),rb=mod(i*103.625+moment*(240+i%4*53),h),len=7+i%8;
  c.strokeStyle=i%9===0?'#bee0df75':'#98bac048';
  c.beginPath();c.moveTo(ra,rb);c.lineTo(ra-len*.34,rb+len);c.stroke();
 }
 c.restore();
}
const heroIndex={gantetsu:0,shigure:1,io:2};
const ground={gantetsu:'#efae64',shigure:'#a7c7ce',io:'#f4737d'};
function hero(c,id,x,y,angle=0,t=0,moving=false,ability=''){
 if(!valid(crew))return fallback.hero(c,id,x,y,angle,t,moving,ability);
 if(!Number.isFinite(x+y))return;
 const i=heroIndex[id]??0,height=[77,80,74][i],width=height/288*256;
 const phase=moving&&!reduced?Math.sin(t*21):0;
 const shift=moving?Math.abs(phase)*1.75:reduced?0:.3*Math.sin(t*4);
 const light=ground[id]||ground.gantetsu;
 c.save();c.translate(x,y);
 ellipse(c,0,10,18,6,'#020913c0');ellipse(c,0,5,17,4,'#050a10a6');
 if(moving&&!reduced){
  c.globalAlpha*=.8;
  const glint=phase>=0?6:-6;
  ellipse(c,glint,10,4+Math.abs(phase)*2,1,'#a4bfc45e');
  c.globalAlpha/=.8;
 }
 if(ability){
  const ratio=reduced?1:.76+Math.sin(t*24)*.11;
  c.globalAlpha*=ratio;ellipse(c,0,8,19,6,light+'42');c.globalAlpha/=ratio;
 }
 c.scale(Math.cos(angle)<0?-1:1,1);
 c.translate(phase*.58,11-shift);
 c.rotate(moving&&!reduced?phase*.025:0);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(crew.img,i*256,0,256,288,-width*.5,-height,width,height);
 c.restore();
}
const enemyIndex={crawler:0,shooter:1,brute:2};
function enemy(c,kind,x,y,r=12,facing=0,t=0,flash=0){
 if(!valid(rubble))return fallback.enemy(c,kind,x,y,r,facing,t,flash);
 if(!Number.isFinite(x+y+r)||r<=0)return;
 const i=enemyIndex[kind]??0,size=[35,46,46][i]*Math.min(1.9,r/12),width=size*256/288;
 const bob=reduced?0:Math.sin(t*(i===0?11:6)+x*.053)*1.2;
 c.save();c.translate(x,y);
 ellipse(c,0,r*.57,r*1.12,r*.38,'#040912b0');
 c.translate(0,r*.7+bob);c.scale(Math.cos(facing)<0?-1:1,1);
 if(flash)c.filter='brightness(1.65) saturate(0.75)';
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 c.drawImage(rubble.img,i*256,0,256,288,-width*.5,-size,width,size);
 c.restore();
}
window.CrewArt=Object.freeze({street,hero,enemy,ready:Promise.all([crew.promise,rubble.promise,road.promise])});
})();
