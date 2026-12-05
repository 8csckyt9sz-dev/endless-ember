"use strict";
const BUILD=document.querySelector('meta[name="game-version"]').content;
const vBadge='<strong class="version-badge title-version" aria-label="ゲームのバージョン">v'+BUILD+'</strong>';
document.getElementById("header-version").textContent="v"+BUILD;
const $=id=>document.getElementById(id), W=33,H=25, S=48, CX=5,CY=4, KEY="lantern-bazaar-v1", BEST="lantern-bazaar-best-v1";
const dirs=[[0,-1],[1,0],[0,1],[-1,0]], distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const itemNames={bread:"焼きパン",tonic:"薬草茶",salt:"閃光塩",steel:"研ぎ石"};
const itemInfo={bread:"満腹度を45回復",tonic:"体力を12回復",salt:"近くの敵を3手止める",steel:"装備中の武器を1段階強化"};
// Each slot changes a different part of the turn loop. Item IDs are also save IDs.
const gear={
 marketBlade:{slot:"weapon",name:"市鋼の短剣",detail:"攻撃 +2",power:2},
 kilnBlade:{slot:"weapon",name:"窯割りの鉈",detail:"攻撃 +1。磁器の番人にはさらに +4",power:1},
 ironBlade:{slot:"weapon",name:"門番の大剣",detail:"攻撃 +4",power:4},
 reedShield:{slot:"shield",name:"葦編みの盾",detail:"被ダメージ −1。満腹度の減りが半分",guard:1},
 gateShield:{slot:"shield",name:"門金の盾",detail:"被ダメージ −3",guard:3},
 lanternRing:{slot:"ring",name:"残灯の指輪",detail:"満腹40%以上なら、自然回復が8手ごとから4手ごとに"},
 wayRing:{slot:"ring",name:"見張りの指輪",detail:"見える範囲が5マスから6マスに広がる"},
 reedArrow:{slot:"ammo",name:"葦の矢",detail:"直線5マス。威力4",power:4,reach:5},
 ironArrow:{slot:"ammo",name:"鉄頭の矢",detail:"直線6マス。威力7",power:7,reach:6}
};
Object.assign(gear,{
 tideSpear:{slot:"weapon",name:"引潮の槍",detail:"攻撃 +3。直線2マス先まで突ける。",power:3,rare:true,color:"#83e9f2",sigil:"潮"},
 thunderMallet:{slot:"weapon",name:"雷灯の鎚",detail:"攻撃 +3。殴った敵の隣にも雷が飛ぶ。",power:3,rare:true,color:"#fff096",sigil:"雷"},
 emberSabre:{slot:"weapon",name:"残火の刃",detail:"攻撃 +3。敵を倒すと体力を3回復。",power:3,rare:true,color:"#ffab77",sigil:"火"}
});
const vaultKinds={
 echo:{title:"記憶の蔵",relic:"返し灯",icon:"灯",color:"#91ffe1",hint:"蔵守りが巡回している。奥の灯を取って戻ろう。",use:"目印を置き、あとから同じ階のその場所へ戻る。"},
 bell:{title:"眠りの蔵",relic:"眠り鈴",icon:"鈴",color:"#d7b4ff",hint:"像が眠っている。鈴を取ると、通った道が危なくなる。",use:"近くの敵を3手止める。今使うか、奥の番人まで取っておくか。"},
 trade:{title:"影の取引所",relic:"影札",icon:"影",color:"#f7ab92",hint:"番人はいない。祭壇の札を調べてみよう。",use:"見えている敵と場所を入れ替える。敵に塞がれた道の向こうへ抜けられる。"}
};
const vaultKeys=["echo","bell","trade"];
const vaultSpec=hidden=>vaultKinds[hidden?.kind]||vaultKinds.echo;
const roads={
 bell:{name:"鐘番の回廊",tone:"戦う",color:"#ddb8ff",desc:"鐘番を倒すまで階段は封鎖。勝てば敵を止める眠り鈴。",reward:"眠り鈴",charge:"bellCharges",zone:"market"},
 echo:{name:"水鏡の水門",tone:"探す",color:"#96f1fc",desc:"二つの水門レバーを探す。浅瀬は腹が減る。報酬は帰り道を縮める返し灯。",reward:"返し灯",charge:"echoCharges",zone:"canal"},
 shade:{name:"灯のない細道",tone:"忍ぶ",color:"#f6b8a7",desc:"視界も敵の気配も狭い。灯すか、暗いまま抜けるか。報酬は敵と入れ替わる影札。",reward:"影札",charge:"shadeCharges",zone:"market"}
};
const roadKeys=Object.keys(roads);
const rareIds=["tideSpear","thunderMallet","emberSabre"];
Object.assign(gear,{
 hookBlade:{slot:"weapon",name:"手繰り鉤",detail:"攻撃 +1。直線2マス先の敵を引き寄せ、その手は動きを止める。",power:1},
 shoveHammer:{slot:"weapon",name:"送り槌",detail:"攻撃 +2。敵を1マス押し返す。壁を背にした敵には追加2ダメージ。",power:2},
 lineShield:{slot:"shield",name:"筋交いの盾",detail:"被ダメージ −1。水蛇や面守りの直線攻撃はさらに −2。",guard:1,line:2},
 cinderShield:{slot:"shield",name:"炉守りの盾",detail:"火床のダメージなし。焔冠の火印は被ダメージ −3。",guard:0,fire:3},
 hushRing:{slot:"ring",name:"忍び足の指輪",detail:"敵がこちらに気づく距離が2マス短くなる。",hush:2},
 appraiseRing:{slot:"ring",name:"目利きの指輪",detail:"近くの装備と道具の位置を、壁越しでも地図で探れる。",appraise:true}
});
Object.assign(itemNames,{smoke:"煙玉",ward:"身代わり札",pickaxe:"小さなつるはし"});
Object.assign(itemInfo,{
 smoke:"4手の間、隣にいない敵はこちらを見失う。敵の隣では攻撃される。",
 ward:"次に敵の攻撃を受けるターンを一度だけ無傷でしのぐ。",
 pickaxe:"隣の普通のひびを1枚だけ開ける。金色の壁には使えない。"
});
const newFinds=["hookBlade","shoveHammer","lineShield","cinderShield","hushRing","appraiseRing"];
const newTools=["smoke","ward","pickaxe"];
const slots={weapon:"武器",shield:"盾",ring:"指輪",ammo:"矢"};
let aiming=false,shadeAim=false;
function setupGear(){
 g.kit??={};g.stock??={};g.edge??={};
}
function equipmentPower(){
 const id=g.kit.weapon;return (gear[id]?.power||0)+(id?(g.edge[id]||0):0);
}
function wear(id){
 if(mode!=="bag"||!Object.hasOwn(gear,id)||!g.stock[id])return;
 const slot=gear[id].slot;
 const old=g.kit[slot];
 if(old===id)delete g.kit[slot];else g.kit[slot]=id;
 addLog(gear[id].name+(old===id?"を外した。":"を装備した。"));
 aiming=false;mode="play";closeDialog();advance();
}
const species=[
 {kind:"moth",name:"火吸い蛾",hp:5,power:2,range:6,color:"#cf833f"},
 {kind:"mire",name:"翡翠ぬめり",hp:8,power:2,range:4,color:"#438d6c"},
 {kind:"watch",name:"欠け磁器の番人",hp:13,power:4,range:5,color:"#86a9b8"},
 {kind:"fang",name:"錆牙こそ泥",hp:9,power:3,range:7,color:"#af696c"}];
const districts=[
 {id:"market",num:"01",name:"灯籠夜市",hint:"露店を抜け、地下水門へ。",next:"水門をくぐる"},
 {id:"canal",num:"02",name:"青鏡水路",hint:"浅瀬は空腹を早める。水蛇が構えたら横へ。",next:"窯場へ入る"},
 {id:"kiln",num:"03",name:"赤煙の窯",hint:"燃える床を避け、面守りの射線を外せ。",next:"窯の奥へ"}
];
const expeditions={
 lantern:{name:"灯籠夜市",floor:5,land:0,relic:"親灯の火種",tone:"入門",lead:"通る道を自分で選び、拾った秘具で焔冠の灯守りに挑む。",reward:50},
 cistern:{name:"青鏡水路",floor:8,land:1,relic:"水門の青玉",tone:"水路",lead:"浅瀬と水蛇の突進を避け、沈んだ水門を探る。",reward:85},
 furnace:{name:"赤煙の窯",floor:11,land:2,relic:"火喰いの面",tone:"高難度",lead:"火床と面守りの射線をかいくぐり、窯の主に挑む。",reward:140}
};
const expeditionOrder=Object.keys(expeditions);
const charter=(id=g?.expedition)=>Object.hasOwn(expeditions,id)?expeditions[id]:null;
const district=(d,id=g?.expedition)=>districts[charter(id)?.land??(d<3?0:d<6?1:2)];
const artDepth=(d)=>roads[g?.routeTag]?.zone==="canal"?3:[1,3,6][charter()?.land??(d<3?0:d<6?1:2)];
function available(id,store=ledger()){
 const n=expeditionOrder.indexOf(id);
 return n===0||(n>0&&store.seals.includes(expeditionOrder[n-1]));
}
const localEnemies={
 canal:{kind:"eel",name:"青鏡の水蛇",hp:9,power:4,range:6,color:"#4fbddd"},
 kiln:{kind:"mask",name:"赤煙の面守り",hp:12,power:5,range:7,color:"#ff9670"}
};
function hazard(x,y){return g.tiles?.[coord(x,y)]||0;}
const coord=(x,y)=>y*W+x, eq=(a,b)=>a.x===b.x&&a.y===b.y;
let g, mode="title", fx=null, lastHeld=0, route=[], routeTimer=null;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let visualWorld=null,camera=null,sprites=new Map(),frame=0,drawnCamera={x:0,y:0};
function point(m,now){
 const t=m.span?Math.min(1,Math.max(0,(now-m.time)/m.span)):1;
 const q=t*t*(3-2*t);
 return {x:m.ax+(m.x-m.ax)*q,y:m.ay+(m.y-m.ay)*q,t};
}
function refreshMotion(now){
 const reset=visualWorld!==g||mode==="title";
 if(reset){visualWorld=g;camera=null;sprites=new Map();fx=null;}
 const motion=(old,x,y,span)=>{
  if(old&&old.x===x&&old.y===y&&!reduced.matches)return old;
  const from=old&&!reduced.matches?point(old,now):{x,y};
  return {x,y,ax:from.x,ay:from.y,time:now,span:Math.max(Math.abs(x-from.x),Math.abs(y-from.y))<=1.1&&(from.x!==x||from.y!==y)?span:0};
 };
 camera=motion(camera,g.x,g.y,124);
 const next=new Map();
 for(const e of g.enemies)if(e.hp>0)next.set(e,motion(sprites.get(e),e.x,e.y,136));
 sprites=next;
}
function effect(kind,x,y,damage=0,dx=g.face?.[0]||0,dy=g.face?.[1]||1){
 fx={kind,x,y,ax:g.x,ay:g.y,damage,dx,dy,t:performance.now()};
}
function tick(now){frame=0;draw(now);}
function requestFrame(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick);}
const tilesArt=new Map();
function paintTile(x,y,i,j,type,lit,depth,edge,wet){
 const k=[district(depth).id,i,j,type,lit,edge,wet].join(":");
 let tile=tilesArt.get(k);
 if(!tile){
  tile=document.createElement("canvas");tile.width=tile.height=S;
  AkariArt.tile(tile.getContext("2d"),0,0,i,j,type,lit,depth,edge,wet);
  if(tilesArt.size>=340)tilesArt.delete(tilesArt.keys().next().value);
  tilesArt.set(k,tile);
 }
 c.drawImage(tile,x,y);
}
function seed(){return ((Math.random()*0xffffffff)>>>0)||1}
function rng(s){return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}
const rand=(r,a,b)=>a+Math.floor(r()*(b-a+1));
function get(k){try{return localStorage.getItem(k)}catch{return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch{}}
function clear(k){try{localStorage.removeItem(k)}catch{}}
function save(){if(g&&g.hp>0&&mode!=="shop"&&mode!=="title"&&mode!=="dead")put(KEY,JSON.stringify(g))}
function load(){try{const saved=JSON.parse(get(KEY));return saved?.cells?.length===W*H&&saved?.seen?.length===W*H&&saved.hp>0?saved:null}catch{return null}}
function record(){try{return JSON.parse(get(BEST))||{depth:0,gold:0}}catch{return{depth:0,gold:0}}}
function updateRecord(){const b=record();put(BEST,JSON.stringify({depth:Math.max(b.depth,g.depth),gold:Math.max(b.gold,g.gold)}))}
function addLog(msg){g.logs.push(msg);g.logs=g.logs.slice(-2)}
function walkable(x,y){return x>=0&&y>=0&&x<W&&y<H&&g.cells[coord(x,y)]}
function enemyAt(x,y){return g.enemies.find(e=>e.hp>0&&e.x===x&&e.y===y)}
function player(){return{x:g.x,y:g.y}}
function carveFloor(d, inherited, levelSeed, retry=0){
 const r=rng(levelSeed), cells=Array(W*H).fill(0), rooms=[], mission=charter(inherited.expedition), local=roads[inherited.routeTag]?.zone??district(d,inherited.expedition??null).id;
 const terrain=Array(W*H).fill(0), paths=new Set(), firstMarket=d===1&&local==='market';
 const carve=(x,y,v)=>{if(x>0&&y>0&&x<W-1&&y<H-1)cells[coord(x,y)]=Math.max(v,cells[coord(x,y)])};
 const hall=(a,b)=>{let x=a.x,y=a.y;const path=()=>{carve(x,y,1);paths.add(coord(x,y));};path();const goX=()=>{while(x!==b.x){x+=Math.sign(b.x-x);path()}};const goY=()=>{while(y!==b.y){y+=Math.sign(b.y-y);path()}};if(r()<.5){goX();goY()}else{goY();goX()}};
 const randRoomCount=firstMarket?rand(r,5,7):0;
 for(let attempt=0;attempt<260&&rooms.length<(firstMarket?randRoomCount:mission?7+mission.land:10);attempt++){
  const w=local==="canal"?rand(r,7,11):local==="kiln"?rand(r,5,7):rand(r,4,8),h=local==="canal"?rand(r,3,5):local==="kiln"?rand(r,5,7):rand(r,4,7),x=rand(r,2,W-w-2),y=rand(r,2,H-h-2);
  if(rooms.some(o=>x<=o.x+o.w&&x+w>=o.x&&y<=o.y+o.h&&y+h>=o.y))continue;
  const c={x:x+(w>>1),y:y+(h>>1)};
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   const lx=xx-x,ly=yy-y;
   if(local==="kiln"&&(lx===0||lx===w-1)&&(ly===0||ly===h-1))continue;
   carve(xx,yy,2);
   if(local==="canal"&&ly===h-1&&lx>0&&lx<w-1)terrain[coord(xx,yy)]=1;
   if(local==="kiln"&&ly>0&&ly<h-1&&lx>0&&lx<w-1&&(lx===1||lx===w-2)&&(ly===1||ly===h-2))terrain[coord(xx,yy)]=2;
  }
  if(rooms.length){const near=[...rooms].sort((a,b)=>distance(c,a.c)-distance(c,b.c))[0];hall(near.c,c)}
  rooms.push({x,y,w,h,c});
 }
 if(rooms.length>3)for(let i=0;i<2;i++){const a=rooms[rand(r,0,rooms.length-1)].c,b=rooms[rand(r,0,rooms.length-1)].c;if(distance(a,b)<17)hall(a,b)}
 for(const k of paths)terrain[k]=0;
 const home=rooms[0].c, stairs=rooms.map(a=>a.c).sort((a,b)=>distance(home,b)-distance(home,a))[0], enemies=[], loot=[];
 const occupied=new Set([coord(home.x,home.y),coord(stairs.x,stairs.y)]);
 function free(requireFar,draw=r){
  for(let j=0;j<350;j++){const x=rand(draw,1,W-2),y=rand(draw,1,H-2);if(cells[coord(x,y)]!==2||terrain[coord(x,y)]||occupied.has(coord(x,y))||(requireFar&&distance({x,y},home)<7))continue;occupied.add(coord(x,y));return{x,y}}
  return null;
 }
 if(firstMarket){
  // Reserve starter equipment before enemies and general loot claim tiles.
  const starter=dirs.map(([dx,dy])=>({x:home.x+dx,y:home.y+dy})).filter(p=>!occupied.has(coord(p.x,p.y))&&cells[coord(p.x,p.y)]===2);
  for(let i=starter.length-1;i>0;i--){const j=rand(r,0,i);[starter[i],starter[j]]=[starter[j],starter[i]];}
  ['marketBlade','reedShield','bread'].forEach((type,i)=>{const p=starter[i]||free(false);if(p){occupied.add(coord(p.x,p.y));loot.push({...p,type,amount:1})}});
 }
 const sideRooms=(firstMarket||d===3||(d>3&&d!==mission?.floor&&r()<.27))?rooms.slice(1).map(o=>o.c).filter(p=>!occupied.has(coord(p.x,p.y))&&distance(home,p)>=7):[];
 const chest=sideRooms.length?{...sideRooms[rand(r,0,sideRooms.length-1)],amount:rand(r,36,46),open:false}:null;
 if(chest)chest.relicGear=rareIds[rand(r,0,rareIds.length-1)];
 if(chest)occupied.add(coord(chest.x,chest.y));
 for(let i=0;i<(firstMarket?4:Math.min((mission?4+mission.land:8)+Math.floor(d*.8),d===mission?.floor?7:mission?13:26));i++){const p=free(true);if(!p)break;const type=localEnemies[local]&&i%4===0?localEnemies[local]:species[rand(r,0,firstMarket?1:d<=2?2:3)];enemies.push({...type,...p,hp:type.hp+Math.floor((d-1)*.8),power:type.power+Math.floor((d-1)/(mission?4:3)),stun:0})}
 // At least one food item on each floor; the remaining pickups are randomized.
 for(const type of ["bread","tonic","gold","gold","gold",d%3===0?"steel":"salt",r()<.45?"bread":"gold"]){const p=free(false);if(p)loot.push({...p,type,amount:type==="gold"?rand(r,7,17)+2*d:1})}
 if(mission&&!firstMarket){
  // A ration near the entry lets players regroup rather than lose a run to one barren floor.
  const cellsNear=[];
  for(let yy=home.y-2;yy<=home.y+2;yy++)for(let xx=home.x-2;xx<=home.x+2;xx++){
    if(xx<1||yy<1||xx>=W-1||yy>=H-1)continue;
    const k=coord(xx,yy);if(cells[k]===2&&!terrain[k]&&!occupied.has(k))cellsNear.push({x:xx,y:yy});
  }
  cellsNear.sort((a,b)=>distance(home,a)-distance(home,b));
  for(const type of d===1?["marketBlade","reedShield","bread"]:d===mission.floor?["tonic","tonic","salt"]:d%2===0?["bread","salt"]:["bread","tonic"]){
   const pos=cellsNear.shift();if(!pos)break;
   occupied.add(coord(pos.x,pos.y));loot.push({...pos,type,amount:1});
  }
 }
 const equipment=[r()<.5?"marketBlade":d>3?"ironBlade":"kilnBlade",r()<.5?"reedShield":"gateShield",r()<.5?"lanternRing":"wayRing",d>2&&r()<.6?"ironArrow":"reedArrow"];
 for(const type of equipment){const p=free(false);if(p)loot.push({...p,type,amount:gear[type].slot==="ammo"?rand(r,3,6):1})}
 const vault=d===mission?.floor?{...stairs,open:false}:null;
 if(vault){
  const archetype=mission.land===0?species[2]:localEnemies[local];
  const close=dirs.map(([dx,dy])=>({x:stairs.x+dx,y:stairs.y+dy})).find(p=>cells[coord(p.x,p.y)]&&!terrain[coord(p.x,p.y)]&&!occupied.has(coord(p.x,p.y)))||free(true);
  if(close)enemies.push({...archetype,...close,kind:archetype.kind,name:["灯守り","水門の大蛇","窯の面主"][mission.land],vaultGuard:true,hp:12+d+mission.land*4,power:3+mission.land,range:5,stun:0});
 }
 // Separate rolls keep the map and ordinary loot distribution unchanged.
 const extra=rng((levelSeed^0x63d83595)>>>0||1);
 for(const pool of [newFinds,newTools]){
  const type=pool[rand(extra,0,pool.length-1)],p=free(false,extra);
  if(p)loot.push({...p,type,amount:1});
 }
 const cracks=findCracks(cells,terrain,levelSeed,home,stairs);
 const rotation=inherited.vaultRotation??((Math.imul(levelSeed^0x2f156b59,1597334677)>>>0)%3);
 const secret=(firstMarket||(d>=3&&!!chest))?planSecret(cells,terrain,home,chest||stairs,levelSeed):null;
 if(secret)secret.kind=vaultKeys[(rotation+(d===1?0:d===3?1:d-2))%3];
 if(secret)cracks.unshift({x:secret.x,y:secret.y,axis:secret.dx?"x":"y",secret:true});
 if(firstMarket&&(!secret||!chest)&&retry<14)return carveFloor(d,inherited,((levelSeed+0x6a09e667)>>>0)||1,retry+1);
 g={...inherited,depth:d,x:home.x,y:home.y,cells,seen:Array(W*H).fill(0),stairs,tiles:terrain,entry:{x:home.x,y:home.y},enemies,loot,seed:levelSeed,logs:[],vault,chest,cracks,secret,vaultRotation:rotation,gearDrops:inherited.gearDrops||d===1};
 if(g.weave&&roads[g.routeTag])buildTrial(rooms,r);
 if(g.weave&&g.vault){
  const boss=g.enemies.find(e=>e.vaultGuard);
  if(boss)Object.assign(boss,{name:"焔冠の灯守り",roadBoss:true,hp:32,maxHp:32,phase:0,beat:0});
 }
 addLog(vault?"最深部。入口で補給してから、祭壇の番人に挑もう。":"地下"+d+"階「"+district(d).name+"」。"+(chest?"装備を拾い、宝箱か階段を探そう。":mission?.land===0?"階段を探して最深部へ。":district(d).hint));
}
// Only thin walls between dry, already traversable passages can open.
function findCracks(cells,terrain,seed,entry,stairs){
 const r=rng((seed^0xe31747a1)>>>0||1),ok=(x,y)=>x>0&&x<W-1&&y>0&&y<H-1&&cells[coord(x,y)]&&!terrain[coord(x,y)];
 const distances=origin=>{
  const d=new Map([[coord(origin.x,origin.y),0]]),q=[origin];
  for(let j=0;j<q.length;j++)for(const [dx,dy] of dirs){const x=q[j].x+dx,y=q[j].y+dy,k=coord(x,y);
   if(ok(x,y)&&!d.has(k)){d.set(k,d.get(coord(q[j].x,q[j].y))+1);q.push({x,y});}
  }
  return d;
 };
 const from=distances(entry),to=distances(stairs),base=from.get(coord(stairs.x,stairs.y));
 const candidates=[];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  if(cells[coord(x,y)])continue;
  for(const [dx,dy] of [[1,0],[0,1]]){
   const a={x:x-dx,y:y-dy},b={x:x+dx,y:y+dy},dest=coord(b.x,b.y);
   if(!ok(a.x,a.y)||!ok(b.x,b.y))continue;
   const queue=[a],dist=new Map([[coord(a.x,a.y),0]]);
   for(let j=0;j<queue.length&&!dist.has(dest);j++){
    const p=queue[j],d=dist.get(coord(p.x,p.y));if(d>=11)break;
    for(const [u,v] of dirs){const xx=p.x+u,yy=p.y+v,k=coord(xx,yy);if(ok(xx,yy)&&!dist.has(k)){dist.set(k,d+1);queue.push({x:xx,y:yy})}}
   }
   const detour=dist.get(dest)??12;
   const origin=coord(a.x,a.y),gain=Math.max(0,(base??0)-2-Math.min((from.get(origin)??Infinity)+(to.get(dest)??Infinity),(from.get(dest)??Infinity)+(to.get(origin)??Infinity)));
   if(detour>=6)candidates.push({x,y,axis:dx?"x":"y",rank:detour+3*r()+2*gain});
   break;
  }
 }
 const selected=[];
 candidates.sort((a,b)=>b.rank-a.rank);
 for(const p of candidates){if(selected.some(q=>distance(p,q)<4))continue;selected.push({x:p.x,y:p.y,axis:p.axis});if(selected.length>=4)break;}
 return selected;
}
// The vault is solid rock until its wall breaks.
function planSecret(cells,terrain,entry,near,seed){
 const r=rng((seed^0x8741be63)>>>0||1),rooms=[];
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  if(cells[coord(x,y)])continue;
  for(const [dx,dy] of dirs){
   const ox=x-dx,oy=y-dy;
   if(!cells[coord(ox,oy)]||terrain[coord(ox,oy)]||distance({x:ox,y:oy},entry)<3)continue;
   if(dirs.some(([a,b])=>(a!==-dx||b!==-dy)&&cells[coord(x+a,y+b)]))continue;
   const room=[],outer=[];
   for(let a=1;a<=4;a++)for(let b=-2;b<=2;b++){
    const p={x:x+dx*a-dy*b,y:y+dy*a+dx*b};outer.push(p);
    if(a<=3&&Math.abs(b)<=1)room.push(p);
   }
   if(outer.some(p=>p.x<1||p.x>=W-1||p.y<1||p.y>=H-1||cells[coord(p.x,p.y)]))continue;
   rooms.push({x,y,dx,dy,room,cache:{x:x+3*dx,y:y+3*dy},sentry:{x:x+2*dx-dy,y:y+2*dy+dx},rank:distance({x,y},near)+r()*5});
  }
 }
 rooms.sort((a,b)=>a.rank-b.rank);return rooms[0]||null;
}
function lightRecall(){
 if(mode!=="play"||!g.echoCharges)return false;
 stopRoute();aiming=false;
 const mark=g.echoMark;
 if(!mark){
  if(hazard(g.x,g.y)){addLog("返し灯は安全な床に置こう。");render();return false;}
  g.echoMark=player();addLog("ここに返し灯を置いた。離れてから点火すると戻れる。");
  advance();return true;
 }
 if(eq(mark,player()))return false;
 if(enemyAt(mark.x,mark.y)){addLog("返し灯の上に敵がいる。まだ戻れない。");render();return false;}
 g.echoCharges--;g.echoMark=null;g.x=mark.x;g.y=mark.y;
 effect("echo",g.x,g.y);addLog("返し灯が燃え、目印まで戻った。");advance();return true;
}
function ringSleep(){
 if(mode!=="play"||!g.bellCharges)return false;
 const targets=g.enemies.filter(e=>e.hp>0&&distance(e,player())<=4&&visible(e.x,e.y)&&(!e.dormant||g.secret?.taken));
 if(!targets.length){addLog("近くに鈴が届く敵がいない。");render();return false;}
 stopRoute();aiming=false;g.bellCharges--;
 for(const e of targets){e.stun=Math.max(e.stun||0,4);e.wind=null;delete e.pattern;}
 effect("bell",g.x,g.y);addLog("眠り鈴。"+targets.length+"体の動きが止まった。今のうちに進もう。");advance();return true;
}
function shadowCan(e){
 return !!e&&e.hp>0&&visible(e.x,e.y)&&distance(e,player())<=4&&(!e.dormant||g.secret?.taken);
}
function shiftShade(e){
 if(mode!=="play"||!g.shadeCharges||!shadowCan(e))return false;
 const old=player();g.x=e.x;g.y=e.y;e.x=old.x;e.y=old.y;e.stun=Math.max(2,e.stun||0);e.wind=null;delete e.pattern;
 g.shadeCharges--;aiming=false;shadeAim=false;stopRoute();effect("shade",g.x,g.y);addLog(e.name+"の向こう側へ抜けた。");
 if(hazard(g.x,g.y)===1){g.food=Math.max(0,g.food-2);addLog("浅瀬に出た。満腹 −2");}
 if(hazard(g.x,g.y)===2&&g.kit.shield!=="cinderShield"){g.hp=Math.max(0,g.hp-2);addLog("火床に出た。体力 −2");}
 const found=pick();advance();if(mode==="play"&&found){if(found==="echoLantern")showEchoFind();else if(found==="sleepBell")showBellFind();else if(found==="shadowTrade")showTrade();else showDiscovery(found);}
 return true;
}
function wallCharge(){
 const id=g?.kit?.weapon;return !!(gear[id]?.rare&&!g.wallSpent?.[id]);
}
function breach(x,y,withTool=false){
 if(mode!=="play"||distance({x,y},player())!==1)return false;
 const at=g.cracks?.findIndex(p=>p.x===x&&p.y===y)??-1;if(at<0)return false;
 if(withTool&&(!g.bag.pickaxe||g.cracks[at].secret))return false;
 if(!withTool&&!wallCharge()){addLog(!g.cracks[at].secret&&g.bag.pickaxe?"小さなつるはしを、かばんから使える。":gear[g.kit.weapon]?.rare?"この武器はもう壁を割った。":"封じ蔵の武器なら、この壁を破れそうだ。");render();return true;}
 const id=g.kit.weapon,isSecret=g.cracks[at].secret;stopRoute();aiming=false;
 if(withTool)g.bag.pickaxe--;else (g.wallSpent??={})[id]=true;
 g.cells[coord(x,y)]=1;g.cracks.splice(at,1);
 g.face=[x-g.x,y-g.y];effect("breach",x,y);addLog("壁が崩れた。帰りも使えるが、敵もここを通る！");
 if(isSecret&&g.secret&&!g.secret.open){
  const hidden=g.secret;hidden.open=true;
  for(const p of hidden.room)g.cells[coord(p.x,p.y)]=2;
  const spec=vaultSpec(hidden);
  if(hidden.kind==="bell"){
   const far={x:hidden.x+2*hidden.dx+hidden.dy,y:hidden.y+2*hidden.dy-hidden.dx};
   for(const p of [hidden.sentry,far])g.enemies.push({...species[2],...p,name:"眠りの石像",hp:7+Math.floor(g.depth/2),power:2+Math.floor(g.depth/6),dormant:true,stun:1});
  }else if(hidden.kind!=="trade"){
   g.enemies.push({...species[1],...hidden.sentry,name:"返し灯の蔵守り",hp:11+Math.floor(g.depth/2),power:2+Math.floor(g.depth/5),stun:2});
  }
  caption(spec.title,"壁の向こう",spec.hint);
  addLog(spec.hint);
 }
 advance();return true;
}
function buildTrial(rooms,r){
 const kind=g.routeTag, trial=g.trial={kind,done:false,levers:[],lit:false,torch:null},blocked=new Set([g.entry,g.stairs,g.chest,g.vault,...g.enemies,...g.loot].filter(Boolean).map(p=>coord(p.x,p.y)));
 const free=rooms.map(o=>o.c).filter(p=>!blocked.has(coord(p.x,p.y))&&!hazard(p.x,p.y));
 const near=[...free].sort((a,b)=>distance(a,g.stairs)-distance(b,g.stairs));
 if(kind==="bell"){
  const found=near[0]||dirs.map(([x,y])=>({x:g.stairs.x+x,y:g.stairs.y+y})).find(p=>walkable(p.x,p.y)&&!hazard(p.x,p.y)&&!enemyAt(p.x,p.y)&&!eq(p,g.entry));
  if(found)g.enemies.push({...species[2],...found,kind:"bellguard",name:"鉄鐘の番人",roadGuard:true,hp:14+g.depth*2,power:3,range:6,stun:0});
 }
 if(kind==="echo"){
  const spaced=[...free].sort((a,b)=>distance(a,g.entry)-distance(b,g.entry));
  for(const p of [spaced[Math.floor(spaced.length*.25)],spaced[Math.floor(spaced.length*.75)]])if(p&&!trial.levers.some(q=>eq(p,q)))trial.levers.push({...p,on:false});
  if(trial.levers.length<2)for(const room of rooms){
   const p=room.c;if(!eq(p,g.entry)&&!eq(p,g.stairs)&&!hazard(p.x,p.y)&&!trial.levers.some(q=>eq(q,p)))trial.levers.push({...p,on:false});
   if(trial.levers.length===2)break;
  }
 }
 if(kind==="shade")trial.torch=free.sort((a,b)=>distance(a,g.entry)-distance(b,g.entry))[0]||null;
 addLog(roads[kind].name+"。"+roads[kind].desc);
}
function trialHere(){
 if(!g.trial||g.bearing)return false;
 const t=g.trial,p=player();
 const lever=t.levers.find(l=>!l.on&&eq(l,p));
 if(lever){lever.on=true;addLog("水門のレバーを入れた。"+t.levers.filter(l=>l.on).length+" / "+t.levers.length);return true;}
 return false;
}
function lightTrail(){
 if(mode!=="play"||g.bearing||g.trial?.kind!=="shade"||g.trial.lit||!g.trial.torch||!eq(g.trial.torch,player()))return false;
 g.trial.lit=true;addLog("松明に火がついた。見渡せるが、敵にも見つかりやすい。");advance();return true;
}
function finishTrial(){
 const t=g.trial;
 if(!t||t.done)return true;
 if(t.kind==="bell"&&g.enemies.some(e=>e.roadGuard&&e.hp>0)){addLog("鉄鐘の番人がまだいる。倒すと階段が開く。");render();return false;}
 if(t.kind==="echo"&&t.levers.some(l=>!l.on)){addLog("水門は閉じている。未操作の青いレバーを探そう。");render();return false;}
 const r=roads[t.kind];t.done=true;g[r.charge]=Math.min(3,(g[r.charge]||0)+1);g.routeHistory=[...(g.routeHistory||[]),t.kind];
 addLog(r.name+"を抜けた。「"+r.reward+"」を1回分得た。");save();return true;
}
function roadOptions(){
 const r=rng(((g.seed^Math.imul(g.depth+1,0x594fc351))>>>0)||1),omit=Math.floor(r()*roadKeys.length);
 return roadKeys.filter((k,i)=>i!==omit);
}
function showRoads(){
 stopRoute();aiming=false;shadeAim=false;mode="road";
 const rows=roadOptions().map(k=>{const p=roads[k];return '<button class="road-option" style="--road:'+p.color+'" data-road="'+k+'"><small>'+p.tone+' · 報酬 '+p.reward+'</small><b>'+p.name+'</b><span>'+p.desc+'</span></button>';}).join("");
 const trail=g.routeHistory?.length?'ここまで：'+g.routeHistory.map(k=>roads[k].name).join(" → "):"どの道を通るかで、番人戦に持ち込める秘具が変わる。";
 show('<div class="kicker">地下 '+(g.depth+1)+' 階へ</div><h2>次の道を選ぶ</h2><p>'+trail+'</p>'+rows+'<button class="sub" data-action="back">いまの階に留まる</button>');
}
function addOpeningGear(){
 if(g.depth!==1||g.gearDrops)return;
 const starting=[{x:12,y:15,type:"marketBlade",amount:1},{x:14,y:10,type:"reedShield",amount:1},
 {x:16,y:10,type:"kilnBlade",amount:1},{x:22,y:15,type:"gateShield",amount:1},{x:15,y:14,type:"reedArrow",amount:5}];
 for(const drop of starting){
  if(eq(drop,player())||g.loot.some(o=>eq(o,drop)))continue;
  g.loot.push(drop);
 }
 g.gearDrops=true;
}
const LEDGER="lantern-bazaar-shop-v1";
const upgrades={shelf:{name:"パン棚",cost:25,desc:"出発時のパンが1個増える。"},coat:{name:"旅装の仕立て台",cost:45,desc:"出発時の最大体力が6増える。"},forge:{name:"刃物の作業台",cost:80,desc:"出発時の攻撃力が1上がる。"}};
function ledger(){
 try{const v=JSON.parse(get(LEDGER));return {gold:Math.max(0,Number(v?.gold)||0),shelf:!!v?.shelf,coat:!!v?.coat,forge:!!v?.forge,seals:(Array.isArray(v?.seals)?v.seals:[]).filter(id=>Object.hasOwn(expeditions,id))};}
 catch{return {gold:0,seals:[]};}
}
function writeLedger(v){
 try{localStorage.setItem(LEDGER,JSON.stringify(v));return true;}catch{return false;}
}
function initProgress(){
 if(!Number.isSafeInteger(g.lv)||g.lv<1){
  const deepest=g.bearing?(charter()?.floor||g.depth):g.depth;
  g.lv=1+Math.floor(deepest/3);g.xp=0;
 }
 if(!Number.isSafeInteger(g.xp)||g.xp<0)g.xp=0;
}
function restoreGame(){
 g=load();if(g){if(!g.entry)g.entry={x:g.x,y:g.y};initProgress();setupGear();addOpeningGear();if(g.bearing)preparePursuit();}
}
function start(levelSeed=seed(),expedition=null){
 const store=ledger(), mission=charter(expedition);
 if(mission&&!available(expedition,store))return false;
 const hp=24+(store.coat?6:0);
 const supplied=mission?1+Number(mission.land===0):1;
 const state={lv:1,xp:0,weave:expedition==="lantern",vaultRotation:(Math.imul(levelSeed^0x2f156b59,1597334677)>>>0)%3,hp,maxHp:hp,food:100,gold:0,attack:4+(store.forge?1:0),turn:0,bag:{bread:supplied+Number(!!store.shelf),tonic:mission?2:1,salt:0,steel:0},face:[0,1],kit:{},stock:{},edge:{},expedition,trail:[],bearing:false};
 stopRoute();aiming=false;shadeAim=false;$("arrival").hidden=true;$("level-flash").hidden=true;
 carveFloor(1,state,levelSeed);
 if(mission)addLog("目的：地下"+mission.floor+"階の「"+mission.relic+"」を持ち帰る。");
 mode="play";closeDialog();render();save();return true;
}
function los(x,y){
 let a=g.x,b=g.y,dx=Math.abs(x-a),sx=a<x?1:-1,dy=-Math.abs(y-b),sy=b<y?1:-1,err=dx+dy;
 while(a!==x||b!==y){const twice=2*err;if(twice>=dy){err+=dy;a+=sx}if(twice<=dx){err+=dx;b+=sy}if((a!==x||b!==y)&&!walkable(a,b))return false}
 return true;
}
function sight(){return g.trial?.kind==="shade"&&!g.trial.lit?(g.kit.ring==="wayRing"?4:3):g.kit.ring==="wayRing"?6:5}
function visible(x,y){return ((g.x-x)**2+(g.y-y)**2)<=sight()**2&&los(x,y)}
function reveal(){
 const range=sight();for(let y=Math.max(0,g.y-range);y<=Math.min(H-1,g.y+range);y++)for(let x=Math.max(0,g.x-range);x<=Math.min(W-1,g.x+range);x++)if(visible(x,y))g.seen[coord(x,y)]=1;
}
function canSpear(e){
 return !!e&&["tideSpear","hookBlade"].includes(g.kit.weapon)&&distance(e,player())===2&&(e.x===g.x||e.y===g.y)&&
 walkable((e.x+g.x)/2,(e.y+g.y)/2)&&!enemyAt((e.x+g.x)/2,(e.y+g.y)/2);
}
function smack(e){
 const id=g.kit.weapon,dx=Math.sign(e.x-g.x),dy=Math.sign(e.y-g.y);
 const wallImpact=id==="shoveHammer"&&!walkable(e.x+dx,e.y+dy);
 const damage=(wallImpact?2:0)+g.attack+equipmentPower()+(g.turn%4===3?2:0)+(e.kind==="watch"&&id==="kilnBlade"?4:0);
 hit(e,damage,id==="tideSpear"||id==="hookBlade"?"thrust":id==="emberSabre"?"ember":id==="thunderMallet"?"shock":"slash");
 if(e.hp>0&&id==="hookBlade"&&distance(e,player())===2){
  e.x-=dx;e.y-=dy;e.stun=Math.max(e.stun||0,1);addLog(e.name+"を手繰り寄せた。");
 }
 if(e.hp>0&&id==="shoveHammer"){
  const x=e.x+dx,y=e.y+dy;
  if(walkable(x,y)&&!hazard(x,y)&&!enemyAt(x,y)){e.x=x;e.y=y;e.stun=Math.max(e.stun||0,1);addLog(e.name+"を押し返した。");}
  else if(wallImpact)addLog("壁に打ちつけた。追加2ダメージ。");
 }
 if(id==="emberSabre"&&e.hp<=0){g.hp=Math.min(g.maxHp,g.hp+3);addLog("残り火を吸い、体力を回復した。");}
 if(id==="thunderMallet")for(const t of g.enemies.filter(t=>t!==e&&t.hp>0&&distance(e,t)===1).slice(0,2)){
  hit(t,Math.max(2,Math.floor(damage*.6)),"shock");t.stun=Math.max(t.stun||0,1);if(fx){fx.ax=e.x;fx.ay=e.y;}
 }
}
const nextXp=lv=>6+5*(lv-1)+2*Math.max(0,lv-5);
function enemyXp(e){
 if(e.vaultGuard)return 12+Math.floor(g.depth/2);
 if(e.roadGuard)return 8;
 return ({moth:2,mire:3,watch:5,fang:4,eel:5,mask:6}[e.kind]||3)+Math.floor((g.depth-1)/5);
}
function gainXp(points){
 let health=0,attack=0;g.xp+=points;
 while(g.xp>=nextXp(g.lv)){
  g.xp-=nextXp(g.lv);g.lv++;
  g.maxHp+=2;g.hp=Math.min(g.maxHp,g.hp+2);health+=2;
  if(g.lv%2===0){g.attack++;attack++;}
 }
 if(health){
  const detail="最大体力 +"+health+(attack?"・攻撃 +"+attack:"");
  addLog("レベル "+g.lv+"！ "+detail);
  flashLevel(g.lv,detail);
 }
}
function flashLevel(lv,detail){
 const node=$("level-flash");
 node.textContent="Lv. "+lv+"  "+detail;
 node.hidden=false;clearTimeout(node.hideAt);node.hideAt=setTimeout(()=>{node.hidden=true;},2000);
}
function hit(e,damage,kind="slash"){
 if(e.hp<=0)return false;
 e.hp-=damage;effect(kind,e.x,e.y,damage,e.x-g.x,e.y-g.y);
 if(e.hp<=0){
  const reward=2+Math.floor(g.depth/2),xp=enemyXp(e);g.gold+=reward;
  addLog(e.name+"を倒した。経験値 +"+xp+" ／ "+reward+" G");gainXp(xp);return true;
 }
 addLog(e.name+"に "+damage+" ダメージ。");return false;
}
function caption(title,kicker,detail){
 const stamp=$("arrival");
 stamp.innerHTML='<small>'+kicker+'</small><strong>'+title+'</strong><span>'+detail+'</span>';
 stamp.hidden=false;clearTimeout(stamp.timer);stamp.timer=setTimeout(()=>stamp.hidden=true,2300);
}
function altar(){
 if(mode!=="play"||!g.vault||g.vault.open||!eq(g.vault,player()))return false;
 if(g.enemies.some(e=>e.vaultGuard&&e.hp>0)){addLog("祭壇の封印は番人とつながっている。");render();return false;}
 g.vault.open=true;g.bearing=true;
 addLog("「"+charter().relic+"」を回収。入口の階段へ引き返せ！");
 preparePursuit();
 caption("帰還開始","宝を持って逃げろ","追手が来る。パンを残して、階段を目指そう。");
 render();save();return true;
}
function pick(){
 const hidden=g.secret;
 if(hidden?.open&&!hidden.taken&&eq(hidden.cache,player())){
  if(hidden.kind==="trade")return "shadowTrade";
  hidden.taken=true;
  if(hidden.kind==="bell"){
   g.bellCharges=Math.min(3,(g.bellCharges||0)+2);
   addLog("眠り鈴を取った。石像が目を開けた！");
   return "sleepBell";
  }
  g.echoCharges=Math.min(3,(g.echoCharges||0)+2);
  addLog("返し灯を拾った。先に置いて、あとでそこへ戻れる。");
  return "echoLantern";
 }
 const chest=g.chest;
 if(chest&&!chest.open&&eq(chest,player())){
   chest.open=true;g.gold+=chest.amount;
   addLog("宝箱を開けた。+"+chest.amount+" G");
   const id=chest.relicGear;
   if(gear[id]?.rare&&!g.stock[id]){g.stock[id]=1;addLog("封じ蔵から「"+gear[id].name+"」を見つけた。");return id;}
   if(g.enemies.some(e=>e.guard&&e.hp>0))addLog("金具の音で番人が目を覚ました！");
   return;
 }
 const i=g.loot.findIndex(p=>eq(p,player()));if(i<0)return;
 const l=g.loot[i];g.loot.splice(i,1);
 if(l.type==="gold"){g.gold+=l.amount;addLog(l.amount+" Gを拾った。")}
 else if(gear[l.type]){
   const d=gear[l.type];
   if(d.slot==="ammo")g.stock[l.type]=(g.stock[l.type]||0)+l.amount;
   else if(g.stock[l.type]){const value=4+Math.floor(g.depth/2);g.gold+=value;addLog(d.name+"は所持済み。予備を "+value+" Gに換えた。");return;}
   else g.stock[l.type]=1;
   addLog(d.name+(d.slot==="ammo"?" ×"+l.amount:"")+"を拾った。かばんで装備できる。");
 }
 else{g.bag[l.type]=(g.bag[l.type]||0)+l.amount;addLog(itemNames[l.type]+"を拾った。")}
}
function bossWarning(e){return e.hp>0&&e.pattern?e.pattern.tiles:[];}
function bossStep(e,d){
 if(e.pattern){
  const p=e.pattern;delete e.pattern;
  if(p.tiles.some(q=>eq(q,g))){effect("hurt",g.x,g.y);addLog("焔冠の火印が炸裂した！");return p.damage;}
  addLog("焔冠の火印をかわした。");return 0;
 }
 if(d>7)return -1;
 const second=e.hp<=16;
 if(second&&!e.phase){e.phase=1;caption(e.name,"第二形態","火印が広がる。赤い床から離れろ。");}
 if((e.beat++%3)===1)return -1;
 const mark=player(),axes=e.beat%2?["x","y"]:["y","x"];
 const escape=dirs.map(([dx,dy])=>({x:g.x+dx,y:g.y+dy})).filter(p=>walkable(p.x,p.y)&&!enemyAt(p.x,p.y)&&!hazard(p.x,p.y));
 const axis=axes.find(k=>escape.some(p=>p[k]!==mark[k])),safe=escape.find(p=>!axis||p[axis]!==mark[axis]);
 const tiles=[];
 if(axis){
  for(let y=Math.max(1,g.y-3);y<=Math.min(H-2,g.y+3);y++)for(let x=Math.max(1,g.x-3);x<=Math.min(W-2,g.x+3);x++){
   const p={x,y};if(walkable(x,y)&&p[axis]===mark[axis])tiles.push(p);
  }
 }else tiles.push(mark);
 if(second)for(const [dx,dy] of dirs){
  const p={x:g.x+dx,y:g.y+dy};if(walkable(p.x,p.y)&&!eq(p,safe||mark)&&!tiles.some(q=>eq(p,q)))tiles.push(p);
 }
 e.pattern={tiles,damage:second?7:5};
 addLog((second?"焔冠が足元一帯に火印を刻んだ。":"焔冠が床に火印を刻んだ。")+"赤いマスから出よう。");return 0;
}
function enemyTurns(){
 let hurt=0,last="";
 const shield=gear[g.kit.shield],quiet=gear[g.kit.ring]?.hush||0;
 const dist=Array(W*H).fill(Infinity), queue=[player()];dist[coord(g.x,g.y)]=0;
 for(let i=0;i<queue.length;i++){
  const p=queue[i], at=dist[coord(p.x,p.y)];
  if(at>=10)continue;
  for(const [dx,dy] of dirs){const x=p.x+dx,y=p.y+dy;if(walkable(x,y)&&dist[coord(x,y)]>at+1){dist[coord(x,y)]=at+1;queue.push({x,y})}}
 }
 for(const e of g.enemies){
  if(e.hp<=0||(e.guard&&!g.chest?.open)||(e.dormant&&!g.secret?.taken))continue;
  if(e.stun>0){e.stun--;e.wind=null;delete e.pattern;continue}
  const d=dist[coord(e.x,e.y)], special=e.kind==="eel"||e.kind==="mask";
  if(g.smokeUntil>=g.turn&&d>1){e.wind=null;delete e.pattern;continue;}
  if(e.roadBoss){const flame=bossStep(e,d);if(flame>=0){if(flame){hurt+=Math.max(1,flame-(shield?.guard||0)-(shield?.fire||0));last=e.name;}continue;}}
  if(special){
   const dx=g.x-e.x,dy=g.y-e.y,reach=e.kind==="eel"?3:5,ray=Math.abs(dx)+Math.abs(dy);
   if(e.wind){
    const [vx,vy]=e.wind;e.wind=null;
    if(ray>0&&ray<=reach&&dx===vx*ray&&dy===vy*ray&&los(e.x,e.y)){
      hurt+=Math.max(1,e.power+1-(shield?.guard||0)-(shield?.line||0));last=e.name;effect("hurt",g.x,g.y);addLog(e.kind==="eel"?"水蛇が一直線に飛びかかった！":"面守りが火線を放った！");
    }else addLog(e.kind==="eel"?"水蛇の突進をかわした。":"面守りの火線をかわした。");
    continue;
   }
   if(ray>=2&&ray<=reach&&(!dx||!dy)&&los(e.x,e.y)){
    e.wind=[Math.sign(dx),Math.sign(dy)];
    addLog(e.kind==="eel"?"水蛇が身を引いた。直線から離れよう。":"面守りの面が光った。直線から離れよう。");
    continue;
   }
  }
  if(d===1){hurt+=Math.max(1,e.power-(gear[g.kit.shield]?.guard||0));last=e.name;continue}
  if(d>e.range+(g.bearing?2:0)-quiet-(g.trial?.kind==="shade"&&!g.trial.lit?2:0))continue;
  const order=(g.turn+e.x+e.y)%4;
  for(let j=0;j<4;j++){const [dx,dy]=dirs[(order+j)%4],x=e.x+dx,y=e.y+dy;
   if(walkable(x,y)&&dist[coord(x,y)]<d&&!enemyAt(x,y)&&!(x===g.x&&y===g.y)){e.x=x;e.y=y;break}
  }
 }
 if(hurt&&g.wardReady){g.wardReady=false;addLog("身代わり札が敵の攻撃を防いだ。");return 0;}
 if(hurt){g.hp=Math.max(0,g.hp-hurt);if(!fx||performance.now()-fx.t>130)effect("hurt",g.x,g.y);addLog(last+(hurt>4?"たち":"")+"の攻撃。体力 −"+hurt)}
 return hurt;
}
function advance(){
 g.turn++;const ordinaryRate=(g.expedition==="lantern"?2:1)*(g.kit.shield==="reedShield"?2:1);
 const hungerRate=g.bearing?Math.max(4,ordinaryRate):ordinaryRate;
 if(g.turn%hungerRate===0)g.food=Math.max(0,g.food-1);
 const hurt=enemyTurns();
 if(g.food===0&&g.turn%2===0){g.hp=Math.max(0,g.hp-1);addLog("空腹で体力が削られた。パンを食べよう。")}
 if(!hurt&&g.hp>0&&g.food>=40&&g.turn%(g.kit.ring==="lanternRing"?4:8)===0)g.hp=Math.min(g.hp+1,g.maxHp);
 updateRecord();
 if(g.hp<=0){clear(KEY);mode="dead";render();showDeath();return}
 render();save();
}
function move(dx,dy){
 if(mode!=="play")return false;
 aiming=false;shadeAim=false;const x=g.x+dx,y=g.y+dy;g.face=[dx,dy];
 if(!walkable(x,y)){render();return false}
 const e=enemyAt(x,y);let discovery=null;
 if(e)smack(e);else{g.x=x;g.y=y;
  if(hazard(x,y)===1){g.food=Math.max(0,g.food-2);addLog("浅瀬で足を取られた。満腹 −2");}
  if(hazard(x,y)===2&&g.kit.shield!=="cinderShield"){g.hp=Math.max(0,g.hp-2);addLog("火床を踏んだ。体力 −2");}
  discovery=pick();trialHere();
  if(g.vault&&eq(g.vault,player())&&!g.vault.open){
   if(g.enemies.some(e=>e.vaultGuard&&e.hp>0))addLog("宝の祭壇だ。先に番人を倒そう。");
   else addLog("封印が解けた。「宝を取る」で回収できる。");
  }else if(g.bearing&&eq(g.entry,player()))addLog(g.depth===1?"出口だ。宝を地上に持ち帰ろう。":"上り階段を見つけた。");
  else if(!g.vault&&!g.bearing&&eq(g.stairs,player()))addLog("階段を見つけた。下りると次の階へ。");}
 advance();if(mode==="play"&&discovery){if(discovery==="echoLantern")showEchoFind();else if(discovery==="sleepBell")showBellFind();else if(discovery==="shadowTrade")showTrade();else showDiscovery(discovery);}return true;
}
function returnToShop(){
 if(mode!=="play"||!g.entry||!eq(g.entry,player()))return false;
 stopRoute();
 if(g.bearing&&g.depth>1)return ascend();
 mode="return";
 const m=charter(),found=g.bearing&&g.depth===1;
 show('<div class="kicker">'+(found?"宝を確保":"帰還口")+'</div><h2>'+(found?"宝を店に持ち帰る？":"夜市の店へ帰る？")+'</h2><p>'+(found?m.relic+'と '+g.gold+' Gを持ち帰る。':m?'宝を諦め、拾った '+g.gold+' Gだけ持ち帰る。次のダンジョンは解放されない。':g.gold+' Gを店に持ち帰る。この探索は終了する。')+'</p><button class="gold" data-action="bank">持ち帰る</button><button class="sub" data-action="back">探索を続ける</button>');
 return true;
}
function showShop(msg=""){
 mode="shop";const s=ledger();
 show('<div class="kicker">LANTERN SHOP</div><h2>灯市の店</h2><p class="stats">店の資金 '+s.gold+' G</p>'+(s.seals.length?'<p>持ち帰った宝：'+s.seals.map(id=>expeditions[id].relic).join(' ／ ')+'</p>':'')+(msg?'<p class="shop-msg">'+msg+'</p>':'')+
  Object.entries(upgrades).map(([id,u])=>'<button class="item" data-buy="'+id+'" '+((s[id]||s.gold<u.cost)?"disabled":"")+'><b>'+u.name+'<br><small>'+(s[id]?"設置済み":u.cost+' G')+'</small></b><span>'+u.desc+'</span></button>').join("")+
  '<button class="sub" data-action="title">タイトルへ</button>');
}
function bank(){
 if(mode!=="return")return;
 const s=ledger(),amount=g.gold,m=charter(),won=!!(m&&g.bearing&&g.depth===1&&eq(g.entry,player()));
 const first=won&&!s.seals.includes(g.expedition);
 const next=first?expeditionOrder[expeditionOrder.indexOf(g.expedition)+1]:null;
 if(first)s.seals.push(g.expedition);
 s.gold+=amount+(first?m.reward:0);
 if(!writeLedger(s)){mode="play";closeDialog();addLog("保存できないため、帰還を中止した。");render();return;}
 updateRecord();clear(KEY);g.gold=0;
 if(won){mode="victory";
  show('<div class="kicker">EXPEDITION COMPLETE</div><h2>生還</h2><p class="win-relic">'+m.relic+'</p><p>Lv. '+g.lv+' で生還。'+m.name+'を踏破。'+(amount+(first?m.reward:0))+' Gを店に持ち帰った。</p>'+
   (g.routeHistory?.length?'<p class="road-history">通った道 · '+g.routeHistory.map(k=>roads[k].name).join(' → ')+'</p>':'')+
   (next?'<p class="shop-msg">新しい探索先「'+expeditions[next].name+'」が解放された！</p>':first?'<p class="shop-msg">3つの宝が店の灯を取り戻した。</p>':'')+
   '<button class="gold" data-action="shop">灯市の店へ</button><button class="sub" data-action="board">探索先を選ぶ</button>');
 }else showShop(amount+' Gを持ち帰った。');
}
function buy(id){
 const s=ledger(), u=upgrades[id];
 if(mode!=="shop"||!Object.hasOwn(upgrades,id)||s[id]||s.gold<u.cost)return;
 s[id]=true;s.gold-=u.cost;if(writeLedger(s))showShop(u.name+'を店に置いた。');
}
function attack(){
 if(mode!=="play")return;
 aiming=false;const e=enemyAt(g.x+g.face[0],g.y+g.face[1])||g.enemies.find(e=>e.hp>0&&distance(e,player())===1)||g.enemies.find(e=>e.hp>0&&canSpear(e));
 if(e)smack(e);else{effect("slash",g.x+g.face[0],g.y+g.face[1]);addLog("空を斬った。")}
 advance();
}
function wait(){if(mode==="play"){addLog("ランタンをかざして、ひと呼吸。");advance()}}
function snapshotFloor(){
 const {depth,cells,seen,stairs,tiles,entry,enemies,loot,seed,chest,vault,gearDrops,cracks,secret,echoMark,trial,routeTag}=g;
 return {depth,cells,seen,stairs,tiles,entry,enemies,loot,seed,chest,vault,gearDrops,cracks,secret,echoMark,trial,routeTag};
}
function adventurer(){
 const {hp,maxHp,food,gold,attack,lv,xp,turn,bag,kit,stock,edge,expedition,trail,bearing,wallSpent,echoCharges,bellCharges,shadeCharges,vaultRotation,weave,routeHistory,smokeUntil,wardReady}=g;
 return {hp,maxHp,food,gold,attack,lv,xp,turn,bag,kit,stock,edge,expedition,trail,bearing,wallSpent,echoCharges,bellCharges,shadeCharges,vaultRotation,weave,routeHistory,smokeUntil,wardReady};
}
// Return visits keep the original floor and its survivors. A separate, once-per-floor patrol
// enters far enough away to let the player choose to fight, evade, or take a detour.
function preparePursuit(){
 if(!g.bearing||g.returnPatrol||!charter()||!g.entry)return 0;
 g.returnPatrol=true;
 const alive=g.enemies.filter(e=>e.hp>0);
 if(alive.length>=4){addLog("まだ敵が残っている。出口を急ごう。");return 0;}
 const distances=origin=>{
  const d=Array(W*H).fill(-1),q=[origin];d[coord(origin.x,origin.y)]=0;
  for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){
   const x=q[i].x+dx,y=q[i].y+dy,k=coord(x,y);
   if(!walkable(x,y)||d[k]>=0)continue;
   d[k]=d[coord(q[i].x,q[i].y)]+1;q.push({x,y});
  }
  return d;
 };
 const from=distances(player()),to=distances(g.entry),len=to[coord(g.x,g.y)],r=rng((g.seed^0x16b98e31)>>>0||1);
 const busy=new Set([g.entry,g.stairs,g.chest,g.vault,g.secret?.cache,...alive,...g.loot].filter(Boolean).map(p=>coord(p.x,p.y)));
 const sites=[];
 for(let i=0;i<g.cells.length;i++){
  if(!g.cells[i]||g.tiles?.[i]||busy.has(i)||from[i]<4||to[i]<2)continue;
  const near=Math.abs(from[i]-Math.max(5,Math.min(9,Math.floor(len/2))));
  sites.push({x:i%W,y:Math.floor(i/W),score:near+3*Math.max(0,from[i]+to[i]-len)+r()*3});
 }
 sites.sort((a,b)=>a.score-b.score);
 let n=0;const spots=[],land=district(g.depth).id,limit=g.depth>=5&&alive.length<=1&&r()<0.55?2:1;
 for(const p of sites){
  if(n>=limit)break;
  if(spots.some(s=>distance(p,s)<4))continue;
  const base=n===0&&localEnemies[land]?localEnemies[land]:species[land==="market"&&g.depth<3?0:3];
  g.enemies.push({...base,x:p.x,y:p.y,returning:true,range:8,hp:base.hp+Math.floor(g.depth/3),power:base.power,stun:1});
  spots.push(p);n++;
 }
 if(n)addLog("奥から追手の気配。戦うか、抜け道でかわすか。");
 return n;
}
function ascend(){
 if(mode!=="play"||!g.bearing||!eq(g.entry,player())||!g.trail?.length||g.depth<=1)return false;
 stopRoute();aiming=false;
 const carry=adventurer(),prior=carry.trail.pop();g={...carry,...prior,turn:carry.turn+1,x:prior.stairs.x,y:prior.stairs.y,face:[0,1],logs:[]};
 addLog("地下"+g.depth+"階へ戻った。先ほど通った道を地上へ。");
 preparePursuit();
 render();save();return true;
}
function descend(nextRoad){
 if(mode!=="play"||!eq(g.stairs,player())||g.bearing)return false;
 if(g.vault)return altar();
 if(g.weave){
  if(!finishTrial())return false;
  if(g.depth<4&&!roadOptions().includes(nextRoad)){showRoads();return true;}
 }
 if(charter())(g.trail??=[]).push(snapshotFloor());
 const d=g.depth+1, change=district(g.depth)!==district(d);
 const inherited={...adventurer(),routeTag:g.weave&&g.depth<4?nextRoad:null,hp:Math.min(g.hp+3,g.maxHp),maxHp:g.maxHp,food:g.food,gold:g.gold,attack:g.attack,turn:g.turn+1,bag:g.bag,kit:g.kit,stock:g.stock,edge:g.edge,face:[0,1]};
 const next=((g.seed+0x9e3779b9)>>>0)||1;
 carveFloor(d,inherited,next);
 if(change){
  const land=district(d);const stamp=$("arrival");
  stamp.innerHTML='<small>第'+land.num+'区画 · 地下'+d+'階</small><strong>'+land.name+'</strong><span>'+land.hint+'</span>';
  stamp.hidden=false;clearTimeout(stamp.timer);stamp.timer=setTimeout(()=>stamp.hidden=true,2100);
 }
 updateRecord();render();save();return true;
}
function toolCrack(){
 const near=(g.cracks||[]).filter(p=>!p.secret&&distance(p,player())===1);
 return near.find(p=>p.x-g.x===g.face[0]&&p.y-g.y===g.face[1])||near[0];
}
function cannotUse(type){
 return (type==="bread"&&g.food===100)||(type==="tonic"&&g.hp===g.maxHp)||(type==="steel"&&!g.kit.weapon)
  ||(type==="ward"&&g.wardReady)||(type==="smoke"&&g.smokeUntil>g.turn)||(type==="pickaxe"&&!toolCrack());
}
function consume(type){
 if(mode!=="bag"||!g.bag[type]||!Object.hasOwn(itemNames,type)||cannotUse(type))return;
 mode="play";closeDialog();
 if(type==="pickaxe"){const p=toolCrack();breach(p.x,p.y,true);return;}
 g.bag[type]--;
 if(type==="smoke"){g.smokeUntil=g.turn+5;effect("smoke",g.x,g.y);addLog("煙が広がった。離れた敵はしばらく追ってこない。");}
 if(type==="ward"){g.wardReady=true;addLog("身代わり札を構えた。次の敵の攻撃を防ぐ。");}
 if(type==="bread"){g.food=Math.min(g.food+45,100);addLog("焼きパンを食べた。")}
 if(type==="tonic"){g.hp=Math.min(g.hp+12,g.maxHp);addLog("薬草茶を飲んだ。")}
 if(type==="steel"){const id=g.kit.weapon;g.edge[id]=(g.edge[id]||0)+1;addLog(gear[id].name+"を研いだ。攻撃 +1")}
 if(type==="salt"){for(const e of g.enemies)if(distance(e,player())<=4)e.stun=4;addLog("閃光塩を投げた。近くの敵がひるんだ。")}
 advance();
}

const view=$("view"), c=view.getContext("2d"), map=$("map"), m=map.getContext("2d");
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function poly(points,color){c.beginPath();c.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))c.lineTo(p[0],p[1]);c.closePath();c.fillStyle=color;c.fill()}
function ellipse(x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
function sprite(x,y,kind,glow=false){
 const rs=(a,b,w,h,color)=>rect(c,x+a,y+b,w,h,color);
 const ps=(p,color)=>poly(p.map(([a,b])=>[x+a,y+b]),color);
 ellipse(x+24,y+38,16,5,"#071310b8");
 if(kind==="hero"){
  const flip=g.face[0]<0;
  if(flip){c.save();c.translate(x*2+48,0);c.scale(-1,1)}
  ps([[8,23],[14,17],[19,21],[21,34],[16,37],[6,32]],"#784e30");rs(9,23,7,2,"#cea266");rs(10,26,3,8,"#b17d49");
  ps([[16,20],[30,20],[32,34],[35,41],[24,40],[17,43],[10,40],[15,33]],"#214d39");
  ps([[20,21],[27,22],[26,36],[30,41],[20,40],[15,43],[18,33]],"#4f7955");
  rs(17,39,6,3,"#20221e");rs(27,39,6,3,"#20221e");
  ps([[21,14],[31,14],[30,22],[24,25],[20,20]],"#d9a779");rs(27,17,3,2,"#373329");
  ps([[15,14],[19,12],[21,6],[28,5],[32,12],[36,14],[30,17],[19,16]],"#a4683d");rs(20,11,10,2,"#dfb371");
  ps([[26,23],[33,22],[36,28],[30,28],[27,34],[23,31]],"#bb8844");
  ps([[9,33],[2,35],[0,33],[3,30],[11,29],[14,29],[15,31]],"#b7cbad");rs(11,28,2,6,"#bf9455");
  rs(36,26,5,2,"#9e672f");rs(34,28,9,9,"#885330");rs(36,29,5,6,"#ffca64");rs(38,30,2,4,"#fff1a2");
  if(flip)c.restore();return
 }
 if(kind==="moth"){
  ps([[23,19],[14,11],[3,11],[7,23],[11,33],[20,31],[24,25],[29,31],[37,33],[41,23],[45,10],[34,12],[25,18]],"#844329");
  ps([[21,21],[13,15],[8,14],[15,27],[20,27],[27,22],[35,15],[40,14],[34,27],[28,28]],"#d99c48");
  ps([[22,18],[25,17],[29,24],[28,33],[23,35],[20,28]],"#663a2c");
  rs(21,22,2,3,"#fbe7a4");rs(25,22,2,3,"#fbe7a4");
 }else if(kind==="mire"){
  ps([[6,38],[10,29],[13,29],[15,20],[21,15],[30,17],[34,22],[35,29],[41,35],[39,40],[9,41]],"#32604d");
  ps([[10,35],[16,29],[17,23],[22,19],[29,21],[32,25],[34,33],[38,36],[24,38]],"#62a87f");
  rs(17,25,4,4,"#183d34");rs(27,25,4,4,"#183d34");rs(20,31,8,2,"#b5d69a");rs(19,21,7,2,"#98cba8");
 }else if(kind==="watch"){
  ps([[17,10],[29,10],[36,18],[38,34],[33,42],[15,42],[10,34],[12,17]],"#426672");
  ps([[19,9],[30,10],[34,17],[30,30],[18,34],[13,27],[15,15]],"#abc1bb");
  ps([[27,10],[23,17],[26,22],[21,30],[25,23],[21,18],[24,13]],"#4a7375");
  rs(17,20,4,2,"#172e30");rs(27,20,4,2,"#172e30");rs(13,35,7,4,"#789b98");rs(29,35,7,4,"#789b98");
 }else{
  ps([[8,16],[16,10],[23,13],[32,10],[39,16],[36,25],[40,36],[30,40],[20,38],[8,40],[12,25]],"#70525d");
  ps([[14,19],[18,15],[31,15],[35,20],[32,30],[25,34],[16,30]],"#b08274");
  rs(17,20,5,2,"#f6ba79");rs(27,20,5,2,"#f6ba79");rs(19,28,10,3,"#3d3237");rs(20,28,2,4,"#ead8a4");rs(26,28,2,4,"#ead8a4");
 }
 if(glow){rs(18,7,2,2,"#ffdf76");rs(25,5,2,2,"#ffdf76");rs(30,10,2,2,"#ffdf76")}
}
function stopRoute(){
 clearTimeout(routeTimer);routeTimer=null;route=[];
}
function routeTo(dest){
 const queue=[player()],from=new Map([[coord(g.x,g.y),null]]);
 for(let i=0;i<queue.length&&!from.has(coord(dest.x,dest.y));i++){
   const a=queue[i];
   for(const [dx,dy] of dirs){
     const x=a.x+dx,y=a.y+dy,k=coord(x,y);
     if(!walkable(x,y)||!g.seen[k]||from.has(k)||(enemyAt(x,y)&&!eq({x,y},dest)))continue;
     from.set(k,a);queue.push({x,y});
   }
 }
 const path=[];
 if(!from.has(coord(dest.x,dest.y)))return path;
 for(let a=dest;!eq(a,player());a=from.get(coord(a.x,a.y)))path.unshift(a);
 return path;
}
function stepRoute(){
 if(mode!=="play"||!route.length){stopRoute();draw();return;}
 const at=route.shift(),target=enemyAt(at.x,at.y),hp=g.hp,gold=g.gold,count=g.loot.length, p0=player();
 const threats=new Set(g.enemies.filter(e=>e.hp>0&&visible(e.x,e.y)));
 if(hazard(at.x,at.y)&&route.length){stopRoute();addLog("足元に注意。進むなら色のついたマスを直接タップ。");render();return;}
 if(!move(at.x-p0.x,at.y-p0.y)||target||mode!=="play"||g.hp<hp||g.gold>gold||g.loot.length<count||eq(g.stairs,player())||
    g.enemies.some(e=>e.hp>0&&(((!threats.has(e)||e.wind||e.pattern)&&visible(e.x,e.y))||distance(e,player())===1))){
   stopRoute();draw();return;
 }
 if(route.length)routeTimer=setTimeout(stepRoute,145);
}
function toggleAim(){
 if(mode!=="play"||!g.stock[g.kit.ammo])return;
 stopRoute();shadeAim=false;aiming=!aiming;render();
}
function shoot(x,y){
 const id=g.kit.ammo,d=gear[id],n=distance({x,y},player());
 if(!d||!g.stock[id]||!n||n>d.reach||(x!==g.x&&y!==g.y)||!los(x,y)||!walkable(x,y))return false;
 const dx=Math.sign(x-g.x),dy=Math.sign(y-g.y);g.face=[dx,dy];
 let e=null,impact={x,y};
 for(let i=1;i<=d.reach;i++){
  const px=g.x+dx*i,py=g.y+dy*i;if(!walkable(px,py))break;
  impact={x:px,y:py};e=enemyAt(px,py);if(e)break;
 }
 aiming=false;
 if(--g.stock[id]===0)delete g.kit.ammo;
 if(e)hit(e,d.power,"arrow");else{effect("arrow",impact.x,impact.y,0,dx,dy);addLog(d.name+"を放った。");}
 advance();return true;
}
function tapTile(event){
 if(mode!=="play")return;
 const b=view.getBoundingClientRect(),x=Math.floor(drawnCamera.x-CX+(event.clientX-b.left)*view.width/b.width/S),y=Math.floor(drawnCamera.y-CY+(event.clientY-b.top)*view.height/b.height/S);
 stopRoute();
 if(shadeAim){
  if(x===g.x&&y===g.y){shadeAim=false;render();}
  else if(!shiftShade(enemyAt(x,y))){addLog("光っている敵をタップ。自分をタップで取り消し。");render();}
  return;
 }
 if(aiming){if(x===g.x&&y===g.y){aiming=false;render();}else if(!shoot(x,y)){addLog("光ったマスで方向を選ぶ。矢は壁で止まる。");render();}return;}
 if(!walkable(x,y)){if(!breach(x,y))draw();return;}
 if(!g.seen[coord(x,y)]){draw();return;}
 const foe=enemyAt(x,y);if(foe&&canSpear(foe)){g.face=[Math.sign(x-g.x),Math.sign(y-g.y)];smack(foe);advance();return;}
 if(x===g.x&&y===g.y){if(g.secret?.kind==="trade"&&g.secret.open&&!g.secret.taken&&eq(g.secret.cache,player()))showTrade();else if(g.bearing&&eq(g.entry,player()))returnToShop();else if(!g.bearing&&eq(g.stairs,player()))descend();else if(!returnToShop())draw();return;}
 route=routeTo({x,y}).slice(0,15);stepRoute();
}
function texture(x,y,i,j,t,lit){
 const z=((i*137+j*163+i*j*13)>>>0)%23, pal=t===2?["#34342d","#39382e","#3c372c","#39352c"]:["#3c3a32","#3b3b34","#353831","#414034"];
 if(!t){
   rect(c,x,y,48,48,lit?"#271f2c":"#12131b");
   for(let row=0;row<3;row++){
     const off=((row+z)%2)*16;
     for(let xx=-off;xx<48;xx+=24){
       const st=Math.max(0,xx),en=Math.min(48,xx+23),yy=y+row*13;
       if(en<=st)continue;
       rect(c,x+st,yy,en-st,12,lit?["#514247","#473b42","#59464b"][(z+row+st)%3]:"#262630");
       rect(c,x+st,yy,en-st,1,lit?"#7961596a":"#40313f66");
     }
   }
   rect(c,x,y+40,48,8,"#090d158c");
   if(lit&&z%7===0){
    ellipse(x+25,y+23,16,15,"#d562291c");ellipse(x+25,y+20,6,8,"#8b4030");rect(c,x+21,y+16,8,9,"#de8759");rect(c,x+24,y+17,2,6,"#ffd087");
   }
   return;
 }
 rect(c,x,y,S,S,lit?pal[z%4]:"#1a2329");
 rect(c,x,y,48,1,lit?"#8a7c5363":"#2d353b");rect(c,x,y,1,48,lit?"#81765c6e":"#282e34");
 rect(c,x,y+47,48,1,"#100e14b7");rect(c,x+47,y,1,48,"#101217b7");
 if(t===1){rect(c,x+4,y+5,39,38,lit?"#9a8b5d14":"#0000");}
 if(lit){
   for(let k=0;k<18;k++){
    const a=(z*7+k*11)%43,b=(z*13+k*17)%43;
    rect(c,x+2+a,y+2+b,1+(a%3),1,k%3===0?"#957a6359":"#11192069");
   }
   if(z%3===0){
    c.beginPath();c.moveTo(x+8,y+17);c.lineTo(x+18,y+22);c.lineTo(x+20,y+33);c.lineTo(x+33,y+39);
    c.strokeStyle="#1a171aba";c.lineWidth=1;c.stroke();
   }
 }
}
function drawChest(x,y,opened){
 ellipse(x+24,y+35,18,5,"#15131a");
 if(!opened){
   const gem=c.createRadialGradient(x+24,y+22,3,x+24,y+22,45);
   gem.addColorStop(0,"#ffd15c55");gem.addColorStop(1,"#ffd15c00");rect(c,x-21,y-23,90,90,gem);
 }
 rect(c,x+9,y+18,30,16,"#4c271b");rect(c,x+10,y+18,28,2,"#d09845");rect(c,x+10,y+31,28,3,"#724426");
 if(opened){rect(c,x+9,y+9,30,8,"#69372b");rect(c,x+9,y+9,30,2,"#a56c36");rect(c,x+12,y+20,24,6,"#211421")}
 else{
   poly([[x+9,y+19],[x+12,y+13],[x+35,y+13],[x+39,y+19]],"#bb713b");
   rect(c,x+12,y+13,23,2,"#e8b06c");rect(c,x+22,y+22,6,6,"#eccc79");rect(c,x+24,y+24,2,3,"#3f2518");
   for(const j of [13,33])rect(c,x+j,y+16,2,15,"#d69748");
 }
}

function gearGlyph(x,y,slot,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate((slot==="weapon"||slot==="ammo") ? .52 : 0);
 c.lineWidth=2;c.strokeStyle="#171e20";c.lineJoin="round";
 const draw=(path,col)=>{c.beginPath();path();c.fillStyle=col;c.fill();c.stroke()};
 if(slot==="weapon"){
  draw(()=>{c.moveTo(-4,8);c.lineTo(-4,-8);c.lineTo(0,-14);c.lineTo(4,-8);c.lineTo(4,8);c.closePath()},"#d2e6ec");
  draw(()=>c.rect(-7,5,14,4),"#d8a24d");draw(()=>c.rect(-2,9,4,5),"#ba744b");
 }else if(slot==="shield"){
  draw(()=>{c.moveTo(-9,-9);c.lineTo(9,-9);c.lineTo(7,3);c.lineTo(0,11);c.lineTo(-7,3);c.closePath()},"#bc9c65");draw(()=>{c.arc(0,0,3.5,0,2*Math.PI)},"#ddd1a3");
 }else if(slot==="ring"){
  draw(()=>{c.arc(0,2,7,0,2*Math.PI)},"#e9b864");draw(()=>{c.arc(0,2,3.5,0,2*Math.PI)},"#36534b");draw(()=>{c.moveTo(-4,-5);c.lineTo(0,-10);c.lineTo(4,-5);c.lineTo(0,-2);c.closePath()},"#a7f5d8");
 }else{
  draw(()=>c.rect(-1,-6,2,19),"#d69d62");draw(()=>{c.moveTo(-5,-4);c.lineTo(0,-13);c.lineTo(5,-4);c.closePath()},"#cce6ee");draw(()=>c.rect(-3,7,6,4),"#f8e5ba");
 }
 c.restore();
}
function toolGlyph(x,y,type){
 ellipse(x+24,y+34,11,4,"#102023b0");
 if(type==="smoke"){
  ellipse(x+24,y+25,9,8,"#6e788d");ellipse(x+22,y+22,5,4,"#abb1c5");rect(c,x+25,y+15,3,5,"#d99a68");
 }else if(type==="ward"){
  poly([[x+17,y+15],[x+31,y+13],[x+31,y+31],[x+18,y+33]],"#e2c998");
  rect(c,x+23,y+18,3,10,"#964960");rect(c,x+20,y+20,9,2,"#964960");
 }else{
  poly([[x+15,y+32],[x+14,y+29],[x+26,y+16],[x+30,y+17]],"#c79465");
  poly([[x+18,y+18],[x+24,y+12],[x+32,y+14],[x+36,y+21],[x+27,y+16]],"#cadee2");
 }
}
function lootHints(){
 if(!gear[g.kit.ring]?.appraise)return [];
 return g.loot.filter(o=>o.type!=="gold"&&distance(o,player())<=8);
}
function showEffect(o,t,screen){
 const [x,y]=screen(o),[ax,ay]=screen({x:o.ax,y:o.ay}),u=Math.max(0,Math.min(1,t));
 const angle=Math.atan2(o.dy,o.dx),fade=1-u;
 c.save();c.globalAlpha=Math.min(1,fade*2);
 if(o.kind==="smoke"){
  for(let i=0;i<14;i++){
   const a=i*2.4,rad=(u+.25)*(21+i*3);
   ellipse(x+24+Math.cos(a)*rad,y+26+Math.sin(a)*rad,9+10*u,5+8*u,i%2?"#abb7c361":"#cedac888");
  }
 }else if(o.kind==="bell"){
  for(let i=0;i<4;i++){const rad=9+u*108-i*13;if(rad<=0)continue;
   c.beginPath();c.arc(x+24,y+24,rad,0,Math.PI*2);c.strokeStyle=i%2?"#a688f0":"#efe2ff";c.lineWidth=i===0?2.5:1;c.stroke();
  }
 }else if(o.kind==="shade"){
  for(let i=0;i<12;i++){c.beginPath();c.moveTo(x+24,y+24);const a=i*Math.PI/6;
   c.quadraticCurveTo(x+24+Math.cos(a+.5)*31*u,y+24+Math.sin(a+.5)*31*u,x+24+Math.cos(a)*62*u,y+24+Math.sin(a)*62*u);
   c.strokeStyle=i%2?"#f59b81":"#d6a6ff";c.lineWidth=2;c.stroke();
  }
 }else if(o.kind==="echo"){
  for(let i=0;i<3;i++){
   c.beginPath();c.ellipse(x+24,y+28,7+27*u+i*4,4+11*u+i*2,0,0,Math.PI*2);
   c.strokeStyle=i?"#72ffd2":"#e6fff2";c.lineWidth=i?1.5:3;c.stroke();
  }
  for(let i=0;i<16;i++)rect(c,x+24+Math.cos(i*2.4)*(6+u*25),y+25+Math.sin(i*2.4)*(3+u*11)-u*i,2,3,i%2?"#98ffe4":"#f5ffdc");
 }else if(o.kind==="breach"){
  for(let i=0;i<14;i++){
   const a=i*2.399,rad=6+(20+i*2)*u;
   c.save();c.translate(x+24+Math.cos(a)*rad,y+24+Math.sin(a)*rad+12*u*u);
   c.rotate(a+u*3);rect(c,-2,-3,i%3+3,i%2+3,i%2?"#a89375":"#ecdbb0");c.restore();
  }
 }else if(o.kind==="thrust"||o.kind==="shock"){
  c.translate(ax+24,ay+24);const a=Math.atan2(y-ay,x-ax),n=Math.hypot(x-ax,y-ay);
  c.rotate(a);const end=n*Math.min(1,u*6+.2);
  if(o.kind==="thrust"){
   poly([[12,0],[end+13,-5],[end+24,0],[end+13,5]],"#65d3ee");
   poly([[15,0],[end+14,-1.5],[end+24,0],[end+14,1.5]],"#e4ffef");
  }else{
   c.beginPath();c.moveTo(12,0);c.lineTo(end*.34,-8);c.lineTo(end*.5,7);c.lineTo(end*.74,-4);c.lineTo(end,0);
   c.lineWidth=7;c.strokeStyle="#d99b31";c.stroke();c.lineWidth=2.5;c.strokeStyle="#fff5a6";c.stroke();
  }
  c.setTransform(1,0,0,1,0,0);
 }else if(o.kind==="arrow"){
  const q=Math.min(1,u*2.6);
  const xx=ax+24+(x-ax)*q,yy=ay+24+(y-ay)*q;
  c.translate(xx,yy);c.rotate(angle);
  const trail=c.createLinearGradient(-30,0,8,0);trail.addColorStop(0,"#80e6d800");trail.addColorStop(1,"#defff5");
  rect(c,-30,-2,37,4,trail);poly([[12,0],[2,-4],[2,4]],"#edfff0");
  c.setTransform(1,0,0,1,0,0);
 }else if(o.kind==="hurt"){
  const grad=c.createRadialGradient(x+24,y+24,8,x+24,y+24,42+u*16);
  grad.addColorStop(0,"#e76e5b66");grad.addColorStop(.45,"#d0464d78");grad.addColorStop(1,"#dc594d00");
  rect(c,x-35,y-35,118,118,grad);
 }else{
  c.translate(x+24,y+24);c.rotate(angle-.6+u*1.2);
  c.beginPath();c.arc(-9,0,24+u*4,-1.15,1.15);c.arc(-11,1,14+u*6,1.15,-1.15,true);c.closePath();
  c.fillStyle=o.kind==="ember"?"#f88438":"#cf754f";c.fill();
  c.beginPath();c.arc(-9,0,24+u*4,-1.02,1.02);c.strokeStyle="#fff2c0";c.lineWidth=3; c.stroke();
  c.setTransform(1,0,0,1,0,0);
 }
 if(o.damage&&(o.kind!=="arrow"||u>.27)){
  for(let k=0;k<7;k++){
   const a=k*2.399+o.t%6,r=5+u*(15+k*2),size=k%2?2:3;
   rect(c,x+24+Math.cos(a)*r,y+23+Math.sin(a)*r,size,size,k%2?"#ffb96c":"#ffebaf");
  }
  c.textAlign="center";c.font="bold 17px system-ui";c.strokeStyle="#14252b";c.lineWidth=3;
  c.strokeText(String(o.damage),x+24,y+10-u*20);c.fillStyle="#ffe7ad";c.fillText(String(o.damage),x+24,y+10-u*20);
 }
 c.restore();
}
function draw(now=performance.now()){
 rect(c,0,0,view.width,view.height,"#0b0d16");m.clearRect(0,0,map.width,map.height);
 if(!g)return;
 const cam=camera?point(camera,now):{x:g.x,y:g.y,t:1};
 drawnCamera=cam;
 const left=Math.floor(cam.x-CX),top=Math.floor(cam.y-CY);
 const ox=(left+CX-cam.x)*S,oy=(top+CY-cam.y)*S;
 let active=cam.t<1;
 for(let j=0;j<=2*CY+1;j++)for(let i=0;i<=2*CX+1;i++){
  const x=left+i,y=top+j;if(x<0||y<0||x>=W||y>=H)continue;
  const k=coord(x,y);if(!g.seen[k])continue;paintTile(Math.round(i*S+ox),Math.round(j*S+oy),x,y,g.cells[k],visible(x,y),artDepth(g.depth),walkable(x,y+1),hazard(x,y));
 }
 if(g.chest){
   for(const [xx,yy,kind] of [[11,14,0],[15,14,1],[10,8,1],[16,8,0],[22,12,1],[24,9,0]]){
     if(!visible(xx,yy))continue;
     const [x,y]=position({x:xx,y:yy});
     ellipse(x+24,y+30,20,7,"#110f1ba5");
     if(kind===0){
      rect(c,x+4,y+7,36,18,"#563942");rect(c,x+6,y+8,33,4,"#b17860");
      for(let i=0;i<4;i++)rect(c,x+6+i*8,y+13,5,9,i%2?"#6f4047":"#885052");
      rect(c,x+4,y+25,36,5,"#2b1f2b");
     }else{
      rect(c,x+4,y+8,38,5,"#6f5353");rect(c,x+5,y+13,4,16,"#492d38");rect(c,x+37,y+13,4,16,"#492d38");
      poly([[x+11,y+12],[x+35,y+12],[x+31,y+24],[x+25,y+26],[x+17,y+23]],"#793b51");
      rect(c,x+14,y+16,18,1,"#be775f");
      ellipse(x+19,y+10,6,3,"#98907b");ellipse(x+29,y+10,5,3,"#8d7765");
     }
   }
 }
 const gradient=c.createRadialGradient(view.width/2,view.height/2,10,view.width/2,view.height/2,S*5.4);
 const light=district(g.depth).id==="canal"?["#9de9bb48","#5fdce522"]:district(g.depth).id==="kiln"?["#ffbe7c50","#f47e4925"]:["#ffe1a55a","#f4a65827"];
 gradient.addColorStop(0,light[0]);gradient.addColorStop(.6,light[1]);gradient.addColorStop(1,"#311a3600");
 c.fillStyle=gradient;c.fillRect(0,0,view.width,view.height);
 function position(o){return [Math.round(S*(o.x-CAMX())),Math.round(S*(o.y-CAMY()))]}
 function CAMX(){return cam.x-CX}function CAMY(){return cam.y-CY}
 for(const [k,o] of route.entries()){
  const [x,y]=position(o);ellipse(x+24,y+24,k===route.length-1?8:3,k===route.length-1?8:3,k===route.length-1?"#ffc07c":"#ecc69499");
 }
 for(const p of g.cracks||[])if(visible(p.x,p.y)){
  const [x,y]=position(p);c.save();c.translate(x+24,y+24);if(p.axis==="y")c.rotate(Math.PI/2);
  c.beginPath();c.moveTo(-3,-19);c.lineTo(-10,-8);c.lineTo(3,-2);c.lineTo(-4,6);c.lineTo(7,17);
  c.lineWidth=4;c.strokeStyle="#18212c";c.stroke();c.lineWidth=1.6;c.strokeStyle=p.secret?"#ffd279":wallCharge()?"#d3f5ec":"#8dafad";c.stroke();
  c.beginPath();c.moveTo(3,-2);c.lineTo(12,-7);c.lineTo(17,-5);c.stroke();if(p.secret){c.fillStyle="#ffcf75";c.fillRect(-2,-4,4,4);}c.restore();
 }
 if(g.secret?.open){
  for(const p of g.secret.room)if(visible(p.x,p.y)){
   const [x,y]=position(p), k=g.secret.kind;
   rect(c,x+3,y+3,42,42,k==="bell"?"#78508747":k==="trade"?"#92385845":"#447a812e");
   const ink=vaultSpec(g.secret).color+"80";rect(c,x+6,y+43,35,1,ink);rect(c,x+5,y+8,1,32,ink);
   if(k==="bell"){ellipse(x+24,y+30,13,7,"#271c333d");rect(c,x+20,y+26,8,1,"#9575c95c");}
   if(k==="trade"){rect(c,x+15,y+4,19,39,"#6c30374d");rect(c,x+16,y+6,17,1,"#db8e68a1");rect(c,x+16,y+39,17,1,"#db8e68a1");}
   if(k!=="bell"&&k!=="trade"){ellipse(x+24,y+25,16,8,"#8beddb2b");ellipse(x+24,y+26,7,3,"#131f303b");}
  }
  if(!g.secret.taken&&visible(g.secret.cache.x,g.secret.cache.y)){
   const [x,y]=position(g.secret.cache),spec=vaultSpec(g.secret);
   const glow=c.createRadialGradient(x+24,y+24,2,x+24,y+24,26);glow.addColorStop(0,spec.color+"87");glow.addColorStop(1,spec.color+"00");
   rect(c,x-1,y-1,50,50,glow);ellipse(x+24,y+35,13,5,"#284b49");
   poly([[x+15,y+29],[x+17,y+14],[x+24,y+9],[x+31,y+14],[x+33,y+29],[x+24,y+35]],"#274b49");
   if(g.secret.kind==="bell"){
    poly([[x+13,y+29],[x+17,y+25],[x+17,y+18],[x+21,y+13],[x+27,y+13],[x+31,y+18],[x+31,y+25],[x+35,y+29]],"#8f75bf");
    poly([[x+17,y+26],[x+20,y+18],[x+24,y+15],[x+28,y+18],[x+31,y+26]],"#dfc2ff");
    rect(c,x+13,y+28,22,2,"#f7e9ff");ellipse(x+24,y+32,3,2,"#dac2ff");ellipse(x+24,y+12,2,2,"#f9dfff");
   }else if(g.secret.kind==="trade"){
    rect(c,x+7,y+24,34,10,"#54333b");rect(c,x+9,y+23,30,3,"#d47f66");rect(c,x+14,y+28,3,10,"#813e42");rect(c,x+31,y+28,3,10,"#813e42");
    poly([[x+18,y+24],[x+18,y+10],[x+29,y+8],[x+31,y+22]],"#ffc4a4");
    rect(c,x+22,y+13,5,2,"#9a5460");rect(c,x+22,y+17,3,4,"#9a5460");
   }else{
    poly([[x+16,y+28],[x+19,y+14],[x+24,y+10],[x+29,y+14],[x+32,y+28],[x+24,y+33]],"#92f9dd");
    poly([[x+19,y+26],[x+24,y+14],[x+29,y+26],[x+24,y+29]],"#286a5f");rect(c,x+23,y+19,2,8,"#edffda");
   }
  }
 }
 if(g.echoMark&&g.seen[coord(g.echoMark.x,g.echoMark.y)]){
  const [x,y]=position(g.echoMark);ellipse(x+24,y+27,15,8,"#4ce6bf58");ellipse(x+24,y+25,8,3,"#9ffce584");
  poly([[x+24,y+13],[x+28,y+21],[x+24,y+26],[x+20,y+21]],"#b0ffef");
 }
 if(g.chest&&visible(g.chest.x,g.chest.y)){
  const [x,y]=position(g.chest);drawChest(x,y,g.chest.open);
  if(g.chest.relicGear&&!g.chest.open){
   ellipse(x+24,y+20,20,20,"#98eee238");
   poly([[x+24,y+3],[x+29,y+11],[x+24,y+19],[x+19,y+11]],"#a9fbdf");
   rect(c,x+23,y+10,2,3,"#fffbea");
  }
 }
 if(shadeAim)for(const e of g.enemies.filter(shadowCan)){
  const [x,y]=position(e);c.strokeStyle="#ffbbac";c.lineWidth=2.5;c.strokeRect(x+6,y+4,36,38);
 }
 if(g.trial&&!g.bearing){
  for(const lever of g.trial.levers)if(visible(lever.x,lever.y)){
   const [x,y]=position(lever);
   ellipse(x+24,y+32,14,6,"#102c3f");rect(c,x+17,y+18,14,14,lever.on?"#41918e":"#346580");
   c.strokeStyle=lever.on?"#9af3ed":"#a1f3ff";c.lineWidth=3;c.beginPath();c.moveTo(x+23,y+29);c.lineTo(x+(lever.on?30:18),y+14);c.stroke();
   ellipse(x+(lever.on?30:18),y+13,4,4,lever.on?"#a4ffc8":"#a4f5ff");
  }
  const t=g.trial.torch;
  if(t&&visible(t.x,t.y)){const [x,y]=position(t);rect(c,x+22,y+17,4,17,"#806849");ellipse(x+24,y+35,9,3,"#15212f");if(g.trial.lit){ellipse(x+24,y+15,8,9,"#b64f33");ellipse(x+24,y+14,4,7,"#ffd580");}else ellipse(x+24,y+15,4,4,"#62707a");}
 }
 for(const e of g.enemies)for(const p of bossWarning(e))if(visible(p.x,p.y)){
  const [x,y]=position(p);
  rect(c,x+2,y+2,44,44,"#ec55445d");c.strokeStyle="#ffad7e";c.lineWidth=2;c.strokeRect(x+4,y+4,40,40);
  c.beginPath();c.moveTo(x+24,y+14);c.lineTo(x+24,y+26);c.stroke();rect(c,x+23,y+30,3,3,"#ffedd0");
 }
 const shade=c.createRadialGradient(view.width*.5,view.height*.54,130,view.width*.5,view.height*.54,view.width*.59);
 shade.addColorStop(0,"#160a1500");shade.addColorStop(1,"#06131588");
 rect(c,0,0,view.width,view.height,shade);
 if(g.entry&&g.seen[coord(g.entry.x,g.entry.y)]){
  const [x,y]=position(g.entry);ellipse(x+24,y+27,18,13,"#4a8b8c78");
  c.beginPath();c.moveTo(x+16,y+27);c.lineTo(x+24,y+20);c.lineTo(x+32,y+27);c.strokeStyle="#bdffe6";c.lineWidth=2;c.stroke();
 }
 if(g.vault&&!g.vault.open&&visible(g.vault.x,g.vault.y)){
  const [x,y]=position(g.vault);
  ellipse(x+24,y+32,20,9,"#37211a");
  poly([[x+4,y+31],[x+24,y+15],[x+43,y+31],[x+24,y+43]],"#d4a469");
  poly([[x+24,y+8],[x+31,y+19],[x+24,y+29],[x+17,y+19]],"#fff1ba");
  poly([[x+24,y+8],[x+29,y+18],[x+24,y+26],[x+22,y+18]],"#e48141");
 }else if(!g.bearing&&visible(g.stairs.x,g.stairs.y)){
  const [x,y]=position(g.stairs);
  rect(c,x+10,y+10,28,29,"#785a3e");rect(c,x+12,y+12,24,23,"#121812");
  for(let z=0;z<5;z++)rect(c,x+13+z,y+12+z*5,22-2*z,3,["#ceae70","#ae9464","#887851","#756444","#534e39"][z]);
  rect(c,x+10,y+10,2,28,"#c8ac67");
 }
 for(const o of g.loot){
   if(visible(o.x,o.y)){const [x,y]=position(o);if(gear[o.type])gearGlyph(x+25,y+26,gear[o.type].slot);else if(newTools.includes(o.type))toolGlyph(x,y,o.type);else AkariArt.item(c,x,y,o.type);}
 }
 for(const e of g.enemies){
  if(e.hp<=0||!e.wind||!visible(e.x,e.y))continue;
  const [dx,dy]=e.wind;const max=e.kind==="eel"?3:5;
  for(let i=1;i<=max;i++){
    const tx=e.x+dx*i,ty=e.y+dy*i;if(!walkable(tx,ty))break;if(!g.seen[coord(tx,ty)])continue;
    const [px,py]=position({x:tx,y:ty});const color=e.kind==="eel"?"#7effee":"#ffc78d";
    rect(c,px+1,py+1,S-2,S-2,e.kind==="eel"?"#199f9a5c":"#e3492669");
    c.strokeStyle=color;c.lineWidth=1.4;c.setLineDash([3,3]);c.strokeRect(px+3,py+3,S-6,S-6);c.setLineDash([]);
    poly([[px+24+dx*7,py+24+dy*7],[px+24-dx*5+dy*4,py+24-dy*5-dx*4],[px+24-dx*5-dy*4,py+24-dy*5+dx*4]],color);
  }
 }
 const actors=g.enemies.filter(e=>e.hp>0&&visible(e.x,e.y)).map(e=>{
  const mv=sprites.get(e),p=mv?point(mv,now):e;
  if(p.t<1)active=true;
  return {...e,...p,hop:p.t<1?Math.sin(p.t*Math.PI)*3:0};
 });
 actors.push({x:cam.x,y:cam.y,kind:"hero",face:g.face,hero:true,hop:cam.t<1?Math.sin(cam.t*Math.PI)*3:0});
 actors.sort((a,b)=>a.y-b.y||Number(!!a.hero)-Number(!!b.hero));
 for(const e of actors){
   const [x,base]=position(e),y=base-e.hop;
   AkariArt.actor(c,x,y,e.kind,e.face,g.turn,e.stun>0);
   if(e.hero){if(g.kit.weapon)gearGlyph(x+40,y+30,"weapon",.56);if(g.kit.shield)gearGlyph(x+9,y+27,"shield",.66);}
   if(e.guard&&!g.chest?.open){c.font="bold 12px sans-serif";c.fillStyle="#efdcff";c.fillText("…",x+36,y+5);}
 }
 if(aiming&&g.stock[g.kit.ammo]){
  const reach=gear[g.kit.ammo].reach;
  for(const [dx,dy] of dirs)for(let i=1;i<=reach;i++){
   const x=g.x+dx*i,y=g.y+dy*i;if(!walkable(x,y))break;
   const [px,py]=position({x,y});c.strokeStyle="#ffe095";c.lineWidth=1.5;c.strokeRect(px+4,py+4,S-8,S-8);
  }
 }
 if(fx){
  const duration=fx.kind==="arrow"?330:255,t=Math.max(0,(now-fx.t)/duration);
  if(t<1){showEffect(fx,reduced.matches ? .32 : t,position);active=true;}else fx=null;
 }
 const s=3,mx=8,my=5;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(g.seen[coord(i,j)]&&g.cells[coord(i,j)])rect(m,mx+i*s,my+j*s,s,s,visible(i,j)?"#89b698":"#426657");
 for(const o of lootHints())rect(m,mx+o.x*s,my+o.y*s,3,3,gear[o.type]?"#fbe58a":"#a3e5ff");
 const goal=g.bearing?g.entry:g.stairs;
 if(g.seen[coord(goal.x,goal.y)])rect(m,mx+goal.x*s,my+goal.y*s,4,4,g.bearing?"#a3ffe4":"#ffd983");
 rect(m,mx+g.x*s-1,my+g.y*s-1,5,5,"#fff3d0");
 if(active)requestFrame();
}
function render(){
 if(!g){draw();return}
 const now=performance.now();refreshMotion(now);reveal();draw(now);$("depth").textContent="B"+String(g.depth).padStart(2,"0");$("hp").textContent=g.hp+" / "+g.maxHp;
 const xpGoal=nextXp(g.lv);
 $("player-lv").textContent="Lv. "+g.lv;
 $("xpbar").style.width=(100*g.xp/xpGoal)+"%";
 $("xp-needed").textContent="次まで "+(xpGoal-g.xp);
 $("hpbar").style.width=(100*g.hp/g.maxHp)+"%";$("food").textContent=g.food+"%";$("foodbar").style.width=g.food+"%";
 $("gold").textContent=g.gold+" G";$("bagCount").textContent=Object.values(g.bag).reduce((a,b)=>a+b,0)+Object.values(g.stock).filter(Boolean).length;
 $("shoot").hidden=!g.stock[g.kit.ammo];$("shoot").textContent=aiming?"照準を取消":"矢を撃つ · "+(g.stock[g.kit.ammo]||0);$("shoot").setAttribute("aria-pressed",String(aiming));
 const road=roads[g.routeTag],land=road?districts.find(z=>z.id===road.zone):district(g.depth);
 document.querySelector("main").dataset.district=land.id;
 $("district-no").textContent=road?"選んだ道":"第"+land.num+"区画";$("district-name").textContent=road?road.name:land.name;
 $("stage-tag").textContent=g.bearing?"帰還中もお腹は減る。追手をかわして階段へ。":g.chest?.open?(g.enemies.some(e=>e.guard&&e.hp>0)?"番人が目覚めた":"宝箱 回収済"):g.chest?"寄り道で宝箱。階段から次の階へ":charter()?.land===0?"階段を探して最深部へ。":land.hint;
 if(gear[g.kit.weapon]?.rare)$("stage-tag").textContent=gear[g.kit.weapon].name+" · "+(wallCharge()?"隣のひび割れをタップで壁割り":"壁割り使用済み")+(g.bearing?" · 帰還中":"");
 const t=g.trial;
 if(t&&!g.bearing)$("stage-tag").textContent=(t.kind==="echo"?"水門レバー "+t.levers.filter(q=>q.on).length+"/"+t.levers.length:t.kind==="bell"?"鉄鐘の番人を倒すと階段が開く":t.lit?"灯をつけた · 敵にも見える":"暗闇 · 敵に気づかれにくい");
 const torch=$("trail-tool");
 torch.hidden=mode!=="play"||g.bearing||t?.kind!=="shade"||t.lit||!t.torch||!eq(t.torch,player());
 const boss=g.enemies.find(e=>e.roadBoss&&e.hp>0&&(visible(e.x,e.y)||e.pattern||e.phase));
 $("boss-hud").hidden=!boss;
 if(boss){$("boss-name").textContent=boss.phase?boss.name+" · 第二形態":boss.name;$("boss-hp").style.width=(Math.max(0,boss.hp)/boss.maxHp*100)+"%";}
 if(g.smokeUntil>g.turn&&!shadeAim)$("stage-tag").textContent="煙が残っている · "+(g.smokeUntil-g.turn)+"手";
 if(shadeAim)$("stage-tag").textContent="影札：光っている敵をタップ";
 const mission=charter();
 const recall=$("echo-act");
 const charges=(g.echoCharges||0)+(g.bellCharges||0)+(g.shadeCharges||0);
 recall.hidden=!charges;recall.textContent=shadeAim?"影札を取り消す":"秘具 · "+charges;recall.disabled=mode!=="play";
 $("quest").hidden=!mission;
 if(mission){
  $("quest").classList.toggle("escaping",!!g.bearing);
  $("quest-phase").textContent=g.bearing?"帰り道":"探索中";
  $("quest-goal").textContent=g.bearing?mission.relic+"を地上へ持ち帰る":"地下"+mission.floor+"階で "+mission.relic+" を探す";
 }
 $("stairs").textContent=g.bearing?(g.depth===1?"地上へ":"階段を上る"):g.vault?"宝を取る":g.weave&&g.depth<4?"次の道を選ぶ":district(g.depth+1)!==land?land.next:"階段";
 $("stairs").disabled=mode!=="play"||!(g.bearing?eq(g.entry,player()):eq(g.stairs,player()));
 $("return-home").hidden=mode!=="play"||!g.entry||!eq(g.entry,player());
 $("return-home").textContent=g.bearing?(g.depth===1?"宝を持ち帰る":"階段を上る"):mission?"撤退して帰る":"店へ帰還";
 const log=g.logs.join("\n");if($("log").dataset.text!==log){
  $("log").dataset.text=log;$("log").replaceChildren(...g.logs.map(line=>{const d=document.createElement("div");d.textContent=line;return d}));
 }
}
const dialog=$("overlay"), panel=$("panel");
function show(html){panel.innerHTML=html;if(!dialog.open)dialog.showModal()}
function closeDialog(){if(dialog.open)dialog.close()}
const updateControl='<div class="update-control"><button class="sub" type="button" data-action="update">最新版に更新</button><small data-update-status role="status" aria-live="polite"></small></div>';
let updatePending=false;
async function updateBuild(button){
 if(updatePending||!["title","menu"].includes(mode))return;
 const inGame=mode==="menu",currentMode=mode,world=g;
 const status=button.parentElement.querySelector("[data-update-status]");
 const tell=(message)=>{status.textContent=message;};
 const url=new URL(location.href);
 url.searchParams.delete("v");url.searchParams.delete("b");url.searchParams.delete("check");
 url.searchParams.set("update",Date.now().toString(36));
 url.hash="";
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 updatePending=true;button.disabled=true;tell("最新版を確認しています…");
 let leaving=false;
 try{
  const response=await fetch(url.href,{cache:"no-store",credentials:"same-origin",signal:controller.signal});
  if(!response.ok)throw Error("update unavailable");
  const doc=new DOMParser().parseFromString(await response.text(),"text/html");
  const next=doc.querySelector('meta[name="game-version"]')?.content;
  if(!next||!/^\d+$/.test(next))throw Error("version missing");
  if(!button.isConnected||mode!==currentMode||g!==world)return;
  if(Number(next)<Number(BUILD)){tell("公開版の反映待ちです。あとで試してください。");return;}
  if(Number(next)===Number(BUILD)){tell("v"+BUILD+" が最新版です。");return;}
  if(inGame){
   try{localStorage.setItem(KEY,JSON.stringify(g));}
   catch{tell("セーブできなかったため、更新を中止しました。");return;}
  }
  tell("v"+next+" に更新しています…");
  location.replace(url.href);leaving=true;
 }catch{tell("最新版を確認できませんでした。通信を確認して、もう一度試してください。");}
 finally{clearTimeout(timeout);updatePending=false;if(!leaving)button.disabled=false;}
}
function showTitle(){
 stopRoute();aiming=false; mode="title";let saved=load();const b=record();
 show('<div class="title-hero">'+vBadge+'<img src="./bazaar-v5.webp" alt="青緑の旅装の商人と、提灯の明かりに浮かぶ地下街"><div><small>THE LANTERN BAZAAR</small><h2>灯市の迷宮</h2></div></div><p class="lead">戦うか、忍ぶか。選んだ道が、番人戦の切り札になる。</p><button class="gold" data-action="'+(saved?'resume':'new')+'">'+(saved?'続きから · B'+String(saved.depth).padStart(2,"0"):'迷宮に入る')+'</button>'+(saved?'<button class="sub" data-action="board">新しい探索先を見る</button>':'')+(b.depth?'<p>最高到達 B'+b.depth+' · 最多 '+b.gold+' G</p>':'')+'<button class="sub" data-action="shop">灯市の店</button>'+updateControl+'<p class="title-help">行きたいマスをタップ。隣の敵をタップで攻撃。</p>');
}
function showBoard(){
 mode="board";const l=ledger(),saved=load();
 show('<div class="kicker">CHOOSE AN EXPEDITION</div><h2>探索先</h2><p>お宝を拾うだけでは終わらない。入口まで引き返して、店へ持ち帰ろう。</p>'+
 expeditionOrder.map((id,i)=>{
  const d=expeditions[id],open=available(id,l),done=l.seals.includes(id);
  return '<button class="exp-card '+id+'" data-expedition="'+id+'" '+(open?'':'disabled')+'><span><small>'+d.tone+' · B'+String(d.floor).padStart(2,"0")+(done?' · 踏破済':'')+'</small><b>'+d.name+'</b></span><i>'+(open?d.lead:expeditions[expeditionOrder[i-1]].relic+'を持ち帰ると解放')+'</i></button>';
 }).join("")+'<button class="sub" data-expedition="endless">自由探索（従来のモード）</button>'+
 (saved?'<p>新しく出発すると、いまの探索は終了する。店の資金・開放済みの探索先は残る。</p>':'')+
 '<button class="sub" data-action="title">タイトルへ</button>');
}
function choose(id){
 if(mode!=="board"||(id!=="endless"&&!available(id)))return;
 if(load()){
  mode="replace";
  show('<h2>新しく出発する？</h2><p>いまの探索の進行と持ち物は失う。店の資金と踏破の記録は残る。</p><button class="gold" data-launch="'+id+'">出発する</button><button class="sub" data-action="board">戻る</button>');
 }else start(seed(),id==="endless"?null:id);
}
function showDeath(){
 show('<div class="kicker">THE LANTERN HAS FADED</div><h2>灯が消えた</h2><p class="stats">地下 '+g.depth+' 階 · '+g.gold+' G</p><p>'+g.turn+' 手の冒険。持ち物と進行は失うが、最高記録は残る。</p><button class="gold" data-action="board">もう一度、迷宮に入る</button><button class="sub" data-action="title">タイトルへ</button>');
}
function showBellFind(){
 shadeAim=false;stopRoute();mode="discover";
 show('<div class="discover"><div class="discover-sigil" style="--relic:#d7b4ff">鈴</div><div class="kicker">石像が目を開けた</div><h2>眠り鈴</h2><p>近くの敵を3手止める。ここで鳴らして石像の脇を抜けるか、奥の番人まで取っておくか。</p><button class="gold" data-action="back">鈴を持って進む</button></div>');
}
function showTrade(){
 shadeAim=false;stopRoute();mode="trade";
 show('<div class="discover"><div class="discover-sigil" style="--relic:#f7ab92">影</div><div class="kicker">持っていくなら代価を</div><h2>影の取引所</h2><p>影札を使うと、見えている敵と場所を入れ替えられる。道を塞がれたときの切り札。</p><button class="gold" data-vault-trade="pay" '+(g.bag.bread?'':'disabled')+'>パン1個を供える · 影札1回分</button><button class="sub" data-vault-trade="risk">札を奪う · 影札2回分</button><p class="discover-note">奪うと蔵の出口に番人が立つ。</p><button class="sub" data-action="back">触らず戻る</button></div>');
}
function tradeRelic(how){
 const h=g.secret;
 if(mode!=="trade"||!h?.open||h.kind!=="trade"||h.taken||!eq(h.cache,player())||!["pay","risk"].includes(how))return false;
 if(how==="pay"&&!g.bag.bread)return false;
 h.taken=true;g.shadeCharges=Math.min(3,(g.shadeCharges||0)+(how==="pay"?1:2));
 mode="play";closeDialog();
 if(how==="pay"){g.bag.bread--;addLog("供えたパンが消えた。影札を手に入れた。");}
 else{
  const p=[{x:h.x,y:h.y},h.sentry,...h.room].find(p=>!eq(p,player())&&!enemyAt(p.x,p.y));
  if(p)g.enemies.push({...species[3],...p,name:"札の番人",hp:12+Math.floor(g.depth/2),power:3+Math.floor(g.depth/6),stun:2});
  addLog("影札を奪った。出口に番人が立ちはだかった。");
  caption("出口が塞がれた","影札","秘具を押し、番人をタップすれば向こう側へ抜けられる。");
 }
 advance();return true;
}
function openRelics(){
 if(mode!=="play")return;
 if(shadeAim){shadeAim=false;render();return;}
 stopRoute();aiming=false;mode="relicmenu";
 const rows=[];
 if(g.echoCharges)rows.push('<button class="item" data-relic="echo"><b>'+(g.echoMark?"返し灯へ戻る":"返し灯を置く")+'</b><span>残り '+g.echoCharges+'</span></button>');
 if(g.bellCharges)rows.push('<button class="item" data-relic="bell"><b>眠り鈴を鳴らす</b><span>残り '+g.bellCharges+'</span></button>');
 if(g.shadeCharges)rows.push('<button class="item" data-relic="shade"><b>影札で入れ替わる</b><span>残り '+g.shadeCharges+'</span></button>');
 show('<div class="kicker">隠し蔵の道具</div><h2>秘具</h2>'+rows.join("")+'<button class="sub" data-action="back">閉じる</button>');
}
function activateRelic(which){
 if(mode!=="relicmenu")return;
 mode="play";closeDialog();shadeAim=false;
 if(which==="echo"){lightRecall();render();}
 if(which==="bell")ringSleep();
 if(which==="shade"&&g.shadeCharges){
  if(g.enemies.some(shadowCan)){shadeAim=true;addLog("光っている敵をタップ。敵と場所を入れ替える。");}
  else addLog("見えている敵が4マス以内にいない。");
  render();
 }
}
function showEchoFind(){
 stopRoute();mode="discover";
 show('<div class="discover"><div class="discover-sigil" style="--relic:#89ffe1">灯</div><div class="kicker">隠し蔵の宝</div><h2>返し灯</h2><p>階段の近くで灯を置いてから奥へ。追手に囲まれたときや、宝を持った帰りに点火すれば、置いた場所へ戻れる。</p><p class="discover-note">目印は階ごと。置いたまま下りても、同じ階に帰れば残っている。点火するたびに1回分消費。</p><button class="gold" data-action="back">返し灯を持って進む</button></div>');
}
function showDiscovery(id){
 const d=gear[id];stopRoute();mode="discover";
 show('<div class="discover"><div class="discover-sigil" style="--relic:'+d.color+'">'+d.sigil+'</div><div class="kicker">封じ蔵の武器</div><h2>'+d.name+'</h2><p>'+d.detail+'</p><p class="discover-note">装備して隣のひびをタップ。普通のひびは抜け道、金色は隠し蔵。破れる壁は一枚だけ。</p><button class="gold" data-discovery="'+id+'">いま装備する</button><button class="sub" data-action="back">かばんにしまう</button></div>');
}
function showBag(){
 if(mode!=="play")return;
 stopRoute();aiming=false;mode="bag";const rows=Object.keys(itemNames).filter(k=>g.bag[k]).map(k=>'<button class="item" data-item="'+k+'" '+(cannotUse(k)?"disabled":"")+'><b>'+itemNames[k]+' ×'+g.bag[k]+'</b><span>'+itemInfo[k]+'</span></button>');
 const section=Object.entries(slots).map(([slot,label])=>{
  const equipped=g.kit[slot], choices=Object.entries(gear).filter(([id,i])=>i.slot===slot&&g.stock[id]);
  if(!choices.length)return '<div class="kit-empty">'+label+' <span>なし</span></div>';
  return '<h3>'+label+'</h3>'+choices.map(([id,i])=>{
   const display=i.name+(slot==="ammo"?" ×"+g.stock[id]:g.edge[id]?" +"+g.edge[id]:"");
   return '<button class="item gear-item" data-gear="'+id+'" aria-pressed="'+(equipped===id)+'"><b>'+display+'<small>'+(equipped===id?"装備中 · 外す":"装備する")+'</small></b><span>'+i.detail+'</span></button>';
  }).join("");
 }).join("");
 show('<div class="kicker">INVENTORY</div><h2>商人のかばん</h2>'+(g.wardReady?'<p class="shop-msg">身代わり札が次の攻撃を防ぐ</p>':'')+'<p>Lv. '+g.lv+' · 攻撃 '+(g.attack+equipmentPower())+' / 盾の軽減 '+(gear[g.kit.shield]?.guard||0)+'<br>装備の付け替え・道具の使用で一手進む。</p>'+section+(rows.length?'<h3>道具</h3>'+rows.join(""):"")+'<button class="sub" data-action="back">閉じる</button>');
}
$('menu').onclick=()=>{
 if(mode!=="play")return;
 stopRoute();mode="menu";
 show('<div class="kicker">PAUSED <strong class="version-badge pause-version">v'+BUILD+'</strong></div><h2>ひと休み</h2><p>進行は一手ごとに、このブラウザに保存されます。</p><button class="gold" data-action="back">冒険に戻る</button><button class="sub" data-action="title">タイトルへ</button>'+updateControl);
};
panel.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.expedition){choose(b.dataset.expedition);return}
 if(b.dataset.launch&&mode==="replace"){const id=b.dataset.launch;if(id==="endless"||available(id))start(seed(),id==="endless"?null:id);return}
 if(b.dataset.road&&mode==="road"){mode="play";closeDialog();descend(b.dataset.road);return;}
 if(b.dataset.vaultTrade){tradeRelic(b.dataset.vaultTrade);return;}
 if(b.dataset.relic){activateRelic(b.dataset.relic);return;}
 if(b.dataset.discovery&&mode==="discover"&&gear[b.dataset.discovery]?.rare&&g.stock[b.dataset.discovery]){g.kit.weapon=b.dataset.discovery;mode="play";closeDialog();render();save();return;}
 if(b.dataset.gear){wear(b.dataset.gear);return}
 if(b.dataset.item){consume(b.dataset.item);return}
 if(b.dataset.buy){buy(b.dataset.buy);return}
 switch(b.dataset.action){
 case "update":updateBuild(b);break;
 case "shop":showShop();break;
 case "bank":bank();break;
 case "board":case "new":showBoard();break;
 case "resume":restoreGame();if(g){mode="play";closeDialog();render()}else showTitle();break;
 case "confirm":show('<h2>新しい冒険</h2><p>いまの冒険と持ち物が消えます。最高記録は残ります。</p><button class="gold" data-action="new">新しい冒険を始める</button><button class="sub" data-action="title">戻る</button>');break;
 case "title":showTitle();break;
 case "back":mode="play";closeDialog();render();break;
 }
});
dialog.addEventListener("cancel",e=>{e.preventDefault();if(mode==="menu"||mode==="bag"||mode==="return"||mode==="discover"||mode==="trade"||mode==="relicmenu"||mode==="road"){mode="play";closeDialog();render()}});
view.addEventListener("click",tapTile);
$("return-home").onclick=returnToShop;
$("shoot").onclick=toggleAim;
$("echo-act").onclick=openRelics;
$("trail-tool").onclick=lightTrail;
$("pad-toggle").onclick=()=>{
 const open=document.querySelector(".controls").classList.toggle("pad-open");
 $("pad-toggle").setAttribute("aria-expanded",String(open));
};
document.querySelectorAll("[data-move]").forEach(b=>b.onclick=()=>{stopRoute();move(...b.dataset.move.split(",").map(Number));});
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopRoute();save();if(frame){cancelAnimationFrame(frame);frame=0}}else if(g){render();}});
$("wait").onclick=()=>{stopRoute();wait()};$("attack").onclick=()=>{stopRoute();attack()};$("bag").onclick=showBag;$("stairs").onclick=()=>{stopRoute();if(g.bearing)returnToShop();else descend()};
document.addEventListener("keydown",e=>{
 if(mode!=="play"||e.altKey||e.metaKey||e.ctrlKey)return;
 const key=e.key.toLowerCase(),moves={arrowup:dirs[0],w:dirs[0],arrowright:dirs[1],d:dirs[1],arrowdown:dirs[2],s:dirs[2],arrowleft:dirs[3],a:dirs[3]};
 if([ " ", "b","e",".",...Object.keys(moves)].includes(key))e.preventDefault();
 if(e.repeat&&performance.now()-lastHeld<115)return;
 lastHeld=performance.now();
 if([" ","b","e",".",...Object.keys(moves)].includes(key))stopRoute();
 if(moves[key])move(...moves[key]);else if(key===" ")attack();else if(key==="b")showBag();else if(key==="e"){if(eq(g.entry,player())&&g.bearing)returnToShop();else if(eq(g.stairs,player())&&!g.bearing)descend();else breach(g.x+g.face[0],g.y+g.face[1]);}else if(key===".")wait();
});
function init(){restoreGame();if(!g){carveFloor(1,{lv:1,xp:0,hp:24,maxHp:24,food:100,gold:0,attack:4,turn:0,bag:{bread:1,tonic:1,salt:0,steel:0},face:[0,1],kit:{},stock:{},edge:{}},seed())}render();showTitle()}
init();
