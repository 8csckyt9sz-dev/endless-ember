/* Original tile, character and object art for Akariichi. */
window.AkariArt=(()=>{
 const line="#171222", colors=[["#514150","#4b3b49","#967278","#664654"],["#514837","#4a412e","#a19063","#654f34"],["#3b505b","#33434f","#7a9ba0","#4d656e"]];
 function shape(c,pts,f,s=line,l=1.4){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=l;c.lineJoin="round";c.stroke()}}
 function el(c,x,y,a,b,f,s=null){c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=1.25;c.stroke()}}
 function box(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function tile(c,x,y,i,j,t,lit,depth,edge){
  const salt=Math.abs((i*197+j*379+i*j*23)%23),[wall,top,bevel,floor]=colors[Math.floor((depth-1)/2)%3];
  c.save();c.translate(x,y);
  if(!t){
   box(c,0,0,48,48,top);
   for(let k=0;k<13;k++)box(c,(k*17+salt*4)%47,(k*9+salt)%47,(k%3)+1,1,k%2?"#eee0ac16":"#0c112235");
   if(edge){
    box(c,0,31,48,17,line);box(c,0,33,48,13,wall);box(c,0,31,48,2,bevel);
    const cut=14+(salt%6)*3;box(c,cut,34,1,12,line);box(c,cut-1,34,1,11,"#b7938264");box(c,0,46,48,2,"#16131f");
   }
  }else{
   box(c,0,0,48,48,floor);
   if(t===2){
    shape(c,[[2,24],[24,3],[45,24],[24,46]],"#24182b36",null);
    shape(c,[[12,24],[24,11],[36,24],[24,37]],"#b88e5935","#ddbc803b",1);
    el(c,24,24,3,3,"#e4b2765b");
    for(const i of [5,41])for(const j of [5,41])box(c,i,j,2,2,"#f0c38c63");
   }else if(salt%3===0){box(c,8,8,32,32,"#0b152033");box(c,8,8,32,1,"#e5b9855b");}
   box(c,0,0,48,1,"#c5a5944e");box(c,0,47,48,1,"#100e16a5");
   for(let k=0;k<14;k++)box(c,2+(salt*3+k*11)%43,2+(salt*8+k*17)%43,1+(k%2),1,k%3?"#14131d37":"#e7d0a854");
  }
  if(!lit)box(c,0,0,48,48,"#0a1120a8");
  c.restore();
 }
 function actor(c,x,y,kind,face=[0,1],turn=0,stun=false){
  c.save();c.translate(x+24,y+26);const p=(a,b,s,w)=>shape(c,a,b,s,w);
  el(c,1,16,18,5,"#0b0919b0");
  if(kind==="hero"){
   if(face[0]<0)c.scale(-1,1);
   const stagger=(turn%2)*2;
   p([[-11,8],[-3,8],[-2,16+stagger],[-12,16+stagger]],"#745364");
   p([[2,7],[9,7],[13,16-stagger],[3,16-stagger]],"#8b6177");
   p([[-15,8],[-15,-8],[-10,-15],[3,-15],[8,-3],[4,11],[-10,13]],"#905447");
   box(c,-13,-8,14,2,"#e4ad74");box(c,-13,-4,14,2,"#e4ad74");
   p([[-10,8],[-8,-8],[-1,-12],[9,-12],[15,-4],[15,6],[10,10],[-4,12]],"#296d73");
   p([[-8,7],[-6,-5],[-1,-9],[2,3],[11,7],[2,10]],"#69a5a2");
   p([[-7,-5],[-9,-13],[-6,-18],[8,-17],[11,-11],[8,-4],[2,-2]],face[1]<0?"#825544":"#ffcb8f");
   if(face[1]>=0){box(c,5,-10,2,2,"#292036");box(c,9,-10,2,2,"#292036");box(c,7,-6,2,1,"#b97063");}
   p([[-18,-14],[-12,-24],[4,-28],[12,-24],[18,-16],[16,-13],[3,-10],[-13,-10]],"#c58d51");
   p([[-16,-15],[-9,-21],[3,-25],[10,-22],[3,-18],[14,-17],[2,-13]],"#f4bc71",null);
   el(c,16,5,11,10,"#f6ab4150");el(c,16,5,8,8,"#ffd37d4f");box(c,12,0,8,10,line);box(c,13,1,6,7,"#ffcf79");box(c,15,2,2,5,"#fff3ba");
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
