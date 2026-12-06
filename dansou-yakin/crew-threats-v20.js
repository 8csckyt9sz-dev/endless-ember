(() => {
  "use strict";
  const types = {
    flank: { hp: 9, speed: 92, r: 9, damage: 7, xp: 1 },
    ram: { hp: 29, speed: 46, r: 15, damage: 15, xp: 2 },
    thrower: { hp: 20, speed: 41, r: 12, damage: 12, xp: 2 }
  };
  // Packs give the player recognizable problems, not just higher enemy HP.
  function pack(wave,a,r) {
    if(wave===1) return r<.25?[["flank",a],["crawler",a-.55,25]]:[["crawler",a]];
    if(wave===2) return r<.44?[["crawler",a],["flank",a+1.2,25]]:r<.67?[["ram",a]]:[["crawler",a],["crawler",a+.24,21]];
    if(wave===3) return r<.34?[["thrower",a],["crawler",a+.41,18]]:r<.61?[["brute",a],["flank",a+1.75,23]]:[["crawler",a],["crawler",a+.32,24]];
    const pattern=(wave-4)%3;
    if(pattern===0) return r<.42?[["ram",a],["crawler",a+.56,24]]:r<.75?[["flank",a-1.4],["flank",a+1.4,25]]:[["shooter",a],["crawler",a-1.1]];
    if(pattern===1) return r<.43?[["thrower",a],["shooter",a+1.45]]:r<.73?[["crawler",a],["flank",a+.92]]:[["brute",a],["crawler",a-.28]];
    return r<.40?[["brute",a],["crawler",a-.32],["crawler",a+.32,26]]:r<.73?[["ram",a],["flank",a+1.75,28]]:[["thrower",a],["crawler",a-1.4]];
  }
  function motion(e,p,dir,dt,t,hurt) {
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),x=dx/(d||1),y=dy/(d||1);
    if(e.kind==="flank") {
      // A lightly armoured runner cuts off the exit instead of trailing the mob.
      const lead=d>38?Math.min(74,d*.46):0, side=lead*.38*(e.side||1);
      const u=dx+dir.x*lead-y*side,v=dy+dir.y*lead+x*side,len=Math.hypot(u,v)||1;
      e.face=Math.atan2(v,u);
      return [u/len,v/len];
    }
    const a=e.threat;
    if(e.kind==="ram") {
      if(a&&t<a.at) { e.face=a.angle;return [0,0]; }
      if(a&&t<a.at+a.dash) {
        const u=Math.cos(a.angle),v=Math.sin(a.angle);
        const advance=Math.min(dt*235,a.left);
        e.face=a.angle;
        e.x+=u*advance;e.y+=v*advance;a.left-=advance;
        return [0,0];
      }
      if(a){e.threat=null;e.shot=2.15;}
      e.shot-=dt;
      if(e.shot<=0&&d<185&&d>30){
        e.threat={angle:Math.atan2(y,x),x:e.x,y:e.y,at:t+.72,life:.72,dash:.79,left:177};
        return [0,0];
      }
      return [x,y];
    }
    if(a) {
      if(t<a.at) return [0,0];
      if(Math.hypot(p.x-a.x,p.y-a.y)<=a.r+8)hurt(e.damage);
      e.threat=null;e.shot=2.8;
      return [0,0];
    }
    e.shot-=dt;
    if(e.shot<=0&&d<246) {
      e.threat={x:p.x+dir.x*30,y:p.y+dir.y*30,r:32,at:t+1.13,life:1.13,fromX:e.x,fromY:e.y};
      return [0,0];
    }
    if(d<105)return [-x*.62,-y*.62];
    if(d<170)return [-y*.36,x*.36];
    return [x,y];
  }
  function poly(g,pts,fill,edge="#171b20"){
    g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();
    g.lineWidth=1.65;g.strokeStyle=edge;g.stroke();
  }
  function oval(g,x,y,r,ry,fill,edge=null) {
    g.beginPath();g.ellipse(x,y,Math.max(.1,r),Math.max(.1,ry),0,0,Math.PI*2);
    if(fill){g.fillStyle=fill;g.fill();}if(edge){g.strokeStyle=edge;g.lineWidth=1.35;g.stroke();}
  }
  function draw(g,e,x,y,t) {
    const k=e.kind;if(!types[k])return false;
    g.save();g.translate(x,y);oval(g,0,4,e.r*1.04,e.r*.49,"#0a0d10a6");g.rotate(e.face);
    const flash=e.flash>.08, moving=e.threat?0:Math.sin(t*(k==="flank"?21:12)+e.x*.01);
    if(k==="flank"){
      poly(g,[[-11,-8+moving],[-1,-5],[9,-4],[13,0],[9,4],[-1,5],[-11,8+moving],[-6,1]],flash?"#bdc9ae":"#81906c");
      poly(g,[[-6,-3],[6,-3],[10,0],[6,3],[-6,3]],"#2d3431");
      g.fillStyle="#d7c586";g.fillRect(6,-1.3,4,2.6);
    }else if(k==="ram"){
      const dash=e.threat&&t>=e.threat.at;
      poly(g,[[-15,-11],[-4,-13],[7,-12],[17,-6],[17,6],[7,12],[-4,13],[-15,10],[-11,0]],flash?"#cdc9b9":"#676b68");
      poly(g,[[2,-11],[13,-8],[18,-3],[18,3],[13,8],[2,11],[6,0]],e.threat?"#a96039":"#8f7454");
      poly(g,[[-12,-6],[-5,-8],[2,-5],[2,5],[-5,8],[-12,6]],"#393e3e");
      g.fillStyle=dash?"#ffe0a0":"#d5a16c";g.fillRect(12,-1.2,5,2.4);
    }else{
      poly(g,[[-11,-9],[1,-13],[9,-9],[12,6],[5,12],[-7,10],[-12,5]],flash?"#c5b6a0":"#727783");
      oval(g,-2,0,7,7,"#333840","#b2a38c");
      oval(g,-2,0,4,3.6,e.threat?"#e3a268":"#a77c5d");
      poly(g,[[3,-8],[12,-7],[14,-4],[12,-2],[3,-3]],"#878477");
    }
    g.restore();return true;
  }
  function warning(g,e,cx,cy,t) {
    const a=e.threat;if(!a||a.at<=t)return;
    const u=Math.max(0,Math.min(1,1-(a.at-t)/a.life));
    g.save();g.translate(a.x+cx,a.y+cy);
    if(e.kind==="ram"){
      g.rotate(a.angle);
      g.fillStyle="#b34b2433";g.fillRect(0,-15,192,30);
      g.strokeStyle="#eb9c67";g.lineWidth=1.45;
      g.beginPath();g.moveTo(0,-15);g.lineTo(192,-15);g.lineTo(192,15);g.lineTo(0,15);g.stroke();
      g.beginPath();g.moveTo(0,0);g.lineTo(187*u,0);g.stroke();
    }else{
      oval(g,0,0,a.r,a.r,"#a447233d","#ed9b70");
      oval(g,0,0,a.r*u,a.r*u,null,"#df895c");
      g.translate((a.fromX-a.x)*(1-u),(a.fromY-a.y)*(1-u)-38*4*u*(1-u));
      poly(g,[[-4,-2],[0,-5],[4,-2],[3,3],[-3,4]],"#dd9e70");
    }
    g.restore();
  }
  window.CrewThreats={types,pack,motion,draw,warning};
})();
