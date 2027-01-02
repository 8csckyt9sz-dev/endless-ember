/* Real 3D, not billboard art. CC0 Poly Haven furniture converted to compact tri-meshes;
   procedural appliances are volumetric, articulated residents are hierarchical meshes.
   Colors baked from the source materials. Geometry is shared/instanced per prop. */
const furnitureMeshes=new Map();
const modelMaterialOptions={vertexColors:true,roughness:.83,metalness:.025};
async function prepareModels(){await Promise.all(Object.entries(window.FURNITURE_MESH||{}).map(async([name,v])=>{const bytes=Uint8Array.from(atob(v.data),c=>c.charCodeAt(0)),dv=new DataView(bytes.buffer),positions=new Float32Array(v.faces*9),colors=new Float32Array(v.faces*9),uvs=new Float32Array(v.faces*6),cpuColors=[];for(let i=0;i<v.faces;i++){let b=i*(v.stride||21);for(let j=0;j<9;j++)positions[i*9+j]=dv.getInt16(b+j*2,true)/14000;let rgb=[bytes[b+18],bytes[b+19],bytes[b+20]];cpuColors.push(rgb);let color=new THREE.Color().setRGB(...rgb.map(n=>n/255),THREE.SRGBColorSpace);for(let j=0;j<3;j++){colors.set([color.r,color.g,color.b],i*9+j*3);if(v.stride===33){uvs[i*6+j*2]=dv.getUint16(b+21+j*4,true)/65535;uvs[i*6+j*2+1]=dv.getUint16(b+23+j*4,true)/65535}}}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));g.computeVertexNormals();g.computeBoundingBox();g.userData.cpuColors=cpuColors;let mat=new THREE.MeshStandardMaterial(modelMaterialOptions);if(v.texture&&!renderer.isSoftware){let img=new Image();img.src=v.texture;try{await img.decode();let tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tex.needsUpdate=true;mat=new THREE.MeshStandardMaterial({map:tex,roughness:.82,metalness:.035})}catch(e){console.warn('3D material fallback',name)}}furnitureMeshes.set(name,{geo:g,mat,source:v.source,box:g.boundingBox.clone()});})); await Promise.all([prepareResidents(),preparePBRFurniture()]) }
let assetMat=null;

const pbrFurniture=new Map(),pbrDetail=new Map(),pbrPending=new Map(),pbrRetry=new Map();let pbrRebuildTimer=null;const PBR_NAMES=['sofa','sofa2','chair','desk','table','cabinet','lamp','plant','bedframe','shelf'];
async function preparePBRFurniture(){
 if(renderer.isSoftware)return;
 let loader=new window.MansionGLTFLoader();
 await Promise.all(PBR_NAMES.map(async name=>{
  let path='./furniture-mobile/'+name+'.glb',response=await fetch(path);if(!response.ok)throw Error('Missing '+path);
  // Actual binary glTF scene including original indexed geometry and PBR material maps.
  let binary=await response.arrayBuffer();let g=await new Promise((resolve,reject)=>loader.parse(binary,'',resolve,reject));
  g.scene.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(g.scene),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),parts=[];
  if(!size.toArray().every(v=>Number.isFinite(v)&&v>.0001))throw Error('Invalid asset '+name);
  g.scene.traverse(o=>{if(!o.isMesh)return;let geometry=o.geometry.clone();geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(-center.x,-b.min.y,-center.z).multiply(o.matrixWorld));
   let mat0=o.material;if(Array.isArray(mat0))throw Error('Unexpected multimaterial '+name);
   // Keep original roughness/normal textures. Real material colors are not flattened.
   if(mat0.map)mat0.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   let key='pbr:'+name+':'+parts.length;geo[key]=geometry;parts.push({key,geometry,material:mat0,name:o.name});
  });if(!parts.length)throw Error('Empty asset '+name);
  pbrFurniture.set(name,{parts,size});
 }));
}
function wantMeshDetail(){return !exterior&&(!!focusRoom||zoom>=3.20)}
function requestPbrDetail(name){
 if(pbrDetail.has(name))return Promise.resolve(pbrDetail.get(name));
 if(pbrPending.has(name))return pbrPending.get(name);
 if((pbrRetry.get(name)||0)>Date.now())return Promise.resolve(null);
 const run=(async()=>{try{
  let response=await fetch('./furniture-detail/'+name+'.glb');if(!response.ok)throw Error('HTTP '+response.status);
  let loader=new window.MansionGLTFLoader(),bin=await response.arrayBuffer(),g=await new Promise((resolve,reject)=>loader.parse(bin,'',resolve,reject));
  g.scene.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(g.scene),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),parts=[],base=pbrFurniture.get(name);
  if(!size.toArray().every(v=>Number.isFinite(v)&&v>.0001))throw Error('invalid detail bounds');
  g.scene.traverse(o=>{if(!o.isMesh)return;let prior=base.parts[parts.length];if(!prior||prior.name!==o.name)throw Error('detail material/part mismatch');
   let geometry=o.geometry.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(-center.x,-b.min.y,-center.z).multiply(o.matrixWorld)),key='pbr-detail:'+name+':'+parts.length;
   geo[key]=geometry;parts.push({key,geometry,material:prior.material,name:o.name});
  });if(parts.length!==base.parts.length)throw Error('detail part count');
  let value={parts,size};pbrDetail.set(name,value);pbrRetry.delete(name);
  if(state&&wantMeshDetail()&&!pbrRebuildTimer)pbrRebuildTimer=setTimeout(()=>{pbrRebuildTimer=null;if(state&&wantMeshDetail())buildStructure(true)},180);
  return value;
 }catch(e){pbrRetry.set(name,Date.now()+30000);console.warn('furniture detail retry',name,e.message);return null}finally{pbrPending.delete(name)}})();
 pbrPending.set(name,run);return run;
}
function pbrInstance(name,x,y,z,ry,group=structure){
 let a=pbrFurniture.get(name);if(a&&wantMeshDetail()){if(pbrDetail.has(name))a=pbrDetail.get(name);else requestPbrDetail(name)}let size=meshSizes[name]||(name==='cabinet'?[.87,.34,.42]:null);if(!a||!size)return false;
 let scale=new THREE.Vector3(size[0]/a.size.x,size[1]/a.size.y,size[2]/a.size.z);
 for(let part of a.parts){
  if(group===structure){let key=part.key+':'+part.material.uuid;if(!batch.has(key))batch.set(key,{shape:part.key,m:part.material,items:[]});obj.position.set(x,y,z);obj.rotation.set(0,ry,0);obj.scale.copy(scale);obj.updateMatrix();batch.get(key).items.push(Object.assign(obj.matrix.clone(),{fixtureBatch}))}
  else{let m=new THREE.Mesh(part.geometry,part.material);m.position.set(x,y,z);m.rotation.y=ry;m.scale.copy(scale);group.add(m)}
 }return true;
}

const meshSizes={sofa:[.90,.71,.64],sofa2:[.90,.69,.64],bedframe:[.78,.75,.96],table:[.64,.56,.64],chair:[.43,.69,.38],desk:[.89,.62,.52],shelf:[.92,1.45,.55],lamp:[.25,.70,.40],plant:[.46,.94,.46],wardrobe:[.72,1.35,.48],sofaClean:[.96,.64,.62],sofaClean2:[.96,.67,.62],tableClean:[.64,.54,.58],kitchenSink:[.41,.68,.61],tvScreen:[.71,.41,.19],wardrobe2:[.71,1.37,.42],bed:[.72,.57,.96],bath:[.49,.47,.88],toilet:[.43,.62,.57],fridge:[.65,1.43,.53],sink:[.55,.74,.47],washer:[.62,.68,.63],kitchen:[.96,.71,.77],tv:[.90,.50,.44],counter:[.90,.75,.64]};
function modelInstance(name,x,y,z,ry,group=structure){
if(pbrInstance(name,x,y,z,ry,group))return true;
if(name==='chair'&&group===structure&&!furnitureMeshes.has('chair')){let C=Math.cos(ry),S=Math.sin(ry),B=(shape,a,b,d,w,h,l,m)=>addShape(shape,m,x+C*a+S*d,y+b,z-S*a+C*d,w,h,l,ry);
let oak=mat('#a18b73','woodpanel'),fabric=mat('#c2b4a0','fabric'),back=mat('#665e52','woodpanel');
for(let a of [-.15,.15])for(let z of [-.13,.13])B('box',a,.151,z,.034,.302,.034,oak);
B('rounded',0,.3175,0,.40,.085,.36,fabric);
for(let a of [-.15,.15])B('rounded',a,.47,-.145,.035,.38,.045,oak);
B('rounded',0,.55,-.145,.37,.23,.063,back);
B('rounded',0,.55,-.103,.324,.187,.045,fabric);
return true}
let a=furnitureMeshes.get(name),size=meshSizes[name];if(!a||!size)return false;let material=a.mat;let b=a.box.getSize(new THREE.Vector3()),s=new THREE.Vector3(size[0]/b.x,size[1]/b.y,size[2]/b.z);
if(group===structure){let key='asset:'+name;if(!batch.has(key))batch.set(key,{shape:key,m:material,items:[]});geo[key]=a.geo;obj.position.set(x,y,z);obj.rotation.set(0,ry,0);obj.scale.copy(s);obj.updateMatrix();batch.get(key).items.push(obj.matrix.clone())}
else{let m=new THREE.Mesh(a.geo,material);m.scale.copy(s);m.position.set(x,y,z);m.rotation.y=ry;group.add(m)}return true}
function styleWardrobeColor(sty){return ['#d8bf95','#9d7956','#b79d7e','#dfc5aa'][Math.max(0,styles.indexOf(sty))]}
function furnitureDraw(c,x,z,y,sty,group=structure){let name=c.f;if(name==='sofa')name=(sty===styles[1]||sty===styles[3])?'sofa2':'sofa';if(name==='table')name='table';if(name==='bed')name='bedframe';if(name==='wardrobe')name='wardrobe2';if(name==='tv')name='counter'; // wide sideboards are not wardrobes
if(name==='shelf'&&c.r==='store')return false; // stocked store shelf, not a bookcase
let ry=(c.rot||0)*Math.PI/2;
if(group===structure&&typeof residenceOverviewFurniture==='function'&&residenceOverviewFurniture(c,x,z,y,sty))return true;
if(group===structure&&drawRealCeramic(c,x,z,y,sty))return true;
if(group===structure&&typeof residenceFurniture==='function'&&residenceFurniture(c,x,z,y,sty))return true;
if(c.f==='lamp'){
 // A properly grounded domestic standing lamp, with a spun fabric shade,
 // closed diffuser, socket collar, stem, weighted foot and switch.
 const style=Math.max(0,styles.indexOf(sty)),shade=mat(['#eee6ce','#dedccf','#d7c9b0','#f1e9de'][style],'fabric'),stem=mat(['#404644','#8e7960','#444c52','#84867c'][style],'',.36),base=mat(style===1?'#997754':'#4c5050','',.41);
 const C=Math.cos(ry),S=Math.sin(ry),P=(shape,m,a,h,b,w,ht,d)=>{let xx=x+C*a+S*b,zz=z-S*a+C*b;if(group===structure)addShape(shape,m,xx,y+h,zz,w,ht,d,ry);else{let o=mesh(shape,m,xx,y+h,zz,w,ht,d);o.rotation.y=ry;group.add(o)}};
 P('cyl',base,0,.019,0,.28,.038,.28);
 P('cyl',stem,0,.047,0,.069,.026,.069);
 P('cyl',stem,0,.326,0,.026,.55,.026);
 P('cyl',stem,0,.576,0,.052,.059,.052);
 P('lampShade',shade,0,.651,0,.29,.19,.29);
 P('cyl',mat('#f6eed8'),0,.557,0,.253,.009,.253);
 P('cyl',stem,0,.744,0,.043,.018,.043);
 P('ball',mat('#77756a'),.018,.479,0,.017,.022,.017);
 return true;
}
if(group===structure&&c.f==='plant'&&!furnitureMeshes.has('plant')){
 let pot=mat(sty===styles[2]?'#d1c7b4':'#a66d4e','concrete'),soil=mat('#625447'),stem=mat('#526e3e'),greens=['#235a42','#397a50','#62a060','#87a76b'].map(v=>{let m=mat(v);m.side=THREE.DoubleSide;return m});
 addShape('cyl',pot,x,y+.14,z,.31,.28,.31);addShape('cyl',soil,x,y+.286,z,.28,.018,.28);addShape('cyl',stem,x,y+.49,z,.024,.42,.024);
 for(let j=0;j<13;j++){let phi=j*2.399,rr=.078+(j%4)*.015,yy=y+.41+j*.028,xx=x+Math.sin(phi)*rr,zz=z+Math.cos(phi)*rr;
 addShape('leaf',greens[j%4],xx,yy,zz,.10+(j%3)*.015,.12,.18+(j%4)*.018,phi,-.38+(j%3)*.14,0)}
 addShape('leaf',greens[2],x,y+.81,z,.14,.13,.25,ry,-.55,0);return true;
}
if(c.f==='bed'&&group!==structure){let L=bedLength(c),half=L*.5,cos=Math.cos(ry),sin=Math.sin(ry),B=(a,h,d,w,ht,l,m)=>{let o=mesh('rounded',m,x+cos*a+sin*d,y+h,z-sin*a+cos*d,w,ht,l);o.rotation.y=ry;group.add(o)};B(0,.14,0,.76,.13,L-.02,mat(sty.wood,'woodpanel'));B(0,.37,-half+.055,.78,.48,.095,mat(sty.sofa,'fabric'));B(0,.27,.025,.73,.17,L-.11,mat('#e8e2d6','fabric'));B(0,.385,-half+.19,.52,.075,.23,mat('#f2ece2'));return true}
if(c.f==='kitchen'&&c.grade!=='premium'&&furnitureMeshes.has('kitchenSink')){let ax=Math.cos(ry)*.205,az=-Math.sin(ry)*.205;let old=meshSizes.kitchen;meshSizes.kitchen=[.41,.69,.61];modelInstance('kitchen',x-ax,y,z-az,ry,group);meshSizes.kitchen=old;modelInstance('kitchenSink',x+ax,y,z+az,ry,group);return true}
if(['bed','fridge','toilet','washer','bath'].includes(c.f)&&group===structure||group===structure&&!furnitureMeshes.has(name)){
let C=Math.cos(ry),S=Math.sin(ry);
const B=(a,b,d,w,h,l,m)=>addShape('rounded',m,x+C*a+S*d,y+b,z-S*a+C*d,w,h,l,ry);
const K=(a,b,d,w,h,l,m)=>addShape('box',m,x+C*a+S*d,y+b,z-S*a+C*d,w,h,l,ry);
let premium=c.grade==='premium',upholstery=mat(premium?'#526e76':sty.sofa,'fabric'),linen=mat(premium?'#f6f0dc':'#e8e2d6','fabric'),timber=mat(premium?'#684d33':sty.wood,'woodpanel'),charcoal=mat('#45494a'),cab=mat(premium?'#ae9475':'#e3d6bf','woodpanel'),white=mat('#f2ece2'),screen=mat('#1e292d','',.30),silver=mat('#c9cecb','',.28);
function legs(w,l,h){for(let a of [-w/2,w/2])for(let d of [-l/2,l/2])K(a,h/2,d,.045,h,.045,charcoal)}
if(c.f==='bed'){let L=bedLength(c),half=L*.5;if(pbrFurniture.has('bedframe')){let prev=meshSizes.bedframe;meshSizes.bedframe=[.78,.50,L];pbrInstance('bedframe',x,y,z,ry,group);meshSizes.bedframe=prev}else{legs(.65,L-.15,.12);B(0,.14,0,.76,.13,L-.02,timber);B(0,.205,0,.765,.035,L-.035,mat('#b59b79','woodpanel'));B(0,.37,-half+.055,.78,.48,.095,upholstery);}B(0,.27,.025,.73,.17,L-.11,linen);B(0,.385,-half+.19,.52,.075,.23,white);B(0,.357,-half+.19,.60,.012,.29,linen);let z0=-half+.30,z1=half-.035;
let duvetMat=mat(sty.sofa,'fabric');duvetMat.side=THREE.DoubleSide;
addShape('realDuvet',duvetMat,x+S*(z0+z1)*.5,y+.368,z+C*(z0+z1)*.5,.70,.11,z1-z0,ry);
B(0,.385,z0+.045,.69,.038,.10,linen);B(0,.389,half-.08,.69,.028,.10,mat(sty.rug,'fabric'));
for(let off of [-.31,.31])B(off,.355,(z0+z1)*.5,.015,.035,z1-z0,mat(sty.sofa,'fabric'));if(premium)for(let x of [-.24,-.08,.08,.24])B(x,.44,-half+.107,.075,.075,.020,mat('#d1bd83'));return true}
if(c.f==='sofa'){
let style=Math.max(0,styles.indexOf(sty)),woodLeg=style===1||style===3,armH=style===2?.36:style===1?.22:.28,backH=style===2?.42:style===1?.29:.35;
if(woodLeg){for(let a of [-.37,.37])for(let d of [-.21,.21])B(a,.09,d,.075,.18,.075,timber);B(0,.17,0,.88,.10,.58,timber)}else legs(.78,.45,.13);
B(0,.21,0,.90,.17,.59,upholstery);B(0,.38+backH*.19,-.238,.90,backH,.13,upholstery);
for(let a of [-.38,.38]){B(a,.28+armH*.30,0,.135,armH,.60,woodLeg?timber:upholstery);if(woodLeg)B(a,.35+armH*.30,0,.145,.065,.60,upholstery)}
for(let a of [-.19,.19]){B(a,.315,.045,.355,.12,.44,upholstery);B(a,.43+backH*.16,-.16,.355,backH*.73,.13,upholstery);B(a,.292,.258,.335,.016,.012,mat(sty.sofa,'fabric'));}
B(-.27,.47,-.045,.20,.18,.105,mat(sty.rug,'fabric'));B(.26,.46,-.045,.18,.17,.115,linen);
if(style===2||premium)for(let x of [-.25,0,.25])B(x,.46,-.095,.021,.11,.025,mat('#c6b99f'));return true}
if(c.f==='table'){let st=Math.max(0,styles.indexOf(sty));if(st===1||st===3){addShape('cyl',timber,x,y+.28,z,.075,.52,.075);addShape('cyl',charcoal,x,y+.033,z,.40,.05,.40);addShape('cyl',premium?mat('#d7d0c0','concrete'):timber,x,y+.54,z,.62,.055,.62)}else{legs(.46,.46,.51);B(0,.54,0,.62,.055,.62,premium?mat('#d7d0c0','concrete'):timber)}B(-.22,.578,-.16,.11,.007,.11,mat('#6e887b'));let dx=S*.43,dz=C*.43;modelInstance('chair',x+dx,y,z+dz,ry+Math.PI,group);return true}
if(c.f==='desk'){legs(.73,.40,.57);B(0,.59,0,.87,.055,.50,timber);K(-.28,.32,-.02,.24,.49,.41,cab);for(let d of [.22,.40]){K(-.28,d,.205,.22,.12,.02,white);K(-.28,d,.23,.09,.014,.02,silver)}B(.13,.625,-.04,.31,.025,.24,charcoal);K(.13,.77,-.15,.35,.27,.04,screen);K(.13,.77,-.124,.31,.225,.012,mat('#7a9ca9','',.40));K(.13,.657,-.15,.065,.12,.05,charcoal);B(-.29,.65,-.16,.075,.10,.075,mat('#d8b46a'));K(-.29,.705,-.16,.069,.018,.067,mat('#776547'));modelInstance('chair',x+C*.13+S*.43,y,z-S*.13+C*.43,ry+Math.PI,group);return true}
if(c.f==='tv'){B(0,.18,0,.87,.28,.42,timber);for(let a of [-.39,.39])K(a,.045,0,.045,.09,.35,charcoal);K(-.23,.19,.22,.40,.20,.025,cab);K(.23,.19,.22,.40,.20,.025,cab);K(0,.36,-.04,.25,.022,.16,charcoal);K(0,.61,-.06,.78,.44,.055,charcoal);K(0,.61,-.028,.73,.39,.014,screen);K(0,.79,-.015,.69,.009,.006,mat('#5b747b'));K(0,.357,.12,.45,.035,.08,charcoal);for(let a of [-.24,.24])K(a,.19,.245,.12,.018,.018,silver);return true}
if(c.f==='fridge'){
 let shell=premium?silver:mat('#d4dad6','',.42),inner=mat('#e6e8dc');
 B(0,.68,-.266,.63,1.33,.055,shell);B(0,.035,0,.63,.07,.58,shell);B(0,1.33,0,.63,.065,.58,shell);
 for(let a of [-.295,.295])B(a,.685,0,.04,1.28,.58,shell);
 for(let h of [.22,.46,.75,1.02])K(0,h,0,.55,.025,.51,inner);
 for(let j=0;j<3;j++){let h=.50+j*.27;B(-.13,h,.06,.12,.11,.16,mat(['#d6b773','#a9b98e','#c9a5a0'][j]));B(.10,h+.055,-.05,.08,.22,.10,mat(['#ddd4bf','#88adab','#bc8b68'][j]));}
 studioFridgeDoor(c,x,z,y,ry,shell,charcoal);return true}
if(c.f==='washer'){B(0,.34,0,.62,.66,.60,premium?silver:white);K(0,.59,.305,.60,.105,.035,charcoal);K(-.18,.59,.33,.13,.05,.015,mat('#a9c7bd'));if(group===structure){addShape('ball',silver,x+S*.312,y+.30,z+C*.312,.45,.43,.07,ry);addShape('ball',mat('#405e67','',.25),x+S*.348,y+.30,z+C*.348,.33,.33,.035,ry)}return true}
if(c.f==='wardrobe'){
 let finish=mat(sty.wood,'woodpanel'),door=mat(styleWardrobeColor(sty),'woodpanel');
 K(0,.68,-.03,.68,1.33,.42,finish);K(0,1.36,-.03,.72,.055,.46,finish);K(0,.045,-.03,.67,.09,.43,charcoal);
 for(let a of [-.165,.165]){K(a,.70,.2,.31,1.24,.04,door);K(a,.23,.228,.27,.022,.012,finish);K(a,1.18,.228,.27,.022,.012,finish);}
 K(-.053,.78,.245,.021,.18,.029,silver);K(.053,.78,.245,.021,.18,.029,silver);return true}
if(c.f==='bath'){
// Japanese deep soaking tub, hollow porcelain basin with inner bottom and rounded rim.
B(0,.057,0,.49,.105,.88,white);
B(-.219,.23,0,.054,.35,.88,white);B(.219,.23,0,.054,.35,.88,white);
B(0,.23,-.411,.40,.35,.058,white);B(0,.23,.411,.40,.35,.058,white);
for(let x of [-.218,.218])B(x,.418,0,.060,.046,.88,white);
for(let z of [-.41,.41])B(0,.418,z,.46,.046,.06,white);
K(0,.13,.30,.075,.012,.075,silver);B(.13,.45,.36,.037,.10,.037,silver);B(.13,.50,.30,.037,.035,.13,silver);
return true}
if(c.f==='toilet'){B(0,.12,.045,.24,.24,.27,white);addShape('ball',white,x+S*.065,y+.24,z+C*.065,.40,.22,.43,ry);B(0,.42,-.19,.39,.29,.16,premium?mat('#ece5d0'):white);B(0,.56,-.19,.39,.035,.16,white);addShape('torus',premium?mat('#d8d2bf'):white,x+S*.07,y+.335,z+C*.07,.40,.42,.045,ry,Math.PI/2);addShape('ball',mat('#a6c5c5','',.3),x+S*.07,y+.318,z+C*.07,.29,.027,.29,ry);B(.13,.57,-.17,.065,.015,.045,silver);return true}
if(c.f==='kitchen'){K(0,.33,0,.84,.62,.60,cab);B(0,.66,0,.84,.055,.60,mat(premium?'#dce3de':'#e7e2d2','concrete'));for(let a of [-.28,0,.28]){K(a,.32,.298,.25,.56,.035,premium?cab:white);K(a,.51,.34,.11,.025,.024,silver)}
K(.20,.70,-.02,.43,.018,.47,screen);for(let a of [.1,.3])for(let d of [-.12,.11])addShape('cyl',silver,x+C*a+S*d,y+.717,z-S*a+C*d,.13,.020,.13);
K(-.25,.697,-.035,.29,.016,.36,silver);K(-.25,.707,-.035,.24,.011,.29,mat('#9caab0'));K(-.25,.77,-.16,.025,.14,.025,silver);K(-.25,.84,-.10,.025,.025,.13,silver);return true;}
}
let ok=modelInstance(c.f==='tv'&&pbrFurniture.has('cabinet')?'cabinet':name,x,y,z,ry,group);

if(ok&&group===structure&&c.f==='sofa'&&!pbrFurniture.has(name)){for(let a of [-.23,.23])addShape('rounded',mat(sty.rug,'fabric'),x+Math.cos(ry)*a+Math.sin(ry)*(-.16),y+.52,z-Math.sin(ry)*a+Math.cos(ry)*(-.16),.24,.22,.13,ry,-.18,0)}
if(ok&&group===structure&&c.f==='desk'){modelInstance('chair',x+Math.cos(ry)*.13+Math.sin(ry)*.43,y,z-Math.sin(ry)*.13+Math.cos(ry)*.43,ry+Math.PI,group);let a=.13,b=-.15;addShape('box',mat('#495c64'),x+Math.cos(ry)*a+Math.sin(ry)*b,y+.80,z-Math.sin(ry)*a+Math.cos(ry)*b,.34,.24,.055,ry);addShape('box',mat('#a4bccc'),x+Math.cos(ry)*a+Math.sin(ry)*(b+.035),y+.80,z-Math.sin(ry)*a+Math.cos(ry)*(b+.035),.30,.20,.016,ry)}
if(ok&&c.f==='table'&&group===structure){let dx=Math.sin(ry)*.43,dz=Math.cos(ry)*.43;modelInstance('chair',x+dx,y,z+dz,ry+Math.PI,group)}
if(ok&&c.f==='tv'&&group===structure){let xx=x,zz=z,rx=Math.cos(ry),rz=-Math.sin(ry);addShape('rounded',mat('#22272d','',.31),xx,y+.70,zz,.74,.43,.055,ry);addShape('rounded',mat('#344553','',.21),xx+Math.sin(ry)*.031,y+.70,zz+Math.cos(ry)*.031,.70,.39,.018,ry);addShape('box',mat('#42494a'),xx,y+.49,zz,.23,.025,.19,ry)}return ok}
function roundedGeometry(){let g=new THREE.BoxGeometry(1,1,1,6,6,6),a=g.attributes.position;let r=.12;for(let i=0;i<a.count;i++){let p=new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i)),q=new THREE.Vector3(THREE.MathUtils.clamp(p.x,-.5+r,.5-r),THREE.MathUtils.clamp(p.y,-.5+r,.5-r),THREE.MathUtils.clamp(p.z,-.5+r,.5-r));let d=p.clone().sub(q);if(d.lengthSq())p.copy(q.add(d.normalize().multiplyScalar(r)));a.setXYZ(i,p.x,p.y,p.z)}a.needsUpdate=true;g.computeVertexNormals();let n=g.attributes.normal;for(let i=0;i<a.count;i++){let v=new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i)),q=new THREE.Vector3(THREE.MathUtils.clamp(v.x,-.5+r,.5-r),THREE.MathUtils.clamp(v.y,-.5+r,.5-r),THREE.MathUtils.clamp(v.z,-.5+r,.5-r)),d=v.sub(q);if(d.lengthSq()>.0001){d.normalize();n.setXYZ(i,d.x,d.y,d.z)}}n.needsUpdate=true;g.type='RoundedBoxGeometry';return g}
function buildProceduralPerson(r){const group=new THREE.Group(),body=new THREE.Group();group.add(body);let shadow=new THREE.Mesh(new THREE.PlaneGeometry(.45,.45),shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;group.add(shadow);
const id=Math.abs(r.id||0),age=r.age||35,shirt=mat(r.color||'#8798a0','fabric'),pants=mat(['#36434d','#57504a','#68706f','#29414b'][id%4],'fabric'),skinCol=mat(['#d7aa88','#e5bd9c','#c29776','#e3b38a'][id%4]),hair=mat(age>=65?'#a5a7a0':['#282321','#43372c','#50403b','#6a5140'][id%4]),shoeMat=mat('#262c2f','',.62),whiteS=mat('#e8e6d9');const parts={};
function node(parent,name,x,y,z){let n=new THREE.Group();n.position.set(x,y,z);parent.add(n);parts[name]=n;return n}
function piece(parent,shape,m,x,y,z,w,h,d,rot=0){let o=mesh(shape,m,x,y,z,w,h,d);o.rotation.x=rot;parent.add(o);return o}
let pelvis=node(body,'pelvis',0,.53,0);piece(pelvis,'rounded',pants,0,.01,0,.255,.16,.18);let chest=node(body,'chest',0,.58,0);piece(chest,'rounded',shirt,0,.20,0,.32,.40,.19);piece(chest,'ball',shirt,0,.365,0,.33,.14,.19);piece(chest,'cyl',skinCol,0,.43,0,.085,.10,.085);let head=node(chest,'head',0,.50,0);piece(head,'ball',skinCol,0,.09,0,.185,.24,.18);piece(head,'ball',hair,0,.16,-.015,.202,.14,.20);piece(head,'ball',hair,0,.10,-.066,.199,.17,.10);for(let a of [-1,1]){piece(head,'ball',skinCol,a*.094,.09,0,.036,.056,.030);piece(head,'ball',mat('#3d3733'),a*.037,.112,.085,.016,.011,.010)}piece(head,'ball',skinCol,0,.080,.091,.030,.042,.035);piece(head,'ball',mat('#9d675c'),0,.038,.080,.047,.008,.010);
if(id%3===1){piece(head,'ball',hair,0,.005,-.065,.18,.25,.10);piece(head,'ball',hair,-.08,.063,-.025,.055,.21,.115)}if(age>=65||id%6===0){for(let a of [-1,1])piece(head,'rounded',mat('#505b58'),a*.038,.113,.092,.055,.035,.012);piece(head,'rounded',mat('#505b58'),0,.113,.095,.020,.006,.011)}
for(let a of [-1,1]){let upper=node(chest,'arm'+a,a*.181,.34,0),elbow=node(upper,'elbow'+a,0,-.155,0);piece(upper,'rounded',shirt,0,-.068,0,.092,.178,.092);piece(elbow,'rounded',skinCol,0,-.06,0,.070,.132,.071);piece(elbow,'ball',skinCol,0,-.145,0,.076,.089,.067);let thigh=node(body,'leg'+a,a*.068,.52,0),knee=node(thigh,'knee'+a,0,-.245,0);piece(thigh,'rounded',pants,0,-.117,0,.113,.255,.105);piece(knee,'rounded',pants,0,-.105,0,.093,.217,.094);piece(knee,'rounded',shoeMat,0,-.232,.035,.107,.083,.19)}
let bag=node(body,'bag',.23,.34,.045);piece(bag,'rounded',mat('#c3a371'),0,0,0,.15,.208,.15);piece(bag,'cyl',mat('#826d51'),-.059,.126,0,.012,.09,.012);bag.visible=false;let bowl=node(chest,'bowl',0,.08,.20);piece(bowl,'ball',whiteS,0,0,0,.17,.065,.15);piece(bowl,'ball',mat('#ac7548'),0,.027,0,.13,.025,.12);bowl.visible=false;let book=node(chest,'book',0,.11,.19);piece(book,'rounded',mat('#aa664e'),0,0,0,.17,.024,.12);book.visible=false;
body.scale.setScalar(age<13?.65:age<19?.86:1);peopleGroup.add(group);let q={group,body,parts,baseScale:body.scale.clone(),prev:new THREE.Vector3(),goal:new THREE.Vector3(),rKey:null,dir:0};makeBathHead(q,r);return q}

function sleepVertices(q){
 // Pose calibration measures only the current motion-driver geometry.
 // The displayed replacement body is a separately posed child of q.body;
 // using its *previous frame* shape to calibrate the driver made residents
 // hover well above a sofa or dining chair (up to .17 world units).
 q.group.updateMatrixWorld(true);
 const inv=q.group.matrixWorld.clone().invert(),out=[],v=new THREE.Vector3(),mx=new THREE.Matrix4(),root=q.rig||q.body;
 root.traverse(o=>{
  if(!o.isMesh||!o.visible||o.userData.bathGeometry)return;
  let parent=o.parent;while(parent&&parent!==root){if(!parent.visible)return;parent=parent.parent}
  const pos=o.geometry?.attributes?.position;if(!pos)return;
  mx.multiplyMatrices(inv,o.matrixWorld);if(o.isSkinnedMesh)o.skeleton.update();
  for(let i=0;i<pos.count;i++){if(o.getVertexPosition)o.getVertexPosition(i,v);else v.fromBufferAttribute(pos,i);v.applyMatrix4(mx);out.push(v.clone())}
 });
 return out;
}
function sleepBounds(v){let b=new THREE.Box3();for(let p of v)b.expandByPoint(p);return b}
function fitSleep(q,r){
 if(q.sleepReady){q.body.position.copy(q.sleepReady.position);q.body.rotation.set(-Math.PI/2,0,0);q.body.scale.copy(q.sleepReady.scale);return}
 q.body.position.set(0,0,0);q.body.rotation.set(0,0,0);
 if(q.rig){
   q.mixer.stopAllAction();q.clip='';q.clips.Idle?.reset().play();q.mixer.update(0);q.clips.Idle?.stop();q.body.updateMatrixWorld(true);
   // Knees are flexed naturally beneath the duvet. Arms rest against the torso.
   for(let side of ['l','r']){let sign=side==='l'?1:-1,long=bedLength(interactionCell(state,r))>1;
     let lower=q.bones['lowerleg'+side],foot=q.bones['foot'+side],k0=lower.getWorldPosition(new THREE.Vector3()),f0=foot.getWorldPosition(new THREE.Vector3()),len=k0.distanceTo(f0),axis=f0.clone().applyMatrix4(lower.matrixWorld.clone().invert()).normalize(),orientation=foot.getWorldQuaternion(new THREE.Quaternion());
     aimBone(q,'upperleg'+side,'lowerleg'+side,new THREE.Vector3(sign*.06,long?-.98:-.45,long?.20:.89));
     let dir=new THREE.Vector3(-sign*.05,long?-.99:-.5,long?-.10:-.865).normalize();directBone(q,lower,axis,dir);
     let ankle=lower.getWorldPosition(new THREE.Vector3()).addScaledVector(dir.clone().transformDirection(q.group.matrixWorld),len);
     foot.position.copy(foot.parent.worldToLocal(ankle));foot.quaternion.copy(foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(orientation));foot.updateWorldMatrix(true,true);
     aimBone(q,'upperarm'+side,'lowerarm'+side,new THREE.Vector3(sign*.08,-.98,.14));
     aimBone(q,'lowerarm'+side,'wrist'+side,new THREE.Vector3(-sign*.24,-.76,.60));
   }
 }else{
   for(let a of [-1,1]){q.parts['leg'+a].rotation.x=-1.35;q.parts['knee'+a].rotation.x=2.42;q.parts['arm'+a].rotation.x=-.10;q.parts['elbow'+a].rotation.x=-.60}
 }
 q.body.rotation.x=-Math.PI/2;
 let b=sleepBounds(sleepVertices(q)),d=b.getSize(new THREE.Vector3());
 // All models use the same accessible bed envelope. Fit the flexed pose, not a stretched standing animation.
 let L=bedLength(interactionCell(state,r)),half=L*.5;let factor=Math.min(1,(L-.20)/Math.max(.01,d.z),.62/Math.max(.01,d.x));
 q.body.scale.multiplyScalar(factor);
 b=sleepBounds(sleepVertices(q));q.body.position.set(-(b.min.x+b.max.x)/2,.335-b.min.y,-half+.075-b.min.z);
 let verts=sleepVertices(q),final=sleepBounds(verts);
 q.sleepReady={position:q.body.position.clone(),scale:q.body.scale.clone(),bounds:final};
 // Profile for a quilt that slopes from the person's silhouette onto the mattress.
 const start=-half+.31,end=half-.04,N=14;let profile=[];
 for(let j=0;j<=N;j++){let z=start+(end-start)*j/N,hi=.39;for(let v of verts)if(Math.abs(v.z-z)<.075&&v.z>=start-.035)hi=Math.max(hi,v.y+.045);profile.push(hi)}
 profile[N]=Math.max(.40,profile[N]);q.sleepReady.profile=profile;q.sleepReady.start=start;q.sleepReady.end=end;
}

function animateProceduralResident(q,r,now,walking,active){if(q.baseScale)q.body.scale.copy(q.baseScale);q.body.rotation.set(0,0,0);q.body.position.set(0,0,0);let p=q.parts,act=r.action,phase=now*.013+(r.id||0);p.bag.visible=!!(active&&['買い物','商品を選ぶ','日用品の買い物'].includes(act));p.bowl.visible=!!(active&&act==='食事'&&interactionCell(state,r)?.f!=='table');p.book.visible=!!(active&&act==='読書');for(let a of [-1,1]){p['leg'+a].rotation.x=walking?Math.sin(phase)*a*.52:0;p['knee'+a].rotation.x=walking?Math.max(0,-Math.sin(phase)*a)*.52:0;p['arm'+a].rotation.x=walking?-Math.sin(phase)*a*.46:0;p['elbow'+a].rotation.x=walking?-.18:0}
if(active&&act==='睡眠'){q.group.rotation.y=r.use?.rot??0;for(let a of [-1,1]){p['leg'+a].rotation.x=-1.35;p['knee'+a].rotation.x=2.42;p['arm'+a].rotation.x=-.10;p['elbow'+a].rotation.x=-.60}fitSleep(q,r);return}q.sleepReady=null;if(walking){q.body.position.y=Math.abs(Math.sin(phase))*.022;avoidBodyOverlap(q,r,false);return}
let c=interactionCell(state,r),rot=r.use?.rot??0;if(active&&r.use)q.group.rotation.y=r.use.yaw;
if(active&&act==='睡眠'){q.group.rotation.y=rot;fitSleep(q,r)}
else if(active&&['chair','seat','toilet','bath'].includes(r.use?.mode)){q.body.position.y=r.use?.mode==='bath'?-.04:-.10;for(let a of [-1,1]){p['leg'+a].rotation.x=-Math.PI/2;p['knee'+a].rotation.x=Math.PI/2;p['arm'+a].rotation.x=act==='食事'?-1.05:act==='読書'?-.8:-.25;p['elbow'+a].rotation.x=act==='食事'?-1.2+Math.sin(phase*.55)*.22:-.35}if(act==='食事')p.arm1.rotation.x=-1.14+Math.sin(phase*.55)*.22}
else if(active&&['料理','洗濯','共用洗濯','洗面','手洗い','商品を選ぶ','食材を出す'].includes(act)){p.arm1.rotation.x=-1.18+Math.sin(phase*.65)*.22;p.elbow1.rotation.x=-.63;p['arm-1'].rotation.x=-.8;p['elbow-1'].rotation.x=-.54}if(!active||r.use?.mode==='stand')avoidBodyOverlap(q,r,active);
}
// Preserve the actual skinned rigs/poses. Smooth shared normals across split
// vertices to remove coarse faceting on faces, hair and clothing at close range.
function smoothResidentNormals(root){root.traverse(o=>{
 if(!o.isMesh||!o.geometry?.attributes?.normal||o.geometry.userData.smoothResident)return;
 const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,groups=new Map(),keys=[];
 for(let i=0;i<p.count;i++){let k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');keys.push(k);let list=groups.get(k)||[];list.push(i);groups.set(k,list)}
 let normals=Array.from({length:n.count},(_,i)=>new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i)));
 for(let i=0;i<n.count;i++){let cur=normals[i],v=new THREE.Vector3();for(let j of groups.get(keys[i]))if(cur.dot(normals[j])>.25)v.add(normals[j]);if(v.lengthSq())v.normalize();else v.copy(cur);n.setXYZ(i,v.x,v.y,v.z)}
 n.needsUpdate=true;g.userData.smoothResident=true;
})}
const residentAssets=new Map(),residentDetailAssets=new Map(),residentDetailPending=new Map(),residentDetailRetry=new Map();
const REAL_KINDS=['male','male2','suit','female','female2','senior_male','senior_female','child_male','child_female'];
async function prepareResidents(){if(!window.MansionGLTFLoader||renderer.isSoftware)return;let loader=new window.MansionGLTFLoader();await Promise.all(REAL_KINDS.map(async key=>{try{let response=await fetch('./resident-mobile/'+key+'.glb');if(!response.ok)throw Error('HTTP '+response.status);let binary=await response.arrayBuffer();let g=await new Promise((resolve,reject)=>loader.parse(binary,'',resolve,reject));g.scene.updateMatrixWorld(true);let box=new THREE.Box3().setFromObject(g.scene);let size=box.getSize(new THREE.Vector3());if(!Number.isFinite(size.y)||size.y<.05)throw Error('model height');residentAssets.set(key,{scene:g.scene,clips:g.animations,box,size,real:true})}catch(e){console.warn('resident asset',key,e)}}));if(residentAssets.size!==REAL_KINDS.length)throw Error('real resident assets failed '+residentAssets.size+'/'+REAL_KINDS.length);}
// High-detail geometry is streamed only when a resident is viewed close up.
// Both LODs are the same real MakeHuman model, skin, clothing and UVs.
function requestResidentDetail(kind){
 if(residentDetailAssets.has(kind))return Promise.resolve(residentDetailAssets.get(kind));
 if(residentDetailPending.has(kind))return residentDetailPending.get(kind);
 if((residentDetailRetry.get(kind)||0)>Date.now())return Promise.resolve(null);
 const run=(async()=>{try{
  let loader=new window.MansionGLTFLoader(),rsp=await fetch('./resident-detail/'+kind+'.glb');if(!rsp.ok)throw Error('HTTP '+rsp.status);
  let bin=await rsp.arrayBuffer(),g=await new Promise((resolve,reject)=>loader.parse(bin,'',resolve,reject)),parts=new Map();
  g.scene.traverse(o=>{if(o.isSkinnedMesh){parts.set(o.name,{geometry:o.geometry,weights:o.morphTargetInfluences?.slice()||null,dictionary:o.morphTargetDictionary?{...o.morphTargetDictionary}:null,joints:o.skeleton.bones.map(b=>b.name)});}});
  let base=residentAssets.get(kind),count=0;base.scene.traverse(o=>{if(!o.isSkinnedMesh)return;let d=parts.get(o.name);if(!d||d.joints.length!==o.skeleton.bones.length||d.joints.some((n,i)=>n!==o.skeleton.bones[i].name))throw Error('detail skeleton mismatch');count++});
  if(!count||parts.size!==count)throw Error('detail mesh count');
  residentDetailAssets.set(kind,parts);residentDetailRetry.delete(kind);renderDirty=true;return parts;
 }catch(err){residentDetailRetry.set(kind,Date.now()+30000);console.warn('resident detail retry',kind,err.message);return null}finally{residentDetailPending.delete(kind)}})();
 residentDetailPending.set(kind,run);return run;
}
// Actual separately fitted/skinned cotton nightwear and bare-foot body.
// Source rigs use exactly the same original MakeHuman joint order and bind
// matrices; these assets are lazy and no normal resident model is removed.
const residentNightwearAssets=new Map(),residentNightwearPending=new Map(),residentNightwearRetry=new Map();
function requestResidentNightwear(kind,detail=false){
 let key=kind+'|'+(detail?'detail':'mobile');
 if(residentNightwearAssets.has(key))return Promise.resolve(residentNightwearAssets.get(key));
 if(residentNightwearPending.has(key))return residentNightwearPending.get(key);
 if((residentNightwearRetry.get(key)||0)>Date.now())return Promise.resolve(null);
 const task=(async()=>{try{
  let loader=new window.MansionGLTFLoader(),rsp=await fetch('./resident-nightwear-'+(detail?'detail':'mobile')+'/'+kind+'.glb');if(!rsp.ok)throw Error('nightwear HTTP '+rsp.status);
  let bin=await rsp.arrayBuffer(),g=await new Promise((resolve,reject)=>loader.parse(bin,'',resolve,reject));
  g.scene.updateMatrixWorld(true);let inv=g.scene.matrixWorld.clone().invert(),parts=[],base=null;
  residentAssets.get(kind)?.scene.traverse(o=>{if(o.isSkinnedMesh&&!base)base=o.skeleton});
  if(!base)throw Error('nightwear original skeleton missing');
  g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;let sk=o.skeleton,j=sk.bones.map(b=>b.name);
   if(j.length!==base.bones.length||j.some((n,i)=>n!==base.bones[i].name))throw Error('nightwear skeleton mismatch');
   if(sk.boneInverses.some((m,i)=>m.elements.some((x,k)=>Math.abs(x-base.boneInverses[i].elements[k])>1e-5)))throw Error('nightwear bind mismatch');
   let body=o.name==='Human_export'||!o.material?.name?.includes('KuboLab nightwear');
   if(!body&&typeof residenceNightwearShape==='function')residenceNightwearShape(o.geometry,o.material);
   parts.push({body,geometry:o.geometry,material:o.material,relative:inv.clone().multiply(o.matrixWorld),bind:o.bindMatrix.clone(),weights:o.morphTargetInfluences?.slice()||null,dictionary:o.morphTargetDictionary?{...o.morphTargetDictionary}:null});
  });
  if(parts.length!==2||parts.filter(p=>p.body).length!==1)throw Error('nightwear parts mismatch');
  residentNightwearAssets.set(key,parts);residentNightwearRetry.delete(key);renderDirty=true;return parts;
 }catch(err){residentNightwearRetry.set(key,Date.now()+30000);console.warn('nightwear retry',kind,err.message);return null}
 finally{residentNightwearPending.delete(key)}
 })();
 residentNightwearPending.set(key,task);return task;
}
function updateResidentNightwear(q,r,sleeping){
 if(!q.rig||!q.normalWardrobeMeshes?.length)return;
 if(!sleeping){
  if(q.nightwearActive){for(let o of q.normalWardrobeMeshes)o.visible=true;for(let o of q.nightwearMeshes||[])o.visible=false;q.nightwearActive=false;resetRigPose(q);q.sleepReady=null}
  return;
 }
 let k=q.rigKind,high=q.highDetail&&residentNightwearAssets.has(k+'|detail'),mode=high?'detail':'mobile';
 let parts=residentNightwearAssets.get(k+'|'+mode);
 if(!parts&&!high)requestResidentNightwear(k,false);
 if(q.highDetail&&!residentNightwearAssets.has(k+'|detail'))requestResidentNightwear(k,true);
 if(!parts)return; // keep intact normal model until the alternative is actually decoded
 if(q.nightwearMode!==mode){
  for(let o of q.nightwearMeshes||[]){q.rig.remove(o);if(o.userData.ownNightMaterial)o.material.dispose()}
  q.nightwearMeshes=[];
  let original=q.normalWardrobeMeshes.find(o=>o.isSkinnedMesh&&o.material?.name==='Human.body');if(!original)throw Error('resident skin missing');
  for(let part of parts){
   let material=part.body?original.material:part.material.clone(),m=new THREE.SkinnedMesh(part.geometry,material);
   m.name=part.body?'nightwear skin with bare feet':'nightwear cotton garment';m.frustumCulled=false;
   part.relative.decompose(m.position,m.quaternion,m.scale);
   q.rig.add(m);m.bind(original.skeleton,part.bind);m.updateMorphTargets();if(part.dictionary)m.morphTargetDictionary={...part.dictionary};
   if(part.weights&&m.morphTargetInfluences)for(let i=0;i<part.weights.length;i++)m.morphTargetInfluences[i]=part.weights[i];
   m.userData.nightwear=true;m.userData.ownNightMaterial=!part.body;if(!part.body)material.userData.residentOwn=true;
   q.nightwearMeshes.push(m);
  }
  q.nightwearMode=mode;q.nightwearActive=false;
 }
 if(!q.nightwearActive){for(let o of q.normalWardrobeMeshes)o.visible=false;for(let o of q.nightwearMeshes)o.visible=true;q.nightwearActive=true;resetRigPose(q);q.sleepReady=null;let natural=sleepBounds(sleepVertices(q));q.nightwearFloorOffset=natural.isEmpty()?0:clamp(natural.min.y,0,.06);}
}

// Original 1024px MakeHuman skin/hair/clothing maps, streamed only on a
// close view. High geometry and high textures have separate readiness gates.
const residentTextureAssets=new Map(),residentTexturePending=new Map(),residentTextureRetry=new Map(),residentTextureLastUse=new Map();
const RESIDENT_TEXTURE_LIMIT=3;
function evictResidentTextureAssets(force=false){
 let inUse=new Set([...personMeshes.values(),...staffMeshes.values()].filter(q=>q.highTexture&&q.group.visible).map(q=>q.rigKind));
 let now=performance.now();
 for(let [kind,items] of [...residentTextureAssets].sort((a,b)=>(residentTextureLastUse.get(a[0])||0)-(residentTextureLastUse.get(b[0])||0))){
  if(inUse.has(kind)||residentTexturePending.has(kind))continue;
  if(!force&&now-(residentTextureLastUse.get(kind)||0)<12000)continue;
  for(let q of [...personMeshes.values(),...staffMeshes.values()])if(q.rigKind===kind&&q.highTexture)updateResidentTextureDetail(q,false);
  for(let maps of items.values())for(let tex of maps.values())tex.dispose();
  residentTextureAssets.delete(kind);residentTextureLastUse.delete(kind);
 }
}
function requestResidentTextures(kind){
 if(residentTextureAssets.has(kind)){residentTextureLastUse.set(kind,performance.now());return Promise.resolve(residentTextureAssets.get(kind))}
 if(residentTexturePending.has(kind))return residentTexturePending.get(kind);
 if((residentTextureRetry.get(kind)||0)>Date.now())return Promise.resolve(null);
 if(residentTextureAssets.size+residentTexturePending.size>=RESIDENT_TEXTURE_LIMIT)evictResidentTextureAssets(true);
 if(residentTextureAssets.size+residentTexturePending.size>=RESIDENT_TEXTURE_LIMIT)return Promise.resolve(null);
 const task=(async()=>{let allocated=[];
  try{
   let rsp=await fetch('./resident-texture-detail/'+kind+'.json');if(!rsp.ok)throw Error('close texture manifest HTTP '+rsp.status);let manifest=await rsp.json();
   let templates=new Map();residentAssets.get(kind)?.scene.traverse(o=>{if(o.isMesh){for(let m of Array.isArray(o.material)?o.material:[o.material])if(m?.name)templates.set(m.name,m)}});
   let items=new Map();
   for(let [name,maps] of Object.entries(manifest)){
    let base=templates.get(name);if(!base)throw Error('close texture material mismatch '+name);
    let textures=new Map();
    for(let [slot,record] of Object.entries(maps)){
     let low=base[slot];if(!low?.isTexture)throw Error('close texture low map unavailable '+name+' '+slot);
     if(!/^[a-f0-9]{24}\.(png|jpg)$/.test(record.file))throw Error('invalid close texture path');
     let response=await fetch('./resident-texture-detail/'+record.file);if(!response.ok)throw Error('close texture HTTP '+response.status);
     let bytes=await response.arrayBuffer(),blob=new Blob([bytes],{type:record.file.endsWith('.png')?'image/png':'image/jpeg'}),url=URL.createObjectURL(blob),loaded;
     try{loaded=await new THREE.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
     if(loaded.image.width!==record.width||loaded.image.height!==record.height){loaded.dispose();throw Error('close texture size mismatch')}
     let tex=low.clone();tex.source=new THREE.Source(loaded.image);tex.needsUpdate=true;loaded.dispose();
     tex.userData={...tex.userData,closeDetail:true,original:record.original,sourceFile:record.file};
     allocated.push(tex);textures.set(slot,tex);
    }
    items.set(name,textures);
   }
   if(!items.size)throw Error('empty close texture manifest');
   residentTextureAssets.set(kind,items);residentTextureLastUse.set(kind,performance.now());residentTextureRetry.delete(kind);renderDirty=true;return items;
  }catch(err){for(let tex of allocated)tex.dispose();residentTextureRetry.set(kind,Date.now()+30000);console.warn('resident close texture retry',kind,err.message);return null}
  finally{residentTexturePending.delete(kind)}
 })();
 residentTexturePending.set(kind,task);return task;
}
function updateResidentTextureDetail(q,want){
 if(!q.rig||!q.textureLOD)return;
 let items=want?residentTextureAssets.get(q.rigKind):null;
 if(want&&!items){requestResidentTextures(q.rigKind);return}
 let high=!!items;if(high)residentTextureLastUse.set(q.rigKind,performance.now());if(high===q.highTexture)return;
 for(let b of q.textureLOD){let maps=items?.get(b.material.name);for(let [slot,low] of Object.entries(b.low)){b.material[slot]=maps?.get(slot)||low}b.material.needsUpdate=true}
 q.highTexture=high;
}
function wantResidentTextureDetail(q,r,wantGeometry){
 if(!wantGeometry||exterior||view3==='plan'||!camera)return false;
 const pixels=q.height*height/Math.max(.01,camera.top-camera.bottom);
 return pixels>=128||typeof follow!=='undefined'&&follow&&selectedPerson===r.id;
}
function updateResidentDetail(q,r,want){
 if(!q.rig||!q.meshLOD)return;
 updateResidentTextureDetail(q,wantResidentTextureDetail(q,r,want));
 let parts=want?residentDetailAssets.get(q.rigKind):null;
 if(want&&!parts){requestResidentDetail(q.rigKind);return}
 let high=!!parts;if(high===q.highDetail)return;
 q.group.updateMatrixWorld(true);resetRigPose(q);
 q.body.position.set(0,0,0);q.body.rotation.set(0,0,0);q.body.scale.set(1,1,1);
 for(let {mesh,low} of q.meshLOD){let d=parts?.get(mesh.name);mesh.geometry=d?d.geometry:low;
  mesh.updateMorphTargets();if(d?.dictionary)mesh.morphTargetDictionary={...d.dictionary};if(d?.weights&&mesh.morphTargetInfluences)for(let i=0;i<d.weights.length;i++)mesh.morphTargetInfluences[i]=d.weights[i];}
 q.highDetail=high;q.sleepReady=null;q.seatReady=null;
 if(high&&!q.highBathHead){
  if(q.bathHead){q.bathHead.traverse(o=>{if(o.userData.bathGeometry)o.geometry.dispose()});q.group.remove(q.bathHead)}
  makeBathHead(q,r);q.highBathHead=true;
 }
}
function buildPerson(r){let id=Math.abs(r.id||0),given=(r.name||'').split(' ').pop(),female=['陽菜','葵','美咲','結衣','凛','彩乃'].includes(given)||(!['大翔','直樹','蓮','翔太','悠斗','智也'].includes(given)&&id%2===1),kind=r.age<19?(female?'child_female':'child_male'):r.age>=65?(female?'senior_female':'senior_male'):female?(id%3===0?'female':'female2'):(r.job==='会社員'&&r.age>=22&&id%3===0?'suit':id%3===1?'male2':'male'),asset=residentAssets.get(kind);if(!asset)return buildProceduralPerson(r);
let group=new THREE.Group(),body=new THREE.Group();group.add(body);let shadow=new THREE.Mesh(new THREE.PlaneGeometry(.48,.48),shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;group.add(shadow);
let rig=window.mansionCloneSkinned(asset.scene);
const garmentMats=[],pal=['#537f89','#a56b52','#6f9173','#b9a36c','#805f79','#405d79','#925b51','#ad956e'],shirtColor=pal[id%pal.length],pantsColor=['#38434a','#535c5b','#67584a','#475463'][id%4];
rig.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;if(o.isMesh&&o.material){
 const parent=o.parent?.name||'',head=/head/i.test(parent),bodyPart=/body|torso/i.test(parent),legs=/leg|pants/i.test(o.name+' '+parent),feet=/feet|shoe/i.test(parent);
 const change=m=>{let n=m.name||'',a=m.clone();a.roughness=n.includes('Hair')?.60:.82;a.metalness=0;
// Bind-space garment colors survive skinning, zoom and texture swaps.
if(/female_(casualsuit0[12]|sportsuit01)/i.test(n)){
 a.roughness=.91;
 a.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 clothPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPos=position; transformed+=normal*.0038*smoothstep(.62,.76,position.y/'+asset.size.y.toFixed(5)+');');
  const tint=new THREE.Color(shirtColor),bottom=new THREE.Color(pantsColor);
  s.uniforms.topDye={value:tint};s.uniforms.bottomDye={value:bottom};
  s.fragmentShader='varying vec3 clothPos; uniform vec3 topDye,bottomDye;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float relativeY=clothPos.y/${(asset.size.y).toFixed(5)};
   ${kind==='female'?'if(relativeY<.55){diffuseColor*=texture2D(map,vMapUv);}else{':''}
   float grain=sin(vMapUv.x*920.)*sin(vMapUv.y*970.);
   float seam=smoothstep(.545,.550,relativeY);
   diffuseColor.rgb=mix(bottomDye,topDye,seam)*(.98+.045*grain);
   diffuseColor.rgb*=1.-.18*(1.-smoothstep(.001,.004,abs(relativeY-.556)));
   ${kind==='female'?'}':''}
  `);
 };
 a.customProgramCacheKey=()=> 'woven-'+kind+'-'+id;
}
 if(n.startsWith('Hair')||/short0|long0|bob0|ponytail/i.test(n))a.color.set(r.age>=65?'#9a9991':['#302c2b','#42342e','#242526','#624b39','#3c3430'][id%5]);
 if(n==='Eye'||n==='Brown'&&head)a.color.set('#45382b');if(n==='Skin')a.color.set(['#d7aa8b','#e2bda0','#bf9479','#e7bc9c'][id%4]);
 if(!head&&!feet&&!/skin|hair|eye/i.test(n)){
 let color=null;if(kind==='suit'){if(n==='Tie')color=shirtColor;else if(bodyPart&&n==='Suit')color='#3d505b';}
 else if(bodyPart&&['Black','Purple','Red_Dark','Orange','White','Grey','LightBrown'].includes(n))color=n==='White'?'#eee9dc':shirtColor;
 else if(legs||['Orange','LightBrown','LightBlue','Purple'].includes(n))color=pantsColor;
 if(color){a.color.set(color);garmentMats.push({m:a,base:a.color.clone(),top:bodyPart&&!legs});}}
 a.userData.residentOwn=true;return a;
 };o.material=Array.isArray(o.material)?o.material.map(change):change(o.material);}});
let h=r.age<13?.78:r.age<19?1.02:1.15;let factor=h/asset.size.y;rig.scale.setScalar(factor);rig.position.y=-asset.box.min.y*factor;rig.position.x=-(asset.box.min.x+asset.box.max.x)*.5*factor;rig.position.z=-(asset.box.min.z+asset.box.max.z)*.5*factor;body.add(rig);let mixer=new THREE.AnimationMixer(rig),clips={};for(let c of asset.clips)clips[c.name]=mixer.clipAction(c);let bones={};rig.traverse(o=>{if(o.isBone)bones[o.name.replace(/[^a-zA-Z0-9]/g,'').toLowerCase()]=o});for(let side of ['l','r']){bones['upperleg'+side]=bones['thigh'+side];bones['lowerleg'+side]=bones['calf'+side];bones['wrist'+side]=bones['hand'+side]}bones.hips=bones.pelvis;for(let key of ['Walk','Wave','Interact'])clips[key]=clips.Idle;peopleGroup.add(group);let props=new THREE.Group();group.add(props);let plate=mesh('cyl',mat('#efede0'),0,.55,.30,.19,.022,.19),meal=mesh('ball',mat('#c78c47'),0,.58,.30,.13,.055,.12);props.add(plate,meal);props.visible=false;
let bag=new THREE.Group();bag.add(mesh('rounded',mat('#bba47f','fabric'),0,.0,0,.14,.19,.11),mesh('box',mat('#7d6d54'),0,.12,0,.055,.05,.018));bag.visible=false;group.add(bag);
let book=new THREE.Group();for(let sign of [-1,1]){let page=new THREE.Group();page.position.x=sign*.004;page.rotation.z=sign*.19;page.add(mesh('rounded',mat('#9c6751'),sign*.052,-.004,0,.108,.012,.15),mesh('box',mat('#eee5d1'),sign*.052,.004,0,.098,.008,.137));for(let i=0;i<5;i++)page.add(mesh('box',mat('#b5aca2'),sign*.052,.008,-.041+i*.017,.072,.001,.002));book.add(page)}book.add(mesh('rounded',mat('#815844'),0,.001,0,.012,.013,.15));book.visible=false;group.add(book);
clips.Idle?.reset().play();mixer.update(0);let rest=[...new Set(Object.values(bones).filter(Boolean))].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);let q={group,body,parts:{},rig,mixer,clips,bones,rest,height:h,props,bag,book,garmentMats,prev:new THREE.Vector3(),goal:new THREE.Vector3(),rKey:null,dir:0,clip:'',last:0};q.rigKind=kind;q.meshLOD=[];q.highDetail=false;q.textureLOD=[];q.highTexture=false;q.normalWardrobeMeshes=[];q.nightwearMeshes=[];q.nightwearActive=false;let savedMats=new Set();
rig.traverse(o=>{if(o.isSkinnedMesh){q.meshLOD.push({mesh:o,low:o.geometry});if(o.material?.name==='Human.body'||/suit|shoes/i.test(o.name+' '+o.material?.name))q.normalWardrobeMeshes.push(o)}if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m||savedMats.has(m))continue;savedMats.add(m);let low={};for(let slot of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[slot]?.isTexture)low[slot]=m[slot];q.textureLOD.push({material:m,low})}});q.walkRig=makeWalkRig(q);q.handRig=makeHandRig(q);let hb=q.bones.head;if(hb){let mp=localBone(q,hb).add(new THREE.Vector3(0,-.020*h/1.15,.072*h/1.15));q.mouthAnchor=hb.worldToLocal(q.group.localToWorld(mp));}makeBathHead(q,r);if(typeof setupSculptedResident==='function'){setupSculptedResident(q,r);q.sculptAttempted=!!q.sculpted}return q}
function aimBone(q,name,childName,direction){let b=q.bones[name],c=q.bones[childName];if(!b||!c)return;
 b.updateWorldMatrix(true,true);let parentInv=b.parent.matrixWorld.clone().invert(),pos=b.getWorldPosition(new THREE.Vector3()).applyMatrix4(parentInv),end=c.getWorldPosition(new THREE.Vector3()).applyMatrix4(parentInv),cur=end.sub(pos);
 let want=direction.clone().transformDirection(q.group.matrixWorld).transformDirection(parentInv);if(cur.lengthSq()<1e-8)return;
 b.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(cur.normalize(),want.normalize()));b.updateWorldMatrix(true,true);
}
// Anatomical hand controls for the actual MakeHuman skeleton. The palm basis
// is derived from the real knuckles rather than assuming a model's hand axes.
function palmBasis(forward,normal){
 let z=forward.clone().normalize(),y=normal.clone().addScaledVector(z,-normal.dot(z));
 if(y.lengthSq()<1e-6){y.set(0,0,1).addScaledVector(z,-z.z);if(y.lengthSq()<1e-6)y.set(1,0,0).addScaledVector(z,-z.x)}
 y.normalize();let x=y.clone().cross(z).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
}
function makeHandRig(q){
 q.group.updateMatrixWorld(true);let list={};
 for(let side of ['l','r']){
  let hand=q.bones['wrist'+side],mid=q.bones['middle01'+side],idx=q.bones['index01'+side],pinky=q.bones['pinky01'+side];
  if(!hand||!mid||!idx||!pinky)continue;
  let wrist=localBone(q,hand),direction=localBone(q,mid).sub(wrist).normalize(),across=localBone(q,pinky).sub(localBone(q,idx)),normal=across.cross(direction).normalize();
  if(normal.dot(new THREE.Vector3(side==='l'?-1:1,0,0))<0)normal.negate();
  let worldNormal=normal.clone().transformDirection(q.group.matrixWorld),inv=hand.getWorldQuaternion(new THREE.Quaternion()).invert(),qrot=q.group.getWorldQuaternion(new THREE.Quaternion());
  let basis=palmBasis(direction.clone().applyQuaternion(qrot).applyQuaternion(inv),worldNormal.clone().applyQuaternion(inv)),fingers=[];
  for(let finger of ['index','middle','ring','pinky','thumb']){
   for(let i=1;i<=3;i++){
    let bone=q.bones[finger+'0'+i+side];if(!bone)continue;
    let next=q.bones[finger+'0'+(i+1)+side],prev=q.bones[finger+'0'+(i-1)+side];
    let d=next?next.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())):prev?bone.getWorldPosition(new THREE.Vector3()).sub(prev.getWorldPosition(new THREE.Vector3())):null;
    if(!d||d.lengthSq()<1e-9)continue;
    let axis=d.normalize().cross(worldNormal).normalize().applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
    if(axis.lengthSq()>.1)fingers.push({bone,base:bone.quaternion.clone(),axis,finger,i});
   }
  }
  list[side]={hand,basis,fingers,gripLength:localBone(q,mid).distanceTo(wrist)*.76};
 }
 return list;
}
function curlHand(q,side,amount){
 let h=q.handRig?.[side];if(!h)return;
 let factors=[0,.60,.88,.66];for(let j of h.fingers){let f=factors[j.i]*(j.finger==='thumb'?.34:j.finger==='pinky'?1.10:1);j.bone.quaternion.copy(j.base).multiply(new THREE.Quaternion().setFromAxisAngle(j.axis,amount*f))}
 h.hand.updateWorldMatrix(true,true);
}
function orientHand(q,side,direction,normal,amount=.65){
 let h=q.handRig?.[side];if(!h)return null;
 let target=palmBasis(direction,normal),world=q.group.getWorldQuaternion(new THREE.Quaternion()).multiply(target).multiply(h.basis.clone().invert());
 h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
 curlHand(q,side,amount);
 return localBone(q,h.hand).addScaledVector(direction.clone().normalize(),h.gripLength).addScaledVector(normal.clone().addScaledVector(direction,-normal.dot(direction)).normalize(),.010*q.height/1.15);
}
// Small anatomically placed spine and head adjustments. Never translate the
// navigation center or alter any furniture/portal path.
function rotateRigPart(q,name,axis,radians){
 let b=q.bones[name];if(!b||!Number.isFinite(radians))return;
 if(!q.boneRestRotation)q.boneRestRotation=new Map(q.rest.map(([bone,pos,rot])=>[bone,rot]));
 let base=q.boneRestRotation.get(b);if(base)b.quaternion.copy(base);
 let parentInv=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),a=axis.clone().applyQuaternion(q.group.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(parentInv).normalize();
 b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(a,radians));b.updateWorldMatrix(true,true);
}
function gaitPosture(q,phase){
 q.body.position.y=.005+.006*(1-Math.cos(phase*2))*.5-(q.nightwearActive?q.nightwearFloorOffset||0:0);
 q.body.updateMatrixWorld(true);
 rotateRigPart(q,'spine02',new THREE.Vector3(0,0,1),Math.sin(phase)*.021);
 rotateRigPart(q,'spine03',new THREE.Vector3(0,1,0),Math.sin(phase)*.045);
 rotateRigPart(q,'head',new THREE.Vector3(0,1,0),-Math.sin(phase)*.030);
}

function makeWalkRig(q){
 q.group.updateMatrixWorld(true);let data=[],gInv=q.group.getWorldQuaternion(new THREE.Quaternion()).invert(),toLocal=b=>q.group.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
 for(let side of ['l','r']){let up=q.bones['upperleg'+side],lower=q.bones['lowerleg'+side],foot=q.bones['foot'+side];if(!up||!lower||!foot)continue;
 let a=toLocal(up),k=toLocal(lower),ft=toLocal(foot),ftWorld=foot.getWorldPosition(new THREE.Vector3()),axis=ftWorld.clone().applyMatrix4(lower.matrixWorld.clone().invert()).normalize();
 data.push({side,up,lower,foot,len:a.distanceTo(k),shin:k.distanceTo(ft),axis,quat:gInv.clone().multiply(foot.getWorldQuaternion(new THREE.Quaternion())),ankleY:Math.max(.025,ft.y),ankleX:ft.x})
 }return data
}
function poseWalk(q,r,now){
 if(!q.walkRig?.length)return;q.group.updateMatrixWorld(true);
 let scale=q.height/1.15,cycleDistance=.40*scale,phase=(q.gaitDistance??now*.001)*Math.PI*2/cycleDistance+(r.id||0)*.7,gRot=q.group.getWorldQuaternion(new THREE.Quaternion());
 gaitPosture(q,phase);
 const toLocal=o=>q.group.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
 for(let l of q.walkRig){let sign=l.side==='l'?1:-1,p=phase+(sign===1?0:Math.PI),a=toLocal(l.up);
   // Stance is a linear backward motion in body space, compensating for the
   // body's travel. Swing arcs forward only after toe-off.
   let f=((p/(Math.PI*2))%1+1)%1,stance=.56,reach=cycleDistance*stance*.5,stepZ,lift=0,pitch=0;
   if(f<stance){stepZ=reach-cycleDistance*f;}else{
     let u=(f-stance)/(1-stance),ease=u*u*(3-2*u);
     stepZ=-reach+reach*2*ease;lift=Math.sin(Math.PI*u)*(q.visualStair?.075:.048)*scale;
     pitch=-.15*Math.sin(Math.PI*u);
   }
   let ankle=new THREE.Vector3(l.ankleX,l.ankleY+lift-(q.nightwearActive?q.nightwearFloorOffset||0:0),-.035*scale+stepZ);
   let d=ankle.clone().sub(a),dist=Math.max(.001,d.length()),dir=d.clone().normalize();dist=Math.min(dist,l.len+l.shin-.003);
   let along=(l.len*l.len-l.shin*l.shin+dist*dist)/(2*dist),bend=Math.sqrt(Math.max(0,l.len*l.len-along*along));let forward=new THREE.Vector3(0,0,1),perp=forward.addScaledVector(dir,-forward.dot(dir)).normalize();
   let knee=a.clone().addScaledVector(dir,along).addScaledVector(perp,bend);ankle=a.clone().addScaledVector(dir,dist);
   aimBone(q,'upperleg'+l.side,'lowerleg'+l.side,knee.clone().sub(a).normalize());directBone(q,l.lower,l.axis,ankle.clone().sub(knee).normalize());
   let footRot=gRot.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pitch)).multiply(l.quat);
   l.foot.position.copy(l.foot.parent.worldToLocal(q.group.localToWorld(ankle)));l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(footRot));l.foot.updateWorldMatrix(true,true);
   aimBone(q,'upperarm'+l.side,'lowerarm'+l.side,new THREE.Vector3(sign*.023,-.96,Math.cos(p)*.24));
   aimBone(q,'lowerarm'+l.side,'wrist'+l.side,new THREE.Vector3(-sign*.04,-.96,.20+Math.cos(p)*.17));
   curlHand(q,l.side,.19);
 }
}
function directBone(q,b,axis,dir){b.updateWorldMatrix(true,false);let inv=b.parent.matrixWorld.clone().invert(),wanted=dir.clone().transformDirection(q.group.matrixWorld).transformDirection(inv),cur=axis.clone().applyQuaternion(b.quaternion).normalize();b.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(cur,wanted));b.updateWorldMatrix(true,true)}
function poseSeated(q,r,now){
 let mode=r.use.mode,kind=r.use.type,seat=kind==='sofa'?.32:kind==='toilet'?.36:mode==='bath'?.15:mode==='chair'?.31:.36;
 // Younger residents use an actual padded booster on adult-sized chairs.
 // The seat and hip pose share the same physical height; feet may hang as
 // they do on a real chair, instead of stretching a child's legs to floor.
 let booster=r.age<10&&mode==='chair'&&(r.action==='食事'||r.action==='カフェで食事'||r.action==='読書'||r.action==='ゲーム');
 if(booster){
   if(!q.childBooster){q.childBooster=new THREE.Group();let base=mesh('rounded',mat('#8e9e88','fabric'),0,.035,.055,.32,.07,.30);let pad=mesh('rounded',mat('#bfcbb6','fabric'),0,.073,.055,.30,.022,.28);q.childBooster.add(base,pad);q.group.add(q.childBooster);}
   q.childBooster.position.y=seat;q.childBooster.visible=true;seat+=.083;
 }
 let old=q.seatReady;
 if(!old||old.mode!==mode||old.kind!==kind){
   q.mixer.stopAllAction();q.clip='';q.clips.Idle?.reset().play();q.mixer.update(0);q.clips.Idle?.stop();
   q.body.position.set(0,0,0);q.body.scale.set(1,1,1);q.group.updateMatrixWorld(true);
   let toLocal=o=>q.group.worldToLocal(o.getWorldPosition(new THREE.Vector3())),bas=sleepBounds(sleepVertices(q)),legs=[];
   for(let side of ['l','r']){let up=q.bones['upperleg'+side],lower=q.bones['lowerleg'+side],foot=q.bones['foot'+side];if(!up||!lower||!foot)continue;
     let a=toLocal(up),k=toLocal(lower),ft=toLocal(foot),ftWorld=foot.getWorldPosition(new THREE.Vector3()),axis=ftWorld.clone().applyMatrix4(lower.matrixWorld.clone().invert()).normalize();
     legs.push({side,up,lower,foot,len:a.distanceTo(k),shin:k.distanceTo(ft),footY:ft.y-bas.min.y,axis,quat:foot.getWorldQuaternion(new THREE.Quaternion())});
   }
   let hip=q.bones.hips?toLocal(q.bones.hips).y:q.height*.52;
   q.body.position.y=seat+.06-hip;if(mode==='chair')q.body.position.z=.060;
   q.group.updateMatrixWorld(true);
   for(let l of legs){
     let a=toLocal(l.up),targetAnkle=mode==='bath'?.19:l.footY+.01;
     let desiredKnee=targetAnkle+l.shin*.97,dy=Math.max(-l.len*.48,Math.min(l.len*.48,desiredKnee-a.y));
     aimBone(q,'upperleg'+l.side,'lowerleg'+l.side,new THREE.Vector3(0,dy,Math.sqrt(Math.max(.001,l.len*l.len-dy*dy))));
     let k=toLocal(l.lower),drop=Math.min(l.shin*.995,Math.max(0,k.y-targetAnkle)),dz=Math.sqrt(Math.max(.0001,l.shin*l.shin-drop*drop));let dir=new THREE.Vector3(0,-drop,mode==='bath'?-dz:dz).normalize();
     directBone(q,l.lower,l.axis,dir);
     let ankle=k.clone().addScaledVector(dir,l.shin),world=q.group.localToWorld(ankle);
     l.foot.parent.updateWorldMatrix(true,false);l.foot.position.copy(l.foot.parent.worldToLocal(world));l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(l.quat));l.foot.updateWorldMatrix(true,true);
   }
   let b=sleepBounds(sleepVertices(q));if(mode==='bath'){
     let L=.74,Wd=.39,sz=b.getSize(new THREE.Vector3()),factor=Math.min(1,L/Math.max(.01,sz.z),Wd/Math.max(.01,sz.x));q.body.scale.multiplyScalar(factor);b=sleepBounds(sleepVertices(q));q.body.position.x-=(b.min.x+b.max.x)*.5;q.body.position.z-=(b.min.z+b.max.z)*.5;q.body.position.y+=.11-b.min.y;
   }else if(b.min.y<-.008)q.body.position.y+=-.008-b.min.y;
   q.seatReady={mode,kind,position:q.body.position.clone(),scale:q.body.scale.clone()};
 }
 q.body.position.copy(q.seatReady.position);q.body.scale.copy(q.seatReady.scale);q.body.updateMatrixWorld(true);
 if(!['食事','カフェで食事','読書','ゲーム','在宅勤務','交流会','ラウンジで交流'].includes(r.action)){for(let side of ['l','r']){let sign=side==='l'?1:-1;studioArm(q,side,new THREE.Vector3(sign*.11,seat+.13,.17));}}
 if(['食事','カフェで食事','読書','ゲーム','在宅勤務'].includes(r.action)){
 let food=['食事','カフェで食事'].includes(r.action),book=r.action==='読書',phase=(now*.0012+(r.id||0)*.37)%1,bite=food?Math.pow(Math.max(0,Math.sin(phase*6.283)),1.5):0;
 for(let side of ['l','r']){let sign=side==='l'?1:-1;aimBone(q,'upperarm'+side,'lowerarm'+side,new THREE.Vector3(sign*.12,-.83+((food&&side==='r')?bite*.18:0),.51));aimBone(q,'lowerarm'+side,'wrist'+side,new THREE.Vector3(sign*.04,food&&side==='r'?.22+bite*.67:book?.62:.26,food&&side==='r'?.93-bite*.47:.87));}
 }else if(['交流会','ラウンジで交流'].includes(r.action)){
 let a=.25+.15*Math.sin(now*.004+r.id);aimBone(q,'upperarmr','lowerarmr',new THREE.Vector3(-.13,-.89,.35));aimBone(q,'lowerarmr','wristr',new THREE.Vector3(-.12,a,.85));
 }
}
function avoidBodyOverlap(q,r,active){
 // Preserve the navigation center; posture makes a small natural lateral adjustment when close to a fixture.
 if(r.inLift||r.liftWaiting||r.outside)return;
 let f=Math.round((q.group.position.y-.03)/H),x=q.group.position.x,z=q.group.position.z;if(Math.abs(q.group.position.y-f*H-.03)>.05)return;
 let target=active&&r.use?.mode==='stand'?r.use.i:null;
 let list=(navigation(state).obstacles[f]||[]).filter(b=>x>b.x0-.45&&x<b.x1+.45&&z>b.z0-.45&&z<b.z1+.45);
 const distance=(b,X,Z)=>Math.hypot(Math.max(b.x0-X,0,X-b.x1),Math.max(b.z0-Z,0,Z-b.z1));
 let want=r.age<13?.15:r.age<19?.195:q.sculpted?.key==='man-base'?.265:q.sculpted?.key==='man-in-t-shirt'?.250:.225,margin=(X,Z)=>Math.min(.5,...list.filter(b=>target===null||b.i!==target).map(b=>distance(b,X,Z)));
 let current=margin(x,z);if(current>=want)return;
 let best={dx:0,dz:0,score:current};
 for(let dx=-.10;dx<=.101;dx+=.025)for(let dz=-.10;dz<=.101;dz+=.025){let d=Math.hypot(dx,dz);if(d>(q.sculpted&&!active?.105:.081)||active&&d>.064)continue;
   if(list.some(b=>distance(b,x+dx,z+dz)<(b.i===target?.125:.135)))continue;
   if(state.residents.some(other=>{if(other===r||other.outside||other.inLift||other.liftWaiting)return false;let p=bodyPosition(other);if(!p||p.f!==f)return false;let need=residentClearance(r,other),old=Math.hypot(x-p.x,z-p.z),next=Math.hypot(x+dx-p.x,z+dz-p.z);return next<Math.min(need,old)-.001}))continue;
   let quality=Math.min(want,margin(x+dx,z+dz))-.18*d;
   if(quality>best.score+1e-7)best={dx,dz,score:quality};
 }
 let yaw=q.group.rotation.y,C=Math.cos(yaw),S=Math.sin(yaw);q.body.position.x+=C*best.dx-S*best.dz;q.body.position.z+=S*best.dx+C*best.dz;

}
function resetRigPose(q){if(q.rest)for(let [b,p,r,s] of q.rest){b.position.copy(p);b.quaternion.copy(r);b.scale.copy(s)}q.body.updateWorldMatrix(true,true)}
function animateResident(q,r,now,walking,active){if(q.childBooster)q.childBooster.visible=false;if(typeof restoreResidenceMotion==='function')restoreResidenceMotion(q);if(!q.rig)return animateProceduralResident(q,r,now,walking,active);let act=r.action,c=interactionCell(state,r),rot=r.use?.rot??0;let homeCell=Number.isInteger(r.navPos)?state.floors[np(r.navPos).f]?.[nCell(np(r.navPos))%(W*D)]:null,atHome=homeCell?.u===r.home||active&&r.use&&state.floors[r.use.f]?.[r.use.i]?.u===r.home,night=state.minute>=1140||state.minute<420;
 if(act==='睡眠'&&atHome&&!r.outside)q.nightwearLatched=true;
 if(!atHome||r.outside||!night&&act!=='睡眠')q.nightwearLatched=false;
 let sleepwear=!!(q.nightwearLatched&&atHome&&!r.outside);q.sleepwear=sleepwear;q.body.scale.set(1,1,1);q.body.rotation.set(0,0,0);q.body.position.set(0,0,0);updateResidentNightwear(q,r,sleepwear);
q.toolContact=null;q.palmContacts=null;q.togetherGrip=null;q.mealLift=0;if(q.biteFood)q.biteFood.visible=false;if(q.utensils)for(let g of Object.values(q.utensils))g.visible=false;if(q.foodPack)q.foodPack.visible=false;
if(q.props){q.props.visible=!!(active&&act==='食事'&&c?.f!=='table');if(!q.props.visible)q.props.position.set(0,0,0);}
if(q.bag){q.bag.visible=!!(walking&&['買い物','商品を選ぶ','日用品の買い物','帰宅'].includes(act)||active&&['買い物','日用品の買い物'].includes(act));q.bag.position.set(.22,.38,.05);q.bag.rotation.x=walking?Math.sin(now*.012)*.16:0;}
if(q.book){q.book.visible=!!(active&&act==='読書');q.book.position.set(0,.48,.23);q.book.rotation.x=-.25;}let seated=active&&['chair','seat','toilet','bath'].includes(r.use?.mode),sleeping=active&&act==='睡眠',interact=active&&['料理','洗濯','共用洗濯','洗面','手洗い','商品を選ぶ','食材を出す','買い物','カフェ','日用品の買い物'].includes(act);
if(sleeping){if(q.seatReady){resetRigPose(q);q.seatReady=null}q.group.rotation.y=rot;fitSleep(q,r);q.last=now;return}if(q.sleepReady){resetRigPose(q);q.sleepReady=null}if(seated){q.group.rotation.y=r.use.yaw;poseSeated(q,r,now);studioSitInteraction(q,r,now);if(typeof residenceMotionLayer==='function'&&r.use.mode!=='bath'&&r.use.mode!=='toilet'&&!['食事','カフェで食事','読書','ゲーム','在宅勤務'].includes(act))residenceMotionLayer(q,r,now,['交流会','ラウンジで交流'].includes(act)?'seat-talk':'seat');q.last=now;return}if(q.seatReady){resetRigPose(q);q.seatReady=null}let clip=walking?'Walk':['交流','寄り添う'].includes(act)&&active?'Wave':interact?'Interact':'Idle';if(clip!==q.clip){let prev=q.clips[q.clip],next=q.clips[clip];if(prev)prev.stop();if(next)next.reset().play();q.clip=clip}let dt=q.last?Math.min(.20,(now-q.last)/1000):.02;q.last=now;if(!speed&&!walking)dt=0;q.mixer.update(dt);
if(active&&r.use&&!walking)q.group.rotation.y=r.use.yaw;
if(!walking&&q.nightwearActive)q.body.position.y=-(q.nightwearFloorOffset||0);
if(walking){q.socialYaw=null;poseWalk(q,r,now);if(typeof residenceMotionLayer==='function')residenceMotionLayer(q,r,now,'walk');avoidBodyOverlap(q,r,active)}else{avoidBodyOverlap(q,r,active);q.body.updateMatrixWorld(true);if(interact){q.socialYaw=null;studioStandAction(q,r,now)}else if(active&&act==='寄り添う'){if(typeof residenceMotionLayer==='function')residenceMotionLayer(q,r,now,'talk');studioTogether(q,r,now)}else if(active&&act==='交流'){if(typeof residenceMotionLayer==='function')residenceMotionLayer(q,r,now,'talk');else studioConversation(q,r,now)}else {curlHand(q,'l',.13);curlHand(q,'r',.13);if(typeof residenceMotionLayer==='function')residenceMotionLayer(q,r,now,'idle')}}

}

// A dedicated bath-only visual: the ordinary clothed rig is hidden only once
// the resident has reached the tub. Only their head is rendered above opaque water.
function makeBathHead(q,r){
 const head=new THREE.Group(),origin=new THREE.Vector3(),bounds=new THREE.Box3();
 if(q.rig){
   q.group.updateMatrixWorld(true);let inv=q.group.matrixWorld.clone().invert();
   let threshold=q.height*.84;
   if(q.bones.head){let v=q.bones.head.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);threshold=Math.max(q.height*.78,Math.min(q.height*.89,v.y-.010))}
   q.body.traverse(o=>{
     if(!o.isMesh||!o.geometry?.attributes?.position||!o.visible)return;
     if(!o.isSkinnedMesh||/suit|shoes|clothes/i.test(o.name))return;
     const g=o.geometry,p=g.attributes.position,ind=g.index,normal=g.attributes.normal,uv=g.attributes.uv,arr=[],norm=[],uvs=[],mx=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(mx);let v=new THREE.Vector3(),n=new THREE.Vector3();
     o.skeleton?.update();
     const verts=Array.from({length:p.count},(_,i)=>{if(o.getVertexPosition)o.getVertexPosition(i,v);else v.fromBufferAttribute(p,i);return v.clone().applyMatrix4(mx)});
     let count=ind?ind.count:p.count;
     for(let i=0;i<count;i+=3){let tri=[0,1,2].map(j=>ind?ind.getX(i+j):i+j);
       if(tri.some(k=>verts[k].y<threshold))continue;
       for(let k of tri){let pos=verts[k];bounds.expandByPoint(pos);arr.push(pos.x,pos.y,pos.z);if(normal){n.fromBufferAttribute(normal,k).applyMatrix3(nm).normalize();norm.push(n.x,n.y,n.z)}if(uv)uvs.push(uv.getX(k),uv.getY(k))}
     }
     if(!arr.length)return;let geo0=new THREE.BufferGeometry();geo0.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));if(norm.length===arr.length)geo0.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));else geo0.computeVertexNormals();if(uvs.length===arr.length/3*2)geo0.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));let m=new THREE.Mesh(geo0,Array.isArray(o.material)?o.material[0]:o.material);m.userData.bathGeometry=true;head.add(m);
   });
   if(!bounds.isEmpty()){
     bounds.getCenter(origin);let size=bounds.getSize(new THREE.Vector3()),scale=Math.min(.25/Math.max(size.x,.001),(r.age<13?.195:.25)/Math.max(size.y,.001),.25/Math.max(size.z,.001));
     for(let o of head.children){o.geometry.translate(-origin.x,-bounds.min.y,-origin.z);o.geometry.scale(scale,scale,scale)}
   }
 }else if(q.parts?.head){
   const h=q.parts.head.clone(true);h.position.set(0,.04,0);h.rotation.set(0,0,0);let scale=q.baseScale?.x||1;h.scale.setScalar(scale);head.add(h)
 }
 if(!head.children.length){let skin0=mat('#d5b090'),hair=mat(r.age>=65?'#94958f':'#4e3b2a');head.add(mesh('ball',skin0,0,.10,0,.17,.21,.16),mesh('ball',hair,0,.17,-.02,.18,.12,.17))}
 head.visible=false;q.group.add(head);q.bathHead=head;return head
}
function applyBathAppearance(q,r,now,bathing){
 q.body.visible=!bathing;if(q.bathHead)q.bathHead.visible=bathing;
 if(!bathing)return;
 let head=q.bathHead;if(!head)return;
 head.position.set(0,.414+Math.sin(now*.0019+r.id)*.004,-.28);head.rotation.y=Math.sin(now*.0008+r.id)*.10;head.rotation.x=-.04;
 if(q.props)q.props.visible=false;if(q.bag)q.bag.visible=false;if(q.book)q.book.visible=false;
}

// Local-space two-link arm IK. Each target comes from the actual fixture's
// world coordinate; wrists do not use a generic pose irrespective of furniture.
function localBone(q,b){return q.group.worldToLocal(b.getWorldPosition(new THREE.Vector3()))}
function studioArm(q,side,target){
 const up=q.bones['upperarm'+side],lo=q.bones['lowerarm'+side],w=q.bones['wrist'+side];if(!up||!lo||!w)return null;
 q.group.updateMatrixWorld(true);let a=localBone(q,up),e=localBone(q,lo),h=localBone(q,w),L=a.distanceTo(e),R=e.distanceTo(h);
 if(L<.015||R<.015)return h;
 let delta=target.clone().sub(a),distance=Math.max(.01,delta.length()),dir=delta.clone().normalize();
 distance=Math.max(Math.abs(L-R)+.004,Math.min(distance,L+R-.004));
 let along=(L*L-R*R+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,L*L-along*along));let axis=new THREE.Vector3(side==='l'?1:-1,-.65,-.12);axis.addScaledVector(dir,-axis.dot(dir)).normalize();
 let elbow=a.clone().addScaledVector(dir,along).addScaledVector(axis,bend),end=a.clone().addScaledVector(dir,distance);
 aimBone(q,'upperarm'+side,'lowerarm'+side,elbow.clone().sub(a).normalize());aimBone(q,'lowerarm'+side,'wrist'+side,end.clone().sub(localBone(q,lo)).normalize());
 return localBone(q,w);
}
function localFixture(q,r,x,y,z){
 if(!r.use)return new THREE.Vector3(x,y,z);
 let c=interactionCell(state,r),a=fAnchor(c,r.use.i);let T=new THREE.Vector3(a.x+Math.cos(a.rot)*x+Math.sin(a.rot)*z,r.use.f*H+.04+y,a.z-Math.sin(a.rot)*x+Math.cos(a.rot)*z);
 q.group.updateMatrixWorld(true);return q.group.worldToLocal(T);
}
function utensil(q,kind,grip,direction){
 if(!grip)return null;
 if(!q.utensils){q.utensils={};for(let type of ['spoon','spatula']){
  let g=new THREE.Group(),m=mat(type==='spoon'?'#d2d8d5':'#424e4b','',.32);
  // Narrow handle passes through the palm grip, then extends to the bowl/blade.
  let length=type==='spoon'?.087:.153;
  let body=mesh('rounded',m,0,0,(length-.023)*.5,.010,.009,length+.010);
  let tip=mesh(type==='spoon'?'ball':'rounded',m,0,0,length,type==='spoon'?.027:.037,.009,type==='spoon'?.038:.040);
  g.add(body,tip);
  if(type==='spoon'){q.biteFood=new THREE.Group();let colors=['#f0ebd5','#bc8d54','#f1dfaf'];for(let j=0;j<5;j++){let grain=mesh('ball',mat(colors[j%3],'',.78),Math.cos(j*2.4)*.007,.008+Math.sin(j)*.003,length+Math.sin(j*2.4)*.008,.010,.007,.013);q.biteFood.add(grain)}g.add(q.biteFood);q.biteFood.visible=false;}
  g.visible=false;q.group.add(g);q.utensils[type]=g;
 }}
 let g=q.utensils[kind];g.visible=true;g.position.copy(grip);
 let d=direction.clone().normalize();g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d);
 return grip.clone().addScaledVector(d,kind==='spoon'?.087:.153);
}
function toolGrip(q,side,kind,desired,direction,normal,curl=.78){
 let dir=direction.clone().normalize(),n=normal.clone().addScaledVector(dir,-normal.dot(dir)).normalize(),length=q.handRig?.[side]?.gripLength??.048;
 let wrist=desired.clone().addScaledVector(dir,-(kind==='spoon'?.087:.153)-length).addScaledVector(n,-.010*q.height/1.15);
 let actualWrist=studioArm(q,side,wrist);
 let grip=orientHand(q,side,dir,n,curl)||actualWrist;
 let tip=utensil(q,kind,grip,dir);q.toolContact={kind,side,desired:desired.clone(),tip:tip?.clone(),grip:grip?.clone(),wristWanted:wrist.clone(),wristActual:actualWrist?.clone(),shoulder:localBone(q,q.bones['upperarm'+side]),direction:dir.clone(),normal:n.clone()};
 return tip;
}
function palmContact(q,side,point,direction,normal,curl=.3){
 let dir=direction.clone().normalize(),n=normal.clone().addScaledVector(dir,-normal.dot(dir)).normalize(),length=q.handRig?.[side]?.gripLength??.045;
 studioArm(q,side,point.clone().addScaledVector(dir,-length).addScaledVector(n,-.010*q.height/1.15));
 let contact=orientHand(q,side,dir,n,curl);
 if(contact){if(!q.palmContacts)q.palmContacts={};q.palmContacts[side]={desired:point.clone(),actual:contact.clone(),error:point.distanceTo(contact)}}return contact;
}
function smoothUnit(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function mouthPosition(q){
 // The head bone is within the actual head, not the forehead.
 let h=q.bones.head;if(!h)return new THREE.Vector3(-.02,.78,.13);
 if(q.mouthAnchor){q.group.updateMatrixWorld(true);return q.group.worldToLocal(h.localToWorld(q.mouthAnchor.clone()))}return localBone(q,h).add(new THREE.Vector3(0,-.020*q.height/1.15,.072*q.height/1.15));
}
function mealCycle(q,r,now){let t=((now*.00024+(r.id||0)*.223)%1+1)%1;if(speed===0&&Number.isFinite(q.mealPhase))return q.mealPhase;q.mealPhase=t;return t}
function studioTogether(q,r,now){
 const m=privateMomentFor(state,r),p=m&&state.residents.find(a=>m.ids.includes(a.id)&&a.id!==r.id);
 if(!m||m.stage!=='together'||!p||r.age<19||p.age<19)return;
 let partner=personMeshes.get(p.id),b=personCoord(p),self=q.group.position,delta=b.clone().sub(self),d=Math.hypot(delta.x,delta.z);
 if(d<.33||d>.84||Math.abs(delta.y)>.05)return;
 const facing=Math.atan2(delta.x,delta.z);
 q.group.rotation.y=facing;q.dir=facing;q.group.updateMatrixWorld(true);
 if(q.togetherToken!==m.started){q.togetherToken=m.started;q.togetherAt=now;}
 let elapsed=speed?Math.max(0,now-q.togetherAt):1100,
 blend=smoothUnit(elapsed/650)*smoothUnit(Math.min(1,(r.remaining||1)/1.3));
 if(partner?.visualWalking)return;
 // Two fully clothed adults share a gentle handhold in ordinary standing
 // posture. Both right palms converge from opposite directions onto the
 // same world-space anchor; no graphic private action is rendered.
 let height=Math.min(q.height,partner?.height||1.11),axis=delta.clone().setY(0).normalize();
 let mid=self.clone().add(b).multiplyScalar(.5);mid.y=self.y+height*.62+.006*Math.sin(now*.0018);
 let point=q.group.worldToLocal(mid.addScaledVector(axis,-.016));
 let rest=localBone(q,q.bones.handr).add(new THREE.Vector3(0,-.025,.015)),reach=rest.clone().lerp(point,blend);
 let palm=palmContact(q,'r',reach,new THREE.Vector3(-.12,.26,.97),new THREE.Vector3(.98,.12,.03),.40+.14*blend);
 q.togetherGrip={desired:reach.clone(),contact:palm?.clone()??null,blend};
 curlHand(q,'l',.14);rotateRigPart(q,'head',new THREE.Vector3(1,0,0),-.035);
}
function studioSitInteraction(q,r,now){
 let c=interactionCell(state,r),food=['食事','カフェで食事'].includes(r.action),time=food?mealCycle(q,r,now):0;
 if(food){
  let table=c?.f==='table',plate;
  if(table)plate=localFixture(q,r,0,.632,0);
  else{
   // A resident without a dining table holds the bowl on their lap; the
   // bowl follows the supporting hand instead of floating in front of them.
   let center=new THREE.Vector3(.03,.34+q.height*.17,.23);
   let wrist=studioArm(q,'l',center.clone().add(new THREE.Vector3(.05,-.045,-.04)));
   let support=orientHand(q,'l',new THREE.Vector3(-.20,.05,1),new THREE.Vector3(0,1,0),.27)||wrist;
   plate=support.clone().add(new THREE.Vector3(-.035,.040,.018));
   q.props.position.copy(plate.clone().sub(new THREE.Vector3(0,.597,.30)));q.props.visible=true;
  }
  let lift=time<.18?0:time<.43?smoothUnit((time-.18)/.25):time<.53?1:time<.78?1-smoothUnit((time-.53)/.25):0;
  q.mealLift=lift;
  // Real scoop, lift and hold phases. The spoon tip, not the wrist, is
  // positioned at the dish or mouth; the handle remains in the fingers.
  rotateRigPart(q,'head',new THREE.Vector3(1,0,0),.09*(1-lift)+.025);
  let mouth=mouthPosition(q),tip=plate.clone().add(new THREE.Vector3(-.017+.024*Math.sin(time*9),.008,0)).lerp(mouth,lift);
  tip.y+=Math.sin(lift*Math.PI)*.04;
  let angle=lift*Math.PI,dir=new THREE.Vector3(-.13,Math.sin(angle)*.68-.17*Math.cos(angle),Math.cos(angle));
  toolGrip(q,'r','spoon',tip,dir,new THREE.Vector3(.8,-.52,0),.76);if(q.biteFood)q.biteFood.visible=time>=.17&&time<.50;
  if(table){
   // The non-eating hand rests on the near table edge, rather than
   // reaching out over the plate throughout the bite.
   let left=plate.clone().add(new THREE.Vector3(.12,-.033,-.237));
   palmContact(q,'l',left,new THREE.Vector3(.1,-.1,1),new THREE.Vector3(0,-1,0),.16);
  }
 }else if(r.action==='読書'){
  let center=new THREE.Vector3(0,q.height*.51,.24),bookDir=new THREE.Vector3(0,.23,1);
  rotateRigPart(q,'head',new THREE.Vector3(1,0,0),.19);
  let left=studioArm(q,'l',center.clone().add(new THREE.Vector3(.085,0,0)));let right=studioArm(q,'r',center.clone().add(new THREE.Vector3(-.085,0,0)));
  orientHand(q,'l',bookDir,new THREE.Vector3(-.7,.35,0),.45);
  orientHand(q,'r',bookDir,new THREE.Vector3(.7,.35,0),.45);
  if(q.book&&left&&right){q.book.position.copy(left.clone().add(right).multiplyScalar(.5));q.book.position.add(new THREE.Vector3(0,.028,.042));q.book.rotation.set(-.31,0,0);q.book.visible=true;}
 }else if(['ゲーム','在宅勤務'].includes(r.action)&&c?.f==='desk'){
  let desk=localFixture(q,r,.13,.670,.08);rotateRigPart(q,'head',new THREE.Vector3(1,0,0),.04);
  for(let side of ['l','r']){
   let t=now*.012+(side==='l'?0:1.8),a=desk.clone().add(new THREE.Vector3(side==='l'?.08:-.08,.011*Math.sin(t),0));
   palmContact(q,side,a,new THREE.Vector3(0,-.11,1),new THREE.Vector3(0,-1,0),.23+.14*Math.sin(t));
  }
 }else {for(let side of ['l','r'])curlHand(q,side,.19);}
}
function studioStandAction(q,r,now){
 if(!r.use)return;let c=interactionCell(state,r);if(!c)return;
 // Each interaction starts from the same upright spine. Paused/sampled
 // frames must not calculate the next lean from a previously bent torso.
 if(!q.boneRestRotation)q.boneRestRotation=new Map(q.rest.map(([bone,pos,rot])=>[bone,rot]));
 for(let name of ['spine01','spine02','spine03','head']){let b=q.bones[name],base=q.boneRestRotation.get(b);if(b&&base)b.quaternion.copy(base)}
 q.group.updateMatrixWorld(true);
 let phase=now*.0021+(r.id||0)*.79,kind=r.action,target;
 if(kind==='料理'){
  let pan=localFixture(q,r,-.205,.815,.10),grip=localFixture(q,r,-.068,.823,.10);
  let near=pan.x>=0?'l':'r',far=near==='l'?'r':'l',sx=near==='l'?1:-1;
  // Reach the real burner by bending at the waist/spine, not by
  // teleporting the standing/nav position into the cabinetry.
  let initialShoulder=localBone(q,q.bones['upperarm'+near]),elbow=localBone(q,q.bones['lowerarm'+near]),wrist=localBone(q,q.bones['wrist'+near]);
  let R=initialShoulder.distanceTo(elbow)+elbow.distanceTo(wrist)+.153+(q.handRig[near]?.gripLength||.046);
  let lean=.06+clamp((pan.distanceTo(initialShoulder)-R+.055)*2.8,0,.34);
  rotateRigPart(q,'spine01',new THREE.Vector3(1,0,0),lean);
  rotateRigPart(q,'spine02',new THREE.Vector3(1,0,0),lean*.45);
  rotateRigPart(q,'head',new THREE.Vector3(1,0,0),-lean*.45);
  let tip=pan.clone().add(new THREE.Vector3(Math.sin(phase)*.055,.015,Math.cos(phase)*.035));
  let shoulder=localBone(q,q.bones['upperarm'+near]),toward=tip.clone().sub(shoulder).normalize();
  toolGrip(q,near,'spatula',tip,toward,new THREE.Vector3(-sx*.78,-.54,0),.84);
  studioArm(q,far,grip.clone().add(new THREE.Vector3(-sx*.015,.034,-.055)));
  orientHand(q,far,new THREE.Vector3(0,-.08,1),new THREE.Vector3(0,-1,0),.78);
  return;
 }
 if(kind==='洗面'||kind==='手洗い'){
  let bowl=c.f==='kitchen'?localFixture(q,r,.205,.750,.120):localFixture(q,r,0,.62,.105);
  // The basin is lower than the cooking surface. Bend through hips/spine
  // and lower the shoulders, then align each hand with the actual water.
  let shoulder=localBone(q,q.bones.upperarml),elbow=localBone(q,q.bones.lowerarml),wrist=localBone(q,q.bones.wristl),reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist)+(q.handRig.l?.gripLength||.046);
  let lean=.055+clamp((shoulder.distanceTo(bowl)-reach+.018)*3.4,0,.30);
  rotateRigPart(q,'spine01',new THREE.Vector3(1,0,0),lean);
  rotateRigPart(q,'spine02',new THREE.Vector3(1,0,0),lean*.45);
  rotateRigPart(q,'head',new THREE.Vector3(1,0,0),-.09);
  for(let side of ['l','r']){let sign=side==='l'?1:-1,point=bowl.clone().add(new THREE.Vector3(sign*.041,.017*(side==='l'?Math.sin(phase):Math.cos(phase)),-.012)),dir=point.clone().sub(localBone(q,q.bones['upperarm'+side])).normalize();
   palmContact(q,side,point,dir,new THREE.Vector3(-sign*.86,-.30,0),.32);
  }return;
 }
 if(kind==='食材を出す')target=localFixture(q,r,-.23,.93,.35);
 if(kind==='洗濯'||kind==='共用洗濯')target=localFixture(q,r,-.15,.58,.34);
 if(kind==='商品を選ぶ')target=localFixture(q,r,Math.sin(phase)*.10,.74,.31);
 if(['買い物','カフェ','日用品の買い物'].includes(kind))target=localFixture(q,r,.05,.78,.31);
 if(!target)return;
 let hand=studioArm(q,'r',target.clone().add(new THREE.Vector3(-.02,.018*Math.sin(phase),-.040)));studioArm(q,'l',target.clone().add(new THREE.Vector3(.115,-.10,-.07)));
 let grip=orientHand(q,'r',new THREE.Vector3(0,-.07,1),new THREE.Vector3(.52,-.61,0),kind==='洗濯'||kind==='共用洗濯'?.22:.69)||hand;
 orientHand(q,'l',new THREE.Vector3(0,-.13,1),new THREE.Vector3(0,-1,0),.28);
 if(kind==='食材を出す'&&r.remaining<=2&&grip){if(!q.foodPack){q.foodPack=new THREE.Group();q.foodPack.add(mesh('rounded',mat('#e0cab0'),0,.015,.04,.12,.065,.12),mesh('rounded',mat('#af6552'),0,.052,.04,.10,.018,.10));q.group.add(q.foodPack)}q.foodPack.visible=true;q.foodPack.position.copy(grip);}
}
function studioConversation(q,r,now){
 let t=now*.0018+(r.id||0)*.61;
 rotateRigPart(q,'head',new THREE.Vector3(0,1,0),Math.sin(t*.7)*.075);
 let speak=(Math.sin(t)+1)*.5,y=q.height*(.43+.10*speak);
 let target=new THREE.Vector3(-q.height*.11,y,.16+.03*Math.sin(t));
 studioArm(q,'r',target);orientHand(q,'r',new THREE.Vector3(.12,.20,1),new THREE.Vector3(.75,.48,0),.22);
 curlHand(q,'l',.15);
}
// Real CC0 ARKit-style facial deformation, not a drawn face overlay. The
// same high-resolution skin, eyelashes and eyebrows share their facial units;
// low-distance models intentionally retain the cheaper neutral face.
function animateResidentFace(q,r,now,active){
 if(!q.rig)return;let sleep=active&&r.action==='睡眠',period=3900+(Math.abs(r.id||0)%7)*377,ph=((now+(r.id||0)*773)%period+period)%period;
 let blink=sleep?1:ph<180?Math.sin(Math.PI*ph/180)**1.1:0;
 let smile=.022+.028*(.5+.5*Math.sin(now*.0011+r.id)),jaw=0,pucker=0,brow=0;
 if(active&&['在宅勤務','読書','料理'].includes(r.action)){smile=.009;brow=.048*(.5+.5*Math.sin(now*.0017+r.id))}
 if(active&&r.action==='入浴'){smile=.083;blink=Math.max(blink,.32+.23*Math.sin(now*.0013))}
 if(active&&['交流','寄り添う','交流会','ラウンジで交流'].includes(r.action)){
  let t=now*.0063+(r.id||0)*.81;
  jaw=.045+.17*Math.pow(Math.max(0,Math.sin(t)),1.8);smile=.10+.12*Math.max(0,Math.sin(t*.27));brow=.08*Math.max(0,Math.sin(t*.34));
 }else if(active&&['食事','カフェで食事'].includes(r.action)){
  let meal=mealCycle(q,r,now);
  jaw=meal>.40&&meal<.53?.15*Math.sin((meal-.40)/.13*Math.PI):meal>=.53?.045+.055*Math.max(0,Math.sin((meal-.53)*Math.PI*13)):.015;
  pucker=meal>.53?.040*Math.max(0,Math.sin((meal-.53)*Math.PI*13)):.012;smile=.028;
 }else if(active&&r.action==='テレビ')smile=.055+.045*Math.max(0,Math.sin(now*.0013+r.id));
 if(sleep){jaw=smile=pucker=brow=0}
 let values={eyeBlinkLeft:blink,eyeBlinkRight:blink,mouthSmileLeft:smile,mouthSmileRight:smile,jawOpen:jaw,mouthPucker:pucker,browInnerUp:brow};let changed=0;
 for(let m of [...q.meshLOD.map(o=>o.mesh),...(q.nightwearMeshes||[])]){
  let dic=m.morphTargetDictionary,w=m.morphTargetInfluences;if(!dic||!w)continue;
  for(let [n,v] of Object.entries(values))if(dic[n]!==undefined){w[dic[n]]=v;changed++}
 }
 q.faceValues={...values,applied:changed};
}
