(() => {
"use strict";
// These are object silhouettes shared by the card, log and world, not color codes alone.
const sigil = {
 anvil:"M1 7 L6 7 L6 5 L23 5 L19 11 L15 12 L15 15 L19 18 L19 21 L5 21 L5 18 L9 15 L9 12 L5 12 Z",
 blades:"M3 3 L20 5 L14 9 L4 9 Z M3 11 L20 13 L14 17 L4 17 Z M4 19 L20 19 L14 23 L4 23 Z",
 beacon:"M3 12 L6 12 L6 8 L9 5 L15 5 L18 8 L18 12 L21 12 L21 19 L3 19 Z M11 0 L13 0 L13 4 L11 4 Z",
 spool:"M4 4 L20 4 L20 7 L16 7 L16 17 L20 17 L20 20 L4 20 L4 17 L8 17 L8 7 L4 7 Z M8 10 L8 13 L16 10 L16 8 Z",
 torch:"M4 8 L12 8 L18 5 L21 5 L21 19 L18 19 L12 16 L4 16 L4 13 L1 13 L1 10 L4 10 Z",
 stake:"M8 18 L10 8 L11 8 L13 18 L11 22 Z M4 4 L16 4 L16 8 L4 8 Z",
 rotor:"M12 1 L14 5 L19 4 L19 9 L23 12 L19 14 L19 19 L14 19 L12 23 L10 19 L5 20 L5 15 L1 12 L5 10 L5 5 L10 5 Z",
 lamp:"M8 4 L10 2 L14 2 L16 4 L18 5 L20 19 L17 22 L7 22 L4 19 L6 5 Z",
 wire:"M3 17 C8 9 12 22 16 13 C20 4 10 1 8 8 C5 16 19 17 21 9 L22 12 C20 21 5 22 4 12 C3 3 12 1 18 4 C25 8 20 23 12 20 L3 19 Z",
 fan:"M12 20 L2 9 L7 3 L12 16 L17 3 L22 9 Z",
 saw:"M2 17 L13 7 L17 3 L20 7 L19 11 L14 13 L8 21 Z",
 arc:"M12 2 L5 13 L10 13 L8 23 L21 10 L15 10 L18 2 Z",
 burst:"M12 1 L15 8 L23 6 L19 13 L23 18 L16 17 L12 23 L9 17 L2 18 L5 13 L1 6 L9 8 Z",
 orbit:"M12 1 A11 11 0 1 0 12 23 A11 11 0 1 0 12 1 Z M12 5 A7 7 0 1 1 12 19 A7 7 0 1 1 12 5 Z",
 push:"M1 6 L10 6 L15 12 L10 18 L1 18 L7 12 Z M12 6 L17 6 L23 12 L17 18 L12 18 L18 12 Z",
 stack:"M12 1 L22 8 L12 15 L2 8 Z M2 12 L12 19 L22 12 L22 15 L12 22 L2 15 Z",
 cross:"M10 2 L14 2 L14 10 L22 10 L22 14 L14 14 L14 22 L10 22 L10 14 L2 14 L2 10 L10 10 Z",
 dart:"M1 16 L17 4 L22 3 L21 9 L6 21 L2 22 Z",
 spark:"M12 1 L14 10 L23 12 L14 14 L12 23 L10 14 L1 12 L10 10 Z",
 guard:"M12 2 L21 5 L20 14 L17 19 L12 22 L7 19 L4 14 L3 5 Z",
 hook:"M12 2 L17 2 L17 16 C17 24 4 24 4 16 L4 12 L8 16 C7 19 12 21 12 16 Z",
 wheel:"M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z M12 7 A5 5 0 1 1 12 17 A5 5 0 1 1 12 7 Z",
 fork:"M3 2 L7 2 L7 9 L10 11 L10 3 L14 3 L14 11 L17 9 L17 2 L21 2 L21 11 L15 16 L15 22 L9 22 L9 16 L3 11 Z",
 bolt:"M4 8 L9 8 L9 3 L15 3 L15 8 L20 8 L20 16 L15 16 L15 21 L9 21 L9 16 L4 16 Z",
 shard:"M5 2 L19 5 L23 15 L15 22 L2 18 L1 10 Z",
 ring:"M12 2 L20 6 L23 12 L19 20 L12 23 L4 19 L1 12 L5 4 Z M12 6 L6 8 L6 14 L10 18 L15 18 L18 14 L18 9 Z",
 trail:"M2 5 L18 5 L22 7 L18 10 L2 10 L5 8 Z M2 13 L18 13 L22 15 L18 18 L2 18 L5 15 Z",
 vial:"M9 2 L15 2 L15 8 L20 14 L20 20 L16 22 L8 22 L4 20 L4 14 L9 8 Z",
 lens:"M2 12 Q12 -3 22 12 Q12 27 2 12 Z M12 7 A5 5 0 1 0 12 17 A5 5 0 1 0 12 7 Z",
 rail:"M3 4 L21 4 L21 8 L15 8 L15 16 L21 16 L21 20 L3 20 L3 16 L9 16 L9 8 L3 8 Z",
 flag:"M5 2 L21 4 L15 12 L20 17 L8 16 L8 22 L5 22 Z",
 wave:"M1 16 Q7 3 13 12 Q17 16 22 7 L23 10 Q17 23 11 15 Q6 9 2 20 Z",
 drop:"M12 1 Q15 6 21 13 Q23 22 12 23 Q1 22 3 13 Z",
 coil:"M19 7 C19 0 2 0 2 10 C2 19 17 18 17 11 C17 5 8 5 8 10 C8 13 12 14 13 11 L10 10 C11 8 13 10 13 11 C13 15 6 15 6 10 C6 4 15 4 17 8 L21 11 Z",
 prism:"M12 1 L23 21 L1 21 Z M12 7 L6 18 L18 18 Z",
 meter:"M2 5 L22 5 L22 19 L2 19 Z M6 9 L6 15 L18 15 L18 9 Z"
};
const common={impact:"anvil",steel:"blades",lamp:"beacon",wire:"spool",flares:"torch"};
const field=["saw","hook","wheel","cross","fork","dart","bolt","shard","push","meter","trail","vial","flag","drop","rail","arc","lamp","stack","guard","prism","coil","lens","rotor","wave","fan"];
const shapes={quake:"stake",line:"rail",mark:"lens",wall:"trail",chain:"wire",orbit:"orbit",saw:"saw",arc:"arc",fan:"fan",cross:"cross",cone:"prism",snare:"hook",pulse:"lamp",push:"push",crush:"stake",grid:"stack"};
const paths={};
function nameGlyph(id,pattern){
 if(Object.hasOwn(common,id))return common[id];
 const num=/^m([1-9][0-9]?)$/.exec(id);
 if(num)return field[+num[1]-1]||"spark";
 if(id==="skill")return "arc";
 if(id==="combo0")return "stack";
 if(id==="combo1")return "burst";
 return shapes[pattern]||"spark";
}
function paint(ctx,d,x,y,size){
 const glyph=d.glyph||nameGlyph(d.id,d.pattern),path=paths[glyph]??=(new Path2D(sigil[glyph]||sigil.spark));
 ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/24,size/24);
 if(d.band>0){
  ctx.save();ctx.translate(4.1,-.8);ctx.scale(.66,.66);
 }
 ctx.lineWidth=2.1;ctx.strokeStyle="#111a24";ctx.stroke(path);
 ctx.fillStyle=d.color||"#f1d09d";ctx.fill(path,"evenodd");
 if(d.band>0){
  ctx.restore();ctx.fillStyle=d.color||"#f1d09d";
  for(let i=0;i<d.band;i++)ctx.fillRect(5+(14-(d.band*3+(d.band-1)*2))/2+i*5,18,3,4);
 }
 ctx.restore();
}
function node(d,css="weapon-glyph"){
 const c=document.createElement("canvas");c.width=32;c.height=32;c.className=css;c.setAttribute("aria-hidden","true");
 paint(c.getContext("2d"),d,16,16,24);return c;
}
function world(ctx,d,x,y,age,withName,small=false){
 ctx.save();ctx.globalAlpha*=age>.64?(1-age)/.36:1;ctx.translate(x,y-age*5);
 ctx.fillStyle="#101820ed";ctx.strokeStyle=d.color||"#edd3a0";ctx.lineWidth=1.1;
 if(withName){
   ctx.font="bold 11px system-ui";ctx.textBaseline="middle";
   const name=d.name.length>11?d.name.slice(0,10)+"…":d.name,len=ctx.measureText(name).width,h=23,w=len+36;
   ctx.fillRect(-w/2,-h/2,w,h);ctx.strokeRect(-w/2,-h/2,w,h);
   paint(ctx,d,-w/2+12,0,15);
   ctx.fillStyle="#fff3de";ctx.fillText(name,-w/2+24,1);
 }else{
   const r=small?7:10;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();paint(ctx,d,0,0,r*1.47);
 }ctx.restore();
}
window.CrewWeaponMarks={nameGlyph,paint,node,world};
})();
