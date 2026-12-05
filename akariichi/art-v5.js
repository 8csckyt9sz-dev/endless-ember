/* Original tile, character and object art for Akariichi. */
window.AkariArt=(()=>{
 const line="#171222", colors=[["#514150","#4b3b49","#967278","#664654"],["#514837","#4a412e","#a19063","#654f34"],["#3b505b","#33434f","#7a9ba0","#4d656e"]];
 function shape(c,pts,f,s=line,l=1.4){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=l;c.lineJoin="round";c.stroke()}}
 function el(c,x,y,a,b,f,s=null){c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=1.25;c.stroke()}}
 function box(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 const brush=[
  {wall:"#6f5147",cap:"#384c48",trim:"#cda675",ground:"#7b685c",joint:"#483a35",shade:"#122a34",spark:"#ffd398"},
  {wall:"#38616a",cap:"#1f4754",trim:"#81bab0",ground:"#467981",joint:"#2a525e",shade:"#092b3a",spark:"#a3f5e0"},
  {wall:"#794438",cap:"#4b3438",trim:"#e59165",ground:"#7b5147",joint:"#442b37",shade:"#2b1925",spark:"#ffb77a"}
 ];
 function stroke(c,pts,color,w=1){c.beginPath();c.moveTo(...pts[0]);for(const q of pts.slice(1))c.lineTo(...q);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
 function tile(c,x,y,i,j,t,lit,depth,edge,hazard=0){
  const z=depth<3?0:depth<6?1:2,b=brush[z],n=59*i+43*j+3*i*j, salt=Math.abs(n%23);
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,48,48);c.clip();
  box(c,0,0,48,48,t?b.ground:b.cap);
  if(!t){
   if(z===0){
    for(let v=-8;v<47;v+=12){const off=v%24===0?0:6;stroke(c,[[0,v],[48,v]],"#afaa7928");for(let a=off;a<48;a+=14)stroke(c,[[a,v],[a-3,v+12]],"#162c32af");}
   }else if(z===1){
    for(let k=0;k<5;k++)stroke(c,[[0,k*11+1],[18,k*11+2],[34,k*11-1],[48,k*11]],"#a7ebdd34");
    for(let k=0;k<3;k++)el(c,(salt+k*17)%48,3+k*12,6,2,"#2b817d");
   }else{
    const vx=salt+5;stroke(c,[[vx,0],[vx+7,13],[vx-2,22],[vx+9,40],[vx+8,48]],"#230e19",3);
    stroke(c,[[vx+1,3],[vx+8,13],[vx-1,22]],"#ac533e",1);
   }
   if(edge){
    box(c,0,27,48,21,b.wall);box(c,0,27,48,3,b.trim);box(c,0,44,48,4,b.shade);
    const step=z===1?16:24;
    for(let q=-12;q<48;q+=step){box(c,q,34,2,10,b.shade);box(c,q+3,33,step-5,1,"#efd3a05b");}
    box(c,0,41,48,1,"#12182474");
    if(z===0&&salt%3===0){
     box(c,20,8,8,18,"#3f2424");box(c,17,14,14,14,"#923d2b");box(c,19,15,10,11,"#ffb34f");box(c,22,16,4,7,"#fff2b1");
     const halo=c.createRadialGradient(24,21,2,24,21,18);halo.addColorStop(0,"#ffa05ca9");halo.addColorStop(1,"#ff9d4600");c.fillStyle=halo;c.fillRect(6,3,36,36);
    }
   }
  }else if(hazard===1){
   box(c,0,0,48,48,"#266777");box(c,0,0,48,4,"#829f8a");
   for(let k=0;k<6;k++){const v=(salt+k*19)%49,w=8+(salt+k*7)%17;stroke(c,[[v,8+k*6],[v+w*.45,7+k*6],[v+w,8+k*6]],k%2?"#86e1ce":"#51bbbe");}
  }else if(hazard===2){
   box(c,0,0,48,48,"#652a34");box(c,3,3,42,42,"#ab4936");box(c,6,7,36,33,"#692830");
   for(let k=0;k<5;k++){const x=9+k*7;stroke(c,[[x,39],[x+4,28],[x,21],[x+4,12]],k%2?"#ffe792":"#ffa158",2);}
   box(c,7,10,33,3,"#332937");box(c,7,24,33,3,"#332937");box(c,7,36,33,3,"#332937");
  }else{
   const brick=z===0?(t===2?20:16):z===1?24:24;
   for(let yy=0;yy<48;yy+=brick){
    const offset=(Math.floor(yy/brick)+j)%2?-brick*.5:0;
    for(let xx=offset;xx<48;xx+=brick){
     box(c,xx+1,yy+1,brick-2,brick-2,["#f5d08b12","#fef0bc18","#2a273729"][(yy+xx+120+salt)%3|0]||"#0000000c");
     stroke(c,[[xx+1,yy+brick-1],[xx+brick-1,yy+brick-1],[xx+brick-1,yy+1]],b.joint,1.1);
     stroke(c,[[xx+3,yy+1],[xx+brick-3,yy+1]],"#fbf4d137");
    }
   }
   for(let k=0;k<12;k++)box(c,(salt+k*13)%46,(salt+k*17)%46,k%3?1:3,1,k%2?"#10191d47":"#ffdba767");
   if(z===1){stroke(c,[[5,7],[17,6],[22,7]],"#b7f8d44f");stroke(c,[[34,30],[44,28],[47,29]],"#b7f8d44f");}
   if(z===2&&salt%3===1)stroke(c,[[5,39],[18,28],[17,21],[24,15],[26,5]],"#e391654f");
   if(z===0&&t===2&&salt%5===1){shape(c,[[24,13],[35,24],[24,35],[13,24]],"#4e3e37",b.trim,1);el(c,24,24,3,3,"#d6a16a");}
  }
  if(!lit)box(c,0,0,48,48,b.shade+"b9");
  c.restore();
 }
 function actor(c,x,y,kind,face=[0,1],turn=0,stun=false){
  c.save();c.translate(x+24,y+26);const p=(a,b,s,w)=>shape(c,a,b,s,w);
  el(c,1,16,18,5,"#0b0919b0");
  if(kind==="hero"){
   if(face[0]<0)c.scale(-1,1);
   const step=(turn%2)*2;
   p([[-7,7],[-1,9],[-3,18+step],[-10,18+step]],"#243339");
   p([[3,8],[9,8],[11,17-step],[3,17-step]],"#35484b");
   p([[-15,10],[-12,-7],[-10,-14],[0,-16],[10,-11],[14,0],[17,12],[8,15],[1,9],[-4,14]],"#285f60");
   p([[-12,8],[-9,-9],[-4,-13],[-2,2],[-6,11]],"#548a80",null);
   p([[3,-9],[10,-9],[12,2],[7,8],[7,0]],"#1b4249",null);
   p([[-11,2],[-2,3],[12,1],[13,6],[6,8],[-2,6],[-11,7]],"#b44b36");
   p([[4,5],[9,6],[12,16],[7,17]],"#e3764f",null);
   p([[-10,-12],[-6,-15],[4,-14],[9,-10],[7,-6],[-1,-7],[-7,-10],[-13,-4],[-16,-6]],"#e5d5a1");
   box(c,-7,-12,6,1,"#fff4cd");
   p([[-9,-17],[-6,-25],[4,-26],[11,-21],[11,-13],[6,-10],[-3,-11]],"#e3a171");
   p([[-12,-17],[-13,-22],[-9,-27],[-4,-29],[5,-28],[13,-25],[14,-19],[7,-22],[3,-18],[-1,-22],[-5,-14],[-9,-16]],"#182831");
   stroke(c,[[-12,-22],[-7,-27],[0,-27],[8,-25]],"#4a5756",1);
   if(face[1]<0){p([[-10,-22],[5,-26],[11,-21],[9,-12],[-5,-10]],"#23404a");}
   else{box(c,2,-17,2,2,"#302c36");box(c,7,-18,2,2,"#302c36");el(c,-6,-14,2,2,"#ffdc81");}
   stroke(c,[[-13,1],[-18,13]],"#f1b16b",2);p([[-16,11],[-15,14],[-20,18],[-23,17]],"#be8b64");
   const glow=c.createRadialGradient(16,8,1,16,8,15);glow.addColorStop(0,"#ffe298a0");glow.addColorStop(1,"#ffd16600");c.fillStyle=glow;c.fillRect(1,-7,30,30);
   p([[12,-1],[19,-1],[22,3],[20,12],[13,12],[10,3]],"#ffcf71");box(c,14,2,4,7,"#fff4be");box(c,16,2,1,8,"#7c4d35");
 }else if(kind==="eel"){
   p([[-21,11],[-20,5],[-9,10],[0,5],[2,-5],[11,-12],[22,-7],[20,-1],[13,4],[7,11],[-4,16],[-15,16]],"#206e7e");
   p([[-16,10],[-5,12],[4,5],[6,-4],[13,-8],[19,-5],[12,1],[4,11],[-8,15]],"#75dfca",null);
   p([[0,-3],[3,-14],[8,-10],[13,-19],[14,-9]],"#53afcb");
   el(c,15,-5,2,2,"#ffedab");stroke(c,[[11,2],[17,1],[19,-1]],"#182b38");
 }else if(kind==="mask"){
   p([[-19,16],[-17,-4],[-10,-10],[-8,-18],[0,-25],[9,-18],[13,-7],[18,-1],[22,15],[8,17],[1,13],[-5,17]],"#5d334d");
   p([[-11,-11],[-7,-20],[2,-20],[10,-15],[11,-4],[4,8],[-5,7],[-12,-3]],"#efc19a");
   p([[-9,-8],[-3,-11],[0,-4],[-6,-4]],"#7c394c",null);p([[0,-4],[6,-10],[9,-7],[6,-4]],"#7c394c",null);
   box(c,-2,-6,1,3,"#ffc25d");box(c,4,-6,2,2,"#ffc25d");
   p([[13,5],[20,0],[20,-8],[24,-1],[24,6],[20,11]],"#dd673f");box(c,20,3,2,4,"#ffe4a0");
  }else if(kind==="moth"){
   const wiggle=turn%2?3:0;
   p([[-2,12],[-18,8],[-23,-6-wiggle],[-12,-16],[0,-5],[12,-16],[23,-6-wiggle],[18,8],[2,12]],"#ad513d");
   p([[-17,-6],[-11,-12],[-2,-2],[-5,5]],"#ffae6c",null);p([[17,-6],[11,-12],[2,-2],[5,5]],"#ffae6c",null);
   el(c,0,1,6,10,"#6b343e",line);el(c,0,-3,5,4,"#fac97c");
  }else if(kind==="mire"){
   p([[-19,12],[-21,6],[-14,1],[-13,-8],[-5,-15],[6,-12],[13,-6],[13,0],[21,8],[17,15],[-9,16]],"#2b8682");
   p([[-15,5],[-9,-9],[-3,-12],[5,-9],[-3,-6],[-5,4]],"#8ae0c4",null);
   el(c,2,2,2,3,"#eaffe2");el(c,10,2,2,3,"#eaffe2");
  }else if(kind==="watch"){
   p([[-18,12],[-15,-9],[-5,-14],[-5,-21],[5,-21],[5,-14],[15,-9],[18,12],[10,17],[-10,17]],"#61557a");
   p([[-9,-15],[-11,-7],[-7,6],[0,12],[8,5],[11,-8],[9,-15]],"#e2cebb");
   p([[-8,-8],[-1,-6],[-3,-2],[-7,-3]],"#4b2c45",null);
   p([[3,-6],[9,-8],[7,-3],[3,-2]],"#4b2c45",null);
   box(c,-1,4,3,2,"#ac5560");
  }else{
   p([[-19,14],[-14,-9],[0,-21],[14,-9],[19,14],[11,17],[-11,17]],"#9c4560");
   p([[-10,-5],[0,-9],[12,-5],[10,6],[0,10],[-8,6]],"#3b243c");
   box(c,-6,-1,4,2,"#ffca97");box(c,5,-1,4,2,"#ffca97");p([[1,4],[8,4],[6,10]],"#fbe3b6",null);
  }
  if(stun){el(c,-8,-22,2,2,"#fff4ab");el(c,9,-20,1.8,1.8,"#fff4ab");}
  c.restore();
 }
 function item(c,x,y,type){
  c.save();c.translate(x+24,y+26);
  el(c,0,11,14,4,"#170c24ac");
  const p=(a,b,s,w)=>shape(c,a,b,s,w);
  if(type==="gold"){
   [[-7,7],[2,7],[7,3],[-2,1]].forEach(([x,y])=>el(c,x,y,7,4,"#e4a647","#6f3b2b"));
   el(c,-2,-1,6,3,"#ffe197","#a66b38");
  }else if(type==="bread"){
   p([[-13,8],[-12,0],[-6,-8],[5,-10],[12,-3],[14,3],[10,9],[-7,12]],"#e4a060");
   p([[-7,-5],[-3,-6],[1,1],[-2,3]],"#ffe2aa",null);p([[1,-7],[5,-8],[9,-1],[5,0]],"#ffe2aa",null);
  }else if(type==="tonic"){
   p([[-9,2],[-4,-3],[-4,-9],[4,-9],[4,-3],[9,2],[9,10],[-9,10]],"#68c9ab");
   box(c,-4,-10,8,4,"#cb895c");box(c,-6,2,3,4,"#c9fde6");box(c,-4,6,8,3,"#e4d1a5");
  }else if(type==="salt"){
   p([[-3,-9],[3,-9],[3,-5],[9,1],[11,9],[-10,9],[-8,1],[-3,-5]],"#c0a2e3");
   box(c,-5,-6,10,2,"#795576"); el(c,3,3,2,2,"#fff1cd");
  }else{
   p([[-11,7],[-3,-9],[11,-5],[11,4],[2,11]],"#c1cdd9");
   p([[-8,4],[-2,-6],[8,-4],[5,0]],"#ebeff6",null);
  }
  c.restore();
 }
 return {tile,actor,item};
})();
