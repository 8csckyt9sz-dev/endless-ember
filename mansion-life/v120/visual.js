'use strict';
/* WebGL exterior, architectural section and build plan share the very same scene. */
const M=2.2, H=2.24, V=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0);
let world=document.getElementById('world'),renderer;try{renderer=new THREE.WebGLRenderer({canvas:world,antialias:true,powerPreference:'low-power',alpha:false});}catch(err){let replacement=world.cloneNode(false);world.replaceWith(replacement);world=replacement;renderer=new SoftwareRenderer(world);console.info('3D software rendering enabled');}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.9));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;if(renderer.shadowMap){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;}
const scene=new THREE.Scene(),orthoCamera=new THREE.OrthographicCamera(-16,16,12,-12,.1,200),interiorCamera=new THREE.PerspectiveCamera(42,1,.08,200);let camera=orthoCamera;const skyCanvas=document.createElement('canvas');skyCanvas.width=1024;skyCanvas.height=768;
const sc=skyCanvas.getContext('2d'),sg=sc.createLinearGradient(0,0,0,768);
sg.addColorStop(0,'#8eadc1');sg.addColorStop(.46,'#d8dfdd');sg.addColorStop(.70,'#e6ddd0');sg.addColorStop(1,'#a2aea8');sc.fillStyle=sg;sc.fillRect(0,0,1024,768);
let randSky=1278;function sr(){randSky=Math.imul(randSky,1664525)+1013904223>>>0;return randSky/4294967296}
for(let layer=0;layer<3;layer++){let x=-18;while(x<1040){let w=26+sr()*75,h=52+sr()*140*(layer+1)/3,y=465-h+layer*11;sc.fillStyle=['#9eb3bb55','#9aa9ae77','#8e9eaa99'][layer];sc.fillRect(x,y,w,h);sc.fillStyle='#7d919833';sc.fillRect(x+w*.76,y,w*.24,h);if(layer){sc.fillStyle='#d8ddd436';for(let a=x+6;a<x+w-4;a+=8)for(let b=y+7;b<y+h-5;b+=13)sc.fillRect(a,b,3.5,5.5);}if(sr()>.7){sc.fillStyle='#8597a355';sc.fillRect(x+w*.6,y-14,w*.13,14)}x+=w+3+sr()*19}}
let skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;scene.background=skyTexture;scene.fog=new THREE.Fog('#c4d5d1',70,135);
const hemi=new THREE.HemisphereLight(0xf2f7ff,0xb6a18b,1.18);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffecd4,2.15);sun.position.set(-8,19,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-15;sun.shadow.camera.right=15;sun.shadow.camera.top=19;sun.shadow.camera.bottom=-15;sun.shadow.camera.near=.5;sun.shadow.camera.far=80;sun.shadow.bias=-.0005;sun.shadow.normalBias=.013;scene.add(sun);const fill=new THREE.DirectionalLight(0xf9e9d4,.72);fill.position.set(10,12,-18);scene.add(fill);const roomFill=new THREE.DirectionalLight(0xfff0d7,.65);roomFill.position.set(8,6,21);scene.add(roomFill);
function studioLeafGeometry(){
 let p=[0,0,-.5,-.5,0,-.06,0,.08,0,.5,0,-.06,-.37,0,.22,0,.055,.25,.37,0,.22,0,0,.5],idx=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6],g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function studioDuvetGeometry(){
 const verts=[],uv=[],ids=[],NX=16,NZ=24;
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
  let x=i/NX*2-1,z=j/NZ*2-1,edge=Math.max(Math.abs(x),Math.abs(z)),wave=.065*Math.sin(x*9+z*3)*Math.sin(z*8);
  let h=.48-.29*Math.pow(edge,7)+wave*(.3+.7*Math.pow(edge,3));
  verts.push(x*.5,h-.25,z*.5);uv.push(i/NX,j/NZ);
  if(i&&j){let k=j*(NX+1)+i;ids.push(k-NX-2,k-1,k,k-NX-2,k,k-NX-1)}
 }
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g
}
const geo={plane:new THREE.PlaneGeometry(1,1),box:new THREE.BoxGeometry(1,1,1),ball:new THREE.SphereGeometry(.5,20,14),cyl:new THREE.CylinderGeometry(.5,.5,1,20),cone:new THREE.ConeGeometry(.5,1,12),caps:new THREE.CapsuleGeometry(.5,1,4,8),rounded:roundedGeometry(),lampShade:new THREE.LatheGeometry([[-.0,-.5],[.498,-.5],[.495,-.47],[.326,.475],[.326,.5],[.305,.5],[.306,.465],[.472,-.465],[0,-.465]].map(([x,y])=>new THREE.Vector2(x,y)),36),duvet:studioDuvetGeometry(),leaf:studioLeafGeometry(),torus:new THREE.TorusGeometry(.39,.11,10,28)};
const materials=new Map(),surfaceTextures=new Map();
async function prepareSurfaceTextures(){if(renderer.isSoftware)return;await Promise.all(Object.entries(window.MATERIAL_TEXTURES||{}).map(async([k,d])=>{try{let src=new Image(),normal=new Image();src.src=d.diff;normal.src=d.normal;await Promise.all([src.decode(),normal.decode()]);let n=new THREE.Texture(normal);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.anisotropy=4;n.needsUpdate=true;surfaceTextures.set(k,{src,n})}catch(e){console.warn('surface texture',k,e)}}));for(let m of materials.values()){let t=surfaceTextures.get(m.userData.kind);if(!t)continue;let old=m.map;m.map=texture(m.userData.kind,m.userData.base);m.normalMap=t.n;m.normalScale.setScalar(({paint:.015,fabric:.09,wood:.14,woodpanel:.07,tile:.18,concrete:.1})[m.userData.kind]||.12);m.needsUpdate=true;old?.dispose();}}
function texture(kind,palette){const cv=document.createElement('canvas');cv.width=cv.height=512;let c=cv.getContext('2d');c.scale(2,2);let col=palette||'#c4ac8d';c.fillStyle=col;c.fillRect(0,0,256,256);let real=surfaceTextures.get(kind);if(real&&kind!=='tile'&&kind!=='rug'){c.globalCompositeOperation='multiply';c.drawImage(real.src,0,0,256,256);let tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;}let seed=663;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
if(kind==='wood'){for(let y=0;y<256;y+=18){let off=((Math.floor(y/18)%4)*57)%256;for(let x=-off;x<256;x+=256){c.fillStyle='rgba('+(r()>.5?'247,226,198':'78,48,27')+','+(.03+r()*.12)+')';c.fillRect(x,y,256,18);c.fillStyle='#61462f50';c.fillRect(x,y,256,.8);c.fillRect(x,y,.7,18);for(let n=0;n<9;n++){let z=y+r()*18;c.strokeStyle='rgba(70,45,25,'+(.015+r()*.07)+')';c.beginPath();c.moveTo(x,z);c.bezierCurveTo(x+72,z-1.2,x+164,z+1.3,x+256,z);c.stroke()}}}}
if(kind==='tile'){for(let x=0;x<256;x+=85.333)for(let y=0;y<256;y+=85.333){c.fillStyle=r()>.5?'#ffffff0c':'#30384608';c.fillRect(x,y,85.333,85.333);c.strokeStyle='#6b77763e';c.lineWidth=1.4;c.strokeRect(x,y,85.333,85.333)}}
if(kind==='fabric'){for(let i=0;i<10000;i++){c.fillStyle=r()>.5?'#ffffff16':'#28211a19';c.fillRect(Math.floor(r()*256),Math.floor(r()*256),2,1)}}
if(kind==='paint'){for(let i=0;i<1600;i++){c.fillStyle=r()>.5?'#ffffff09':'#4a3c3009';c.fillRect(r()*256,r()*256,1,1)}}
if(kind==='concrete'){for(let i=0;i<2000;i++){c.fillStyle=r()>.5?'#ffffff10':'#3d383515';c.fillRect(r()*256,r()*256,1+r()*4,1+r()*4)}}
if(kind==='rug'){for(let k=0;k<256;k+=3){c.fillStyle=k%9?'#ffffff0b':'#2f34311d';c.fillRect(0,k,256,1)}c.strokeStyle='#eee1c9';c.lineWidth=4;c.strokeRect(13,13,230,230);c.lineWidth=1.5;c.strokeRect(23,23,210,210);for(let x=30;x<238;x+=28)for(let y=30;y<238;y+=28){c.fillStyle='#e8ddc372';c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fill()}}
let t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function mat(col,kind='',rough=.78){const k=col+'|'+kind+'|'+rough;if(!materials.has(k)){let m=new THREE.MeshStandardMaterial({color:kind?'#ffffff':col,map:kind?texture(kind,col):null,roughness:rough,metalness:rough<.3?.45:0});m.userData={base:col,kind};let t=surfaceTextures.get(kind);if(t){m.normalMap=t.n;m.normalScale.setScalar(({paint:.015,fabric:.09,wood:.14,woodpanel:.07,tile:.18,concrete:.1})[kind]||.12)}materials.set(k,m);}return materials.get(k)}
const glassMat=new THREE.MeshStandardMaterial({color:'#88a7b7',roughness:.21,metalness:.12,emissive:'#dcb56a',emissiveIntensity:.02,transparent:false});
const wallM=mat('#d2cec4','paint'),floorM=mat('#48565c','concrete'),frameM=mat('#3d403e'),trimM=mat('#9a9183'),white=mat('#efeae0'),dark=mat('#303a3a'),metal=mat('#b9c0c0','',.24),wood=mat('#ad8359','wood'),black=mat('#252c29'),skin=mat('#d3a47e'),green=mat('#467159'),paver=mat('#c7c1b4','concrete');
const styles=[{wood:'#c5ac8d',sofa:'#a9a698',wall:'#e9e5db',rug:'#7d857e'},{wood:'#b09b80',sofa:'#777c77',wall:'#e6e5de',rug:'#9c8d7f'},{wood:'#b6a38d',sofa:'#9b9b97',wall:'#e2e4e1',rug:'#788891'},{wood:'#c7b69d',sofa:'#b5a495',wall:'#ece6df',rug:'#877d72'}];
let structure=new THREE.Group(),peopleGroup=new THREE.Group(),floatGroup=new THREE.Group(),doorGroup=new THREE.Group(),activityGroup=new THREE.Group();scene.add(structure,peopleGroup,floatGroup,doorGroup,activityGroup);let doorLeaves=[],applianceDoors=[],activityMeshes=new Map();
let floorCutActive=false;let focusRoom=0;let state=null,view3='3d',pickedFloor=1,exterior=false,angle=Math.PI/2,zoom=1,target=new THREE.Vector3(W/2,H*.8,D/2),camTilt=.57,sectionBack=true,faceIndex=2,selectedUnit=0,selectedPerson=0,ghost=[],buildMode=false,lastFrame=0,renderDirty=true,sceneKey='',personMeshes=new Map(),staffMeshes=new Map(),labels=[],gridPick=[],lastTickAt=performance.now();let width=0,height=0,scaleBase=16;
let fixtureBatch=null,cutFixtures=[],bedCoverDrawing=false;let batch=new Map(),obj=new THREE.Object3D(),furnishingNow=false,architecturalEdges=[],shapeEdges=new Map();
function addShape(shape,m,x,y,z,w,h,d,ry=0,rx=0,rz=0){if(w<=.0001||h<=.0001||d<=.0001)return;let k=shape+':'+m.uuid;if(!batch.has(k))batch.set(k,{shape,m,items:[]});obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();batch.get(k).items.push(Object.assign(obj.matrix.clone(),{fixtureBatch,bedCover:bedCoverDrawing||shape==='realDuvet'}));if(furnishingNow&&!renderer.isSoftware&&(shape==='box'||shape==='rounded')&&Math.max(w,h,d)>.24&&Math.min(w,h,d)>.035)architecturalEdges.push([shape,obj.matrix.clone()])}
function box(x,y,z,w,h,d,m,ry=0){addShape('box',m,x,y,z,w,h,d,ry)}
function ball(x,y,z,w,h,d,m){addShape('ball',m,x,y,z,w,h,d)}
function cyl(x,y,z,w,h,d,m,ry=0,rx=0,rz=0){addShape('cyl',m,x,y,z,w,h,d,ry,rx,rz)}
function makeBatch(group){for(let b of batch.values()){const ms=new THREE.InstancedMesh(geo[b.shape],b.m,b.items.length);b.items.forEach((v,j)=>{ms.setMatrixAt(j,v);if(v.fixtureBatch)v.fixtureBatch.instances.push([ms,j,v])});ms.instanceMatrix.needsUpdate=true;ms.frustumCulled=false;ms.castShadow=group===structure&&!b.m.transparent;ms.receiveShadow=!b.m.transparent;group.add(ms)}batch=new Map()}
function clearGroup(g){for(let o of [...g.children]){g.remove(o);if(o.isInstancedMesh)o.dispose?.();if(o.userData.ghostMat||o.userData.ownedMat)o.material.dispose();if(o.userData.ownedGeometry)o.geometry.dispose()}}function insideEdgesWanted(){return !exterior&&view3!=='plan'}
function tileMaterial(c,sty){if(['bed','living','study'].includes(c.r))return mat(sty.wood,'wood');if(['bath','toilet'].includes(c.r))return mat('#c2d7d4','tile');if(c.r==='kitchen')return mat('#d6d0bc','tile');if(c.r==='entry'||c.r==='hall')return mat('#b3aaa0','tile');if(c.r==='store')return mat('#e1d9ba','tile');return floorM}
// Three botanical silhouettes, built as instanced meshes rather than
// polygon spheres: branching trunk + leaf-bearing fine twigs. Each crown
// cluster is one prebuilt mesh (~900 triangles), independent of camera.
function botanicalCluster(seed,detail=true){
 const v=[],uv=[],idx=[];let rng=seed;
 const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 for(let branch=0;branch<(detail?12:8);branch++){
  const a=branch*2.39996,dy=rand()*.65-.22,rr=.13+rand()*.21,root=new THREE.Vector3(Math.cos(a)*rr,dy,Math.sin(a)*rr);
  for(let j=0;j<(detail?13:9);j++){
   const u=rand()*Math.PI*2,rad=.10+rand()*.145,center=root.clone().add(new THREE.Vector3(Math.cos(u)*rad,(rand()-.45)*.23,Math.sin(u)*rad));
   const axis=new THREE.Vector3(Math.cos(u),.22+rand()*.5,Math.sin(u)).normalize(),side=new THREE.Vector3(-Math.sin(u),.10,Math.cos(u)).normalize(),n=new THREE.Vector3().crossVectors(axis,side).normalize();
   const l=(.105+rand()*.065)*(detail?1:1.22),w=l*(.31+rand()*.16),k=v.length/3;
   const vertex=(x,y,z)=>{let p=center.clone().addScaledVector(axis,x).addScaledVector(side,y).addScaledVector(n,z);v.push(...p.toArray());uv.push(.5+x/l,.5+y/(w*2))};
   vertex(-l*.5,0,0);vertex(-l*.15,-w*.72,0);vertex(l*.19,-w*.68,-.008);vertex(l*.5,0,0);vertex(l*.19,w*.68,-.008);vertex(-l*.15,w*.72,0);vertex(0,0,.025);
   for(let b=0;b<6;b++)idx.push(k+6,k+b,k+(b+1)%6);
  }
 }
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
geo.botanicA=botanicalCluster(67);geo.botanicB=botanicalCluster(235);geo.botanicC=botanicalCluster(338);geo.botanicALow=botanicalCluster(67,false);geo.botanicBLow=botanicalCluster(235,false);geo.botanicCLow=botanicalCluster(338,false);
geo.branch=new THREE.CylinderGeometry(.14,.50,1,8,1);
function tree(x,z,h=2){
 const bark=mat('#6e6454','woodpanel'),greens=['#365239','#537346','#6c8a4d','#7d925b','#8ca16c'].map(v=>{let m=mat(v);m.side=THREE.DoubleSide;return m}),names=['botanicA','botanicB','botanicC'].map(k=>zoom>=2.5?k:k+'Low');
 const seed=Math.sin(x*17+z*11);
 addShape('branch',bark,x,h*.39,z,.155,h*.78,.155);
 for(let k=0;k<6;k++){
  let a=k*2.399+seed,dx=Math.cos(a),dz=Math.sin(a),radius=h*(.13+(k%3)*.045),tipY=h*(.57+(k%4)*.090);
  let start=new THREE.Vector3(x,h*(.29+k%2*.10),z),end=new THREE.Vector3(x+dx*radius,tipY,z+dz*radius),v=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5),q=new THREE.Quaternion().setFromUnitVectors(Y,v.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q,'XYZ');
  addShape('branch',bark,mid.x,mid.y,mid.z,.081,v.length(),.081,e.y,e.x,e.z);
  for(let j=0;j<3;j++){
    let phi=j*2.399+k*1.2,rr=h*(.080+.018*(j%2)),sz=h*(.35+.06*((j+k)%3)),cx=end.x+Math.cos(phi)*rr,cz=end.z+Math.sin(phi)*rr,cy=tipY+.08+Math.sin(j*2.1)*h*.075;
    let v=new THREE.Vector3(cx-end.x,cy-tipY,cz-end.z),q=new THREE.Quaternion().setFromUnitVectors(Y,v.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q,'XYZ');
    addShape('branch',bark,end.x+v.x*.5,tipY+v.y*.5,end.z+v.z*.5,.031,v.length(),.031,e.y,e.x,e.z);
    addShape(names[(j+k)%3],greens[(j+k)%5],cx,cy,cz,sz,sz*.85,sz*.92,phi,j*.13);
  }
 }
}

function ground(){box(W/2,-.26,D/2,W+(exterior?55:faceIndex%2?12:55),.4,D+(exterior?55:faceIndex%2?55:12),mat('#8c9b79','concrete'));box(W/2,-.02,D/2,W+3,.11,D+3,mat('#b0b2ac','tile'));box(W/2,-.008,-2.8,W+90,.10,.85,mat('#c9c9bd','tile'));box(W/2,-.1,-5.7,W+90,.18,4.8,mat('#575e62','concrete'));for(let x=-6;x<W+6;x+=2.1)box(x+.7,.004,-5.7,1.25,.016,.05,white);
for(let x=-2;x<W+3;x+=3.1){if(exterior)tree(x,D+2.3,1.8+(x%2)*.16);box(x,-.02,D+.75,2.55,.1,.6,mat('#626b64','concrete'))}
for(let z of [1.6,4.2,7.7,10.4]){box(-1.05,.04,z,1.25,.16,1.5,mat('#b8b4a7','concrete'));for(let k of [-.35,0,.35])ball(-1.05+k,.22,z,.40,.38,.66,mat('#77925e'));if(exterior)tree(-1.05,z,1.65+(z%3)*.15)}
for(let x=2;x<W;x+=3){box(x,.04,-1.24,2.1,.08,.08,white);box(x-1.06,.04,-.6,.055,.05,1.4,white)}
if(exterior)for(let i=0;i<3;i++){let x=3+i*5.3,z=-1.35;let col=mat(['#6f838c','#a16c59','#e3ded4'][i]);box(x,.26,z,1.45,.36,.68,col);box(x+.12,.48,z,.72,.23,.62,col);box(x-.19,.51,z,.18,.18,.59,glassMat);box(x+.47,.51,z,.16,.18,.59,glassMat);for(let dx of [-.47,.48])for(let dz of [-.36,.36])cyl(x+dx,.15,z+dz,.31,.10,.31,black,0,Math.PI/2);box(x-.73,.27,z,.06,.13,.5,white)}
// Actual surrounding courtyard, paved access and bike stands. No static picture.
if(exterior){
let concrete=mat('#d0cac0','concrete'),brick=mat('#b5a38b','tile'),steel=mat('#8e9d9e','',.28),leaf=mat('#527b51'),bench=mat('#856749','wood');
box(W/2,.007,D+1.68,W+.35,.055,1.05,brick);
box(-.92,.012,HALL+.5,1.84,.08,2.02,concrete);
for(let a of [HALL-.42,HALL+1.42])box(-1.63,.94,a,.08,1.92,.08,steel);
box(-.86,1.92,HALL+.5,1.77,.12,2.1,mat('#354e58'));
box(-.60,.53,HALL-1.22,.52,1.06,.34,mat('#767f80','',.35));for(let k=0;k<4;k++)box(-.89,.24+k*.22,HALL-1.22,.035,.13,.27,mat('#d3d5cb'));
for(let x of [2.5,7.7,12.4]){
box(x,.10,D+2.25,1.55,.20,.71,mat('#b7b1a2','concrete'));
for(let a of [-.48,0,.48]){ball(x+a,.33,D+2.24,.46,.35,.46,leaf);for(let d of [-.14,.14])ball(x+a+d,.54,D+2.24,.12,.12,.12,mat(['#d4a955','#d88f7b','#e3c6a1'][Math.abs(Math.floor(x))%3]));}
}
for(let x of [5.1,10.3]){box(x,.42,D+1.75,1.13,.085,.39,bench);for(let a of [-.43,.43])box(x+a,.20,D+1.75,.075,.39,.35,steel);box(x,.67,D+1.93,1.13,.28,.07,bench)}
let cz=D+.48;for(let a=0;a<3;a++){let x=W-1.25-a*.52;for(let z of [cz-.22,cz+.22]){cyl(x,.155,z,.31,.055,.31,mat('#333d3b'),0,0,Math.PI/2);cyl(x,.155,z,.20,.065,.20,steel,0,0,Math.PI/2)}box(x,.24,cz,.050,.045,.32,mat(['#b97046','#476f80','#9b8c72'][a]));box(x,.39,cz-.1,.029,.17,.032,steel);box(x,.46,cz-.1,.22,.028,.03,steel);box(x,.36,cz+.08,.15,.035,.09,mat('#434745'));}
}
for(let x of [0.3,W-.3]){cyl(x,1.0,-2.4,.07,2,.07,metal);box(x+.18,1.99,-2.4,.44,.09,.20,white)}
}
function furniture3(c,x,z,y,sty){const r=(c.rot||0)*Math.PI/2,cos=Math.cos(r),sin=Math.sin(r);let B=(a,b,d,w,h,l,m)=>addShape('rounded',m,x+a*cos+d*sin,y+b,z-a*sin+d*cos,w,h,l,r),S=(a,b,d,w,h,l,m)=>ball(x+a*cos+d*sin,y+b,z-a*sin+d*cos,w,h,l,m),C=(a,b,d,w,h,l,m)=>cyl(x+a*cos+d*sin,y+b,z-a*sin+d*cos,w,h,l,m);let sofa=mat(sty.sofa,'fabric'),bed=mat('#f0e5d6','fabric'),blanket=mat(sty.sofa,'fabric'),cab=mat(sty.wood,'wood');let legs=(w,l,b)=>{for(let a of [-w/2,w/2])for(let d of [-l/2,l/2])B(a,b/2,d,.065,b,.065,wood)};
switch(c.f){case 'bed':{let L=bedLength(c);B(0,.14,0,.77,.28,L-.02,wood);B(0,.29,.015,.74,.14,L-.12,bed);B(0,.44,-L/2+.055,.79,.56,.075,wood);B(0,.36,.15,.70,.035,L-.46,blanket);S(0,.39,-L/2+.19,.52,.08,.23,white);break;}
case 'sofa':case 'bench':B(0,.12,0,.85,.12,.62,wood);B(0,.24,0,.85,.18,.65,sofa);B(0,.45,-.29,.85,.50,.12,sofa);for(let a of [-.29,0,.29])B(a,.35,.04,.26,.09,.49,sofa);for(let a of [-.42,.42])B(a,.40,.02,.10,.25,.64,sofa);S(-.25,.49,-.14,.19,.25,.09,mat('#dbccab','fabric'));S(.25,.47,-.15,.20,.22,.10,mat('#b4a57e','fabric'));break;
case 'table':case 'desk':legs(.66,.51,.48);B(0,.49,0,.82,.085,.68,wood);if(c.f==='table'){B(.13,.548,0,.32,.022,.29,mat('#eee4d0'));C(.13,.565,0,.16,.022,.16,white);B(-.32,.22,.22,.25,.07,.27,cab);B(-.32,.38,.33,.25,.3,.05,cab);for(let a of [-.4,-.24])B(a,.11,.22,.038,.22,.04,wood)}else{B(.02,.55,-.18,.28,.042,.18,black);B(.02,.72,-.24,.36,.25,.055,dark);B(-.27,.56,.1,.13,.045,.21,mat('#e7dbad'));}break;
case 'chair':legs(.28,.28,.26);B(0,.28,0,.4,.09,.42,cab);B(0,.46,-.19,.4,.31,.07,cab);break;
case 'kitchen':B(0,.36,0,.93,.7,.78,cab);B(0,.74,0,.95,.09,.8,mat('#e1dcd2','concrete'));for(let a of [-.27,0,.27]){B(a,.36,.40,.26,.57,.05,mat('#d6cbb5'));B(a,.56,.435,.12,.027,.03,metal)}B(.12,.795,-.01,.39,.018,.43,black);for(let a of [.015,.22])for(let d of [-.13,.13])C(a,.811,d,.13,.018,.13,metal);B(-.29,.79,.06,.25,.026,.4,metal);B(-.29,.805,.06,.18,.016,.30,mat('#819693'));C(-.29,.90,-.13,.045,.23,.045,metal);break;
case 'fridge':B(0,.61,0,.63,1.14,.64,metal);B(0,.85,.335,.63,.65,.055,white);B(0,.30,.335,.63,.43,.055,white);B(-.21,.83,.375,.035,.28,.04,metal);B(-.21,.34,.375,.035,.20,.04,metal);break;
case 'bath':B(0,.16,0,.86,.32,.91,white);B(0,.33,0,.67,.025,.72,mat('#a6ccd0'));for(let a of [-.38,.38])B(a,.37,0,.10,.10,.91,white);for(let d of [-.41,.41])B(0,.37,d,.78,.10,.09,white);C(.26,.44,-.28,.048,.13,.048,metal);break;
case 'toilet':B(0,.12,.03,.25,.22,.30,white);S(0,.27,.05,.40,.24,.49,white);S(0,.36,.085,.29,.06,.34,mat('#adc6c5'));B(0,.42,-.22,.41,.27,.16,white);break;
case 'sink':B(0,.26,0,.58,.52,.45,white);B(0,.54,0,.69,.075,.52,metal);B(0,.58,.01,.51,.02,.38,mat('#d5e4e6'));C(0,.65,-.15,.045,.17,.045,metal);B(0,.91,-.22,.55,.5,.05,glassMat);break;
case 'washer':B(0,.40,0,.62,.8,.65,white);B(0,.63,.343,.62,.09,.03,mat('#969f9d'));S(0,.36,.34,.43,.43,.08,metal);S(0,.36,.386,.32,.32,.052,mat('#405e67','',.2));break;
case 'wardrobe':B(0,.67,0,.85,1.34,.56,cab);for(let a of [-.21,.21]){B(a,.67,.3,.39,1.28,.055,mat('#d4c9b9'));B(a+(a<0?.12:-.12),.7,.34,.024,.18,.04,metal)}break;
case 'tv':B(0,.20,0,.89,.37,.48,cab);B(0,.61,-.09,.79,.45,.06,black);B(0,.61,-.055,.72,.38,.012,mat('#29454f','',.22));B(0,.40,-.06,.30,.035,.25,black);break;
case 'shelf':{let kind=unitAt(state,c.u)?.kind;
if(kind==='cafe'){
 B(0,.33,0,.92,.64,.56,mat('#a0805d','woodpanel'));B(0,.68,0,.94,.06,.58,mat('#d8ccaf','concrete'));
 B(0,.90,-.22,.91,.38,.045,mat('#7c999b','',.31));for(let a of [-.45,.45])B(a,.90,0,.04,.38,.50,artMetal);
 for(let j=0;j<2;j++){B(0,.71+j*.175,0,.85,.025,.43,mat('#d3c7a9'));for(let i=0;i<5;i++){let a=-.33+i*.16;S(a,.75+j*.175,.06,.11,.075,.12,mat(['#c9934b','#b87f4c','#e6bb78','#a46b43','#d6ba90'][i]));}}
 B(0,1.07,0,.94,.035,.53,mat('#8d9692','',.43));break;}
 B(0,.66,-.25,.92,1.32,.07,cab);for(let a of [-.44,.44])B(a,.66,.0,.05,1.32,.56,mat('#8b9790'));for(let j=0;j<5;j++){let y0=.08+j*.25;B(0,y0,0,.91,.055,.55,mat('#e2dfd1'));B(0,y0+.008,.284,.91,.04,.018,mat('#627b72'));for(let i=0;i<5;i++){let a=-.34+i*.17;let m=mat(['#dda64e','#7fb0a0','#c76755','#ece3ca','#668da7'][(i+j)%5]);if((i+j)%3===0){C(a,y0+.095,.1,.095,.14,.095,m);C(a,y0+.17,.1,.082,.025,.082,white);B(a,y0+.095,.152,.067,.045,.010,mat('#f0e8cf'));}else{B(a,y0+.098,.15,.115,.15,.15,m);B(a,y0+.12,.23,.09,.04,.009,white)}B(a,y0+.009,.298,.12,.026,.010,white)}}break;}
case 'register':case 'counter':{let café=unitAt(state,c.u)?.kind==='cafe';B(0,.32,0,.92,.64,.76,café?mat('#9b7852','woodpanel'):cab);B(0,.67,0,.96,.08,.80,mat(café?'#d3c0a0':'#e0d5bd','concrete'));
if(c.f==='register'){B(.20,.81,-.14,.31,.24,.21,dark);B(.20,.81,-.02,.24,.15,.018,glassMat);B(-.20,.73,.12,.31,.025,.31,metal);B(-.25,.75,-.18,.15,.035,.17,dark);for(let j=0;j<3;j++)for(let i=0;i<3;i++)B(-.30+i*.047,.775,-.24+j*.045,.027,.01,.025,white);}
else if(café){B(0,.86,-.14,.36,.28,.34,metal);B(0,.91,.04,.32,.13,.035,dark);B(-.12,.76,.12,.06,.08,.06,white);B(.13,.76,.12,.06,.08,.06,white);B(.30,.76,-.15,.11,.12,.13,mat('#88633f'));}
break;}
case 'rug':B(0,.018,0,.95,.025,.95,mat(sty.rug,'rug'));break;
case 'lamp':C(0,.05,0,.25,.10,.25,metal);C(0,.53,0,.035,.96,.035,metal);S(0,1.04,0,.38,.31,.38,mat('#f3dda6','fabric'));break;
case 'plant':C(0,.17,0,.37,.34,.37,mat('#a97b59'));for(let i=0;i<5;i++){let a=i*1.256;S(Math.cos(a)*.19,.51+((i%2)*.15),Math.sin(a)*.19,.26,.46,.23,mat(i%2?'#5b8c60':'#3f734e'))}break;
case 'vending':B(0,.64,0,.62,1.25,.64,mat('#ab5540'));B(0,.84,.335,.47,.60,.04,glassMat);for(let i=0;i<4;i++)B(-.17+i*.115,.84,.363,.085,.18,.025,mat(['#dfb061','#e3dfcd','#62869c','#bc644d'][i]));B(0,.25,.35,.44,.18,.045,black);break;
}}
function hallFollowActive(){if(exterior||view3==='plan'||typeof follow==='undefined'||!follow||!selectedPerson)return false;let r=state?.residents.find(r=>r.id===selectedPerson);return !!r&&!r.outside&&(r.inLift||r.liftWaiting||Number.isInteger(r.navPos)&&Math.floor(np(r.navPos).z)===HALL)}
function onSlice(x,z){return faceIndex===0?(z<HALL||z===HALL&&x<=1):faceIndex===1?x>=W/2:faceIndex===2?(z>HALL||z===HALL&&x<=1):x<W/2}
function visibleFloorCount(){return state?Math.max(1,Math.min(state.floors.length,floorCutActive?pickedFloor+1:state.floors.length)):1}
function floorAllowed(f){return view3==='plan'?f===pickedFloor:f>=0&&f<visibleFloorCount()}
let sliceMemo={s:null,revision:-1,face:-1,count:-1,empty:false};
function noRoomsOnSlice(){
 if(!state)return false;
 if(sliceMemo.s!==state||sliceMemo.revision!==state.layoutRev||sliceMemo.face!==faceIndex||sliceMemo.count!==visibleFloorCount()){
  let has=false;for(const fl of state.floors.slice(0,visibleFloorCount())){for(let i=0;i<fl.length;i++){if(fl[i].u&&onSlice(...xy(i))){has=true;break}}if(has)break}
  sliceMemo={s:state,revision:state.layoutRev,face:faceIndex,count:visibleFloorCount(),empty:!has};
 }
 return sliceMemo.empty;
}
function inFront(x,z){if(hallFollowActive())return z===HALL;if(focusRoom)return true;return onSlice(x,z)||noRoomsOnSlice()}
function visibleCell(f,x,z){if(!floorAllowed(f))return false;if(focusRoom&&view3==='3d'&&!exterior){let u=unitAt(state,focusRoom);return !!u&&f===u.floor&&state.floors[f][index(x,z)].u===u.id}if(view3==='plan')return f===pickedFloor;if(view3==='3d'&&exterior)return true;return inFront(x,z)}
function edgeList(f,i){let a=state.floors[f][i],[x,z]=xy(i);return [[z>0?i-W:-1,0,-1],[x<W-1?i+1:-1,1,0],[z<D-1?i+W:-1,0,1],[x?i-1:-1,-1,0]].filter(([j])=>{let b=state.floors[f][j];return !b||b.r==='void'||a.u!==b.u||a.r!==b.r&&a.u})}
function wallEdge(x,z,y,dx,dz,h,sty,door,external,showOutside,room='living'){let mx=x+.5+dx*.5,mz=z+.5+dz*.5,alongX=dz!==0,m=external?wallM:mat(sty.wall,'paint');
function part(a,b,span,hh,m0,n=0){box(mx+(alongX?a:0)+dx*n,y+b,mz+(alongX?0:a)+dz*n,alongX?span:.105,hh,alongX?.105:span,m0)}
if(h<.25){if(door){part(-.4,h/2,.20,h,m);part(.4,h/2,.20,h,m);part(-.315,h/2,.025,h,trimM);part(.315,h/2,.025,h,trimM)}else part(0,h/2,1,h,m);return}
if(door){part(-.405,h/2,.19,h,m);part(.405,h/2,.19,h,m);if(h>1.45)part(0,(1.45+h)/2,.62,h-1.45,m);part(-.32,Math.min(h,1.45)/2,.04,Math.min(h,1.45),frameM);part(.32,Math.min(h,1.45)/2,.04,Math.min(h,1.45),frameM);if(h>1.45&&!showOutside)addDoorLeaf(mx,mz,y,dx,dz,sty,room)}
else if(external&&h>1.3&&room!=='lift'&&room!=='stairs'){
let small=['bath','toilet','entry'].includes(room),kitchen=room==='kitchen',store=room==='store',ww=small?.35:store?.87:kitchen?.58:room==='bed'?.65:.78,low=small?1.36:kitchen?1.03:store?.29:room==='bed'?.82:.38,high=small?1.84:store?1.90:room==='bed'?1.73:1.85,hh=high-low;
part(0,low/2,1,low,m);part(0,(h+high)/2,1,Math.max(.05,h-high),m);let edge=(1-ww)/2;for(let a of [-.5+edge/2,.5-edge/2])part(a,(low+high)/2,edge,hh,m);part(0,(low+high)/2,ww,hh,glassMat,.069);for(let a of [-ww/2,0,ww/2])part(a,(low+high)/2,.040,hh+.06,frameM,.09);part(0,low,ww+.05,.04,frameM,.09);part(0,high,ww+.05,.04,frameM,.09);if(!small){let v=dz?1:0;box(mx+dx*.11,y+low,mz+dz*.11,v?ww+.07:.22,.065,v?.22:ww+.07,trimM)}
}else{part(0,h/2,1,h,m);if(h>1.0){part(0,.035,1,.07,wood)}}}
function backDecor(c,x,z,y,dx,dz,sty,u,ext){
let w=dz!==0, wx=x+.5+dx*.42,wz=z+.5+dz*.42;
const p=(a,h,b,span,hh,depth,m)=>box(wx+(w?a:dx*b),y+h,wz+(w?dz*b:a),w?span:depth,hh,w?depth:span,m);
let cream=mat('#f5ead5'),steel=mat('#8d9a9d'),timber=mat(sty.wood,'woodpanel');
p(0,.06,-.025,1,.11,.055,timber);
if(['bed','living','study','store'].includes(c.r)){
// Window is aligned to the selected section's rear elevation. A frame, pane, rails, blinds and sill are separate geometry.
if(ext&&((x+z)%3!==0)&&u&&c.r!=='store'){p(0,1.20,-.06,.78,.89,.045,mat('#b8dbe8','',.35));p(0,1.20,-.10,.024,.87,.035,cream);for(let a of [-.39,.39])p(a,1.20,-.10,.055,.96,.045,cream);for(let h of [.74,1.65])p(0,h,-.10,.83,.052,.035,cream);p(0,.73,-.14,.90,.065,.15,cream);if(c.r==='bed'||c.r==='living'){for(let a of [-.36,.36])p(a,1.17,-.15,.13,1.0,.085,mat(sty.sofa,'fabric'));for(let j=0;j<6;j++)p(0,1.61-j*.044,-.13,.67,.027,.025,mat('#e7d8b7'));}}
else if((x+z)%3===0){let frame=mat('#5c4737'),paper=mat('#eee4d2');p(0,1.34,-.075,.55,.41,.045,frame);p(0,1.34,-.107,.48,.34,.015,paper);p(-.12,1.30,-.125,.16,.14,.015,mat(sty.sofa));p(.10,1.38,-.127,.20,.16,.015,mat(sty.rug));p(0,1.27,-.128,.39,.02,.016,mat('#a89b84'));}
else if(c.r==='living'&&(x+z)%3===1){p(-.17,1.20,-.10,.10,.14,.07,timber);p(-.17,1.32,-.14,.20,.13,.12,mat('#f2dcb0'));p(.15,1.43,-.10,.26,.28,.035,mat('#5d695b'));p(.15,1.43,-.127,.19,.21,.014,mat('#d0dcc4'));}
else if(c.r==='bed'){p(0,1.30,-.06,.74,.09,.13,timber);for(let t of [-.23,0,.23])p(t,1.43,-.12,.16,.18,.08,mat(['#a47852','#7a9da4','#8e7d64'][Math.round((t+.23)*4)]));}}
if(c.r==='kitchen'){p(0,1.37,-.18,.90,.50,.29,mat('#e7d9be','wood'));for(let a of [-.30,0,.30]){p(a,1.37,-.34,.285,.45,.026,cream);p(a+.065,1.23,-.36,.06,.027,.04,steel)} p(0,1.02,-.07,.95,.22,.04,mat('#f0eee6','tile'));}
if(c.r==='bath'||c.r==='toilet'){p(0,.62,-.08,.99,1.1,.03,mat('#d4e6e7','tile'));p(.16,1.33,-.07,.35,.48,.03,mat('#b3ced4','',.25));p(-.21,1.04,-.10,.30,.04,.12,steel);p(-.21,.90,-.14,.26,.25,.04,mat('#f4e8ce','fabric'));}
if(c.r==='store'){p(0,1.82,-.11,.90,.22,.05,mat('#508065'));p(0,1.82,-.146,.58,.075,.02,cream);}
}
/* Architectural art direction: all details are depth-tested geometry attached to
   the actual room boundaries or the existing furniture, not a room picture. */
const artPaints=['#eae6dd','#dfe4e1','#e1e4e5','#e4ddd7'];
const artMetal=mat('#3c4c50','',.38), artCream=mat('#eee7d9'), artOak=mat('#a67f55','woodpanel'),artSlab=mat('#3e4a4e','concrete');
function artFloor(c,sty,u,x,z){
 if(c.r==='bed'||c.r==='living'||c.r==='study')return typeof residenceFloorMaterial==='function'?residenceFloorMaterial(sty):mat(sty.wood,'wood');
 if(c.r==='bath'||c.r==='toilet')return mat('#d3d4d0','tile');
 if(c.r==='kitchen')return mat('#ccc9bc','tile');
 if(c.r==='entry'||c.r==='hall')return mat('#a8aaa4','tile');
 if(c.r==='store')return u?.kind==='cafe'?mat('#c7a57f','wood'):u?.kind==='daily'?mat('#c8d4cc','tile'):mat('#d8d4c8','tile');
 return floorM;
}
function artGround(){
 const edging=mat('#b2b4ae','concrete'),asphalt=mat('#576265','concrete'),roadLine=mat('#b7a978'),paving=mat('#bfc1b8','tile');
 // Proper streets, curb, tactile paving and landscaped courtyards; no floating building.
 box(W/2,-.08,-5.74,W+85,.12,4.83,asphalt);
 for(let z of [-3.23,-8.22]){box(W/2,-.018,z,W+85,.13,.16,edging);box(W/2,.033,z+(z<-5?-.40:.40),W+85,.06,.65,paving)}
 for(let x=-30;x<W+30;x+=2.6)box(x,.001,-5.73,1.35,.011,.032,roadLine);
 if(exterior){
  for(let x=-2;x<W+3;x+=5.1){let z=-2.2;
   box(x,.045,z,.92,.17,.62,edging);
   for(let a=0;a<8;a++){let d=(a%4-1.5)*.20;ball(x+d,.24+(a%2)*.05,z+(a<4?-.1:.12),.23,.25,.23,mat(['#6c8655','#4d724a','#8b985e'][a%3]));}
  }
  for(let x of [-1.9,W+1.5]){cyl(x,1.1,-3,.07,2.2,.07,artMetal);box(x+.21,2.18,-3,.48,.05,.16,artMetal);box(x+.26,2.14,-3,.34,.03,.12,mat('#e9e0b7'))}
  // two different street buildings: low townhouse and mixed-use building
  for(let j=0;j<5;j++){let f=faceIndex,fx=Math.round(Math.cos(angle)),fz=Math.round(Math.sin(angle)),tx=fz,tz=-fx;
   let x=W/2+tx*(-17+j*8.1)-fx*16,z=D/2+tz*(-17+j*8.1)-fz*16,h=2.9+(j%3)*1.3;
   box(x,h*.5,z,4.55,h,3.25,mat(['#a2a69f','#bbb2a2','#a9b9ba'][j%3],'paint'));
   box(x,h+.08,z,4.72,.17,3.42,mat('#777e79'));
   for(let i=0;i<Math.floor(h);i++){for(let k=-1;k<=1;k++){let xx=x+tx*k*1.2+fx*(fx?2.30:1.65),zz=z+tz*k*1.2+fz*(fx?2.30:1.65);box(xx,i+.53,zz,fz?.73:.055,.68,fx?.73:.055,artMetal);box(xx+fx*.034,i+.53,zz+fz*.034,fz?.60:.025,.54,fx?.60:.025,glassMat);}}
  }
 }
}
function artSectionEdge(x,z,y,dx,dz,c,fl){
 const xx=x+.5+dx*.50,zz=z+.5+dz*.50;
 box(xx,y-.035,zz,dz?1:.145,.20,dx?1:.145,artSlab);
 box(xx+dx*.078,y+.058,zz+dz*.078,dz?1:.020,.025,dx?1:.020,mat('#b6a48e'));
 // face of slab, ceiling reveal, recessed ceiling light
 if(view3==='section')box(xx,y+H-.075,zz,dz?1:.12,.12,dx?1:.12,artSlab);
 if(view3==='section')box(xx-dx*.04,y+H-.143,zz-dz*.04,dz?1:.045,.022,dx?1:.045,mat('#d0c5b3'));
 const tx=dz?1:0,tz=dx?1:0,px=x-tx,pz=z-tz,prev=px<0||pz<0||px>=W||pz>=D?null:fl[index(px,pz)];
 if(c.u!==prev?.u&&c.u){box(xx-tx*.47,y+H*.50,zz-tz*.47,.065,H-.24,.065,artSlab);}
}
function artWall(c,x,z,y,dx,dz,sty,u,ext){
 let along=dz!==0,wx=x+.5+dx*.44,wz=z+.5+dz*.44,seed=(x*19+z*7+(u?.id||0)*23)%13;
 const p=(a,h,b,span,hh,depth,m)=>box(wx+(along?a:dx*b),y+h,wz+(along?dz*b:a),along?span:depth,hh,along?depth:span,m);
 const dark=mat('#4b5250'),trim=mat('#c3b7a3'),paper=mat('#f3ecdf'),steel=mat('#b0b9b9','',.31);
 // trim continuous across walls. upper line and baseboard give the recessed room a readable outline.
 p(0,.065,-.018,1,.095,.045,trim);p(0,1.954,-.022,1,.047,.05,artCream);
 let st=Math.max(0,styles.indexOf(sty));
 if(['living','study','bed'].includes(c.r)){
  if(st===0){p(0,.41,-.021,1,.62,.027,mat('#886344','woodpanel'));p(0,.73,-.046,1,.04,.05,artOak)}
  if(st===1&&seed%3===0){p(0,1.08,-.023,.99,1.69,.025,mat('#7caa8e','paint'))}
  if(st===2){p(0,.32,-.021,1,.45,.025,mat('#597b8e','paint'));p(0,.56,-.038,1,.035,.05,mat('#d2c7b4'))}
  if(st===3&&seed%2===0){p(0,1.04,-.023,.99,1.76,.025,mat('#bb7c70','paint'))}
 }
 if(c.r==='kitchen'){
   const cabinet=mat(sty.wood,'woodpanel'),door=mat(seed%2?'#e2e1d6':'#b7c7bd','paint');
   p(0,1.39,-.16,.93,.51,.30,cabinet);
   for(let a of [-.31,0,.31]){p(a,1.39,-.32,.29,.46,.032,door);p(a+.075,1.20,-.347,.06,.019,.026,artMetal)}
   p(0,1.025,-.041,.99,.25,.035,mat('#d7e2de','tile'));
   if(seed%3===0){p(0,1.69,-.14,.91,.05,.29,artOak);for(let a of [-.27,.05,.25])p(a,1.76,-.17,.095,.13,.09,mat(a===.05?'#7b8b64':'#a58a6f'))}
 }else if(['bath','toilet'].includes(c.r)){
   p(0,.68,-.025,.99,1.27,.027,mat('#b7cdcb','tile'));
   if(seed%3===0){p(0,1.39,-.064,.50,.44,.029,artMetal);p(0,1.39,-.088,.46,.40,.018,mat('#b4ced2','',.28));}
   if(seed%4===0){p(-.25,.98,-.105,.31,.035,.15,steel);p(-.25,.86,-.145,.24,.22,.04,mat('#ede2c9','fabric'))}
 }else if(c.r==='store'){
   if(seed%2===0){p(0,1.70,-.06,.94,.30,.035,mat('#3c6b66'));p(0,1.70,-.083,.56,.055,.02,artCream);p(0,1.61,-.09,.40,.018,.012,artCream)}
   else{p(0,1.40,-.045,.66,.62,.035,artOak);p(0,1.40,-.07,.62,.58,.018,mat('#e9dfca'));for(let j=0;j<5;j++)p(0,1.61-j*.087,-.09,.48,.023,.015,mat('#727d70'));}
 }else if(['living','bed','study'].includes(c.r)){
   if(ext&&seed%3!==1){
    p(0,1.15,-.058,.86,1.06,.052,artMetal);
    p(0,1.15,-.093,.79,.99,.022,mat('#a2c7d8','',.24));
    for(let a of [-.415,0,.415])p(a,1.15,-.111,.035,1.06,.026,artCream);
    for(let h of [.64,1.65])p(0,h,-.116,.88,.035,.04,artCream);
    p(0,.619,-.141,.94,.057,.17,artOak);
    // curtains with folds, not colored blocks
    for(let side of [-1,1])for(let j=0;j<5;j++)p(side*(.32+j*.028),1.13,-.157-.024*(j%2),.042,1.09,.05,mat(seed%2?'#c5bca8':sty.sofa,'fabric'));
    p(0,1.70,-.144,.96,.035,.035,artMetal);
   }else if(seed%4===0){
    p(0,1.29,-.067,.56,.43,.048,artOak);p(0,1.29,-.099,.49,.36,.020,paper);
    // original small graphic prints, actual frame geometry.
    p(-.105,1.32,-.116,.16,.19,.012,mat(sty.sofa));
    p(.08,1.26,-.117,.18,.11,.012,mat(sty.rug));
    p(.11,1.40,-.118,.12,.06,.012,mat('#c9ac71'));
   }else if(seed%6===0){p(0,1.48,-.07,.33,.33,.04,artOak);p(0,1.48,-.10,.28,.28,.02,artCream);p(0,1.52,-.116,.018,.11,.013,artMetal);p(.048,1.48,-.116,.10,.016,.013,artMetal);for(let a of [-.11,.11])p(a,1.48,-.116,.016,.028,.008,artMetal);p(0,1.60,-.116,.023,.013,.008,artMetal);p(0,1.36,-.116,.023,.013,.008,artMetal);}else if(seed%7===0){
    p(0,1.68,-.086,.70,.25,.18,artCream);p(0,1.60,-.185,.60,.035,.018,artMetal);for(let a=-.25;a<=.25;a+=.1)p(a,1.60,-.199,.055,.016,.013,steel)
   }else if(seed%5===0&&c.r!=='bed'){
    p(0,1.34,-.07,.68,.06,.13,artOak);
    for(let j=0;j<4;j++)p(-.22+j*.095,1.44,-.13,.065,.16+(j%2)*.055,.08,mat(['#c6a06f','#718277','#a65b49','#667686'][j]));
   }
 }else if(c.r==='hall'||c.r==='entry'){
  if(seed%3===0){p(0,1.32,-.059,.43,.25,.034,artOak);p(0,1.32,-.084,.39,.21,.012,artCream);for(let j=0;j<3;j++)p(-.10+j*.10,1.32,-.098,.06,.028,.008,dark)}
 }
}
function artDoor(c,x,z,y,dx,dz,sty,u){
 const wx=x+.5+dx*.41,wz=z+.5+dz*.41,along=!!dz;
 const p=(a,h,span,hh,depth,m)=>box(wx+(along?a:0),y+h,wz+(along?0:a),along?span:depth,hh,along?depth:span,m);
 for(let a of [-.34,.34])p(a,.74,.045,1.48,.10,artOak);
 p(0,1.49,.72,.06,.105,artOak);p(0,.026,.67,.024,.12,artMetal);
}
function artFurnDetail(c,x,z,y,sty,u){
 const a=(c.rot||0)*Math.PI/2,C=Math.cos(a),S=Math.sin(a),N=(shape,mat0,xx,yy,zz,w,h,d)=>addShape(shape,mat0,x+C*xx+S*zz,y+yy,z-S*xx+C*zz,w,h,d,a);
 let paper=mat('#e7e2d4'),steel=mat('#b2bcba','',.29),char=mat('#394346');
 // Small, safe visual detail attached to furniture surfaces. Keep access clear.
 if(c.f==='fridge'){for(let [i,col] of [[0,'#b8a56a'],[1,'#729184'],[2,'#d09b83']])N('box',mat(col),-.055+i*.09,1.00-(i%2)*.11,.342,.065,.09,.006);}
 if(c.f==='wardrobe'){N('box',char,0,.042,.212,.66,.049,.025)}
 if(c.f==='tv'){N('box',char,.28,.34,.02,.14,.035,.095)}
 if(c.f==='desk'){N('box',paper,-.19,.631,.12,.14,.016,.17);N('box',mat('#8b6a51'),-.21,.646,.12,.08,.014,.11)}
 if(c.f==='shelf'&&c.r==='store'){for(let i=0;i<4;i++)N('box',artCream,0,.29+i*.25,.307,.88,.023,.014)}
 if(c.f==='sink'){N('box',steel,0,.53,.237,.45,.026,.015)}
 if(c.f==='table'){N('box',paper,-.23,.58,-.16,.12,.009,.12);}
}
function artFacade(){
 let fCount=state.floors.length,metal0=mat('#394f56','',.30),stucco=mat('#e0ded4','paint'),timber=mat('#9b8062','woodpanel'),brick=mat('#8a8980','concrete');
 for(let f=0;f<fCount;f++){let fl=state.floors[f],y=f*H;
  for(let i=0;i<fl.length;i++){let c=fl[i];if(c.r==='void')continue;let [x,z]=xy(i);
   for(let [j,dx,dz] of edgeList(f,i)){if(j>=0&&fl[j].r!=='void')continue;
    const xx=x+.5+dx*.55,zz=z+.5+dz*.55,tx=dz?1:0,tz=dx?1:0;
    const P=(a,b,n,w,h,d,m)=>box(xx+tx*a+dx*n,y+b,zz+tz*a+dz*n,dz?w:d,h,dx?w:d,m);
    P(0,.018,.02,1,.12,.12,metal0);P(0,H-.07,.02,1,.12,.14,stucco);
    // façade depth and window reveals
    if(['living','bed','study','kitchen','store'].includes(c.r)){let ww=c.r==='store'?.87:c.r==='kitchen'?.58:c.r==='bed'?.65:.78;
     let low=c.r==='store'?.29:c.r==='kitchen'?1.03:c.r==='bed'?.82:.38;
     P(0,low-.025,.095,ww+.13,.065,.22,stucco);
     for(let a of [-.48,.48])P(a,1.12,.049,.05,2.00,.10,stucco);
     if(f>0&&['living','bed'].includes(c.r)&&Math.abs(dz)){P(0,.28,.49,.96,.44,.045,mat(c.r==='bed'?'#c4bbab':'#83979b','',.40));P(0,.54,.49,.98,.04,.055,metal0);}
    }else{P(0,1.14,.052,.90,.05,.05,brick);}
    if((x+z)%5===0&&(c.r==='bed'||c.r==='living')){P(.33,.23,.26,.25,.26,.22,mat('#d7dbd7'));P(.33,.23,.39,.19,.18,.028,artMetal);for(let k=0;k<5;k++)P(.33,.16+k*.032,.407,.16,.013,.009,stucco);}
    if(c.r==='store'&&f===0){P(0,1.99,.06,1.02,.25,.13,mat('#456e66'));P(0,1.65,.29,1.01,.07,.45,timber);}
   }
  }
 }
}

/* Original residential architecture and an actual living block.
   The simulation still owns every wall, parcel and path. These meshes only
   furnish the visible elevations of that geometry. */
const facadePalette=[mat('#dfd8c6','paint'),mat('#b3c0b5','paint'),mat('#c4a28c','paint'),mat('#d6c9b2','paint')];
const terracotta=mat('#9f6649','tile'),cladding=mat('#a58c76','woodpanel'),anodized=mat('#394f55','',.30),pale=mat('#f4ead7','paint'),concreteArch=mat('#aeb8b3','concrete');
const paneCanvas=document.createElement('canvas');paneCanvas.width=128;paneCanvas.height=128;{
let c=paneCanvas.getContext('2d'),g=c.createLinearGradient(0,0,80,128);g.addColorStop(0,'#adcbd7');g.addColorStop(.45,'#789eae');g.addColorStop(1,'#445d70');c.fillStyle=g;c.fillRect(0,0,128,128);c.fillStyle='#e2eae325';c.beginPath();c.moveTo(0,35);c.lineTo(128,0);c.lineTo(128,22);c.lineTo(0,75);c.fill();c.fillStyle='#d7e4e52b';c.fillRect(4,0,4,128);}
const paneTexture=new THREE.CanvasTexture(paneCanvas);paneTexture.colorSpace=THREE.SRGBColorSpace;glassMat.map=paneTexture;glassMat.color.set('#d5e5e9');glassMat.needsUpdate=true;
const studioWindowMats=new Map();let studioWindowMinute='';
function studioPane(c,u){
 let k=(u?.id||0)+'|'+c.r;if(studioWindowMats.has(k))return studioWindowMats.get(k).mat;
 let m=glassMat.clone();m.emissive.set('#e1b870');m.emissiveIntensity=.01;studioWindowMats.set(k,{mat:m,unit:u?.id||0,room:c.r});return m
}
function studioWindowLight(){
 if(!state)return;let k=[state.day,state.minute,state.layoutRev,studioWindowMats.size].join('|');if(k===studioWindowMinute)return;studioWindowMinute=k;
 let night=state.minute<390||state.minute>=1100,lit=new Set();
 for(let r of state.residents){if(r.outside||r.action==='睡眠')continue;let cell=residentRoom(state,r);if(cell?.u)lit.add(cell.u+'|'+cell.r)}
 for(let [k,v] of studioWindowMats){let u=unitAt(state,v.unit),on=lit.has(k)||u?.kind!=='home'&&u&&state.minute>=480&&state.minute<1260;v.mat.emissiveIntensity=night&&on?.90:night?.025:.005;v.mat.color.set(night&&on?'#e3caa0':night?'#78919d':'#d5e5e9');}
}
// One architectural opening plan shared by the facade and cutaway. Windows
// only occur in actual exterior wall runs, never as furniture painted on a wall.
function exteriorOpening(c,x,z,dx,dz,u,fl){
 if(!fl)return null;
 const t=dz?1:0,q=dx?1:0,room=c.r;
 if(room==='hall'&&((dx?z:x)%3!==2))return {w:.72,low:.84,high:1.83,kind:'corridor'};
 if(!c.u)return null;
 const same=(a,b)=>{if(a<0||b<0||a>=W||b>=D)return false;let v=fl[index(a,b)],nx=a+dx,nz=b+dz;return v.u===c.u&&v.r===room&&(nx<0||nz<0||nx>=W||nz>=D||fl[index(nx,nz)].r==='void')};
 let before=0,after=0;while(same(x-(before+1)*t,z-(before+1)*q))before++;while(same(x+(after+1)*t,z+(after+1)*q))after++;
 let n=before+after+1,mid=Math.floor((n-1)/2),slot=before;
 if(room==='store')return {w:.86,low:.25,high:1.92,kind:'store'};
 if(slot!==mid && !(n>=4&&slot===mid+1))return null;
 if(room==='living'||room==='study'){
  if(room==='living'&&dz)return {w:.83,low:.10,high:1.91,kind:'sliding'};
  return {w:.79,low:.70,high:1.70,kind:'window'};
 }
 if(room==='bed')return {w:.69,low:.77,high:1.74,kind:'window'};
 if(room==='kitchen')return {w:.55,low:1.11,high:1.74,kind:'window'};
 if(room==='bath'||room==='toilet')return {w:.34,low:1.35,high:1.78,kind:'privacy'};
 return null;
}
function realSectionOpening(c,x,z,y,dx,dz,h,sty,u,op){
 let xx=x+.5+dx*.5,zz=z+.5+dz*.5,along=!!dz,m=mat(sty.wall,'paint');
 const P=(a,b,n,w,hh,d,ma)=>box(xx+(along?a:0)+dx*n,y+b,zz+(along?0:a)+dz*n,along?w:d,hh,along?d:w,ma);
 let {w,low,high,kind}=op,hh=high-low,side=(1-w)/2;
 P(0,low/2,0,1,low,.105,m);P(0,(high+h)/2,0,1,h-high,.105,m);
 for(let a of [-.5+side/2,.5-side/2])P(a,(high+low)/2,0,side,hh,.105,m);
 P(0,(high+low)/2,.006,w-.04,hh-.042,.035,kind==='privacy'?mat('#d5dedb','',.44):studioClearPane);
 for(let a of [-w/2,0,w/2])P(a,(high+low)/2,-.017,.031,hh+.035,.084,anodized);
 for(let a of [low,high])P(0,a,-.006,w+.025,.033,.105,anodized);
 P(0,low-.021,-.057,w+.09,.047,.18,kind==='sliding'?anodized:artOak);
 if(kind==='sliding'){for(let p of [-.16,.16])P(p,(high+low)/2,-.079,.019,.13,.028,anodized)}
}
function isCommonEntrance(x,z,y,dx,dz){return y<.1&&x===0&&z===HALL&&dx===-1&&dz===0}
function commonEntrance(x,z,y,dx,dz,sty,outer){
 let xx=x+.5+dx*.5,zz=z+.5+dz*.5,along=!!dz,m=outer?pale:mat(sty.wall,'paint'),al=anodized;
 const P=(a,b,n,w,h,d,ma)=>box(xx+(along?a:0)+dx*n,y+b,zz+(along?0:a)+dz*n,along?w:d,h,along?d:w,ma);
 // The door at the actual navigation portal x=0,HALL: full glass panels
 // with a recessed threshold, header, vertical jambs and handles.
 for(let a of [-.46,.46])P(a,1.03,0,.08,2.06,.12,m);
 P(0,1.96,0,.84,.20,.12,m);P(0,.028,0,.84,.055,.15,baseEntranceMat());
 for(let a of [-.42,0,.42])P(a,.86,-.024,.035,1.68,.075,al);
 for(let a of [-.20,.20]){P(a,.865,-.008,.365,1.60,.035,mat('#91aeb7','',.22));P(a*.29,.82,-.065,.023,.25,.035,al);P(a*.29,.82,.034,.023,.25,.035,al);}
 P(0,1.73,-.014,.87,.06,.092,al);P(0,1.82,0,.81,.12,.04,glassMat);
 if(outer){P(0,1.99,.092,.91,.08,.17,al);P(.32,1.14,.078,.12,.20,.055,mat('#4c6467'));P(.32,1.19,.112,.08,.03,.018,artCream)}
 else{P(0,.049,-.30,.74,.018,.46,mat('#6a726b','fabric'));}
}
function baseEntranceMat(){return mat('#777f7d','concrete')}
function studioFacadeEdge(c,x,z,y,dx,dz,sty,u,door){
 const along=!!dz,xx=x+.5+dx*.49,zz=z+.5+dz*.49,seed=(x*7+z*13+(u?.id||0)*19)%19;
 const m=c.u?facadePalette[(u?.style??u?.id??0)%4]:pale;
 if(isCommonEntrance(x,z,y,dx,dz)){commonEntrance(x,z,y,dx,dz,sty,true);return;}
 const P=(a,b,n,w,h,d,mat0)=>box(xx+(along?a:0)+dx*n,y+b,zz+(along?0:a)+dz*n,along?w:d,h,along?d:w,mat0);
 if(door){P(-.40,1.02,0,.20,2.04,.11,m);P(.40,1.02,0,.20,2.04,.11,m);P(0,1.82,0,.62,.44,.11,m);P(0,.81,.009,.61,1.63,.075,cladding);P(0,.82,.066,.55,1.58,.026,mat('#725848','woodpanel'));P(.22,.81,.085,.028,.16,.026,anodized);P(0,1.67,.09,.67,.06,.08,pale);return}
 let store=c.r==='store',bed=c.r==='bed',living=c.r==='living'||c.r==='study',wet=c.r==='bath'||c.r==='toilet',kitchen=c.r==='kitchen',hall=!c.u||['entry','hall'].includes(c.r);
 let opening=exteriorOpening(c,x,z,dx,dz,u,state.floors[Math.round(y/H)]);
 if((hall||(!store&&!living&&!bed&&!wet&&!kitchen))&&!opening){
  P(0,1.06,0,1,2.12,.11,m);
 }else{
 let ww=opening?.w||.38,low=opening?.low||1.33,high=opening?.high||1.79;
 // Distinct solid bays, e.g. bathroom/privacy/structural wall, not full glass office facade.
 if(!opening){
  P(0,1.06,0,1,2.12,.11,m);
  if(seed%2===0){for(let k=0;k<9;k++)P(-.42+k*.105,1.06,.065,.060,1.90,.022,cladding)}
 }else{
  P(0,low/2,0,1,low,.11,m);P(0,(high+2.12)/2,0,1,2.12-high,.11,m);
  for(let a of [-.5+(1-ww)/4,.5-(1-ww)/4])P(a,(high+low)/2,0,(1-ww)/2,high-low,.11,m);
  P(0,(high+low)/2,-.055,ww,high-low,.045,anodized);
  P(0,(high+low)/2,.002,ww-.055,high-low-.06,.040,wet?mat('#b6c3c3','',.4):studioPane(c,u));
  for(let a of [-ww/2,0,ww/2])P(a,(high+low)/2,.047,.029,high-low+.04,.055,anodized);
  for(let h of [low,high])P(0,h,.05,ww+.03,.032,.055,anodized);
  P(0,low-.037,.073,ww+.13,.058,.19,pale);
  if(opening.kind==='sliding'){for(let n of [.027,.051])P(0,low+.012,n,ww+.025,.019,.020,anodized);for(let a of [-ww*.23,ww*.23])P(a,1.02,.078,.022,.13,.035,anodized);P(0,high+.043,.061,ww+.10,.040,.135,pale);}
  if(wet){for(let j=0;j<4;j++)P(0,high-.07-j*.07,.072,ww-.07,.019,.038,anodized);}

  if(!wet&&seed%4===1){for(let j=0;j<5;j++)P(0,high-.07-j*.045,.068,ww-.07,.027,.028,mat('#d6e0d9'))}
  if(!wet&&seed%5===2){P(-ww*.31,(high+low)/2,.065,ww*.30,high-low-.06,.022,mat(sty.sofa,'fabric'))}
 }}
 // Detailed continuous floor slab and edge, aluminium drip flashing.
 P(0,.02,.020,1,.12,.13,concreteArch);P(0,2.07,.035,1,.12,.15,pale);
 if(store&&y<.1){P(0,1.98,.10,1.02,.22,.13,mat('#335e59'));P(0,1.79,.23,1.02,.066,.40,cladding);for(let j=-2;j<=2;j++)P(j*.14,1.98,.177,.07,.06,.013,artCream)}
 if(y<.1&&living&&Math.abs(dz)===1){P(0,-.011,.30,1,.13,.60,concreteArch);P(0,.063,.30,.98,.028,.58,mat('#aaafa8','tile'));P(0,.035,.62,.96,.055,.06,anodized);}
 if(y>.1&&(living||bed)&&Math.abs(dz)===1){
   // Actual balcony section attached to its own room edge.
   P(0,.015,.37,1,.13,.72,concreteArch);P(0,.08,.36,.99,.025,.70,mat('#c3c1af','tile'));
   // Balcony railing is an actual spaced metal assembly, not a solid colored slab.
   P(0,.64,.70,.99,.038,.048,anodized);P(0,.13,.70,.98,.032,.042,anodized);
   for(let a=-.46;a<=.47;a+=.092)P(a,.385,.70,.021,.51,.027,anodized);
   for(let a of [-.47,.47])P(a,.385,.70,.038,.56,.055,anodized);
   // Slab drain edge and real partition panel at unit boundaries.
   P(0,.045,.73,1,.080,.052,concreteArch);P(0,.092,.62,.96,.012,.018,mat('#d6d4c9'));
   if(seed%7===0){P(-.47,.41,.36,.040,.68,.66,pale);P(-.47,.78,.36,.063,.032,.67,anodized);}

   if(seed%7===0){P(.26,.21,.30,.25,.25,.26,pale);P(.26,.21,.45,.20,.17,.028,anodized);for(let j=-1;j<=1;j++)P(.26,.21+j*.045,.467,.16,.015,.012,pale)}
   if(seed%9===0){P(-.28,.15,.33,.22,.18,.22,terracotta);for(let k=0;k<4;k++)ball(xx+(along?-.28+(k%2)*.055:dx*.33),y+.30+(k%2)*.05,zz+(along?dz*.33:-.28+(k%2)*.055),.13,.22,.12,mat('#4f8554'));}
 }
}
function stepLandingMat(){return mat('#b3a995','woodpanel')}
function studioFacade(){
 // Corner trims stop at the actual unit perimeter, not across voids.
 for(let f=0;f<visibleFloorCount();f++){let fl=state.floors[f],y=f*H;for(let i=0;i<fl.length;i++){let c=fl[i];if(c.r==='void')continue;let [x,z]=xy(i);
  for(let [j,dx,dz] of edgeList(f,i)){if(j>=0&&fl[j].r!=='void')continue;let xx=x+.5+dx*.52,zz=z+.5+dz*.52;let tx=dz?1:0,tz=dx?1:0;let prevX=x-tx,prevZ=z-tz,prev=prevX<0||prevZ<0||prevX>=W||prevZ>=D?null:fl[index(prevX,prevZ)];
  if(!prev||prev.u!==c.u||prev.r==='void'){
   box(xx-tx*.48,y+1.06,zz-tz*.48,.135,2.10,.135,concreteArch);
   if((x+z)%4===0){let px=xx-tx*.39+dx*.07,pz=zz-tz*.39+dz*.07;
    addShape('cyl',mat('#909a97','',.36),px,y+H/2,pz,.038,H-.05,.038);
    for(let a of [.21,1.08,1.94])box(px,y+a,pz,.061,.025,.061,anodized);
   }
  }
 }}}
}
let asphaltSurface=null;
function residenceAsphalt(){
 if(asphaltSurface)return asphaltSurface;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),im=ctx.createImageData(256,256),h=c.cloneNode();h.width=h.height=256;let hc=h.getContext('2d'),hi=hc.createImageData(256,256);
 let seed=8107;const rr=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){let j=(y*256+x)*4,g=rr(),stone=g>.91?27:g<.14?-15:0,v=62+6*Math.sin(x*.09)*Math.cos(y*.11)+stone+rr()*15;im.data.set([v,v+2,v+3,255],j);let q=110+stone*1.6+rr()*20;hi.data.set([q,q,q,255],j)}
 ctx.putImageData(im,0,0);hc.putImageData(hi,0,0);
 const albedo=new THREE.CanvasTexture(c),bump=new THREE.CanvasTexture(h);albedo.colorSpace=THREE.SRGBColorSpace;for(let t of [albedo,bump]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1)}
 asphaltSurface=new THREE.MeshPhysicalMaterial({color:'#c5c8c4',map:albedo,bumpMap:bump,bumpScale:.025,roughness:.84,metalness:.015,clearcoat:.06,clearcoatRoughness:.58});
 asphaltSurface.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec4 asphaltPoint=vec4(position,1.);
   #ifdef USE_INSTANCING
    asphaltPoint=instanceMatrix*asphaltPoint;
   #endif
   asphaltPoint=modelMatrix*asphaltPoint;
   #ifdef USE_MAP
    vMapUv=asphaltPoint.xz*.62;
   #endif
   #ifdef USE_BUMPMAP
    vBumpMapUv=asphaltPoint.xz*.62;
   #endif
 `)};
 asphaltSurface.customProgramCacheKey=()=> 'residence-asphalt-world';
 return asphaltSurface;
}
const residenceVehicles=new THREE.Group();scene.add(residenceVehicles);let vehicleClock=0,lastVehicleTime=null,residenceCars=[];
let vehicleBeamMaterial=null,vehicleBeamGeometry=null;
function createVehicleBeam(car,type){
 if(!vehicleBeamMaterial){let cv=document.createElement('canvas');cv.width=128;cv.height=256;let c=cv.getContext('2d');
  for(let x of [36,92]){let gr=c.createRadialGradient(x,180,3,x,135,86);gr.addColorStop(0,'rgba(248,244,226,.46)');gr.addColorStop(.42,'rgba(248,244,226,.15)');gr.addColorStop(1,'rgba(248,244,226,0)');c.fillStyle=gr;c.fillRect(0,0,128,256)}
  let tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
  vehicleBeamMaterial=new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.58});
 }
 let beam=new THREE.Mesh(vehicleBeamGeometry||=new THREE.PlaneGeometry(3.2,5.1),vehicleBeamMaterial);
 beam.rotation.x=-Math.PI/2;beam.position.set(0,.056,KuboVehicles.styles[type].L*.5+2.20);beam.visible=false;beam.renderOrder=2;car.add(beam);car.userData.beam=beam;
}
function updateResidenceVehicles(now){
 if(renderer.isSoftware||!window.KuboVehicles){residenceVehicles.visible=false;return;}
 residenceVehicles.visible=view3==='3d'&&!focusRoom;
 if(!residenceVehicles.visible){lastVehicleTime=now;return;}
 function createCar(type,color,side,lane,i,parked){let car=KuboVehicles.create(THREE,type,color,true);car.scale.setScalar(.62);createVehicleBeam(car,type);residenceVehicles.add(car);let a={car,type,color,side,lane,i,parked,near:false};residenceCars.push(a);return a}
 if(!residenceCars.length){
  for(let side=0;side<2;side++)for(let lane=0;lane<2;lane++)for(let i=0;i<3;i++){
   let j=side*6+lane*3+i;createCar(j%5,(j*3+2)%KuboVehicles.palette.length,side,lane,i,false);
  }
  for(let i=0;i<3;i++){let a=createCar([0,2,1][i],[2,5,4][i],0,0,i,true);a.car.position.set(2.95+i*3.7,.033,-1.03);a.car.rotation.y=Math.PI/2}
 }
 let dt=lastVehicleTime===null?0:Math.min(80,Math.max(0,now-lastVehicleTime));lastVehicleTime=now;if(speed)vehicleClock+=dt*.001*Math.min(3,Math.sqrt(speed));
 let night=state.minute<360||state.minute>=1140;
 for(let a of residenceCars){
  let car=a.car;
  if(!a.parked){let span=W+38,d=a.lane===0?1:-1,phase=((a.i*span/3+a.side*9+a.lane*4+vehicleClock*(3.25+a.side*.25))%span+span)%span;
   car.position.set(d>0?-19+phase:W+19-phase,.018,(a.side?D+4:-4)+(a.lane===0?-.86:.86));car.rotation.y=d>0?Math.PI/2:-Math.PI/2;
   car.visible=Math.abs(car.position.x-target.x)<26&&Math.abs(car.position.z-target.z)<25;
  }else car.visible=exterior||!focusRoom;
  if(!car.visible)continue;
  // Screen-size-driven detail keeps distant traffic extremely light on
  // mobile, but allows actual sculpted wheels and lamps when zoomed close.
  let dist=Math.max(.8,camera.position.distanceTo(car.position)),px=(world.clientHeight||600)*KuboVehicles.styles[a.type].L*.31/(Math.tan(Math.PI*(camera.fov||45)/360)*dist);
  if(px>110&&!KuboVehicles.assetReady(a.type,false)&&!a.nearAttempt){a.nearAttempt=true;KuboVehicles.requestNear(THREE,a.type).catch(e=>{console.warn('vehicle detail',a.type,e);a.nearAttempt=false})}
  let high=KuboVehicles.assetReady(a.type,false)&&(a.near?px>82:px>110);
  if(high!==a.near||(!car.userData.vehicle.real&&KuboVehicles.assetReady(a.type,true))){
   let fresh=KuboVehicles.create(THREE,a.type,a.color,!high);fresh.position.copy(car.position);fresh.rotation.copy(car.rotation);fresh.scale.copy(car.scale);fresh.visible=car.visible;createVehicleBeam(fresh,a.type);for(let m of car.userData.vehicleLights||[])m.dispose();residenceVehicles.remove(car);residenceVehicles.add(fresh);a.car=car=fresh;a.near=high;
  }
  KuboVehicles.setNight(car.userData.vehicle,night&&!a.parked);if(car.userData.beam)car.userData.beam.visible=night&&!a.parked;
  if(!a.parked&&a.near)KuboVehicles.spin(car,vehicleClock*(3.25+a.side*.25)/(.62*KuboVehicles.styles[a.type].r));
 }
}

function residenceParkingApron(){
 const asphalt=residenceAsphalt(),mark=mat('#e8e8de'),curb=mat('#b6b8b5','concrete'),walkway=mat('#c6c5bf','concrete');
 // Separate 5.55 x 2.43 m parallel stalls, a paved connection to the
 // public street, edging and pedestrian access. Cars sit on the asphalt.
 box(W/2,.018,-1.05,W-2.5,.035,1.62,asphalt);
 for(let x=1.5;x<W-1;x+=3.7)box(x,.043,-1.05,.032,.014,1.38,mark);
 box(W/2,.043,-1.74,W-2.5,.014,.034,mark);
 box(W/2,.045,-.20,W-2.5,.085,.12,curb);
 for(let x of [1.4,W-1.4]){
  box(x,.026,-1.94,1.56,.042,1.40,asphalt);
  for(let j=0;j<4;j++)box(x-.54+j*.36,.054,-1.91,.18,.012,.32,mark);
  box(x+1.04,.045,-.27,.09,.09,.24,curb);box(x-1.04,.045,-.27,.09,.09,.24,curb);
 }
 // Directional arrows on the approach lanes are geometry, not stickers.
 for(let x of [1.4,W-1.4]){box(x,.055,-2.07,.035,.014,.36,mark);addShape('box',mark,x-.07,.055,-2.18,.19,.014,.035,Math.PI/4);addShape('box',mark,x+.07,.055,-2.18,.19,.014,.035,-Math.PI/4)}
}
function studioGround(){
 const asphalt=residenceAsphalt(),curb=mat('#b9bfb9','concrete'),grass=mat('#879970','paint'),tile=mat('#b2ac9a','tile'),mark=mat('#eee9d9');
 box(W/2,-.31,D/2,W+70,.52,D+70,grass);box(W/2,-.04,D/2,W+4,.12,D+4,tile);
 for(let zz of [-4,D+4]){box(W/2,-.042,zz,W+68,.13,3.5,asphalt);for(let xx=-20;xx<W+20;xx+=2.1)box(xx,.025,zz,1.1,.012,.035,mat('#d7c58e'));for(let off of [-1.85,1.85]){box(W/2,.025,zz+off,W+68,.13,.16,curb);box(W/2,.028,zz+off*1.23,W+68,.08,.70,tile)}}
 for(let x=-1;x<W+3;x+=2.7){for(let z of [-6.4,D+6.4]){box(x,.015,z,1.65,.08,.68,mat('#a6b398'));for(let j=-1;j<=1;j++)ball(x+j*.34,.20,z,.38,.26,.43,mat(j%2?'#69905d':'#4e7853'));if(Math.abs(x%5)<1.3)tree(x,z,1.65+(x%3)*.15);}}
 for(let x=-8;x<W+10;x+=6){for(let z of [-8.2,D+8.2])box(x,.014,z,5.9,.06,.65,mat('#b2b7a6','tile'));}
 for(let a of [-2,W+2])for(let z=1;z<D;z+=3.2){box(a,.018,z,1.10,.08,1.85,mat('#78876c'));tree(a,z,1.65+(z%3)*.15)}
 for(let x=1;x<W;x+=3.5){let z=D+1.0;box(x,.08,z,1.25,.16,.55,mat('#b5b5a6','concrete'));for(let k=-2;k<=2;k++){ball(x+k*.19,.22+Math.abs(k)*.018,z,.23,.27,.32,mat(k%2?'#6d8c55':'#54764b'));if(k%2===0)ball(x+k*.19,.36,z,.07,.06,.07,mat('#d3b26c'))}}
 for(let x of [4,12]){let z=D+1.55;box(x,.31,z,1.22,.065,.35,cladding);box(x,.51,z+.135,1.22,.22,.055,cladding);for(let a of [-.47,.47])box(x+a,.15,z,.045,.30,.32,anodized)}
 let entranceZ=HALL+.5;box(-1.2,.055,entranceZ,2.4,.04,1.30,tile);for(let z of [entranceZ-.68,entranceZ+.68])box(-1.75,.87,z,.055,1.72,.055,anodized);box(-.85,1.78,entranceZ,1.85,.07,1.55,anodized);
 residenceParkingApron();
 for(let z of [-2.5,D+2.5])for(let x of [-1.5,W+1.5]){cyl(x,1.1,z,.055,2.2,.055,anodized);box(x+.19,2.18,z,.42,.05,.16,anodized);box(x+.19,2.14,z,.30,.03,.12,artCream)}
 // Stable surrounding blocks: real parcel boundaries, road access and
 // architecture, with the nearest foreground buildings culled for readability.
 const fx=Math.round(Math.cos(angle)),fz=Math.round(Math.sin(angle));
 for(let x of [-9,W+9]){
  box(x,-.048,D/2,3.25,.13,D+70,asphalt);
  for(let z=-22;z<D+22;z+=2.1)box(x,.024,z,.034,.012,1.08,mat('#d7c58e'));
  for(let o of [-1.73,1.73]){box(x+o,.025,D/2,.14,.13,D+70,curb);box(x+o*1.25,.028,D/2,.65,.08,D+70,tile)}
 }
 // Intersections with transverse streets and actual zebra crossings.
 for(let x of [-9,W+9])for(let z of [-4,D+4]){
  box(x,.027,z,3.45,.016,3.65,asphalt);
  for(let j=-2;j<=2;j++){box(x+j*.50,.038,z-2.02,.24,.014,.74,mark);box(x+j*.50,.038,z+2.02,.24,.014,.74,mark)}
 }
 const parcels=residenceNeighborhoodLots();
 for(let lot of parcels){
  // Occlusion cut, not a random new town when the camera rotates.
  if((lot.x-W/2)*fx+(lot.z-D/2)*fz>2)continue;
  drawNeighborLot(lot);
 }

}
// Original neighboring Japanese-style apartment/housing massing. Every lot
// is fixed in world coordinates and has a pedestrian approach and usable roof.
function residenceNeighborhoodLots(){
 const lots=[];
 for(let side of [-1,1])for(let j=0;j<4;j++)lots.push({x:(j-1.5)*5.6+W/2,z:side<0?-10.8:D+10.8,rot:side<0?0:2,i:j+(side>0?4:0),pw:5.4,pd:6.6});
 for(let side of [-1,1])for(let j=0;j<3;j++)lots.push({x:side<0?-15.9:W+15.9,z:(j-1)*5.7+D/2,rot:side<0?1:3,i:8+j+(side>0?3:0),pw:5.5,pd:6.6});
 return lots;
}
function drawNeighborLot(lot){
 let {x,z,rot,i,pw,pd}=lot,R=rot*Math.PI/2,C=Math.cos(R),S=Math.sin(R),flat=i%4===1||i%6===4,stories=flat?3+(i%2):1+(i%3!==0),w=3.0+(i%3)*.34,d=3.2+(i%2)*.38,fh=1.12,h=stories*fh,roof=mat(['#58636b','#615c58','#767d7b'][i%3],'concrete'),wall=mat(['#e2d8c4','#c8c9bf','#d4c8b7','#b6b9b6'][i%4],'paint'),base=mat('#a7a99e','concrete'),frame=mat('#495454'),wood0=mat('#8a745b','woodpanel'),walk=mat('#bcbeb4','tile');
 const P=(a,y,b,ww,hh,dd,m,ry=0,rx=0,rz=0,shape='box')=>addShape(shape,m,x+C*a+S*b,y,z-S*a+C*b,ww,hh,dd,R+ry,rx,rz);
 P(0,-.03,0,pw,.09,pd,mat('#a2a588','concrete'));
 P(0,.025,0,pw-.12,.08,pd-.12,mat('#93a179','paint'));
 P(0,.025,pd*.40,.87,.065,pd*.28,walk);
 P(0,.06,0,w+.18,.12,d+.17,base);
 P(0,h*.5+.08,0,w,h,d,wall);
 // Structural foundations, eaves, lintels and door recess.
 for(let l=0;l<stories;l++){
  let yy=l*fh;
  P(0,yy+.08,0,w+.10,.09,d+.10,base);
  for(let side of [-1,1])for(let k=-1;k<=1;k++){
   if(l===0&&side===1&&k===0)continue;
   let a=k*w*.29,b=side*(d/2+.009);
   P(a,yy+.65,b,.66,.61,.045,frame);
   P(a,yy+.65,b+side*.028,.585,.53,.028,glassMat);
   P(a,yy+.65,b+side*.047,.027,.55,.025,frame);
   P(a,yy+.336,b+side*.06,.76,.055,.14,base);
   if(i%2===0&&side===1)P(a,yy+.975,b+.06,.77,.045,.16,roof);
  }
  for(let side of [-1,1])for(let k of [-.23,.23]){
   let a=side*(w/2+.009),b=k*d;
   P(a,yy+.70,b,.045,.48,.59,frame);
   P(a+side*.026,yy+.70,b,.028,.41,.50,glassMat);
   P(a+side*.045,yy+.70,b,.028,.43,.024,frame);
  }
  if(l>0&&flat){
   P(0,yy+.10,d/2+.27,w+.08,.13,.54,base);
   P(0,yy+.58,d/2+.53,w+.10,.045,.055,frame);
   for(let a=-w*.47;a<w*.49;a+=.27)P(a,yy+.34,d/2+.53,.027,.44,.035,frame);
   for(let a of [-w*.48,w*.48])P(a,yy+.34,d/2+.27,.04,.44,.55,frame);
  }
 }
 P(0,.47,d/2+.015,.68,.90,.035,frame);P(0,.47,d/2+.04,.58,.84,.025,wood0);P(.20,.47,d/2+.063,.023,.10,.024,metal);
 P(0,.08,d/2+.31,.85,.13,.52,base);P(0,.03,d/2+.61,.94,.055,.32,walk);P(0,1.04,d/2+.25,.94,.06,.52,roof);
 for(let a of [-.42,.42])P(a,.62,d/2+.44,.036,.85,.036,frame);
 if(flat){
  P(0,h+.15,0,w+.14,.15,d+.14,roof);
  for(let a of [-w/2,w/2])P(a,h+.29,0,.08,.20,d+.12,base);
  for(let b of [-d/2,d/2])P(0,h+.29,b,w+.10,.20,.08,base);
  P(-w*.17,h+.38,-d*.19,.66,.35,.61,base);P(-w*.17,h+.57,-d*.19,.74,.06,.67,roof);
  P(w*.23,h+.24,d*.22,.43,.15,.40,metal);
 }else{
  // A proper triangular gable and two pitched roof panels, not overlapping boxes.
  let slope=.29+(i%3)*.07,rise=w*.5*Math.tan(slope);
  if(!geo.neighborGable){
   let v=[-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5];
   let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex([0,2,1,3,4,5,0,1,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,4]);g.computeVertexNormals();geo.neighborGable=g;
  }
  P(0,h+.08,0,w,rise,d,wall,0,0,0,'neighborGable');
  for(let a of [-1,1]){
   P(a*w*.255,h+.12+rise*.5,0,w*.57,.075,d+.21,roof,0,0,-a*slope);
   for(let j=0;j<11;j++){let u=(j+.5)/11,dx=a*w*.5*u;
     P(dx,h+.17+rise*(1-u),0,.035,.037,d+.23,mat(['#515b61','#655e56','#68716d'][i%3]),0,0,-a*slope);}
   for(let j=0;j<9;j++){let b=(j-4)*d*.105;P(a*w*.255,h+.164+rise*.5,b,w*.56,.018,.022,mat('#414b50'),0,0,-a*slope);}
  }
  P(0,h+.16+rise,0,.085,.09,d+.24,roof);
  for(let a of [-1,1])P(a*(w*.5+.11),h+.095,0,.085,.075,d+.22,frame);
  if(i%2===0){P(-w*.32,h+.35,-d*.24,.20,.55,.26,base);P(-w*.32,h+.65,-d*.24,.27,.07,.32,roof)}
 }
 // Low garden walls, a driveway, mailbox and an individual street-facing entrance.
 for(let a of [-pw*.48,pw*.48])P(a,.17,0,.09,.34,pd*.92,base);
 for(let a of [-pw*.35,pw*.35])P(a,.15,pd*.47,pw*.21,.30,.085,base);
 P(-pw*.22,.36,pd*.44,.22,.24,.14,frame);P(-pw*.22,.19,pd*.44,.037,.38,.037,metal);
 // Service equipment, utility connections, shutters and house signs.
 if(i%2===0){P(-w*.51,.38,-d*.12,.16,.40,.57,mat('#c9cac2'));P(-w*.60,.39,-d*.12,.035,.30,.42,frame);
 for(let j=0;j<6;j++)P(-w*.62,.28+j*.04,-d*.12,.015,.012,.41,mat('#a9ada7'));
 P(-w*.48,.65,-d*.12,.04,.16,.04,frame);}
 P(-pw*.22,.45,pd*.46,.18,.065,.026,mat('#e7e4d7'));P(-pw*.22,.442,pd*.478,.095,.01,.007,frame);
 if(!flat){for(let a of [-w*.34,w*.34])P(a,.74,d*.506,.09,.75,.02,wood0);P(0,.67,d*.505,.38,.23,.03,mat('#b5c9cc','',.24));}
 if(i%3!==0){P(pw*.33,.035,pd*.10,.95,.07,d*.73,walk);let a=pw*.33,b=pd*.1,m=mat(['#b8c3c4','#776e60','#435c70'][i%3],'',.31);P(a,.20,b,.62,.28,1.35,m,0,0,0,'rounded');P(a,.42,b-.05,.52,.21,.70,m,0,0,0,'rounded');P(a,.46,b+.29,.47,.14,.04,glassMat,0,-.30);P(a,.46,b-.41,.47,.14,.04,glassMat,0,.30);for(let u of [-.32,.32])for(let v of [-.43,.43])P(a+u,.15,b+v,.26,.08,.26,black,0,0,Math.PI/2,'cyl');}
 for(let a of [-pw*.30,pw*.30]){let xx=x+C*a+S*(pd*.39),zz=z-S*a+C*(pd*.39);if(a<0)tree(xx,zz,1.4+(i%3)*.13);else for(let n=-1;n<=1;n++)ball(xx+n*.22,.16,zz,.27,.25,.29,mat('#59784f'))}
}
// A section is a slice of a real building on a lot, not floating rooms.
// Show the same street/parcel coordinates as the exterior, only behind
// the cut plane so no scenery obscures the residents or controls.
function sectionContext(){
 const fx=Math.round(Math.cos(angle)),fz=Math.round(Math.sin(angle)),grass=mat('#94a482','paint'),paving=mat('#b0b5ae','tile'),concrete=mat('#b5b4ac','concrete'),asphalt=mat('#5e6668','concrete');
 box(W/2,-.27,D/2,W+55,.42,D+55,grass);
 // visible building slab, foundation and continuous pedestrian approach
 box(W/2,-.13,D/2,W+.12,.24,D+.12,concrete);
 const span=(fz?W:D)+19,frontX=W/2+fx*((fx?W:D)/2+1.6),frontZ=D/2+fz*((fx?W:D)/2+1.6);
 box(frontX,-.035,frontZ,fz?span:1.15,.10,fx?span:1.15,paving);
 const rX=W/2+fx*((fx?W:D)/2+4),rZ=D/2+fz*((fx?W:D)/2+4);
 box(rX,-.075,rZ,fz?span:3.5,.11,fx?span:3.5,asphalt);
 // Curb is a full solid cross-section edge and street lamps remain behind
 // the viewing plane; the main door approach aligns to actual portal.
 box(frontX+fx*.62,-.012,frontZ+fz*.62,fz?span:.12,.14,fx?span:.12,concrete);
 let cutX=frontX+fx*1.15,cutZ=frontZ+fz*1.15,soil=mat('#9da6a5');
 box(cutX,-.145,cutZ,fz?W+140:.18,.17,fx?D+140:.18,mat('#bab6aa','concrete'));
 box(cutX,-.38,cutZ,fz?W+140:.18,.30,fx?D+140:.18,mat('#909c9c'));box(cutX,-13.53,cutZ,fz?W+140:.18,26.0,fx?D+140:.18,soil);

 box(-1.12,.022,HALL+.5,2.22,.075,1.22,paving);
 // Two distant street blocks. Low contrast, true world depth on each face.
 if(view3==='section'&&state.floors.length<6){
  const haze=col=>{let m=mat(col);if(!m.userData.distant){m.userData.distant=true;m.emissive.set(col);m.emissiveIntensity=.36}return m};
  let wall=haze('#a0b2bb'),shadow=haze('#8499a3'),glass=haze('#8fa7ae'),edge=haze('#bac6ca');
  for(let n=-4;n<=4;n++){
   const id=n+4+faceIndex*7,storeys=5+(id*7%4),w=2.4+id%3*.37,x=W/2+fz*n*2.4-fx*29,z=D/2-fx*n*2.4-fz*29;
   const part=(a,y,depth,b,h,d,m)=>{let k=.56;box(x+fz*a*k+fx*depth*k,y*k,z-fx*a*k+fz*depth*k,(fz?b:d)*k,h*k,(fx?b:d)*k,m)};
   let h=storeys*.72;
   part(0,h*.5,0,w,h,2.86,wall);
   part(0,h+.04,0,w+.1,.09,3,edge);
   part(.56,h+.18,-.12,.76,.31,.67,shadow);if(id%3===1){part(-.56,h+.12,-.22,.39,.19,.43,edge);part(.12,h+.23,-.24,.035,.44,.034,shadow);}
   for(let k=1;k<storeys;k++){
    for(let j=-2;j<=2;j++)part(j*w*.175,k*.72+.36,1.44,.34,.50,.04,glass);
    if(id%2)part(0,k*.72+.12,1.47,w,.063,.16,edge);
    for(let side of [-1,1])part(side*w*.46,k*.72+.36,1.46,.047,.68,.05,shadow);
   }
  }
 }
 // The section remains legible while all nearby objects keep their
 // actual coordinates. Haze is represented by distance, not regenerated.
 
}
function studioDecor(c,x,z,y,dx,dz,sty,u,ext){
 let along=!!dz,wx=x+.5+dx*.43,wz=z+.5+dz*.43,seed=(x*23+z*11+(u?.id||0)*7)%23,fl=state.floors[Math.round(y/H)];
 let P=(a,h,b,w,hh,d,m)=>box(wx+(along?a:dx*b),y+h,wz+(along?dz*b:a),along?w:d,hh,along?d:w,m);
 // Distinct wall-mounted, apartment-specific details safely outside the walking envelope.
 if(['living','study','bed'].includes(c.r)&&!ext&&seed%4===0){
  P(0,1.65,-.07,.72,.16,.15,pale);P(0,1.59,-.165,.62,.03,.02,anodized);
  for(let k=-3;k<=3;k++)P(k*.075,1.59,-.18,.045,.012,.014,mat('#8e9994'));
 }
 if(c.r==='living'&&!ext&&seed%5===1){
  P(0,1.23,-.05,.48,.67,.035,artOak);P(0,1.23,-.074,.43,.62,.017,mat('#e3d7bc'));
  for(let k=0;k<5;k++){let q=[sty.sofa,sty.rug,'#c6ab68','#7ca095','#605d4f'][k];P(Math.sin(k)*.08,1.05+k*.09,-.087,.14+(k%2)*.10,.06,.009,mat(q));}
 }
 if(c.r==='kitchen'&&seed%3===2){P(0,.92,-.08,.47,.03,.12,artOak);for(let j=-1;j<=1;j++){P(j*.13,1.01,-.105,.09,.15,.08,mat(['#8b7c63','#d4b16b','#7b9a86'][j+1]));P(j*.13,1.09,-.105,.09,.02,.08,artCream);}}
 if(c.r==='bath'&&seed%2===0){P(.26,1.10,-.10,.23,.035,.12,anodized);P(.26,.94,-.13,.20,.28,.028,mat('#e9dac0','fabric'));}
 if(c.r==='store'&&u){
  let kind=u.kind;
  // Original vector sign labels, texture on a 3D board.
  let sign=studioSign(kind,u.id);
  if(seed%3===1)P(0,1.79,-.10,.94,.23,.025,sign);
 }
 // Outlet and switches are shallow wall plates with sockets, never a
 // furniture-sized block or obstacle in the resident's walking route.
 if(!ext&&['bed','living','study','entry'].includes(c.r)&&seed%3===0){
  P(.27,.19,-.029,.088,.062,.019,mat('#f0efe8'));for(let a of [.253,.283]){P(a,.194,-.041,.006,.016,.005,frameM);P(a,.176,-.041,.009,.005,.005,frameM)}
 }
 if(!ext&&['entry','hall'].includes(c.r)&&seed%2===0){P(-.31,.89,-.028,.068,.107,.019,mat('#eeeee8'));P(-.31,.90,-.041,.046,.049,.01,mat('#d5d7d1'));P(-.31,.875,-.047,.020,.007,.004,mat('#9eaca5'))}
 if(c.r==='entry'&&seed%4===1){P(0,1.12,-.07,.25,.28,.06,pale);P(0,1.17,-.106,.16,.09,.02,anodized);P(0,1.07,-.106,.12,.03,.018,mat('#4f7774'));}
}
const studioSigns=new Map();
function studioSign(kind,id){
 const k=kind+'|'+id;if(studioSigns.has(k))return studioSigns.get(k);let cv=document.createElement('canvas');cv.width=256;cv.height=64;let c=cv.getContext('2d');c.fillStyle=kind==='cafe'?'#865844':kind==='grocery'?'#387a60':'#4a707a';c.fillRect(0,0,256,64);c.strokeStyle='#e5d7b4';c.lineWidth=2;c.strokeRect(5,5,246,54);c.fillStyle='#fff4d6';c.textAlign='center';c.textBaseline='middle';c.font='bold 27px sans-serif';c.fillText(({grocery:'食料品店',cafe:'喫茶室',daily:'生活雑貨'})[kind]||'暮らしの階',128,33);
 let t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;let m=new THREE.MeshStandardMaterial({map:t,roughness:.82});m.userData.base='#476d64';studioSigns.set(k,m);return m;
}

const roomArtMaps=new Map();
function roomArtMat(style,variant){
 let k=style+'|'+variant;if(roomArtMaps.has(k))return roomArtMaps.get(k);
 let cv=document.createElement('canvas');cv.width=180;cv.height=240;let c=cv.getContext('2d'),pal=[['#dfc6a1','#447a73','#b55d42'],['#d2d5b5','#788d59','#ba763f'],['#e7d7ba','#56769d','#c99059'],['#e8c7bd','#47786f','#ad666c']][style%4];
 c.fillStyle=pal[0];c.fillRect(0,0,180,240);
 if(variant%3===0){c.fillStyle=pal[1];c.beginPath();c.arc(101,72,39,0,Math.PI*2);c.fill();c.fillStyle=pal[2];c.beginPath();c.moveTo(8,218);c.lineTo(63,112);c.lineTo(122,218);c.fill();c.fillStyle='#eae3cf';c.fillRect(0,202,180,38);}
 else if(variant%3===1){for(let j=0;j<6;j++){c.fillStyle=pal[j%3];c.beginPath();c.ellipse(40+j*20,66+j*22,28,49,j*.35,0,Math.PI*2);c.fill();}}
 else{c.fillStyle=pal[1];c.fillRect(22,27,136,186);c.strokeStyle=pal[0];c.lineWidth=8;for(let i=0;i<4;i++){c.beginPath();c.moveTo(42+i*27,195);c.quadraticCurveTo(110+i*9,40,45+i*26,46);c.stroke();}}
 let tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;let m=new THREE.MeshStandardMaterial({map:tex,roughness:.87});m.userData.base=pal[0];roomArtMaps.set(k,m);return m;
}
function studioRoomBack(c,x,z,y,dx,dz,sty,u,ext){
 let along=dz!==0,wx=x+.5+dx*.43,wz=z+.5+dz*.43,style=(u?.style??u?.id??0)%4,fl=state.floors[Math.round(y/H)],tx=along?1:0,tz=along?0:1;
 let same=(a,b)=>{if(a<0||b<0||a>=W||b>=D)return false;let o=fl[index(a,b)];if(o.u!==c.u||o.r!==c.r)return false;let nx=a+dx,nz=b+dz;if(nx<0||nz<0||nx>=W||nz>=D)return ext;let v=fl[index(nx,nz)];return ext?v.r==='void':v.u!==o.u||v.r!==o.r};
 let start=0,end=0;while(same(x-(start+1)*tx,z-(start+1)*tz))start++;while(same(x+(end+1)*tx,z+(end+1)*tz))end++;let length=start+end+1,slot=start,mid=Math.floor((length-1)/2);
 const P=(a,h,b,w,hh,d,m)=>box(wx+(along?a:dx*b),y+h,wz+(along?dz*b:a),along?w:d,hh,along?d:w,m);
 let trim=mat('#a78b70','woodpanel'),white0=mat('#f3eadb'),steel=mat('#bac3bf','',.31),opening=ext?exteriorOpening(c,x,z,dx,dz,u,fl):null;
 if(opening?.kind!=='sliding')P(0,.064,-.015,1,.102,.045,trim);P(0,1.955,-.020,1,.048,.05,artCream);
 if(c.r==='living'||c.r==='study'||c.r==='bed'){
   if((style===0||style===2)&&opening?.kind!=='sliding'){P(0,.35,-.020,1,.48,.026,mat(style===0?'#aa825e':'#7994a0','woodpanel'));P(0,.605,-.040,1,.042,.05,trim)}
   if(opening){
    let {w,low,high,kind}=opening,hh=high-low,cy=(low+high)/2;
    // Real layered pleated curtains are gathered to either side, with rail.
    residenceCurtains(x,z,y,dx,dz,w,low,high,sty);
   }else if(slot===mid&&(x+z+(u?.id||0))%3===1){
    const oak=mat(sty.wood,'woodpanel');
    P(0,1.13,-.098,.72,.043,.17,oak);
    for(let i=0;i<4;i++){
     const h=.16+.035*((i+style)%3);
     P(-.23+i*.073,1.152+h*.5,-.106,.065,h,.107,mat(['#6a8480','#d1b284','#813e33','#f3e4cb'][i]));
     P(-.23+i*.073,1.194,-.164,.051,.011,.01,white0);
    }
    P(.167,1.32,-.07,.24,.33,.04,oak);P(.167,1.32,-.098,.20,.29,.019,roomArtMat(style,x+z));
   }else if(slot===mid){
    P(0,1.26,-.058,.54,.67,.040,artOak);P(0,1.26,-.083,.49,.62,.016,roomArtMat(style,(u?.id||1)+x+z));
   }else if(slot===length-1&&length>1){
    P(0,1.70,-.080,.72,.18,.16,white0);P(0,1.62,-.176,.62,.030,.022,anodized);for(let k=-4;k<=4;k++)P(k*.06,1.62,-.19,.038,.014,.013,steel);
   }else if(slot===0&&length>2){
    P(0,1.30,-.059,.70,.065,.12,artOak);for(let j=0;j<5;j++)P(-.25+j*.11,1.42,-.103,.075,.16+(j%2)*.045,.074,mat(['#c79765','#768e7e','#a55d4f','#ccb99a','#52718b'][j]));
   }
 }else if(c.r==='kitchen'){
   if(!opening&&c.f!=='fridge'){
    const glaze=mat(['#8fa89f','#c7d6d6','#6f8995','#b99570'][style],'',.24);
    P(0,.921,-.025,1,.476,.024,mat('#e5e0d2'));
    if(wantMeshDetail()||view3==='section'){
     for(let row=0;row<4;row++)for(let col=0;col<4+(row%2);col++){
      let l=Math.max(-.5,-.5+col*.25-(row%2)*.125),r=Math.min(.5,-.25+col*.25-(row%2)*.125);
      P((l+r)/2,.744+row*.118,-.042,r-l-.009,.108,.013,glaze);
     }
    }else P(0,.921,-.042,.99,.462,.013,glaze);
   }
   if(c.f!=='fridge'&&!opening){
    let r=((c.rot||0)%4+4)%4*Math.PI/2,back=c.f==='kitchen'&&dx===-Math.round(Math.sin(r))&&dz===-Math.round(Math.cos(r)),side=along?Math.cos(r):-Math.sin(r);
    if(back){
      // Cabinet belongs above the sink, and the range hood is aligned with
      // the actual left-hand hob, not an arbitrary camera-facing wall.
      let sink=.213*side,hob=-.205*side,door=mat(style%2?'#e5d8b9':'#d6d8c8','paint');
      P(sink,1.43,-.145,.43,.48,.27,artOak);
      for(let a of [-.105,.105]){P(sink+a,1.43,-.289,.202,.435,.025,door);P(sink+a,1.27,-.311,.065,.016,.022,anodized)}
      P(hob,1.45,-.10,.165,.40,.18,steel);
      P(hob,1.25,-.16,.414,.14,.32,steel);P(hob,1.17,-.16,.428,.032,.34,anodized);
      for(let j=0;j<9;j++)P(hob-.15+j*.037,1.152,-.17,.019,.014,.22,mat('#596766','',.37));
      P(hob-.065*side,1.16,-.315,.06,.015,.016,white0);
      for(let j=0;j<3;j++)P(hob+.065*side+j*.025*side,1.198,-.324,.014,.014,.009,mat('#3a4747'));
    }else if(!c.f&&slot===mid){
      // Open storage on an unused wall segment, with safe shallow depth.
      P(0,1.39,-.11,.68,.045,.19,artOak);
      for(let j=0;j<4;j++)P(-.21+j*.13,1.48,-.15,.085,.135,.095,mat(['#d5c5a0','#77938a','#b07860','#dae0ce'][j]));
    }
   }
 }else if(c.r==='bath'||c.r==='toilet'){
   P(0,.65,-.023,.99,1.20,.023,mat('#e6e6e2','tile'));
   if(!opening&&(c.f==='sink'||slot===mid&&c.r==='bath'&&c.f!=='bath')){P(0,1.33,-.062,.48,.46,.04,anodized);P(0,1.33,-.085,.44,.42,.018,mat('#b7d7d9','',.22));P(0,1.60,-.075,.54,.075,.17,white0)}
   else if(c.f==='toilet'){P(.20,.84,-.075,.15,.065,.10,steel);P(.20,.78,-.097,.14,.10,.085,white0);}
   else if(c.f==='bath'){P(.22,1.11,-.095,.27,.034,.13,steel);P(.22,.94,-.14,.22,.29,.045,mat('#f0d8ad','fabric'));}
 }else if(c.r==='store'&&u){
   if(slot===mid){P(0,1.78,-.07,.96,.25,.05,anodized);P(0,1.78,-.104,.90,.21,.018,studioSign(u.kind,u.id));}
   else if(slot%3===0){P(0,1.36,-.058,.59,.57,.046,artOak);P(0,1.36,-.091,.54,.52,.012,mat('#e3d4ac'));for(let k=0;k<5;k++)P(0,1.54-k*.082,-.103,.45,.026,.008,mat('#637d6a'));}
 }else if(c.r==='entry'||c.r==='hall'){
  if(slot===mid&&!opening){P(0,1.23,-.05,.35,.40,.045,anodized);P(0,1.23,-.08,.30,.35,.018,roomArtMat(style,4))}
 }
}

function buildStructure(force=false){if(!state)return;let k=[state.layoutRev,view3,pickedFloor,floorCutActive,exterior,faceIndex,buildMode,selectedUnit,focusRoom,hallFollowActive(),wantMeshDetail(),typeof residenceOverview==='function'&&residenceOverview(),zoom>=2.5].join('|');if(k===sceneKey&&!force)return;sceneKey=k;for(let it of cutFixtures)if(it.ghost)for(let child of it.ghost.children)child.material.dispose();cutFixtures=[];clearGroup(structure);clearGroup(doorGroup);architecturalEdges=[];doorLeaves=[];applianceDoors=[];labels=[];gridPick=[];batch=new Map();if(view3!=='plan'&&!focusRoom){if(exterior){studioGround()}else{if(view3==='section')sectionContext();else if(view3==='3d')residenceStreetContext();let cells=state.floors[0].map((c,i)=>c.r!=='void'&&inFront(...xy(i))?xy(i):null).filter(Boolean);if(cells.length){let xs=cells.map(p=>p[0]),zs=cells.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs)+1,z0=Math.min(...zs),z1=Math.max(...zs)+1;box((x0+x1)/2,-.19,(z0+z1)/2,x1-x0+.16,.28,z1-z0+.16,mat('#496064','concrete'));box((x0+x1)/2,-.035,(z0+z1)/2,x1-x0+.12,.08,z1-z0+.12,paver);}}}
let floors=visibleFloorCount();for(let f=0;f<floors;f++){let fl=state.floors[f],y=f*H,doors=planDoors(state,f);for(let i=0;i<fl.length;i++){let c=fl[i],[x,z]=xy(i);if(!visibleCell(f,x,z))continue;if(c.r==='void'){if(view3==='plan'&&buildMode)box(x+.5,y-.075,z+.5,.985,.05,.985,mat('#aebdc0'));continue}
let u=unitAt(state,c.u),sty=styles[u?.style??(u?.id||0)%4]||styles[0],inside=view3==='plan'||view3==='section'||!exterior;if(c.r==='lift'){
 // Shaft has no solid slabs at upper floors. The cabin itself carries riders.
 if(f===0){box(x+.5,y-.085,z+.5,1,.17,1,floorM)}
 for(let a of [.04,.96])box(x+a,y-.055,z+.5,.08,.12,.99,anodized);
 for(let a of [.04,.96])box(x+.5,y-.055,z+a,.84,.12,.08,anodized);
 if(view3==='plan')box(x+.5,y-.14,z+.5,.80,.025,.80,mat('#56696e'));
 }else if(c.r==='stairs'&&f>0){
 // The opening above the lower stair flight is physically cut away.
 box(x+.5,y-.085,z+.25,1,.17,.50,floorM);box(x+.5,y+.015,z+.25,.996,.04,.50,stepLandingMat());box(x+.5,y+.015,z+.52,.99,.04,.07,stepLandingMat());
 }else{box(x+.5,y-.085,z+.5,1,.17,1,floorM);box(x+.5,y+.015,z+.5,.996,.04,.996,inside?artFloor(c,sty,u,x,z):floorM);}if(inside&&c.u&&!c.f&&c.r==='living'&&!buildMode){let below=[x>0?fl[i-1]:null,x<W-1?fl[i+1]:null,z>0?fl[i-W]:null,z<D-1?fl[i+W]:null];if(below.some(q=>q?.u===c.u&&q.f==='sofa')){box(x+.5,y+.043,z+.5,.91,.009,.89,mat(sty.rug,'rug'))}}if(inside&&selectedUnit&&!focusRoom&&c.u===selectedUnit)box(x+.5,y+.043,z+.5,.88,.006,.88,mat('#abc67a'));if(inside&&c.f){let anch=fAnchor(c,i);
 const tall=({wardrobe:1.4,fridge:1.43,shelf:1.45,tv:.94,desk:.91,kitchen:.88,sofa:.72,plant:.92,washer:.7,register:.86,table:.68,bed:.5,lamp:.82,sink:.75,bath:1.05,vending:1.32})[c.f];
 if(tall&&view3!=='plan'){fixtureBatch={f,i,p:new THREE.Vector3(anch.x,y,anch.z),tall,instances:[],hidden:false,w:Math.max(...(fSpec(c)||[.8]).slice(0,2))*.5};cutFixtures.push(fixtureBatch)}
 if(!renderer.isSoftware&&c.f!=='rug'){let dims=fSpec(c);if(dims?.[0])addShape('plane',shadowMat,anch.x,y+.046,anch.z,Math.min(1.1,dims[0]+.28),Math.min(1.5,dims[1]+.26),1,0,-Math.PI/2,anch.rot);}furnishingNow=true;if(!furnitureDraw(c,anch.x,anch.z,y+.04,sty))furniture3(c,anch.x,anch.z,y+.04,sty);furnishingNow=false;if(typeof residenceOverview!=='function'||!residenceOverview())artFurnDetail(c,anch.x,anch.z,y+.04,sty,u);fixtureBatch=null;}
if(inside&&c.r==='stairs'){
// Two flights, real half-landing and steps that reach the next level.
if(f+1<floors){let rise=H/18,step=mat('#aa9b83','woodpanel'),edge=mat('#686e65');
for(let j=0;j<9;j++){let zz=z+.12+j*.085,yy=y+rise*(j+1);box(x+.25,yy-.045,zz,.43,.09,.12,step);box(x+.25,yy+.002,zz-.055,.43,.018,.027,edge);}
box(x+.50,y+H*.5-.04,z+.88,.90,.09,.19,step);
for(let j=0;j<9;j++){let zz=z+.82-j*.085,yy=y+H*.5+rise*(j+1);box(x+.75,yy-.045,zz,.43,.09,.12,step);box(x+.75,yy+.002,zz-.055,.43,.018,.027,edge);}
for(let a of [.04,.46,.54,.96])for(let j=0;j<5;j++){let zz=z+.13+j*.17,yy=a<.5?y+H*.5*j/4:y+H*.5+H*.5*(1-j/4);cyl(x+a,yy+.31,zz,.025,.62,.025,anodized);}
}else{box(x+.5,y+.035,z+.5,.89,.06,.89,stepLandingMat());}
}if(c.r==='lift'){let gx=Math.round(Math.cos(angle)),gz=Math.round(Math.sin(angle));if(inside&&view3!=='plan'){if(!gx)box(x+.5,y+1.03,z+.5-gz*.45,.93,2.06,.10,mat('#81959d'));else for(let zz of [-.44,.44])box(x+.5,y+1.03,z+.5+zz,.12,2.06,.09,mat('#81959d'));for(let t of [-.43,.43])box(x+.5+gz*t,y+1.04,z+.5+gx*t,.07,2.08,.07,metal);box(x+.5+gx*.48,y+1.99,z+.5+gz*.48,gz?.65:.05,.13,gx?.65:.05,mat('#495960'))}else if(!inside){box(x+.5,y+1.06,z+.05,.95,2.12,.09,mat('#7d8582'));box(x+.06,y+1.06,z+.5,.09,2.12,.91,mat('#a5a5a0'));box(x+.94,y+1.06,z+.5,.09,2.12,.91,mat('#a5a5a0'));box(x+.5,y+.89,z+.94,.7,1.78,.08,metal)} }
for(let [j,dx,dz] of edgeList(f,i)){
let face=dx*Math.cos(angle)+dz*Math.sin(angle),next=j>=0?fl[j]:null,shown=j>=0&&next.r!=='void'&&visibleCell(f,...xy(j)),ext=!next||next.r==='void',door=doors.has(Math.min(i,j)+':'+Math.max(i,j));
// Full exterior has an opaque façade: do not draw hidden room partitions or door hardware through it.
if(!inside&&!ext)continue;
if(shown&&j<i)continue;
let rear=face<-.5&&!shown, divider=Math.abs(face)<.5&&(!next||next.u!==c.u), h;
if(!inside)h=2.13;else if(view3==='plan')h=.20;else if(rear)h=1.98;else if(focusRoom){
 const wet=['bath','toilet'].includes(c.r)||['bath','toilet'].includes(next?.r);
 h=ext||!shown?.16:Math.abs(face)<.5?(wet?1.18:.68):wet?.49:.28;
}else if(view3==='section'&&Math.abs(face)<.5)h=divider?2.11:.105;else if(divider)h=1.83;else h=(shown&&next?.u===c.u&&Math.abs(face)<.5)? (['bath','toilet'].includes(c.r)||['bath','toilet'].includes(next?.r)?1.01:.69):.105;
// All nearer parallel partitions are sliced at floor level, including windows and doors.
// This makes the contents visible from the four exact cardinal angles.
if(inside&&view3!=='plan'&&rear){
let wallSty={...sty,wall:c.r==='bath'||c.r==='toilet'?'#e7e8e5':c.r==='store'?'#dfdfd7':c.r==='hall'?'#c6c7bd':c.r==='kitchen'?'#e4dfd4':c.r==='bed'?sty.wall:c.r==='living'?artPaints[(u?.style??(u?.id||0)%4)%4]:sty.wall};
let opening=ext&&!door?exteriorOpening(c,x,z,dx,dz,u,fl):null;
let common=ext&&isCommonEntrance(x,z,y,dx,dz);
if(common)commonEntrance(x,z,y,dx,dz,wallSty,false);else if(opening)realSectionOpening(c,x,z,y,dx,dz,h,wallSty,u,opening);else wallEdge(x,z,y,dx,dz,h,wallSty,door,false,false,c.r);
if(!door&&!common)studioRoomBack(c,x,z,y,dx,dz,sty,u,ext);else if(door)artDoor(c,x,z,y,dx,dz,sty,u);
}else if(ext&&!inside)studioFacadeEdge(c,x,z,y,dx,dz,sty,u,door);else if(inside&&view3!=='plan'&&h<1.3&&typeof residenceCutWall==='function')residenceCutWall(x,z,y,dx,dz,h,sty,door);else wallEdge(x,z,y,dx,dz,h,sty,door,false,false,c.r);
}

if(!inside&&c.r!=='lift'&&c.r!=='stairs'){box(x+.5,y+H-.04,z+.5,1,.10,1,floorM)}else if(view3!=='plan'){let dx=Math.round(Math.cos(angle)),dz=Math.round(Math.sin(angle)),jx=x+dx,jz=z+dz,frontCell=jx<0||jx>=W||jz<0||jz>=D||fl[index(jx,jz)]?.r==='void';if(frontCell){artSectionEdge(x,z,y,dx,dz,c,fl);}}
if(inside&&view3!=='plan'&&!focusRoom&&c.u){
let fx=Math.round(Math.cos(angle)),fz=Math.round(Math.sin(angle)),nx=x+fx,nz=z+fz,ne=nx<0||nz<0||nx>=W||nz>=D?null:fl[index(nx,nz)];
if(!ne||ne.r==='void'||!visibleCell(f,nx,nz)){
let tx=fz!==0?1:0,tz=fx!==0?1:0;

let prevX=x-tx,prevZ=z-tz,prev=prevX<0||prevZ<0?null:fl[index(prevX,prevZ)];
if(prev?.u!==c.u){box(x+.5+fx*.49-tx*.49,y+H*.5,z+.5+fz*.49-tz*.49,.095,H-.14,.095,mat('#5f6968','concrete'))}
let u2=unitAt(state,c.u);if((x+z)%3===0){box(x+.5+fx*.32,y+H-.13,z+.5+fz*.32,.25,.04,.17,mat('#f8ebc9'));if(state.minute>=1140||state.minute<420)box(x+.5+fx*.27,y+H-.19,z+.5+fz*.27,.22,.03,.14,mat('#e8c37b'))}
}
}
if(inside&&view3==='plan'&&buildMode){let m=mat('#7d9094');box(x+.5,y+.055,z,.99,.009,.016,m);box(x,y+.055,z+.5,.016,.009,.99,m)}
}
for(let u of state.units.filter(v=>v.floor===f)){let cells=unitCells(state,u).filter(i=>visibleCell(f,...xy(i)));if(!cells.length)continue;let xx=cells.reduce((a,i)=>a+xy(i)[0]+.5,0)/cells.length,zz=cells.reduce((a,i)=>a+xy(i)[1]+.5,0)/cells.length;let inside=view3==='plan'||view3==='section'||!exterior;if(inside&&!focusRoom&&(view3==='plan'||view3==='section'||view3==='3d'||selectedUnit===u.id))labels.push({id:u.id,text:u.name,world:new THREE.Vector3(xx,y+(view3==='plan'?.20:1.94),zz)})}
if(view3==='3d'&&exterior&&f===0){for(let u of state.units.filter(u=>u.floor===0&&isShop(u))){
let f0=state.floors[0];for(let i of unitCells(state,u)){let [x,z]=xy(i);for(let [j,dx,dz] of edgeList(0,i)){if(j>=0&&f0[j].r!=='void')continue;let face=dx*Math.cos(angle)+dz*Math.sin(angle);if(face<.9)continue;let a=x+.5+dx*.56,b=z+.5+dz*.56;
box(a,1.98,b,dz?1.02:.16,.22,dx?1.02:.16,mat('#577668'));
box(a+dx*.25,1.80,b+dz*.25,dz?1.01:.59,.08,dx?1.01:.59,mat('#dac8aa'));
for(let q of [-.34,.34])box(a+(dz?q:0)+dx*.07,1.98,b+(dx?q:0)+dz*.07,dz?.065:.035,.12,dx?.065:.035,white);
}}}}
if(false&&view3==='3d'&&exterior&&!focusRoom){for(let z of [0,D-1])for(let x=1;x<W;x++){let row=z===0?1:D-2,c=fl[index(x,row)],p=fl[index(x-1,row)],sign=z===0?-1:1;if(c?.u&&p?.u!==c.u){box(x-.015,y+H*.51,row+.5+sign*.55,.105,H-.08,.15,mat('#8b8c80','paint'));if(f>0)box(x-.018,y+.39,row+.5+sign*.90,.07,.76,.68,mat('#c9c6bc','concrete'));}}}
// balcony facade rails at front and rear outside walls on occupied upper floors
if(false&&view3==='3d'&&exterior&&f>0&&!focusRoom){for(let z of [0,D-1])for(let x=2;x<W-1;x++){let row=z===0?1:D-2,c=fl[index(x,row)];if(!c.u||!['living','bed'].includes(c.r))continue;if(z===0){box(x+.5,y-.08,row-.42,1,.15,.82,floorM);box(x+.5,y+.68,row-.81,1,.055,.055,metal);for(let a of [-.42,-.14,.14,.42])box(x+.5+a,y+.30,row-.81,.035,.66,.035,metal)}else{box(x+.5,y-.08,row+1.39,1,.15,.75,floorM);box(x+.5,y+.68,row+1.77,1,.055,.055,metal);for(let a of [-.42,-.14,.14,.42])box(x+.5+a,y+.30,row+1.77,.035,.66,.035,metal)}}}
}
if(view3==='3d'&&exterior&&!focusRoom){studioFacade();let f=floors-1,y=f*H+H;
 // Every exposed setback is a proper terrace roof, not a bare ceiling
 // rendered as a black horizontal tile. Add waterproof membrane, edge
 // coping and roof drainage only where there is open sky.
 for(let level=0;level<floors;level++){
  const fl=state.floors[level],above=state.floors[level+1],yy=(level+1)*H,cover=mat('#919c95','concrete'),coping=mat('#b9c0b8','',.43),rail=mat('#5f7273','',.38);
  for(let i=0;i<fl.length;i++){
   if(fl[i].r==='void'||above&&above[i].r!=='void')continue;
   let [x,z]=xy(i);box(x+.5,yy+.035,z+.5,.994,.09,.994,cover);
   for(let [j,dx,dz] of edgeList(level,i)){
    if(j>=0&&fl[j].r!=='void')continue;let xx=x+.5+dx*.48,zz=z+.5+dz*.48;
    box(xx,yy+.17,zz,dz?1:.075,.33,dx?1:.075,wallM);
    box(xx,yy+.341,zz,dz?1.015:.115,.041,dx?1.015:.115,coping);
    if(level<f&&level>=1){box(xx,yy+.54,zz,dz?.99:.041,.030,dx?.99:.041,rail);
     for(let k=-.39;k<.40;k+=.26)box(xx+(dz?k:0),yy+.425,zz+(dx?k:0),.022,.20,.022,rail);}
    if((x+z+level)%5===0){box(x+.5+dx*.33,yy+.087,z+.5+dz*.33,.19,.021,.19,rail);
     for(let k=-2;k<=2;k++)box(x+.5+dx*.33+k*.032,yy+.100,z+.5+dz*.33,.011,.012,.15,coping);}
   }
   if(x%3===0&&z%3===0){box(x+.5,yy+.086,z+.5,.66,.012,.025,coping);box(x+.5,yy+.086,z+.5,.025,.012,.66,coping);}
  }
 }
 if(floors===state.floors.length){for(let x of [3,8,12]){if(state.floors[f][index(x,HALL)]?.r==='void')continue;box(x,y+.20,HALL+.45,.94,.38,.65,mat('#b4bdb9','concrete'));box(x,y+.42,HALL+.45,.99,.08,.72,mat('#778989'));for(let j=-2;j<=2;j++)box(x+j*.14,y+.30,HALL+.79,.075,.12,.025,artMetal);cyl(x,y+.52,HALL+.45,.30,.15,.30,metal);cyl(x,y+.61,HALL+.45,.38,.055,.38,artMetal)}
 // Lift overrun sits above its actual shaft; service roof is not a playable floor.
 let top=state.floors[f],roofMat=mat('#9caaa8','concrete'),flash=mat('#687678','',.36);
 for(let i=0;i<top.length;i++){let c=top[i],[x,z]=xy(i);if(c.r==='lift'){
  box(x+.5,y+.47,z+.5,.92,.91,.93,wallM);box(x+.5,y+.96,z+.5,1.02,.11,1.04,roofMat);
  box(x+.5,y+.43,z+.975,.78,.52,.035,flash);for(let j=-3;j<=3;j++)box(x+.5,y+.43+j*.062,z+1,.72,.021,.035,metal);
  box(x+.5,y+1.04,z+.5,.27,.075,.26,metal);
 }
 if(c.r==='void')continue;
 for(let [j,dx,dz] of edgeList(f,i)){if(j>=0&&top[j].r!=='void')continue;if((x+z)%5!==0)continue;
  box(x+.5+dx*.31,y+.087,z+.5+dz*.31,.20,.025,.20,flash);
  for(let k=-2;k<=2;k++)box(x+.5+dx*.31+k*.035,y+.104,z+.5+dz*.31,.014,.012,.15,metal);
 }
 }
 // Real expansion joints and protected service path, aligned with existing roof tiles.
 for(let x=2;x<W;x++){if(top[index(x,HALL)]?.r!=='void')box(x+.5,y+.074,HALL+.5,.94,.024,.28,roofMat);}
}}
makeBatch(structure);
if(!renderer.isSoftware&&insideEdgesWanted()&&architecturalEdges.length){
let pts=[],v=new THREE.Vector3();for(let [shape,matrix] of architecturalEdges){if(!shapeEdges.has(shape)){let g=new THREE.EdgesGeometry(geo[shape],52);shapeEdges.set(shape,g.attributes.position.clone());g.dispose()}let p=shapeEdges.get(shape);for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(matrix);pts.push(v.x,v.y,v.z)}}
let g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pts,3)),m=new THREE.LineBasicMaterial({color:'#2f332e',transparent:true,opacity:.13,depthWrite:false});let lines=new THREE.LineSegments(g,m);lines.userData.ownedMat=true;lines.userData.ownedGeometry=true;structure.add(lines);lines.renderOrder=10;}
if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;renderDirty=true}
function addDoorLeaf(x,z,y,dx,dz,sty,room){
 let yaw=Math.atan2(dx,dz),hinge=new THREE.Group(),wet=['bath','toilet'].includes(room),service=room==='hall'||room==='entry',wood0=wet?mat('#e5e4dc','paint'):service?mat('#a29b8d','paint'):mat(sty.wood||'#bcaa92','wood'),trim=wet?mat('#d0d4ce','paint'):mat('#b8a28b','woodpanel'),plate=mat('#aeada6','',.26);
 hinge.position.set(x-Math.cos(yaw)*.30,y,z+Math.sin(yaw)*.30);hinge.rotation.y=yaw;
 hinge.add(mesh('box',wood0,.30,.72,0,.60,1.40,.045));
 // Flush veneer, real narrow reveal and opaque privacy panel for wet rooms.
 for(let side of [-1,1]){let n=side*.023;
  if(wet){hinge.add(mesh('box',trim,.30,1.19,n,.40,.24,.006));hinge.add(mesh('box',mat('#b4c4be','paint'),.30,1.19,n+side*.005,.35,.19,.004));}
  else{for(let a of [.075,.525])hinge.add(mesh('box',trim,a,.72,n,.009,1.23,.005));for(let h of [.103,1.337])hinge.add(mesh('box',trim,.30,h,n,.455,.009,.005));}
 }
 if(!wantMeshDetail()){
  // Preserve the operating leaf and readable double-sided handles at
  // overview scale, without subpixel hardware geometry on every floor.
  for(let side of [-1,1])hinge.add(mesh('rounded',plate,.486,.79,side*.053,.115,.024,.028));
  doorGroup.add(hinge);doorLeaves.push({hinge,yaw,x,z,y,open:0});return;
 }
 // Real double sided lever sets, latch and exposed hinge barrels. The panel
 // stays the original physical door thickness with hardware on both faces.
 for(let side of [-1,1]){
  // No protruding rounded panel: the door is a flush manufactured leaf.
  hinge.add(mesh('rounded',plate,.53,.77,side*.032,.043,.115,.014));
  let pin=mesh('cyl',plate,.53,.79,side*.049,.028,.045,.028);pin.rotation.x=Math.PI/2;hinge.add(pin);
  hinge.add(mesh('rounded',plate,.486,.79,side*.069,.115,.023,.028));
  hinge.add(mesh('cyl',mat('#454b48'),.53,.739,side*.042,.012,.014,.012));
 }
 for(let yy of [.24,1.20])hinge.add(mesh('cyl',plate,.004,yy,.026,.020,.098,.020));
 hinge.add(mesh('rounded',plate,.599,.79,0,.008,.043,.023));doorGroup.add(hinge);doorLeaves.push({hinge,yaw,x,z,y,open:0});
}
function studioFridgeDoor(c,x,z,y,ry,bodyMat,handleMat){
 if(!fixtureBatch&&buildMode&&view3==='plan'){
   addShape('rounded',bodyMat,x+Math.sin(ry)*.296,y+.68,z+Math.cos(ry)*.296,.60,1.30,.055,ry);return
 }
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;doorGroup.add(g);
 if(fixtureBatch)fixtureBatch.hinged=g;
 let leaves=[];for(let side of [-1,1]){
  let h=new THREE.Group();h.position.set(side*.302,0,.296);g.add(h);let panel=mesh('rounded',bodyMat,-side*.15,.68,0,.30,1.30,.055);h.add(panel);
  h.add(mesh('rounded',handleMat,-side*.26,.89,.044,.025,.26,.029));h.add(mesh('rounded',handleMat,-side*.26,.30,.044,.025,.17,.029));h.add(mesh('box',mat('#4b5959'),-side*.15,.455,.031,.29,.019,.012));leaves.push({node:h,side})
 }
 applianceDoors.push({g,leaves,c,open:0})
}
function studioApplianceMotion(){
 const active=new Set(state.residents.filter(r=>activeUse(r)&&r.action==='食材を出す').map(r=>interactionCell(state,r)));
 for(let a of applianceDoors){
  let t=active.has(a.c)?1:0;a.open=!speed?t:a.open+(t-a.open)*.28;if(Math.abs(t-a.open)<.01)a.open=t;
  for(let v of a.leaves)v.node.rotation.y=v.side*.99*a.open;
 }
}
function updatePrivateDoorLeaves(){
 const live=new Set();
 for(let m of state.life?.privateMoments||[]){
  if(m.stage!=='private'||!floorAllowed(m.floor)||exterior||focusRoom&&focusRoom!==m.unit)continue;
  let u=unitAt(state,m.unit),cells=new Set(m.cells),fl=state.floors[m.floor],doors=planDoors(state,m.floor);
  for(let edge of doors){let [i,j]=edge.split(':').map(Number);if(cells.has(i)===cells.has(j)||fl[i]?.u!==m.unit||fl[j]?.u!==m.unit)continue;
   let [x,z]=xy(i),[xx,zz]=xy(j),mx=(x+xx+1)/2,mz=(z+zz+1)/2,dy=m.floor*H,k=m.floor+':'+edge;
   if(!visibleCell(m.floor,x,z)&&!visibleCell(m.floor,xx,zz))continue;live.add(k);
   let d=doorLeaves.find(q=>Math.abs(q.y-dy)<.08&&Math.hypot(q.x-mx,q.z-mz)<.06);
   if(!d){addDoorLeaf(mx,mz,dy,xx-x,zz-z,styles[u.style??0]||styles[0],'bed');d=doorLeaves.at(-1);d.temporaryPrivacy=k;}
  }
 }
 for(let i=doorLeaves.length-1;i>=0;i--){let d=doorLeaves[i];if(d.temporaryPrivacy&&!live.has(d.temporaryPrivacy)){doorGroup.remove(d.hinge);doorLeaves.splice(i,1)}}
}
function updateDoorLeaves(){updatePrivateDoorLeaves();for(let d of doorLeaves){let open=[...personMeshes.values()].some(q=>Math.abs(q.group.position.y-d.y)<.65&&Math.hypot(q.group.position.x-d.x,q.group.position.z-d.z)<.80);if(!open)open=state.residents.some(r=>!r.outside&&((r.motion||[]).some(n=>{let p=np(n);return Math.abs(p.f*H-d.y)<.1&&Math.hypot(p.x-d.x,p.z-d.z)<.55})));let privateDoor=(state.life?.privateMoments||[]).some(m=>m.stage==='private'&&Math.abs(m.floor*H-d.y)<.10&&m.cells.some(i=>{let [x,z]=xy(i);return Math.hypot(x+.5-d.x,z+.5-d.z)<.75}));if(privateDoor){open=false;d.open=0}else d.open=open?1:d.open*.64;d.hinge.rotation.y=d.yaw+d.open*1.4;
 d.hinge.visible=true;
 if((view3==='section'||follow)&&d.open>.1){
  const center=d.hinge.localToWorld(new THREE.Vector3(.30,.71,0)),right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),into=camera.getWorldDirection(new THREE.Vector3());
  const span=.15+.30*Math.abs(right.x*Math.cos(d.hinge.rotation.y)-right.z*Math.sin(d.hinge.rotation.y));
  for(const [id,q] of personMeshes){
   if(!q.group.visible||follow&&id!==selectedPerson||Math.abs(q.group.position.y-d.y)>.5)continue;
   const ray=q.group.position.clone().add(new THREE.Vector3(0,.7,0)).sub(center);
   if(ray.dot(into)>0&&Math.abs(ray.dot(right))<span){d.hinge.visible=false;break}
  }
 }
}}
function mesh(shape,m,x,y,z,w,h,d){let o=new THREE.Mesh(geo[shape],m);o.position.set(x,y,z);o.scale.set(w,h,d);return o}
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;let sh=shadowCanvas.getContext('2d'),gr=sh.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(29,36,32,0.40)');gr.addColorStop(1,'rgba(30,36,27,0)');sh.fillStyle=gr;sh.fillRect(0,0,64,64);let shadowTex=new THREE.CanvasTexture(shadowCanvas),shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
function newPerson(r){let q=buildPerson(r);personMeshes.set(r.id,q);return q}
function personCoord(r){
 let n=ensureNav(state,r),p=n===null?{f:Math.floor(r.n/(W*D)),x:xy(r.n%(W*D))[0]+.5,z:xy(r.n%(W*D))[1]+.5}:np(n);
 if(r.liftWaiting&&r.liftWaitPos)p=r.liftWaitPos;else if(r.inLift){let a=state.elevator.riders.findIndex(q=>q.id===r.id);p={f:state.elevator.floor,x:1.5+(a%2===0?-.18:.18),z:HALL+.5+(a<2?-.18:.18)}}else if(activeUse(r)){p={f:r.use.f,x:r.use.pose.x,z:r.use.pose.z}}
 return new THREE.Vector3(p.x,p.f*H+.03,p.z)
}
function tracePoint(points,t){if(points.length<2)return{p:points[0]?.clone(),dir:null};let lengths=[],total=0;for(let j=1;j<points.length;j++){let l=points[j].distanceTo(points[j-1]);lengths.push(l);total+=l}let along=t*total;for(let j=0;j<lengths.length;j++){let l=lengths[j];if(along<=l||j===lengths.length-1){let a=points[j],b=points[j+1],d=b.clone().sub(a);return{p:a.clone().lerp(b,l?clamp(along/l,0,1):1),dir:d.x*d.x+d.z*d.z>.00001?Math.atan2(d.x,d.z):null,stair:!!(a.stair&&b.stair)}}along-=l}return{p:points.at(-1).clone(),dir:null}}
function displayRoute(nodes){
 const v=n=>{let p=np(n);return new THREE.Vector3(p.x,p.f*H+.03,p.z)},out=[];for(let i=0;i<nodes.length;i++){let p=np(nodes[i]);if(i){let a=np(nodes[i-1]);if(a.f!==p.f&&Math.floor(a.x)===0&&Math.floor(p.x)===0){let low=Math.min(a.f,p.f)*H+.03,sz=HALL,rise=H/18,pts=[];
 // Actual stair tread centreline matches the 9+9 rendered treads and
 // half-landing, rather than a straight path through the empty shaft.
 const tread=(x,y,z)=>{let t=new THREE.Vector3(x,y,z);t.stair=true;return t};
 pts.push(tread(.25,low,sz+.025));
 for(let j=0;j<9;j++)pts.push(tread(.25,low+rise*(j+1),sz+.12+j*.085));
 pts.push(tread(.50,low+H*.5,sz+.88),tread(.75,low+H*.5,sz+.88));
 for(let j=0;j<9;j++)pts.push(tread(.75,low+H*.5+rise*(j+1),sz+.82-j*.085));
 pts.push(tread(.75,low+H,sz+.025));out.push(...(p.f>a.f?pts:pts.reverse()));}}out.push(v(nodes[i]));}return out
}

// Wide camera views use real low-resolution rigs; at close zoom, skip
// resident rendering only when fully outside the actual camera frustum.
const residentClip=new THREE.Vector3();
function residentInFrame(x,y,z){
 if(zoom<1.35||exterior||!camera)return true;
 residentClip.set(x,y+.55,z).project(camera);
 return Number.isFinite(residentClip.x)&&Math.abs(residentClip.x)<1.36&&Math.abs(residentClip.y)<1.42&&residentClip.z>=-1.2&&residentClip.z<=1.2;
}
// Timed fixture approach, weight transfer and return. Navigation remains
// at the reserved approach node until the resident releases the fixture.
function fixtureBlend(q,r,now,walk){
 const use=r.use;
 if(q.privacy)q.privacy.visible=false;
 if(!q.rig||!activeUse(r)||walk||!['chair','seat','toilet','bath'].includes(use.mode)){q.transfer=null;return null}
 if(!q.transfer||q.transfer.use!==use){
  q.transfer={use,arrived:now,leaving:null,yaw:q.dir};
 }
 let phase=q.transfer;
 if(r.remaining<=speed&&phase.leaving===null)phase.leaving=now;
 let duration=speed===1?565:340;
 let raw=!speed?1:clamp(phase.leaving===null?(now-phase.arrived)/duration:1-(now-phase.leaving)/duration,0,1);
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
 const bath=use.mode==='bath';
 let travel=bath?ease((raw-.38)/.28):ease(raw/.82),weight=ease((raw-.16)/.84);
 let p=use.approach;
 q.group.position.set(p.x+(use.pose.x-p.x)*travel,use.f*H+.03,p.z+(use.pose.z-p.z)*travel);
 let delta=use.yaw-phase.yaw;
 q.group.rotation.y=phase.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*ease(raw/.51);
 if(bath&&raw<1){
  if(!q.privacy){
   const g=q.privacy=new THREE.Group(),cloth=mat('#b1cbc6','fabric'),edge=mat('#a0c0ba','fabric');
   for(let i=0;i<4;i++){
    let rail=new THREE.Group();rail.rotation.y=i*Math.PI/2;g.add(rail);
    for(let j=0;j<8;j++)rail.add(mesh('box',j%2?cloth:edge,(j-3.5)*.124,.692,.485+(j%2)*.012,.131,1.36,.015))
   }
   g.add(mesh('box',cloth,0,1.38,0,.99,.012,.99));q.group.add(g)
  }
  const g=q.privacy,[x,z]=xy(use.i),spread=ease(raw/.36)*ease((1-raw)/.32);
  g.visible=spread>.01;g.position.copy(q.group.worldToLocal(new THREE.Vector3(x+.5,use.f*H+.03,z+.5)));g.rotation.y=-q.group.rotation.y;
  for(let rail of g.children.slice(0,4)){for(let j=0;j<8;j++){let strip=rail.children[j];strip.position.x=-.494+(j+.5)*.124*spread;strip.scale.x=.132*spread}}
  const top=g.children[4];top.visible=view3==='plan';top.scale.x=.99*spread;top.position.x=-.495*(1-spread);
 }
 return {weight,raw,bath,submerged:bath&&raw>=.52}
}
function transferPose(q,blend){
 if(!blend||blend.raw>=1)return;
 const w=blend.weight,bow=Math.sin(w*Math.PI);
 if(blend.bath){
  if(blend.submerged)q.bathHead.position.y+=.22*(1-w);
  else rotateRigPart(q,'spine02',new THREE.Vector3(1,0,0),.23*bow);
  return
 }
 // Resolve knees toward the actual seated foot positions so the feet
 // move ahead of the hips during the weight transfer.
 const legs=q.walkRig.map(l=>({l,target:localBone(q,l.foot)}));
 q.beforeTransfer=q.rest.map(([b])=>[b,b.position.clone(),b.quaternion.clone()]);
 for(const [b,p,rot] of q.rest){
  b.position.lerp(p,1-w);b.quaternion.slerp(rot,1-w)
 }
 q.body.position.multiplyScalar(w);q.body.position.z+=.064*bow;
 rotateRigPart(q,'spine02',new THREE.Vector3(1,0,0),.29*bow);
 rotateRigPart(q,'head',new THREE.Vector3(1,0,0),-.09*bow);
 for(const {l,target} of legs){
  const root=localBone(q,l.up),sign=l.side==='l'?1:-1;
  const f=clamp((blend.raw-.10-sign*.055)/.74,0,1);
  const ankle=new THREE.Vector3(l.ankleX,l.ankleY-(q.nightwearActive?q.nightwearFloorOffset||0:0),-.035*q.height/1.15);
  ankle.lerp(target,f*f*(3-2*f));
  ankle.y+=.028*Math.sin(Math.PI*f);
  const axis=ankle.clone().sub(root),d=clamp(axis.length(),Math.abs(l.len-l.shin)+.001,l.len+l.shin-.001);
  axis.normalize();
  const run=(l.len*l.len-l.shin*l.shin+d*d)/(2*d),rise=Math.sqrt(Math.max(0,l.len*l.len-run*run));
  const pole=new THREE.Vector3(0,0,1);pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const knee=root.clone().addScaledVector(axis,run).addScaledVector(pole,rise);
  ankle.copy(root).addScaledVector(axis,d);
  aimBone(q,'upperleg'+l.side,'lowerleg'+l.side,knee.clone().sub(root).normalize());
  directBone(q,l.lower,l.axis,ankle.clone().sub(knee).normalize());
  l.foot.position.copy(l.foot.parent.worldToLocal(q.group.localToWorld(ankle)));
  l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q.group.getWorldQuaternion(new THREE.Quaternion())).multiply(l.quat));
  l.foot.updateWorldMatrix(true,true)
 }
 if(w<.92){if(q.book)q.book.visible=false;if(q.props)q.props.visible=false;
  for(let tool of Object.values(q.utensils||{}))tool.visible=false}
 q.group.updateMatrixWorld(true)
}

function syncPeople(now){let ids=new Set(state.residents.map(r=>r.id));for(let [id,q] of personMeshes)if(!ids.has(id)){q.group.traverse(o=>{if(o.userData.bathGeometry)o.geometry.dispose();for(let m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[]))if(m.userData?.residentOwn)m.dispose()});peopleGroup.remove(q.group);personMeshes.delete(id)}
for(let r of state.residents){let stage=r.age<13?0:r.age<19?1:r.age>=65?3:2,q=personMeshes.get(r.id);
 // Only materialize models when the resident is actually within the selected view.
 // Hidden households still run the complete life simulation in state.
 let rp=r.navPos!==undefined?np(r.navPos):{f:Math.floor(r.n/(W*D)),x:xy(r.n%(W*D))[0]+.5,z:xy(r.n%(W*D))[1]+.5};let rx=clamp(Math.floor(rp.x),0,W-1),rz=clamp(Math.floor(rp.z),0,D-1),ru=state.floors[rp.f]?.[index(rx,rz)]?.u;
 let candidateVisible=!r.outside&&r.action!=='ふたりの時間'&&floorAllowed(rp.f)&&(view3==='plan'?true:!exterior&&inFront(rx,rz))&&(!focusRoom||ru===focusRoom||r.use&&state.floors[r.use.f]?.[r.use.i]?.u===focusRoom)&&residentInFrame(rp.x,rp.f*H+.03,rp.z);
 if(!candidateVisible&&!q)continue;
 if(q&&candidateVisible)q.lastVisibleAt=now;
 if(q&&!candidateVisible&&personMeshes.size>60&&now-(q.lastVisibleAt||now)>12000){q.group.traverse(o=>{if(o.userData.bathGeometry)o.geometry.dispose();for(let m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[]))if(m.userData?.residentOwn)m.dispose()});peopleGroup.remove(q.group);personMeshes.delete(r.id);continue}
 if(q&&q.ageStage!==undefined&&q.ageStage!==stage){q.group.traverse(o=>{if(o.userData.bathGeometry)o.geometry.dispose();for(let m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[]))if(m.userData?.residentOwn)m.dispose()});peopleGroup.remove(q.group);personMeshes.delete(r.id);q=null}q=q||newPerson(r);q.ageStage=stage;if(candidateVisible)q.lastVisibleAt=now;let pos=personCoord(r),actUse=activeUse(r),k=(r.motionSeq||0)+':'+r.action+':'+r.route.length+':'+actUse+':'+r.navPos+':'+!!r.inLift+':'+!!r.liftWaiting+':'+!!r.outside+':'+(r.liftWaitPos?.x??'')+':'+(r.liftWaitPos?.z??'');
 if(q.rKey===null){q.rKey=k;q.motionSeq=r.motionSeq||0;q.trace=[pos.clone()];q.group.position.copy(pos)}
 if(q.rKey!==k){
  let moved=q.motionSeq!==(r.motionSeq||0);q.motionSeq=r.motionSeq||0;q.rKey=k;q.start=now;q.traceWalking=false;q.traceProgress=0;q.traceStartDistance=q.gaitDistance||0;
  if(r.inLift){
   if(q.wasLiftWaiting&&r.liftBoardRoute?.length){q.trace=displayRoute(r.liftBoardRoute);q.trace.push(pos.clone());q.traceWalking=true;q.traceLength=q.trace.slice(1).reduce((sum,v,i)=>sum+v.distanceTo(q.trace[i]),0)}
   else q.trace=[pos.clone()];
  }
  else if(r.liftWaiting){let old=q.group.position.clone();q.trace=r.liftWaitRoute?.length>1?displayRoute(r.liftWaitRoute):old.distanceTo(pos)<1.8?[old,pos.clone()]:[pos.clone()];q.traceWalking=q.trace.length>1;q.traceLength=q.trace.slice(1).reduce((sum,v,i)=>sum+v.distanceTo(q.trace[i]),0);}
  else if(q.wasInLift&&!r.inLift){let old=q.group.position.clone();q.trace=old.distanceTo(pos)<.7?[old,pos.clone()]:[pos.clone()];q.traceWalking=q.trace.length>1;q.traceLength=old.distanceTo(pos);}
  else if(moved&&r.motion?.length>1&&!r.inLift){let old=q.group.position.clone();q.trace=displayRoute(r.motion);if(old.distanceTo(q.trace[0])<.21&&old.distanceTo(q.trace[0])>.008&&Math.abs(old.y-q.trace[0].y)<.02)q.trace.unshift(old);q.traceWalking=true;q.traceLength=q.trace.slice(1).reduce((n,v,i)=>n+v.distanceTo(q.trace[i]),0)}
  else if(actUse){let a=r.use.approach;q.trace=[new THREE.Vector3(a.x,r.use.f*H+.03,a.z),pos.clone()];q.traceLength=q.trace[0].distanceTo(pos);q.traceWalking=r.use.mode==='stand'&&q.traceLength>.035;}
  else q.trace=[pos.clone()];
  q.group.position.copy(q.trace[0]);
 }
 let p=r.navPos!==undefined?np(r.navPos):{f:Math.floor(r.n/(W*D)),x:xy(r.n%(W*D))[0]+.5,z:xy(r.n%(W*D))[1]+.5};let x=clamp(Math.floor(p.x),0,W-1),z=clamp(Math.floor(p.z),0,D-1),u=state.floors[p.f]?.[index(x,z)]?.u;
 q.group.visible=!r.outside&&r.action!=='ふたりの時間'&&floorAllowed(p.f)&&(view3==='plan'?true:!exterior&&inFront(x,z));if(focusRoom&&u!==focusRoom&&(!r.use||state.floors[r.use.f]?.[r.use.i]?.u!==focusRoom))q.group.visible=false;
 let t=!speed?1:q.trace?.length>1?clamp((now-(q.start||now))/(speed===1?600:550),0,1):1,walk=!!(q.traceWalking&&t<1),trace=tracePoint(q.trace||[pos],t);
 q.visualStair=!!(walk&&trace.stair);if(trace.p)q.group.position.copy(trace.p);if(r.inLift){if(!walk)q.group.position.copy(pos);q.group.position.y=liftVisual.y+.03;}if(r.liftWaiting&&t>=1)q.group.position.copy(pos);q.wasInLift=!!r.inLift;q.wasLiftWaiting=!!r.liftWaiting;if(q.traceWalking){q.gaitDistance=(q.traceStartDistance||0)+(q.traceLength||0)*t;}if(trace.dir!==null&&walk){let d=Math.atan2(Math.sin(trace.dir-q.dir),Math.cos(trace.dir-q.dir)),dt=Math.max(16,Math.min(120,now-(q.headingAt||now-16)));q.dir+=clamp(d,-dt*.016,dt*.016);q.headingAt=now;}else q.headingAt=now;
 if(actUse&&(!walk||t>=1)){q.group.position.copy(t>=1?pos:q.group.position);q.group.rotation.y=r.use.yaw}else q.group.rotation.y=q.dir;
 // Seat/bed usage starts only after the actual walking path arrives at the approach point.
 let active=!walk&&!r.route.length&&!r.inLift&&!r.liftWaiting&&r.remaining>0&&(actUse||!r.use)&&t>=.98;
 if(q.group.visible&&!residentInFrame(q.group.position.x,q.group.position.y,q.group.position.z))q.group.visible=false;
 if(q.group.visible){updateResidentDetail(q,r,!!focusRoom||zoom>=3.20||typeof follow!=='undefined'&&follow&&selectedPerson===r.id);if(q.rig&&state.minute>=1080&&!q.nightwearActive)requestResidentNightwear(q.rigKind,false);q.body.visible=true;
 if(q.beforeTransfer){for(let [b,p,rot] of q.beforeTransfer){b.position.copy(p);b.quaternion.copy(rot)}q.beforeTransfer=null}
 const blend=fixtureBlend(q,r,now,walk);
 if(blend)active=!blend.bath||blend.submerged;
 animateResident(q,r,now,walk,active);animateResidentFace(q,r,now,active);
 applyBathAppearance(q,r,now,!!blend?.submerged);transferPose(q,blend);q.visualActive=active;q.visualBlend=blend;q.visualWalking=walk;updateSculptedResident(q,r,now);
 }else{if(q.highTexture)updateResidentTextureDetail(q,false);if(q.sculpted?.high)updateSculptedDetail(q,false);}
 }
for(let u of state.units.filter(v=>isShop(v)&&operational(state,v))){let key0=-u.id,worker=staffMeshes.get(key0);if(!worker){let q=newPerson({id:key0,age:28,color:'#456b66'});personMeshes.delete(key0);staffMeshes.set(key0,q);worker=q}let i=furniture(state,u,'register')[0];if(i===undefined){worker.group.visible=false;continue}let c=state.floors[u.floor][i],a=fAnchor(c,i),staff=atLocal(c,i,0,-(FURN_PHYS.register[1]/2+BODY_RADIUS+.06)),n=nid(u.floor,staff.x,staff.z),p=np(n);
 worker.group.position.set(p.x,u.floor*H+.03,p.z);worker.group.rotation.y=a.rot;worker.group.visible=floorAllowed(u.floor)&&navFree(state,n,0)&&(!focusRoom||u.id===focusRoom)&&state.minute>=480&&state.minute<1260&&(view3==='plan'?u.floor===pickedFloor:!exterior&&inFront(...xy(i)));animateResident(worker,{id:Math.abs(key0)+100,age:35,action:'待機'},now,false,false);}
for(let [id,q] of staffMeshes){if(!unitAt(state,-id)||!operational(state,unitAt(state,-id))){peopleGroup.remove(q.group);staffMeshes.delete(id)}}
}
const elevatorCab=new THREE.Group();elevatorCab.add(mesh('box',metal,0,.05,0,.77,.10,.77));elevatorCab.add(mesh('box',mat('#9faeaa'),0,.81,-.35,.77,1.55,.06));for(let x of [-.35,.35])for(let z of [-.34,.34])elevatorCab.add(mesh('box',metal,x,.80,z,.045,1.55,.045));elevatorCab.add(mesh('box',mat('#c5c8b8'),0,1.58,0,.81,.06,.79));for(let x of [-.34,.34])elevatorCab.add(mesh('box',anodized,x,.75,0,.028,.06,.65));scene.add(elevatorCab);
let liftVisual={state:null,floor:null,from:0,to:0,y:0,start:0};
function updateLift(now){let f=state.elevator?.floor??0;
 if(liftVisual.state!==state||liftVisual.floor===null||!speed){liftVisual.state=state;liftVisual.floor=f;liftVisual.from=liftVisual.to=liftVisual.y=f*H;liftVisual.start=now}
 else if(liftVisual.floor!==f){liftVisual.floor=f;liftVisual.from=liftVisual.y;liftVisual.to=f*H;liftVisual.start=now}
 let t=speed?clamp((now-liftVisual.start)/570,0,1):1;t=t*t*(3-2*t);liftVisual.y=liftVisual.from+(liftVisual.to-liftVisual.from)*t;
 elevatorCab.visible=!focusRoom&&!exterior&&floorAllowed(f)&&(!floorCutActive||liftVisual.y<(pickedFloor+1)*H-.02);elevatorCab.position.set(1.5,liftVisual.y,HALL+.5);elevatorCab.rotation.y=angle-Math.PI/2;
}
const ghostMaterial=new THREE.MeshBasicMaterial({color:'#b6ef83',transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide});
function setGhost(cells,valid=true){clearGroup(floatGroup);ghost=cells;ghostMaterial.color.set(valid?'#c5ee89':'#f16d60');for(let i of cells){let [x,z]=xy(i),o=mesh('box',ghostMaterial,x+.5,pickedFloor*H+.09,z+.5,.98,.05,.98);floatGroup.add(o)}renderDirty=true}
function previewFixtures(cells,layout){
 const saved=batch,oldFlag=furnishingNow;batch=new Map();furnishingNow=false;
 try{
  for(let i of cells){
   const c=layout[i];if(!c?.f)continue;
   const a=fAnchor(c,i),y=pickedFloor*H+.12,sty=styles[0];
   if(!furnitureDraw(c,a.x,a.z,y,sty))furniture3(c,a.x,a.z,y,sty);
  }
  makeBatch(floatGroup);
 }finally{batch=saved;furnishingNow=oldFlag}
}
function setTemplateGhost(layout,cells){
 if(!layout?.ok){setGhost(cells,false);return}
 clearGroup(floatGroup);ghost=cells;
 const palette={living:'#e6b376',bed:'#7eb8a5',kitchen:'#9de1dd',bath:'#79bade',toilet:'#b8a8da',entry:'#e2d2b7',study:'#ebd681'};
 for(let i of cells){
  const [x,z]=xy(i),c=layout.cells[i],m=new THREE.MeshBasicMaterial({color:palette[c.r]||'#a4d299',transparent:true,opacity:.75,depthWrite:false});
  const o=mesh('box',m,x+.5,pickedFloor*H+.09,z+.5,.98,.045,.98);
  o.userData.ownedMat=true;floatGroup.add(o);
 }
 previewFixtures(cells,layout.cells);renderDirty=true
}
function layoutCanvas(){let top=Math.ceil(Math.max(...['.hud'].map(q=>document.querySelector(q).getBoundingClientRect().bottom)))+4,bottom=Math.floor(document.getElementById('bottom').getBoundingClientRect().top)-3;bottom=Math.max(bottom,top+100);document.querySelector('.side').style.bottom=(document.documentElement.clientHeight-bottom+7)+'px';world.style.top=top+'px';world.style.bottom='auto';world.style.height=(bottom-top)+'px';let layer=document.getElementById('labelLayer');layer.style.top=top+'px';layer.style.bottom='auto';layer.style.height=(bottom-top)+'px';let panel=document.getElementById('panel');panel.style.top='auto';panel.style.bottom=(document.documentElement.clientHeight-bottom+6)+'px';panel.style.maxHeight=Math.max(100,bottom-top-10)+'px';}
function resizeWorld(){let nw=world.clientWidth,nh=world.clientHeight;if(nw!==width||nh!==height){width=nw;height=nh;renderer.setSize(width,height,false)}updateCamera();renderDirty=true}
function syncRenderResolution(){if(renderer.isSoftware)return;let desired=Math.min(devicePixelRatio||1,wantMeshDetail()?1.9:1.55);if(Math.abs(renderer.getPixelRatio()-desired)>.01){renderer.setPixelRatio(desired);renderer.setSize(width,height,false)}}
function updateCamera(){if(!width||!height)return;syncRenderResolution();let aspect=width/height,fit=Math.max(W*.58,D*.65),vertical=state?state.floors.length*H:4;let span=faceIndex%2?D:W;if(focusRoom){let u=unitAt(state,focusRoom),cells=u?unitCells(state,u):[],xs=cells.map(i=>xy(i)[0]),zs=cells.map(i=>xy(i)[1]);if(cells.length){let ww=Math.max(...xs)-Math.min(...xs)+1,dd=Math.max(...zs)-Math.min(...zs)+1,aa=angle+(view3==='section'?0:.14),tt=view3==='section'?0:.42;span=Math.abs(Math.sin(aa))*ww+Math.abs(Math.cos(aa))*dd+.24;vertical=H*Math.cos(tt)+(Math.abs(Math.cos(aa))*ww+Math.abs(Math.sin(aa))*dd)*Math.sin(tt)+.12;}}scaleBase=view3==='plan'?Math.max(D*.56,W/(2*aspect)*1.08):Math.max(vertical*.65+1.15,span/(2*aspect)*1.13);let inset=view3==='plan'&&typeof buildMode!=='undefined'&&buildMode&&width<=500&&height>160?54:0;
if(inset)scaleBase=Math.max(scaleBase,D*.54*height/(height-inset));
let z=scaleBase/zoom;camera=view3==='3d'&&!exterior?interiorCamera:orthoCamera;camera.left=-z*aspect;camera.right=z*aspect;camera.top=z*(1+inset/height);camera.bottom=z*(-1+inset/height);camera.near=.08;camera.far=200;if(camera.isPerspectiveCamera){camera.aspect=aspect;camera.fov=42;}camera.updateProjectionMatrix();if(view3==='plan'){camera.position.copy(target).add(new THREE.Vector3(0,46,.0001));camera.up.set(0,0,-1)}else{let tilt=view3==='section'?0:focusRoom?.42:exterior?.34:faceIndex%2?.57:camTilt;let cameraAngle=angle+(view3==='section'?0:focusRoom?.14:exterior?.17:.32);let distance=camera.isPerspectiveCamera?Math.max(1.5,z/Math.tan(camera.fov*Math.PI/360)):45;camera.position.copy(target).add(new THREE.Vector3(Math.cos(cameraAngle)*distance*Math.cos(tilt),distance*Math.sin(tilt),Math.sin(cameraAngle)*distance*Math.cos(tilt)));camera.up.set(0,1,0)}camera.lookAt(target);camera.updateMatrixWorld();renderDirty=true}
function spanFit(horiz,w,h){return clamp((faceIndex%2?D:W)*1.13/(horiz+.45),1.15,4.1)}
function centerWorld(){if(focusRoom){let u=unitAt(state,focusRoom),cells=u?unitCells(state,u):[];if(cells.length){let xs=cells.map(i=>xy(i)[0]),zs=cells.map(i=>xy(i)[1]),xx=(Math.min(...xs)+Math.max(...xs)+1)/2,zz=(Math.min(...zs)+Math.max(...zs)+1)/2;target.set(xx,u.floor*H+.87,zz);zoom=1.04;updateCamera();return}}let f=view3==='plan'?pickedFloor*H:visibleFloorCount()*H/2;
let px=W/2,pz=D/2,initialZoom=0;
if(view3==='3d'&&!exterior&&width<600){let u=state.units.find(v=>v.floor===Math.min(pickedFloor,state.floors.length-1)&&v.kind==='home'&&v.occupants.length&&unitCells(state,v).some(i=>inFront(...xy(i))))||state.units.find(v=>v.kind==='home'&&unitCells(state,v).some(i=>inFront(...xy(i))));if(u){let pts=unitCells(state,u).filter(i=>inFront(...xy(i))).map(xy);if(pts.length){px=pts.reduce((a,p)=>a+p[0]+.5,0)/pts.length;pz=pts.reduce((a,p)=>a+p[1]+.5,0)/pts.length;let minX=Math.min(...pts.map(v=>v[0])),maxX=Math.max(...pts.map(v=>v[0])),minZ=Math.min(...pts.map(v=>v[1])),maxZ=Math.max(...pts.map(v=>v[1]));let a=angle+.32,horiz=(maxX-minX+1)*Math.abs(Math.sin(a))+(maxZ-minZ+1)*Math.abs(Math.cos(a));initialZoom=spanFit(horiz,width,height)}}}
if(view3==='plan'&&!buildMode&&width<600){
 let u=state.units.find(u=>u.floor===pickedFloor&&u.kind==='home'&&u.occupants.length);
 if(u){let pts=unitCells(state,u).map(xy);if(pts.length){px=pts.reduce((n,p)=>n+p[0]+.5,0)/pts.length;pz=pts.reduce((n,p)=>n+p[1]+.5,0)/pts.length;let span=Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))+1;initialZoom=clamp(W*1.08/(span+1.8),1.2,2.55)}}
}
target.set(px,f-(view3==='plan'?0:.18),pz);zoom=view3==='plan'&&!buildMode&&initialZoom?initialZoom:view3==='3d'&&!exterior?(width<600?(visibleFloorCount()===1?(initialZoom||3.0):2.75):1.16):view3==='section'&&width<600&&visibleFloorCount()<=4?2.30:1;updateCamera();if(view3==='section'){
  if(width<600&&height>width){
   const oneStorey=visibleFloorCount()===1;
   zoom=clamp(scaleBase/(oneStorey?2.82:Math.max(f*1.18,3.0)),1,oneStorey?4.2:3.4);
   target.y=oneStorey?H*.58:Math.max(f,scaleBase/zoom*.52);
   const seen=state.residents.filter(r=>!r.outside&&!r.inLift).map(personCoord).filter(v=>floorAllowed(Math.floor(v.y/H))&&inFront(Math.floor(v.x),Math.floor(v.z)));
   const axis=faceIndex%2?'z':'x',half=scaleBase/zoom*width/height;
   let best=-1;
   for(const v of seen){
    const count=seen.filter(p=>Math.abs(p[axis]-v[axis])<half-.33).length;
    const score=count*10-Math.abs(v[axis]-(faceIndex%2?D:W)/2);
    if(score>best){best=score;target[axis]=clamp(v[axis],half,(faceIndex%2?D:W)-half)}
   }
  }
  else target.y=Math.max(f-.18,scaleBase/zoom*.56);
  updateCamera()
 }}
function switchView(mode){focusRoom=0;view3=mode;if(mode!=='3d')exterior=false;centerWorld();sceneKey='';buildStructure();setGhost([])}
function projectLabel(p){let q=p.clone().project(camera);return{x:(q.x+1)*width*.5,y:(1-q.y)*height*.5,z:q.z}}
function renderLabels(){let layer=document.getElementById('labelLayer');if(!layer)return;let list=[];if(view3==='plan'||view3==='section'||view3==='3d'&&!exterior||selectedUnit){for(let l of labels){if(view3==='3d'&&exterior&&selectedUnit!==l.id)continue;let p=projectLabel(l.world);if(view3==='plan')p.y-=13;
 if(view3==='section'&&p.x>-width*.24&&p.x<width*1.24)p.x=clamp(p.x,40,width-40);if(p.z<-1||p.z>1||p.x<24||p.x>width-24||p.y<35||p.y>height-30)continue;list.push({text:l.text,x:p.x,y:p.y})}}if(!follow&&!exterior&&zoom>=1.7){for(let r of state.residents){if(r.id===selectedPerson||r.route.length||r.outside||r.remaining<1)continue;let q=personMeshes.get(r.id);if(!q?.group.visible)continue;let action={'料理':'料理','食事':'食事','睡眠':'睡眠','買い物':'会計','商品を選ぶ':'買い物','テレビ':'テレビ','読書':'読書','洗濯':'洗濯','交流':'会話','共用洗濯':'洗濯','ラウンジで交流':'交流','交流会':'交流会','在宅勤務':'仕事','ゲーム':'ゲーム','カフェで食事':'カフェ','食材を出す':'冷蔵庫','トイレ':'トイレ','手洗い':'手洗い','入浴':'入浴','寄り添う':'会話'}[r.action];if(!action)continue;let p=projectLabel(q.group.position.clone().add(new THREE.Vector3(0,1.35,0)));if(p.x>16&&p.x<width-45&&p.y>35&&p.y<height-25)list.push({text:action,x:p.x,y:p.y})}}if(!exterior&&zoom>=1.8){for(let w of Object.values(state.life?.wear||{})){if(w.condition>55||!currentWear(state,w.f,w.i)||!visibleCell(w.f,...xy(w.i)))continue;let c=state.floors[w.f][w.i],a=fAnchor(c,w.i),p=projectLabel(new THREE.Vector3(a.x,w.f*H+.75,a.z));if(p.x<20||p.x>width-20||p.y<30||p.y>height-25)continue;list.push({text:w.repairUntil?'修繕中':w.condition<=18?'故障':'点検',x:p.x,y:p.y,warning:true})}}if(selectedPerson&&!follow){let q=personMeshes.get(selectedPerson),r=state.residents.find(v=>v.id===selectedPerson);if(q?.group.visible&&r){let p=projectLabel(q.group.position.clone().add(new THREE.Vector3(0,1.25,0)));list.push({text:r.name+'・'+(r.liftWaiting?'エレベーター待ち':r.route.length?'移動中':r.action),x:p.x,y:p.y})}}if(follow)list=list.filter(o=>o.warning);
 if(!exterior){for(let m of state.life?.privateMoments||[]){if(m.stage!=='private'||!floorAllowed(m.floor)||focusRoom&&focusRoom!==m.unit)continue;let visible=m.cells.filter(i=>visibleCell(m.floor,...xy(i)));if(!visible.length)continue;let xx=visible.reduce((n,i)=>n+xy(i)[0]+.5,0)/visible.length,zz=visible.reduce((n,i)=>n+xy(i)[1]+.5,0)/visible.length,p=projectLabel(new THREE.Vector3(xx,m.floor*H+1.25,zz));if(p.x>15&&p.x<width-15&&p.y>35&&p.y<height-25)list.push({text:'♥ ふたりの時間',x:p.x,y:p.y})}}
 if(view3==='section')list=list.filter((o,i)=>!list.slice(0,i).some(v=>Math.abs(v.y-o.y)<20&&Math.abs(v.x-o.x)<55));
 layer.replaceChildren(...list.map(o=>{let d=document.createElement('div');d.className='label'+(o.warning?' maintenance-label':'');d.textContent=o.text;d.style.left=o.x+'px';d.style.top=o.y+'px';return d}))
 if(view3==='section')for(let f=0;f<visibleFloorCount();f++){
  let y=projectLabel(new THREE.Vector3(0,f*H+.27,0)).y;
  if(y<55||y>height-55)continue;
  const d=document.createElement('button');d.className='floorMark'+(floorCutActive&&f===pickedFloor?' active':'');d.textContent=(f+1)+'F';d.dataset.act='floorPick:'+f;d.setAttribute('aria-label',(f+1)+'階まで表示');d.style.top=y+'px';layer.appendChild(d)
 }
}
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function pointerCell(px,py){let ndc=new THREE.Vector2(px/width*2-1,1-py/height*2);ray.setFromCamera(ndc,camera);plane.constant=-pickedFloor*H;let p=ray.ray.intersectPlane(plane,new THREE.Vector3());if(!p)return null;let x=Math.floor(p.x),z=Math.floor(p.z);if(x<0||z<0||x>=W||z>=D)return null;return index(x,z)}
function hitPerson(px,py){let a=[];for(let [id,q] of personMeshes){if(!q.group.visible)continue;let p=projectLabel(q.group.position.clone().add(new THREE.Vector3(0,.54,0)));a.push([id,Math.hypot(p.x-px,p.y-py)])}a.sort((a,b)=>a[1]-b[1]);return a.length&&a[0][1]<22?a[0][0]:0}
function hitUnit(px,py){let r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(px/width*2-1,1-py/height*2),camera);let nearest=Infinity,id=0,point=new THREE.Vector3(),bounds=new THREE.Box3();for(let u of state.units){if(focusRoom&&u.id!==focusRoom)continue;for(let i of unitCells(state,u)){let [x,z]=xy(i);if(!visibleCell(u.floor,x,z))continue;bounds.min.set(x,u.floor*H-.06,z);bounds.max.set(x+1,u.floor*H+H-.07,z+1);if(r.ray.intersectBox(bounds,point)){let d=r.ray.origin.distanceToSquared(point);if(d<nearest){nearest=d;id=u.id}}}}return id}

function furnitureGhost(i,type,rot,valid){setGhost([i],valid);if(!type)return;let c={f:type,rot},anchor=fAnchor(c,i),[x,z]=xy(i);
if(!valid)return;if(view3==='plan'){previewFixtures([i],{[i]:c});let yaw=(rot||0)*Math.PI/2,A=Math.sin(yaw),B=Math.cos(yaw);let y=pickedFloor*H+1.62,px=x+.5+A*.42,pz=z+.5+B*.42;const arrow=new THREE.Group();arrow.position.set(px,y,pz);arrow.rotation.y=yaw;arrow.add(mesh('box',mat('#2a776a'),0,.01,-.10,.075,.03,.20));let tip=mesh('cone',mat('#2a776a'),0,.01,.06,.18,.14,.18);tip.rotation.x=Math.PI/2;arrow.add(tip);floatGroup.add(arrow);return}
batch=new Map();furniture3(c,anchor.x,anchor.z,pickedFloor*H+.08,styles[0]);for(let b of batch.values()){let m=b.m.clone();m.transparent=true;m.opacity=.6;m.depthWrite=false;const ms=new THREE.InstancedMesh(geo[b.shape],m,b.items.length);b.items.forEach((v,j)=>ms.setMatrixAt(j,v));ms.instanceMatrix.needsUpdate=true;ms.userData.ghostMat=true;floatGroup.add(ms)}batch=new Map();renderDirty=true}

function panWorld(dx,dy){let right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1),amount=(camera.top-camera.bottom)/height;target.addScaledVector(right,-dx*amount);target.addScaledVector(up,dy*amount);target.x=clamp(target.x,-4,W+4);target.z=clamp(target.z,-4,D+4);if(view3==='plan')target.y=pickedFloor*H;else target.y=clamp(target.y,-1,state.floors.length*H+3);updateCamera()}
function zoomWorld(factor,x=width/2,y=height/2){let was=wantMeshDetail(),farWas=typeof residenceOverview==='function'&&residenceOverview(),treeWas=zoom>=2.5,old=zoom;zoom=clamp(zoom*factor,.55,view3==='section'?8:5);updateCamera();
if(x!==width/2||y!==height/2)panWorld((x-width/2)*(1-zoom/old),(y-height/2)*(1-zoom/old));if(was!==wantMeshDetail()||farWas!==(typeof residenceOverview==='function'&&residenceOverview())||treeWas!==(zoom>=2.5))buildStructure()}
function rotateWorld(delta){let oldZoom=zoom,oldTarget=target.clone();faceIndex=(faceIndex+(delta<0?3:1))%4;angle=-Math.PI/2+faceIndex*Math.PI/2;sectionBack=faceIndex===2;if(follow){target.copy(oldTarget);updateCamera()}else{centerWorld();zoom=oldZoom;updateCamera()}buildStructure(true)}
function setFloorVisual(f){if(focusRoom)focusRoom=0;if(typeof follow!=='undefined')follow=false;pickedFloor=clamp(f,0,state.floors.length-1);floorCutActive=true;sceneKey='';if(view3==='plan')centerWorld();else{target.y=pickedFloor*H+H*.5;zoom=Math.max(zoom,1.45);updateCamera()}buildStructure(true);renderDirty=true;}
const nightCanvas=document.createElement('canvas');nightCanvas.width=1024;nightCanvas.height=768;let nc=nightCanvas.getContext('2d'),ng=nc.createLinearGradient(0,0,0,768);ng.addColorStop(0,'#182a3e');ng.addColorStop(.52,'#485665');ng.addColorStop(1,'#172b34');nc.fillStyle=ng;nc.fillRect(0,0,1024,768);for(let i=0;i<36;i++){let x=(i*91)%1080-30,w=37+(i*17)%48,h=45+(i*27)%114,y=360-h*1.23;nc.fillStyle=i%2?'#344650':'#293d49';nc.fillRect(x,y,w,h*1.23);for(let j=8;j<h-8;j+=15)for(let k=7;k<w-6;k+=12){nc.fillStyle=(i+j+k)%5<2?'#bca86a77':'#40525d80';nc.fillRect(x+k,y+j,5,7)}}let nightSky=new THREE.CanvasTexture(nightCanvas);nightSky.colorSpace=THREE.SRGBColorSpace;const duskSky=new THREE.Color('#b0aba3');let skyMode=-1;
// Time-of-day lighting is independent of the camera cut. At night the
// same actual occupied rooms have a warm source, while empty rooms and
// exterior remain dim. Limit to four nearest light pools on mobile.
const residenceLights=Array.from({length:3},()=>{let l=new THREE.PointLight('#ffe5c0',0,3.6,2);l.castShadow=false;return l});
let residenceLightKey='';
function residenceLightPools(night){
 const key=[state.day,state.minute,state.layoutRev,view3,exterior,focusRoom,pickedFloor,faceIndex,Math.round(target.x),Math.round(target.z),night].join('|');
 if(key===residenceLightKey)return;residenceLightKey=key;
 for(let l of residenceLights){l.intensity=0;if(l.parent)scene.remove(l)}
 if(!night||exterior||view3==='plan')return;
 const rooms=new Map();
 for(let r of state.residents){if(r.outside||r.inLift||r.action==='睡眠')continue;let a=residentRoom(state,r),u=unitAt(state,a?.u);if(!a||!u||!floorAllowed(u.floor)||focusRoom&&u.id!==focusRoom||view3==='section'&&!inFront(...xy(r.n%(W*D))))continue;
  let f=u.floor,code=u.id+'|'+a.r;if(rooms.has(code))continue;
  let cells=unitCells(state,u).filter(i=>state.floors[f][i].r===a.r&&inFront(...xy(i)));if(!cells.length)continue;
  const pts=cells.map(xy),x=pts.reduce((n,p)=>n+p[0]+.5,0)/pts.length,z=pts.reduce((n,p)=>n+p[1]+.5,0)/pts.length;
  let lamp=cells.find(i=>state.floors[f][i].f==='lamp'),pos=lamp!==undefined?fAnchor(state.floors[f][lamp],lamp):{x,z};
  rooms.set(code,{x:pos.x,z:pos.z,y:f*H+(lamp!==undefined?.71:1.83),score:Math.hypot(x-target.x,z-target.z,(f*H-target.y)*1.4)});
 }
 for(let [i,r] of [...rooms.values()].sort((a,b)=>a.score-b.score) .slice(0,3).entries()){
  const l=residenceLights[i];l.position.set(r.x,r.y,r.z);l.intensity=1.75;l.distance=3.9;scene.add(l);
 }
}
let residenceAmbientKey='';
function residenceAmbient(mode){
 // Three r160 has no scene.environmentIntensity. Apply the proper
 // reflected-light intensity per actual PBR material when time changes.
 const key=[mode,state.layoutRev,sceneKey,Math.floor(state.minute/10),typeof sculptAssets!=='undefined'?sculptAssets.size:0,typeof sculptDetails!=='undefined'?sculptDetails.size:0].join('|');
 if(key===residenceAmbientKey)return;residenceAmbientKey=key;const seen=new Set(),factor=mode===2?.30:mode===1?.70:1;
 scene.traverse(o=>{if(!o.isMesh||!o.material)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m?.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);m.userData.residenceDayEnv??=m.envMapIntensity??1;m.envMapIntensity=m.userData.residenceDayEnv*factor}});
}
function lighting(){
 studioWindowLight();
 roomFill.position.set(W/2+Math.cos(angle)*17,state.floors.length*H*.5+1.3,D/2+Math.sin(angle)*17);roomFill.target.position.set(W/2,state.floors.length*H*.5,D/2);roomFill.target.updateMatrixWorld();
 const t=state.minute,mode=t<360||t>=1140?2:t<450||t>=1050?1:0,night=mode===2;
 roomFill.intensity=night?(exterior?.06:view3==='plan'?.45:.23):(exterior?.15:view3==='plan'?.43:.65);
 residenceLightPools(night);residenceAmbient(mode);let skyKey=mode+'|'+view3+'|'+exterior;if(skyKey===skyMode)return;skyMode=skyKey;
 scene.fog.near=view3==='section'?52:70;scene.fog.far=view3==='section'?83:135;scene.fog.color.set(night?'#243d50':mode===1?'#c4b9ad':'#c4d5d1');
 scene.background=view3==='plan'?new THREE.Color('#c7d0cc'):night?nightSky:mode===1?duskSky:skyTexture;
 hemi.intensity=night?.36:mode===1?.81:.86;hemi.color.set(night?'#a9beeb':'#f1f7ff');hemi.groundColor.set(night?'#615c64':'#a99b87');
 sun.color.set(night?'#a9bbec':mode===1?'#ffe3ba':'#fff1de');sun.intensity=night?(exterior?.12:.15):mode===1?1.14:1.55;
 fill.intensity=night?.13:.46;glassMat.emissiveIntensity=night?.7:mode===1?.30:.02;
}
function vaporMaterial(){
 const m=new THREE.MeshBasicMaterial({color:'#f4fafb',transparent:true,opacity:.22,depthWrite:false});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vaporNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvaporNormal=normalize(normalMatrix*normal);');
  s.fragmentShader='varying vec3 vaporNormal;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(max(0.,normalize(vaporNormal).z),3.);\n#include <opaque_fragment>');
 };
 return m;
}
function activityObject(type,variant=0){let g=new THREE.Group(),data={g,type,animated:[]};let metal0=mat('#414c4e','',.28),cream=mat('#f1e6d2'),wood0=mat('#ba9568','wood');
let B=(shape,m,x,y,z,w,h,d)=>{let o=mesh(shape,m,x,y,z,w,h,d);g.add(o);return o};
if(type==='トイレ'){
 // Close the room's existing cut faces for privacy at use time.
 const trim=mat('#af977b','woodpanel'),milk=mat('#bdceca','',.42);
 for(let i=0;i<4;i++){
  let side=new THREE.Group();side.rotation.y=i*Math.PI/2;
  side.add(mesh('box',milk,0,.427,.49,.96,.82,.013));
  for(let x of [-.477,.477])side.add(mesh('box',trim,x,.432,.49,.023,.86,.024));
  side.add(mesh('box',trim,0,.85,.49,.98,.027,.026));g.add(side);
 }
}
if(type==='洗面'||type==='手洗い'){
 let water=new THREE.MeshBasicMaterial({color:'#b7d7de',transparent:true,opacity:.55,depthWrite:false});let stream=B('cyl',water,0,.64,.0,.009,.16,.009);stream.userData.ownedMat=true;data.stream=stream;data.droplets=[];for(let j=0;j<4;j++)data.droplets.push(B('ball',water,0,.58,.045,.008,.012,.009));
}
if(type==='入浴'){
let water=mat('#78aeb6','',.16),foam=mat('#e6eeee','',.44),rip=mat('#a7d3d5','',.27);
B('rounded',water,0,.379,0,.402,.018,.76);
for(let j=0;j<42;j++){let a=j*2.399,x=Math.sin(a)*(.13+.025*(j%2)),z=-.14+j%13*.037,sz=.007+.004*(j%4);let o=B('ball',foam,x,.392+sz*.22,z,sz,.008,sz);data.animated.push(o);}
data.ripples=[];for(let k=0;k<3;k++){let ring=B('torus',rip,0,.395,.04,.21,.28,.009);ring.rotation.x=-Math.PI/2;data.ripples.push(ring)}
data.steam=[];for(let j=0;j<3;j++){let m=vaporMaterial(),v=B('ball',m,-.11+j*.11,.52,.12,.06,.12,.09);v.userData.ownedMat=true;data.steam.push(v)}
}
if(type==='料理'){
B('resPan',mat('#454641','',.35),-.205,.797,.10,.19,.057,.19);B('cyl',mat('#9b6536'),-.205,.799,.10,.15,.017,.15);
for(let k=0;k<6;k++){let a=k*2.399;B('rounded',mat(['#c0844e','#c39b59','#638747'][k%3]),-.205+.043*Math.cos(a),.817,.10+.043*Math.sin(a),.028,.022,.027)}
B('rounded',mat('#393e38'),-.095,.815,.10,.156,.018,.030);B('rounded',mat('#a3a59c','',.24),-.151,.815,.10,.039,.019,.030);
for(let i=0;i<3;i++){let m=vaporMaterial();let steam=B('ball',m,-.205,.90,.10,.055,.09,.055);steam.userData.ownedMat=true;data.animated.push(steam)}
}
if(type==='食事'||type==='カフェで食事'){residenceMeal(B,variant);data.mealFood=g.children.slice(2,-3).map(o=>({o,scale:o.scale.clone(),position:o.position.clone()}))}
if(type==='交流会'){B('cyl',mat('#cbbd9b'),-.10,.60,0,.095,.10,.095);B('cyl',mat('#a6c0b5'),.10,.60,.015,.095,.10,.095);B('cyl',cream,0,.585,-.13,.19,.022,.19);for(let j=0;j<3;j++)B('ball',mat('#b78a52'),-.045+j*.045,.62,-.13,.045,.038,.045)}
if(type==='洗濯'||type==='共用洗濯'){let hub=new THREE.Group();hub.position.set(0,.30,.367);for(let j=0;j<5;j++){let a=j*Math.PI*2/5;hub.add(mesh('ball',mat(['#dfdcca','#8eb4ae','#a8b3b6'][j%3]),Math.cos(a)*.085,Math.sin(a)*.085,0,.09,.065,.022))}g.add(hub);data.drum=hub}
if(type==='在宅勤務'||type==='ゲーム'){let screen=B('box',mat(type==='ゲーム'?'#54748f':'#8cb2bc','',.35),.13,.77,-.095,.28,.18,.009);data.screen=screen;for(let j=0;j<4;j++)B('box',mat(type==='ゲーム'?'#d1b56d':'#dce8e2'),-.0+j*.07,.73+(j%2)*.06,-.089,.05,.018,.008);}
if(type==='睡眠'){let geometry=new THREE.BufferGeometry();let fabric=mat('#9fb1ac','fabric');let quilt=new THREE.Mesh(geometry,fabric);g.add(quilt);data.quilt=quilt;data.profile=null}
if(type==='テレビ'){let m=new THREE.MeshStandardMaterial({color:'#64839b',emissive:'#497e9a',emissiveIntensity:.55,roughness:.4});let screen=B('box',m,0,.61,-.024,.71,.38,.008);screen.userData.ownedMat=true;data.screen=screen;let a=B('box',mat('#d4c3a0'),-.15,.57,-.016,.085,.10,.006);data.animated.push(a)}
return data}
function updateSleepQuilt(a,q){
 let profile=q?.sleepReady?.profile;if(!profile||a.profile===profile)return;a.profile=profile;
 const N=42,M=30,verts=[],idx=[],uv=[],start=q.sleepReady.start,end=q.sleepReady.end,base=.374;
 // Smooth the measured covered torso/legs into a real draped blanket
 // without cutting through a high point, and taper toward the mattress.
 const sample=x=>{
  let i=Math.floor(x),t=x-i,g=j=>profile[Math.max(0,Math.min(profile.length-1,j))];
  let a0=g(i-1),b0=g(i),c0=g(i+1),d0=g(i+2),cat=.5*((2*b0)+(-a0+c0)*t+(2*a0-5*b0+4*c0-d0)*t*t+(-a0+3*b0-3*c0+d0)*t*t*t);
  return Math.max(cat,b0*(1-t)+c0*t);
 };
 for(let i=0;i<=N;i++){
  let amount=i/N,z=start+(end-start)*amount;
  for(let j=0;j<=M;j++){
   let t=j/M*2-1,x=t*.354,top=Math.max(base+.025,sample(amount*(profile.length-1))+.016);
   // Gentle folds run longitudinally; corners relax over the bedding.
   let edge=Math.pow(Math.abs(t),5),wave=.006*Math.sin(14*t+amount*6)*Math.sin(amount*Math.PI)*Math.pow(Math.abs(t),.90);
   let y=base+(top-base)*Math.pow(Math.max(0,1-edge),.71)+wave;
   y-=.011*Math.pow(Math.abs(t),9)*(Math.sin(Math.PI*amount)*.7+.3);
   verts.push(x,y,z);uv.push(j/M,i/N);
   if(i&&j){let k=i*(M+1)+j;idx.push(k-M-2,k-1,k,k-M-2,k,k-M-1)}
  }
 }
 // Close the four edges with a narrow continuous rolled hem.
 const edgeIndices=[];for(let j=0;j<=M;j++)edgeIndices.push(j);for(let i=1;i<=N;i++)edgeIndices.push(i*(M+1)+M);for(let j=M-1;j>=0;j--)edgeIndices.push(N*(M+1)+j);for(let i=N-1;i>=1;i--)edgeIndices.push(i*(M+1));
 let bottom=verts.length/3;
 for(let i of edgeIndices){verts.push(verts[i*3],verts[i*3+1]-.016,verts[i*3+2]);uv.push(uv[i*2],uv[i*2+1]);}
 for(let i=0;i<edgeIndices.length;i++){let j=(i+1)%edgeIndices.length;idx.push(edgeIndices[i],bottom+i,bottom+j,edgeIndices[i],bottom+j,edgeIndices[j]);}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();a.quilt.geometry.dispose();a.quilt.geometry=g;a.quilt.material.side=THREE.DoubleSide;
}
function updateActivities(now){
 for(let q of activityMeshes.values())q.g.visible=false;
 let live=new Set();
 for(let r of state.residents){if(r.outside||!activeUse(r))continue;let t=r.action;if(t==='入浴'&&personMeshes.get(r.id)?.bathHead?.visible!==true)continue;if(!['トイレ','洗面','手洗い','入浴','料理','食事','カフェで食事','睡眠','テレビ','洗濯','共用洗濯','交流会','在宅勤務','ゲーム'].includes(t))continue;let f=r.use.f,i=r.use.i,u=unitAt(state,r.home);if(t==='テレビ'){i=u?furniture(state,u,'tv')[0]:undefined;f=u?.floor??f;if(i===undefined)continue;}
 let c=state.floors[f]?.[i];if(!c||(t==='洗面'||t==='手洗い')&&c.f!=='sink'&&c.f!=='kitchen'||t==='入浴'&&c.f!=='bath'||(t==='食事'||t==='カフェで食事')&&c.f!=='table'||t==='料理'&&c.f!=='kitchen'||t==='睡眠'&&c.f!=='bed'||t==='交流会'&&c.f!=='table'||['在宅勤務','ゲーム'].includes(t)&&c.f!=='desk')continue;
 let [x,z]=xy(i);if(!visibleCell(f,x,z)||exterior)continue;let k=t==='テレビ'?'tv:'+u.id:r.id+':'+t;live.add(k);
 let a=activityMeshes.get(k);if(!a){a=activityObject(t,Math.abs((r.id||0)+state.day)%3);activityMeshes.set(k,a);activityGroup.add(a.g)}
 let anchor=fAnchor(c,i);a.g.visible=true;a.g.position.set(anchor.x,f*H+.04,anchor.z);a.g.rotation.y=anchor.rot;
 if(t==='トイレ'){a.g.position.set(x+.5,f*H+.04,z+.5);a.g.rotation.y=0;
  for(let n=0;n<4;n++){let xx=x+[0,1,0,-1][n],zz=z+[1,0,-1,0][n],neighbor=xx<0||xx>=W||zz<0||zz>=D?null:state.floors[f][index(xx,zz)];
   a.g.children[n].visible=c.r==='toilet'&&(!neighbor||neighbor.u!==c.u||neighbor.r!==c.r)}
 }
 if(t==='睡眠')updateSleepQuilt(a,personMeshes.get(r.id));
 if(a.mealFood){let total=r.actionDuration|| (t==='カフェで食事'?22:16),remain=clamp(r.remaining/Math.max(1,total),0,1);for(let [j,b] of a.mealFood.entries()){let amount=clamp(remain*(a.mealFood.length+1)-j*.65,.0,1);b.o.visible=amount>.025;b.o.scale.copy(b.scale).multiplyScalar(Math.max(.04,Math.cbrt(amount)));b.o.position.copy(b.position);b.o.position.y=.603+(b.position.y-.603)*Math.cbrt(amount);}}
 if((t==='洗面'||t==='手洗い')&&a.stream){let kitchen=c.f==='kitchen',x=kitchen?.205:0,z=kitchen?.119:0;a.stream.position.set(x,kitchen?.792:.64,z);a.stream.scale.y=(kitchen?.106:.13)+.012*Math.sin(now*.01);for(let j=0;j<a.droplets.length;j++){let v=a.droplets[j],phase=(now*.004+j*.25)%1;v.position.y=(kitchen?.84:.69)-phase*(kitchen?.105:.15);v.position.x=x+Math.sin(j*2.3)*.012*phase;v.position.z=z+.035*phase;}}
 if(t==='入浴'){
   for(let j=0;j<a.ripples.length;j++){let wave=(now*.00075+j/3)%1;let ring=a.ripples[j],k=.32+.75*wave;ring.scale.set(.23*k,.33*k,.002);ring.position.y=.391+(.002*Math.sin(wave*Math.PI));}
   for(let j=0;j<a.steam.length;j++){let v=a.steam[j],phase=(now*.0006+j*.33)%1;v.position.y=.44+phase*.34;v.position.x=-.11+j*.11+.038*Math.sin(phase*5+j);v.material.opacity=Math.sin(phase*Math.PI)*.18;v.scale.set(.055+phase*.10,.075+phase*.10,.055+phase*.10)}
 }
 if(t==='料理')for(let j=0;j<a.animated.length;j++){let o=a.animated[j],phase=(now*.0007+j*.31)%1;o.position.y=.87+phase*.30;o.position.x=-.205+Math.sin(phase*6.28+j)*.045;o.scale.set(.052+phase*.10,.068+phase*.08,.052+phase*.10);o.material.opacity=Math.sin(phase*Math.PI)*.21;}
 if(a.drum)a.drum.rotation.z=now*.008;if(t==='テレビ'){a.screen.material.color.setHSL((Math.floor(now/1700)%7)*.11,.25,.47);a.animated[0].position.x=Math.sin(now*.0008)*.18}
 }
 for(let [k,o] of activityMeshes){if(!live.has(k)){activityGroup.remove(o.g);o.g.traverse(v=>{if(v.userData.ownedMat)v.material?.dispose();if(v===o.quilt)v.geometry?.dispose()});activityMeshes.delete(k)}}
}
// Small orthographic depth-based contact-shadow pass. Rendering is still live
// 3D; only the shading at the junctions of walls, floors and furniture changes.
let artRT=null,artPass=null,artPostScene=null,artPostCamera=null;
function artRender(){
 if(renderer.isSoftware||exterior||view3==='plan'&&!wantMeshDetail()||!renderer.capabilities?.isWebGL2){renderer.render(scene,camera);return}
 const sz=renderer.getDrawingBufferSize(new THREE.Vector2());
 if(!artRT){
  artRT=new THREE.WebGLRenderTarget(sz.x,sz.y,{depthBuffer:true,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  artRT.texture.colorSpace=THREE.SRGBColorSpace;artRT.samples=Math.min(2,renderer.capabilities.maxSamples||0);
  artRT.depthTexture=new THREE.DepthTexture(sz.x,sz.y,THREE.UnsignedIntType);
  artPostScene=new THREE.Scene();artPostCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  artPass=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{image:{value:artRT.texture},depth:{value:artRT.depthTexture},texel:{value:new THREE.Vector2()},worldPerPixel:{value:new THREE.Vector2()},range:{value:camera.far-camera.near},nearPlane:{value:camera.near},farPlane:{value:camera.far},perspectiveDepth:{value:0},strength:{value:.38}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D image;uniform sampler2D depth;uniform vec2 texel;uniform vec2 worldPerPixel;uniform float range;uniform float nearPlane;uniform float farPlane;uniform float perspectiveDepth;uniform float strength;varying vec2 vUv;
  float dep(vec2 uv){float d=texture2D(depth,uv).r;if(perspectiveDepth>.5){float z=nearPlane*farPlane/(farPlane-(farPlane-nearPlane)*d);return (z-nearPlane)/(farPlane-nearPlane);}return d;}
  void main(){
    vec4 c=texture2D(image,vUv);float d=dep(vUv);
    if(d>.9999){gl_FragColor=vec4(mix(12.92*c.rgb,1.055*pow(max(c.rgb,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c.rgb)),1.);return;}
    float dzx=(dep(vUv+vec2(texel.x,0.))-dep(vUv-vec2(texel.x,0.)))*range/(2.*worldPerPixel.x);
    float dzy=(dep(vUv+vec2(0.,texel.y))-dep(vUv-vec2(0.,texel.y)))*range/(2.*worldPerPixel.y);
    vec3 norm=normalize(vec3(-clamp(dzx,-10.,10.),-clamp(dzy,-10.,10.),1.));
    float oc=0.;float radius=clamp(.24/max(worldPerPixel.y,.001),2.,13.);
    for(int j=0;j<12;j++){
      float a=float(j)*2.39996323;float r=(.36+.64*float(j%3)/2.)*radius;
      vec2 delta=vec2(cos(a),sin(a))*r;vec2 uv=vUv+delta*texel;
      float nearD=dep(uv);float z=(d-nearD)*range;
      vec3 vec=vec3(delta*worldPerPixel,z);float l=length(vec);
      float inRange=(1.-smoothstep(.05,.48,l))*smoothstep(.006,.033,z);
      oc+=inRange*max(0.,dot(normalize(vec),norm)-.12);
    }
    c.rgb*=1.-strength*min(.72,oc*.30);vec3 srgb=mix(12.92*c.rgb,1.055*pow(max(c.rgb,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c.rgb));float lum=dot(srgb,vec3(.2126,.7152,.0722));srgb=mix(vec3(lum),srgb,1.16);srgb=(srgb-.5)*1.07+.5;gl_FragColor=vec4(clamp(srgb,0.,1.),1.);
  }`});
  artPostScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),artPass));
 }
 if(artRT.width!==sz.x||artRT.height!==sz.y)artRT.setSize(sz.x,sz.y);
 artPass.uniforms.texel.value.set(1/sz.x,1/sz.y);
 artPass.uniforms.worldPerPixel.value.set((camera.right-camera.left)/sz.x,(camera.top-camera.bottom)/sz.y);
 artPass.uniforms.range.value=camera.far-camera.near;
 artPass.uniforms.range.value=camera.far-camera.near;artPass.uniforms.nearPlane.value=camera.near;artPass.uniforms.farPlane.value=camera.far;artPass.uniforms.perspectiveDepth.value=camera.isPerspectiveCamera?1:0;renderer.setRenderTarget(artRT);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(artPostScene,artPostCamera);
}

// Lower only foreground objects on a sight line, preserving their footprint and physics.
function clearSightLines(){
 if(exterior||view3==='plan'||renderer.isSoftware)return;
 const dir=camera.getWorldDirection(new THREE.Vector3()),right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
 const visible=[];
 for(const r of state.residents){
  const q=personMeshes.get(r.id);
  if(!q?.group.visible||follow&&r.id!==selectedPerson)continue;
  let p=q.group.position.clone();const f=Math.round(p.y/H);
  p.y+=r.action==='睡眠'?.38:r.action==='入浴'?.49:activeUse(r)&&r.use.mode!=='stand'?.58:.81;
  visible.push({p,f,use:activeUse(r)?r.use.i:-1})
 }
 const d=new THREE.Vector3(),m=new THREE.Matrix4(),base=new THREE.Matrix4().makeTranslation(0,-300,0);
 for(const item of cutFixtures){
  const hide=visible.some(({p,f,use})=>{
   if(item.f!==f||item.i===use)return false;
   d.subVectors(p,item.p);
   return d.dot(dir)>(item.hidden?.08:.16)&&Math.abs(d.dot(right))<item.w+(item.hidden?.19:.14)&&d.dot(up)<item.tall+.23&&d.dot(up)>-.08
  });
  if(hide===item.hidden)continue;
  item.hidden=hide;
  base.makeTranslation(0,-300,0);
  if(hide&&!item.ghost){
   const g=item.ghost=new THREE.Group();structure.add(g);
   for(let [ms,j,v] of item.instances){
    let m=ms.material.clone();m.transparent=true;m.opacity=.105;m.depthWrite=false;
    const child=new THREE.Mesh(ms.geometry,m);child.matrixAutoUpdate=false;child.matrix.copy(v);g.add(child)
   }
  }
  if(item.ghost)item.ghost.visible=hide&&!focusRoom&&zoom<3.2;if(item.hinged)item.hinged.visible=!hide;
  for(let [ms,j,v] of item.instances){ms.setMatrixAt(j,hide||item.bedSleep&&v.bedCover?m.multiplyMatrices(base,v):v);ms.instanceMatrix.needsUpdate=true}
 }
 // The visible fitted bed quilt replaces the static bedding during sleep.
 // The old blanket is not allowed to intersect through the animated quilt.
 for(let item of cutFixtures){
  const cell=state.floors[item.f]?.[item.i];if(cell?.f!=='bed')continue;
  let sleeping=state.residents.some(r=>!r.outside&&r.action==='睡眠'&&activeUse(r)&&r.use.f===item.f&&r.use.i===item.i);
  if(sleeping!==item.bedSleep){item.bedSleep=sleeping;for(let [ms,j,v] of item.instances){if(!v.bedCover&&ms.geometry!==geo.realDuvet)continue;ms.setMatrixAt(j,sleeping||item.hidden?m.multiplyMatrices(base,v):v);ms.instanceMatrix.needsUpdate=true}}
 }
 for(let el of structure.children)if(el.isLineSegments)el.visible=!cutFixtures.some(v=>v.hidden);
}
function draw(now){if(!state)return;lighting();updateLift(now);updateResidenceVehicles(now);peopleGroup.visible=!exterior;activityGroup.visible=!exterior;if(!exterior){syncPeople(now);clearSightLines();updateDoorLeaves();studioApplianceMotion();updateActivities(now)}else for(let q of personMeshes.values()){if(q.highTexture)updateResidentTextureDetail(q,false);if(q.sculpted?.high)updateSculptedDetail(q,false)}evictResidentTextureAssets();evictSculptedDetails();artRender();renderDirty=false;renderLabels()}
function initVisual(s){state=s;pickedFloor=Math.min(1,s.floors.length-1);new ResizeObserver(resizeWorld).observe(world);let layoutObserver=new ResizeObserver(()=>{layoutCanvas();resizeWorld()});for(let id of ['bottom','panel'])if(id==='bottom')layoutObserver.observe(document.getElementById(id));layoutObserver.observe(document.querySelector('.hud'));window.addEventListener('resize',()=>{layoutCanvas();resizeWorld()});layoutCanvas();resizeWorld();centerWorld();buildStructure(true);draw(performance.now())}
