(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = a => Math.min(1, Math.max(0, a));
  const pick = {gantetsu:"hammer", shigure:"umbrella", io:"thread", mikage:"spark", akane:"wheel"};
  const family = {crush:"hammer",quake:"hammer",arc:"spark",chain:"spark",grid:"spark",
    snare:"thread",line:"thread",wall:"thread",saw:"wheel",orbit:"wheel",cross:"wheel",
    fan:"umbrella",cone:"umbrella",pulse:"pulse",push:"pulse",mark:"pulse"};
  function draw(canvas, hero, tint, seconds) {
    const g = canvas.getContext("2d"), type = pick[hero] || family[CrewArsenal.hidden[hero]?.patterns[2]] || "pulse";
    const u = reduced.matches ? .34 : seconds;
    const wind = clamp(u/.18), snap = clamp((u-.18)/.11), recover = clamp((u-.30)/.25);
    const drive = (-wind*8 + snap*21)*(1-recover);
    const after = u-.25;
    g.clearRect(0,0,200,150);
    g.save();g.beginPath();g.moveTo(2,124);g.lineTo(184,124);g.strokeStyle=tint+"50";g.stroke();
    if(after>=0){
      const phase=clamp(after/.39), color=tint, stage=1;
      const fx=(shape,x,y,extra)=>CrewCombatFX.draw(g,{shape,x,y,color,stage,...extra},x,y,phase);
      if(type==="hammer"){
        for(let i=0;i<3;i++)if(after>=i*.048)fx("stake",110+i*26,117,{r:17-i*2,angle:0});
      }else if(type==="umbrella")fx("umbrella",93,88,{r:64,angle:-.08,arc:1.65});
      else if(type==="thread"){
        for(let i=0;i<3;i++)fx("stitch",97,89,{tx:177-i*8,ty:70+21*i,width:2});
      }else if(type==="spark"){
        fx("arc",96,86,{tx:139,ty:73,width:2});fx("arc",139,73,{tx:178,ty:97,width:2});
      }else if(type==="wheel"){
        for(let i=0;i<2;i++)fx("saw",92,86,{tx:183,ty:70+i*33,width:9});
      }else fx("burst",138,94,{r:31,angle:0});
    }
    g.translate(72+drive,104+wind*5-snap*8);
    g.rotate((-.19*wind+.40*snap)*(1-recover));
    if(Object.hasOwn(pick,hero)&&["gantetsu","shigure","io"].includes(hero)){
      CrewArt.hero(g,hero,0,0,0,u,false,"skill");
    } else if(!CrewLooks.sprite(g,hero,0,0,0,u,false,true)) CrewLooks.actor(g,hero,0,-7,0,u,false);
    // Foreground tool motion ties the wind-up to the release rather than moving just the card.
    g.translate(17,-31);g.rotate(-.4-1.05*wind+1.82*snap-.25*recover);
    g.lineCap="round";g.strokeStyle="#17212b";g.lineWidth=6;
    if(type==="hammer"){
      g.beginPath();g.moveTo(-4,10);g.lineTo(37,-5);g.stroke();
      g.strokeStyle=tint;g.lineWidth=3;g.stroke();
      g.fillStyle="#2a3946";g.fillRect(29,-14,15,16);g.strokeStyle=tint;g.lineWidth=2;g.strokeRect(29,-14,15,16);
    }else if(type==="umbrella"){
      g.beginPath();g.moveTo(-3,9);g.lineTo(23,-5);g.stroke();
      g.beginPath();g.moveTo(12+snap*5,-1-snap*9);g.quadraticCurveTo(27,-26-snap*6,42,3+snap*7);g.lineTo(23,-4);g.closePath();
      g.fillStyle="#334856";g.fill();g.strokeStyle=tint;g.lineWidth=2;g.stroke();
    }else if(type==="wheel"){
      g.translate(23,-2);g.rotate(u*15);g.fillStyle="#35414a";g.beginPath();
      for(let i=0;i<20;i++){const a=i*Math.PI/10,r=i%2?9:12;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
      g.closePath();g.fill();g.strokeStyle=tint;g.lineWidth=1.5;g.stroke();
    }else{
      g.beginPath();g.moveTo(0,8);g.lineTo(16,-1);g.stroke();g.strokeStyle=tint;g.lineWidth=2;g.stroke();
    }
    g.restore();
  }
  window.CrewCutin = {draw};
})();
