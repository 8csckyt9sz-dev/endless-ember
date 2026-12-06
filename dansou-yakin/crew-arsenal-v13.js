(() => {
 "use strict";
 const common=[
  ["impact","打撃杭","近くに杭を落とし、落下点の周囲を巻き込む。","crush",89,32,12,2.0,"#f3ab69"],
  ["steel","周回刃","自分の周りを巡る刃で、接近した敵を切る。","orbit",78,14,10,1.92,"#d4e7f2"],
  ["lamp","残火灯","敵の足元に作業灯を投げ、時間差で火花が2回広がる。","pulse",143,35,9,2.8,"#ff986a"],
  ["wire","巻取ワイヤ","敵の列にワイヤを通して、離れた敵もまとめて狙う。","line",175,9,12,2.25,"#99dfd4"],
  ["flares","三叉投光器","3方向へ投光片を飛ばし、正面の群れを扇状に狙う。","fan",170,8,9,2.8,"#f9d492"]
 ];
 const loot=[
  ["折返し鋼片","return",178,12,9,2.70,"#bbd8ed",1,"飛び出した刃が、折り返してもう一度当たる。"],
  ["鉤回し盤","return",145,10,8,2.42,"#e5b496",3,"3本の鉤が湾曲して飛び、手元へ回帰。"],
  ["逆行車輪","return",225,16,13,3.35,"#ffc884",1,"重い車輪が長い直線を往復する。"],
  ["双引き磁片","return",155,10,9,2.65,"#9de4c2",2,"逆向きに2本出て、左右の敵を巻いて戻る。"],
  ["千鳥蝶番","return",191,11,11,3.15,"#e7bfee",4,"時間差で4本を飛ばし、交差して戻る。"],
  ["跳ね釘","bounce",160,8,11,2.43,"#e6c9a2",3,"近くの敵をたどり、鋼釘が3回まで跳ねる。"],
  ["磁極シリンダー","bounce",180,14,13,2.78,"#aaedf4",2,"離れた敵を目がけて大きな弾が2回反射。"],
  ["陶片オルゴール","bounce",156,7,8,2.44,"#d8baff",5,"小さな陶片が群れの中を最大5体まで跳ね続ける。"],
  ["押出しピストン","bounce",144,14,14,2.77,"#fab97b",3,"重いピストン弾が反射しながら敵を押す。"],
  ["積算火花計","bounce",193,10,8,2.73,"#b6fb7d",4,"4回まで跳ね、反射するほど威力が増す。"],
  ["残光レール","trail",184,13,8,2.53,"#ffbc72",1,"自分の後ろに光跡を敷き、追ってくる敵に残留ダメージ。"],
  ["融雪薬筒","trail",144,17,8,2.9,"#bde5fb",2,"左右に残る床で足を止める。"],
  ["警告塗料ノズル","trail",206,13,10,3.40,"#f9e987",3,"3本の警告帯がしばらく床に残る。"],
  ["銅砂まき","trail",138,19,8,2.54,"#d39f7d",1,"背後に広めで短い銅砂の帯。"],
  ["界面絶縁線","trail",184,11,9,3.16,"#a5e3bb",2,"離れた2本の帯で敵の進みを乱す。"],
  ["昇圧触媒","mine",210,35,20,3.2,"#c6f875",1,"離れた場所に置き、敵が踏むと爆ぜる。"],
  ["虹灯信号瓶","mine",168,31,14,3.1,"#fd9bd0",3,"3か所に置いた灯が別々に作動。"],
  ["焼結ブロック","mine",180,50,25,3.35,"#fd946f",1,"大きな一発。敵が来ないときは時間で破裂。"],
  ["凍結カプセル","mine",172,38,12,3.16,"#a4d9ff",2,"2つの凍結床が敵を長く止める。"],
  ["散光プリズム","mine",212,30,14,3.46,"#f8eeba",4,"4つの小さなプリズムを散らして待ち伏せ。"],
  ["雨受け蓄電器","guard",106,56,15,2.49,"#96e8c8",1,"近寄った敵に反応する蓄電器。接近を待って放電。"],
  ["救難逆灯","guard",103,46,18,2.74,"#e7eefb",2,"敵が寄ると対になった2つの灯が反撃。"],
  ["回転整流盤","guard",126,60,12,2.94,"#fbc98c",3,"周囲3方向で敵を待ち、近いものだけ起動。"],
  ["群青消波器","guard",97,61,13,2.85,"#83cde7",1,"足元の敵に反応し、押し返す大きな波を出す。"],
  ["退避信号群","guard",140,46,12,3.74,"#f2b1b9",4,"4つの別々の浮標が接近した敵に反応。"]
 ];
 const make=(id,d)=>({id,name:d[0],pattern:d[1],reach:d[2],radius:d[3],damage:d[4],cool:d[5],color:d[6],count:d[7],desc:d[8]});
 const field=Object.fromEntries(loot.map((d,i)=>["m"+(i+1),make("m"+(i+1),d)]));
 const kit=Object.fromEntries(common.map(([id,name,desc,pattern,reach,radius,damage,cool,color])=>[id,{id,name,desc,pattern,reach,radius,damage,cool,color,count:id==="flares"?3:id==="steel"?3:id==="lamp"?2:1}]));
 // Different job, core tool, three range-specific patterns, and a visual/material identity.
 const roster=[
  ["mikage","ミカゲ","送電係","接地クランプ","#abed78","arc","chain","grid"],
  ["akane","アカネ","切断係","切断輪","#fda66e","saw","cone","cross"],
  ["rindo","リンドウ","桁組み","桁止め槌","#e8b176","crush","wall","quake"],
  ["kurobe","クロベ","解体班","破砕圧盤","#cfad80","push","crush","quake"],
  ["sumire","スミレ","焼付係","遮熱火口","#ef9679","cone","pulse","mark"],
  ["ibuki","イブキ","換気班","送風筒","#a1e1d2","push","fan","line"],
  ["kotetsu","コテツ","軌道手","車輪レンチ","#abb3cf","orbit","cross","saw"],
  ["yura","ユラ","照明班","偏光照明","#eedc8e","cone","mark","cross"],
  ["kagari","カガリ","路面工","点火鏝","#e88753","crush","pulse","wall"],
  ["nagi","ナギ","水門係","開門スパナ","#83dbe3","push","wall","line"],
  ["miharu","ミハル","測量手","測光尺","#a5cce4","line","mark","cross"],
  ["towa","トワ","索道手","巻上滑車","#c5e598","snare","line","wall"],
  ["ryoka","リョウカ","冷却班","冷却弁","#abdef6","cone","snare","pulse"],
  ["sabi","サビ","板金工","段付き鋏","#dc8b5c","saw","fan","line"],
  ["suzune","スズネ","検音係","打診鐘","#e8b1d1","crush","chain","mark"],
  ["kei","ケイ","電探班","探針ロッド","#e8e88b","arc","mark","grid"],
  ["hinata","ヒナタ","配管工","曲管チューブ","#ffb594","cone","cross","pulse"],
  ["fubuki","フブキ","除雪班","除雪ブレード","#c1e3f5","push","cone","wall"],
  ["hisui","ヒスイ","石工","石切り鑿","#99dfbe","crush","line","saw"],
  ["makoto","マコト","荷役手","吊り輪","#dac995","snare","orbit","fan"],
  ["sazanami","サザナミ","潜水班","潮圧ポンプ","#80b8d7","push","pulse","chain"],
  ["matoi","マトイ","防火班","耐火纏","#e5b6ac","orbit","wall","mark"],
  ["kuzumi","クズミ","地質係","採芯機","#ad937e","saw","quake","line"],
  ["azuma","アズマ","保線工","締結棒","#bcbbb9","line","crush","cross"],
  ["karin","カリン","救助班","救助鋏","#eabd9a","saw","snare","fan"],
  ["rokka","ロッカ","警報係","響板","#dac2ef","push","chain","grid"],
  ["soma","ソウマ","集塵工","逆流ノズル","#bdd6aa","snare","cone","pulse"],
  ["kiri","キリ","溶接手","溶接トーチ","#eb9d87","arc","fan","quake"],
  ["sora","ソラ","高所班","旋回フック","#b6d1ec","orbit","snare","line"],
  ["yomogi","ヨモギ","削孔班","星形ビット","#afdb7f","saw","cross","grid"]
 ];
 const patternText={arc:"火花を一点に落とす",saw:"回転刃を走らせる",cone:"前方を扇状に払う",crush:"打点の周囲を打つ",push:"近くの敵を弾く",orbit:"自分の周りを刃が巡る",line:"直線上の敵を貫く",snare:"周りの敵を引き寄せる",chain:"敵から敵へ攻撃が連鎖",grid:"周囲に放射状の攻撃",cross:"複数の方向に同時に攻撃",wall:"進行方向を横切る一列を攻撃",quake:"手前から奥へ連続して衝撃",pulse:"敵の足元を時間差で攻撃",mark:"離れた敵を個別に攻撃",fan:"刃を扇状に広げる"};
 const hidden=Object.fromEntries(roster.map(([id,name,role,weapon,tint,...patterns],i)=>[id,{
   name,role,weapon,tint,patterns,i, hp:96+((i*7)%26),speed:148+(i*11)%31,cooldown:.71+(i*3%9)*.035,skill:7.3+(i*2%9)*.22
 }]));
 const basic={
  gantetsu:[["打設槌","杭一帯を打ち、固有技の震線につなげる。"],["連杭・段打ち","中距離を手前から順に3段打つ。"],["遠駆け杭","遠くまで届く杭で敵の縦列を貫く。"],"quake","line"],
  shigure:[["鋼傘払い","傘で前方を払い、固有技の弾返しにつなげる。"],["雨燕返し","回り込む刃を3方向に放つ。"],["雨筋飛刃","離れた敵を2体まで狙って刃を飛ばす。"],"fan","mark"],
  io:[["赤糸結び","近くを糸で縛り、固有技の支点を作る。"],["横縫い","通り道を横切る糸を張って敵を止める。"],["遠縫い","遠くの敵を起点に、近い敵に糸をつなぐ。"],"wall","chain"]
 };
 const signed=(h,n,rank)=>{
  const r=[86,153,232][n],profile=hidden[h],
   pat=profile?.patterns[n]??(n===1?basic[h]?.[3]:basic[h]?.[4]),
   i=profile?.i??Object.keys(basic).indexOf(h);
  const data=profile?{name:profile.weapon+["・踏込","・中継","・遠送"][n],desc:patternText[pat]+"。"}:{name:basic[h][n][0],desc:basic[h][n][1]};
  const count=pat==="chain"?2+Math.min(3,rank-1):pat==="quake"?3+Math.min(2,rank-1):pat==="fan"?3+Math.min(2,rank-1):pat==="orbit"?3+Math.min(2,rank-1):pat==="cross"?2+Math.min(3,rank-1):pat==="mark"?2+Math.min(2,rank-1):pat==="pulse"?2+Math.min(2,rank-1):1;
  const radius=pat==="cone"?.84+(i%4)*.23:pat==="chain"?71+i%6*6:["line","fan","cross","wall","saw"].includes(pat)?8+(i%4)*2:28+(i%5)*3;
  return {...data,pattern:pat,reach:r+Math.min(32,(rank-1)*5),radius,damage:10+(i%5)*1.2+rank*2.3,cool:[.84,1.68,2.43][n]+(i%4)*.11,color:profile?.tint??["#ffc779","#9be6ff","#ff627d"][i],count};
 };
 window.CrewArsenal={kit,field,hidden,signed,patternText};
})();
