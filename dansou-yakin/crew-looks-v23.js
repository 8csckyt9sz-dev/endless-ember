(() => {
  "use strict";
  const TAU=Math.PI*2, cos=Math.cos,sin=Math.sin;
  const sheet=new Image(), knownSheet=new Image();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loadSprite=(id)=>{if(id==="mikage"||id==="akane"){
    if(!sheet.getAttribute("src"))sheet.src="./secret-field-v13.webp";
  }else if(!knownSheet.getAttribute("src"))knownSheet.src="./secret-crew-v13.webp";};
  function onSpriteReady(id,safely){
    const src=(id==="mikage"||id==="akane")?sheet:knownSheet;loadSprite(id);
    if(src.complete&&src.naturalWidth)safely();else src.addEventListener("load",safely,{once:true});
  }
  function sprite(g,id,x,y,face,t,moving,ability){
    loadSprite(id);
    const job=window.CrewArsenal?.hidden[id],i=job?.i??0;
    const src=i<2?sheet:knownSheet;
    if(!src.complete||!src.naturalWidth)return false;
    const size=i<2?[256,288]:[144,168],col=i<2?i:(i-2)%7,row=i<2?0:Math.floor((i-2)/7);
    const h=i===1?76:78,w=h*size[0]/size[1],phase=moving&&!reduced?sin(t*21):0;
    g.save();g.translate(x,y);
    oval(g,0,11,18,6,"#020913c0");
    if(ability)oval(g,0,9,18,5,paletteFor(id).tone+"55");
    g.scale(cos(face)<0?-1:1,1);g.translate(phase*.55,11-Math.abs(phase)*1.75);
    g.rotate(phase*.025);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
    g.drawImage(src,col*size[0],row*size[1],size[0],size[1],-w*.5,-h,w,h);g.restore();
    return true;
  }

  const palette={
    mikage:{rim:"#e6ff9d",tone:"#98cc51",mid:"#355d45",dark:"#182f2c",veil:"#858bae"},
    akane:{rim:"#ffd3a4",tone:"#db813c",mid:"#82483b",dark:"#392738",veil:"#bba292"}
  };
  const paletteFor=id=>palette[id]||{rim:"#f1e9d6",tone:window.CrewArsenal?.hidden[id]?.tint||"#aac1c4",mid:"#3c5656",dark:"#232f38",veil:"#9ba5a6"};
  const shape=(g,pts,color,edge="",weight=1)=>{
    g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);
    g.closePath();g.fillStyle=color;g.fill();
    if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke();}
  };
  const line=(g,pts,color,weight)=>{
    g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);
    g.strokeStyle=color;g.lineWidth=weight;g.stroke();
  };
  const oval=(g,x,y,a,b,col)=>{
    g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fillStyle=col;g.fill();
  };
  function wheel(g,r,angle,col){
    g.save();g.rotate(angle);
    const pts=Array.from({length:42},(_,i)=>{
      const a=i*TAU/42,d=r*(i%3===0?.84:1);
      return [d*cos(a),d*sin(a)];
    });
    shape(g,pts,"#5a6874","#181a22",1.1);
    oval(g,0,0,r*.72,r*.72,"#2a313a");
    for(let i=0;i<4;i++){g.rotate(TAU/4);shape(g,[[2,-2],[r*.7,-1],[r*.43,3]],col);}
    oval(g,0,0,r*.22,r*.22,"#fff3d0");g.restore();
  }
  function clampTool(g,col){
    line(g,[[0,13],[0,0],[-5,-6],[-5,-13]],"#19282b",6);
    line(g,[[0,13],[0,0],[-5,-6],[-5,-13]],col,2.5);
    line(g,[[0,0],[5,-6],[5,-13]],"#c7d0ca",2.6);
    shape(g,[[-6,-6],[-2,-4],[-1,0],[-6,-2]],"#d4d9b0");
  }
  function actor(g,id,x,y,face,t,moving){
    const p=paletteFor(id),job=window.CrewArsenal?.hidden[id],type=job?.i??0;
    g.save();g.translate(x,y);
    oval(g,1,11,17,7,"#090d16cf");
    if(cos(face)<0)g.scale(-1,1);
    const k=moving?sin(t*17)*3:0, outline="#101d23";
    const b=(pts,color,w=1.15)=>shape(g,pts,color,outline,w);
    const a=(pts,color)=>shape(g,pts,color);
    b([[-10,3],[-1,4],[-3,15+k],[-12,16+k],[-13,12+k]],"#242a34");
    b([[2,4],[10,3],[12,15-k],[3,15-k]],"#31313a");
    line(g,[[-11,11+k],[-4,11+k]],p.veil,1);
    b([[-8,-10],[-13,-7],[-17,2],[-13,10],[-8,7],[-6,11],[9,11],[12,6],[16,5],[16,-4],[8,-12]],p.dark);
    a([[-8,-9],[0,-10],[5,7],[-7,9],[-11,0]],p.mid);
    a([[-13,-5],[-9,-6],[-7,-2],[-11,0]],p.tone);
    a([[6,-8],[10,-7],[13,-2],[10,2],[6,0]],p.tone);
    line(g,[[-10,4],[-5,3],[5,4],[10,2]],p.rim,1.6);
    b([[-8,-16],[-5,-22],[7,-23],[12,-18],[10,-9],[3,-6],[-4,-8]],id==="mikage"?"#565e59":"#9a6958");
    if(id==="mikage"||type%3===0){
      b([[-11,-17],[-9,-24],[-4,-29],[5,-29],[10,-26],[13,-17],[8,-15]],p.mid);
      a([[-7,-25],[-3,-28],[4,-28],[7,-25],[4,-22],[-5,-22]],p.tone);
      a([[-6,-18],[13,-19],[11,-14],[2,-12],[-3,-13]],"#172930");
      line(g,[[0,-16],[10,-17]],p.rim,1.5);
      b([[-16,-9],[-10,-9],[-10,4],[-17,7],[-20,0]],"#424e42");
      line(g,[[-14,2],[-20,8],[-13,13],[1,9],[15,8]],"#a2b55f",1.6);
      g.save();g.translate(16,1);g.rotate(.63);
      if(type%5===0)clampTool(g,p.rim);
      else if(type%5===1){wheel(g,9,.2,p.tone);line(g,[[1,1],[1,14]],p.rim,2);}
      else if(type%5===2){line(g,[[0,13],[0,-13]],p.rim,3);shape(g,[[-7,-16],[7,-16],[7,-10],[-7,-10]],p.tone,outline);}
      else if(type%5===3){line(g,[[0,13],[0,-12],[8,-13],[8,-6]],p.tone,3);}
      else{oval(g,0,0,8,7,p.tone);line(g,[[0,11],[0,-9]],p.rim,2);}
      g.restore();
    }else{
      b([[-11,-17],[-9,-25],[-3,-27],[4,-28],[12,-24],[14,-18],[5,-19],[-1,-17]],p.tone);
      line(g,[[-6,-24],[1,-25],[9,-23]],p.rim,1.8);
      b([[-2,-18],[12,-18],[13,-10],[7,-8],[-1,-11]],"#3d4b58");
      a([[2,-17],[10,-17],[10,-15],[6,-13],[2,-13]],p.rim);
      g.save();g.translate(14,6);if(type===1||type%5===0)wheel(g,9,moving?t*9:.2,p.rim);
      else if(type%5===1)clampTool(g,p.rim);
      else if(type%5===2){line(g,[[-8,8],[12,-13]],p.tone,3);shape(g,[[8,-15],[13,-18],[15,-13],[12,-9]],p.rim);}
      else if(type%5===3){line(g,[[-8,7],[1,-8],[11,-5],[13,0]],p.tone,5);}
      else{oval(g,0,0,7,9,p.tone);line(g,[[0,-4],[0,8]],p.rim,2);}
      g.restore();
      b([[9,-2],[17,-2],[19,1],[11,5],[6,4]],"#6b4f3e");
    }
    g.restore();
  }
  function relicSymbol(g,pattern,scale,spin,color){
    g.save();g.rotate(spin);
    if(pattern==="return")shape(g,[[-scale,0],[0,-scale*.95],[scale,0],[0,scale*.35]],color,"#243540",1.2);
    else if(pattern==="bounce"){oval(g,0,0,scale,scale,color);oval(g,-scale*.22,-scale*.22,scale*.37,scale*.37,"#fcf5de");}
    else if(pattern==="trail")shape(g,[[-scale,-4],[scale,-4],[scale*.6,5],[-scale,5]],color,"#23303b",1.2);
    else if(pattern==="mine")shape(g,[[0,-scale],[scale,0],[0,scale],[-scale,0]],color,"#23303b",1.2);
    else if(pattern==="guard"){g.beginPath();g.arc(0,0,scale,0,TAU);g.lineWidth=2.4;g.strokeStyle=color;g.stroke();oval(g,0,0,3,3,color);}
    else wheel(g,scale,0,color);
    g.restore();
  }
  function monument(g,id,x,y,t,info){
    const p=info?.color?{tone:info.color,rim:"#f5f3de"}:paletteFor(id);g.save();g.translate(x,y);
    const grad=g.createRadialGradient(0,5,1,0,5,29);
    grad.addColorStop(0,p.tone+"50");grad.addColorStop(1,p.tone+"00");
    oval(g,0,5,29,29,grad);
    shape(g,[[-22,9],[-11,1],[11,1],[22,9],[14,18],[-15,18]],"#252a32","#647178");
    shape(g,[[-16,5],[-12,-3],[13,-3],[17,5],[9,9],[-9,9]],"#4b5259",p.tone,1.1);
    line(g,[[-10,12],[-4,10],[10,11]],p.rim,1);
    if(window.CrewSalvage?.tool(g,id,0,0,t,p.tone)){g.restore();return;}
    g.translate(0,-13+sin(t*3)*1.4);
    if(info?.pattern)relicSymbol(g,info.pattern,11,t*1.2,info.color);
    else if(id==="mikage")clampTool(g,p.rim);
    else if(id==="akane")wheel(g,11,t*1.2,p.rim);
    else relicSymbol(g,["return","bounce","mine","guard","trail"][info.i%5],11,t*.8,p.tone);
    g.restore();
  }
  function effect(g,f,x,y,u){
    if(u<0||u>1)return;
    const z=f.stage||0, cap=Math.min(4,z), fade=(1-u)**.67, travel=.30+.7*(1-(1-u)**3);
    const dx=(f.tx??f.x)-f.x,dy=(f.ty??f.y)-f.y, len=Math.hypot(dx,dy);
    g.save();g.translate(x,y);g.globalAlpha=fade;
    if(f.shape==="relicBurst"){
      const cr=f.r*travel,co=f.color||"#f4d3a0";
      g.globalAlpha*=.66;oval(g,0,0,cr,cr*.78,co+"52");g.globalAlpha=fade;
      const n=5+(f.seed||0)%8;
      for(let i=0;i<n;i++){
        g.save();g.rotate(i*TAU/n+u*.42);
        shape(g,[[cr*.28,0],[cr*.75,-3-cap*.5],[cr+5,0],[cr*.85,3+cap*.5]],co);
        line(g,[[cr*.57,0],[cr+2,0]],"#fff8d8",.8);g.restore();
      }
    }else if(f.shape==="burst"||f.shape==="orbit"){
      const co=f.color||"#f4cc9d",n=f.shape==="orbit"?f.count:5+cap,rr=f.r*(f.shape==="orbit"?.78:travel);
      for(let i=0;i<n;i++){
       g.save();g.rotate(i*TAU/n+u*2.1);g.translate(rr,0);
       if(f.shape==="orbit")wheel(g,7+cap*.5,u*7,co);
       else shape(g,[[-10,0],[-2,-5],[3,-1],[7,4],[-2,4]],co);
       g.restore();
      }
    }else if(f.shape==="line"){
      g.rotate(Math.atan2(dy,dx));const co=f.color||"#ffdbb0",end=len*travel;
      shape(g,[[3,0],[end-10,-2-cap*.8],[end+4,0],[end-10,2+cap*.8]],co);
      line(g,[[end*.4,0],[end+1,0]],"#fff4de",1);
    }else if(f.shape==="fan"){
      const co=f.color||"#ffdbb0",rr=f.r*travel;
      g.rotate(f.angle);for(let i=0;i<3+cap;i++){
        const a=(i/(2+cap)-.5)*f.arc;
        g.save();g.rotate(a);shape(g,[[6,0],[rr*.83,-3],[rr+3,0],[rr*.85,3]],co);g.restore();
      }
    }else if(f.shape==="stake"){
      g.rotate(f.angle||0);
      for(let i=0;i<3+cap*2;i++){
        const a=i*2.399, r=f.r*travel*(.48+(i%4)*.15);
        g.save();g.rotate(a);
        const k=(i%2?1:-1)*(4+z*1.1);
        line(g,[[2,0],[r*.37,k],[r*.58,k*.22],[r-1,k*1.35]],"#070d13db",3+cap*.47);
        line(g,[[3,0],[r*.38,k],[r*.58,k*.22],[r-1,k*1.35]],i%2?"#dc9857":"#ffda97",.9+cap*.28);
        const q=r*1.05;
        shape(g,[[q,-2],[q+2+cap,0],[q+1,2+cap],[q-3,1]],i%3?"#786655":"#e7c69c","#222325",.66);
        if(z>=3)line(g,[[r*.48,k],[r*.69,-k*.58],[r*.86,-k*.62]],"#c69a71",1);
        g.restore();
      }
    }else if(f.shape==="umbrella"){
      g.rotate(f.angle||0);const r=f.r*(.78+.22*travel),a=f.arc/2;
      for(let i=0;i<=cap;i++){
        const rr=r-i*5, offset=i*.068;
        g.beginPath();g.arc(0,0,rr,-a+offset,a-offset);g.arc(0,0,rr-(i===0?5:1.5),a-offset,-a+offset,true);g.closePath();
        g.fillStyle=i===0?"#dcf8ff":i%2?"#86d5ed":"#b4c8d2";g.fill();
      }
      for(let i=0;i<3+cap*2;i++){
        const b=-a+f.arc*(i+.5)/(3+cap*2),v=r*(.9+(i%3)*.08);
        g.save();g.rotate(b);shape(g,[[v-11,-2],[v+4,-1],[v+1,4]],i%2?"#a7d8e5":"#ecffff","#507483",.55);g.restore();
      }
    }else if(f.shape==="stitch"||f.shape==="arc"){
      g.rotate(Math.atan2(dy,dx));
      const spark=f.shape==="arc", color=f.color||(spark?"#c2fb69":"#ef687e"), n=Math.max(2,Math.min(8,Math.round(len/19)));
      const points=Array.from({length:n+1},(_,i)=>[len*i/n,i===0||i===n?0:(i%2?1:-1)*(spark?4+(i%3)*1.8+cap:1.8+cap*1.2)]);
      line(g,points,spark?"#5a9635a0":"#7d283ca0",4+cap*1.45);
      line(g,points,color,1.4+(f.width||1)*.18+cap*.37);
      line(g,points,spark?"#f8ffca":"#ffe5e1",.7);
      for(let j=1;j<=cap;j++){
        const bend=j%2?1:-1;
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.48,bend*(5+j*3)*travel,len,0);
        g.strokeStyle=color;g.lineWidth=.65;g.stroke();
      }
      if(z>=1||spark)shape(g,[[len-4,-5],[len+4,-2],[len+6,3],[len-2,5],[len-7,0]],spark?"#b1ed84":"#ff778c");
    }else if(f.shape==="saw"){
      g.rotate(Math.atan2(dy,dx));
      const q=len*Math.min(1,.12+u*4.3),r=(f.width||16)*.52;
      line(g,[[0,0],[q,0]],"#161820",r+4);line(g,[[6,0],[q,0]],"#ef936159",2+cap);
      g.save();g.translate(q,0);wheel(g,r,u*13,"#ffc783");g.restore();
      for(let i=0;i<5+2*cap;i++){
        const k=1+i%4,y=(i%2?1:-1)*(2+k*3)*travel;
        line(g,[[q-(i+1)*2,y*.45],[Math.max(0,q-(i+4)*3),y]],i%3?"#ffc48a":"#fff8ca",.9+cap*.18);
      }
    }else if(f.shape==="grid"){
      g.rotate(u*.15);
      for(let i=0;i<6;i++){
        g.rotate(TAU/6);line(g,[[f.r*.2,0],[f.r*.48,-5],[f.r*.67,4],[f.r*travel,0]],i%2?"#78b946":"#dbffae",1.5);
      }
    }
    g.restore();
  }
  function relic(g,o,w,x,y,dt){
   const co=w.color,id=o.seed,pattern=w.pattern;
   g.save();g.translate(x,y);
   if(pattern==="trail"){
     const len=o.span*.56;
     g.rotate(o.angle);g.globalAlpha=Math.max(0,1-dt/2.5);
     shape(g,[[0,-o.r*.6],[len,-o.r*.55],[len,5],[0,o.r*.7]],co+"50");
     line(g,[[0,0],[len,0]],co,1.4);
     for(let i=0;i<6;i++)line(g,[[len*i/6,-5],[len*i/6+7,4]],co,1);
   }else if(pattern==="guard"||pattern==="mine"){
     const r=pattern==="mine"?15+o.r*.20:17+o.r*.15;
     const f=.45+.5*Math.pow(Math.sin(dt*4),2);
     g.globalAlpha=f;
     g.beginPath();g.ellipse(0,1,r,r*.70,0,0,TAU);
     g.strokeStyle=co;g.lineWidth=1.1;g.stroke();g.globalAlpha=1;
     relicSymbol(g,pattern,id%3+6,dt*.7*(id%2?1:-1),co);
   }else{
     g.rotate(o.angle);const r=6+id%4;
     line(g,[[-(r+17),0],[-4,0]],co+"79",2);
     relicSymbol(g,pattern,r,pattern==="return"?dt*(id%3+5):0,co);
   }
   g.restore();
  }
  window.CrewLooks={actor,monument,effect,sprite,loadSprite,onSpriteReady,relic};
})();
