/* Original real-metre parametric vehicle models for KuboLab games.
   Closed lofted shell, sculpted wheel wells, distinct glass/cabins,
   physical layered car paint, actual wheel geometry and lamp lenses.
   No reference screenshot or third-party mesh is embedded. */
(function(g){
const K=g.KuboVehicles={};
const palettes=['#45515e','#1c2630','#d0d4d2','#6f1c24','#405e77','#a6a195','#627363','#ecd1a4'];
const styles=[
 {name:'sedan',L:4.55,W:1.78,H:1.43,wb:2.70,r:.315,cabinRear:-1.28,cabinFront:1.05,roofRear:-.62,roofFront:.46,roofWidth:.77,hood:.87},
 {name:'hatchback',L:4.05,W:1.73,H:1.49,wb:2.50,r:.303,cabinRear:-1.75,cabinFront:.93,roofRear:-1.26,roofFront:.37,roofWidth:.79,hood:.87},
 {name:'SUV',L:4.60,W:1.89,H:1.69,wb:2.72,r:.36,cabinRear:-1.98,cabinFront:1.05,roofRear:-1.54,roofFront:.40,roofWidth:.84,hood:1.01},
 {name:'kei',L:3.38,W:1.48,H:1.67,wb:2.23,r:.265,cabinRear:-1.47,cabinFront:1.10,roofRear:-1.20,roofFront:.72,roofWidth:.84,hood:.86}
];
const cache=new WeakMap();
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function interpolated(keys,z,k){for(let i=1;i<keys.length;i++)if(z<=keys[i][0]){let a=keys[i-1],b=keys[i],t=smooth((z-a[0])/(b[0]-a[0]));return a[k]*(1-t)+b[k]*t}return keys.at(-1)[k]}
function geom(T,v,ix){let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(v,3));m.setIndex(ix);m.computeVertexNormals();return m}
function loft(T,stations,rings,profile){
 let v=[],idx=[];for(let i=0;i<=stations;i++){let p=i/stations;for(let j=0;j<rings;j++){let a=j/rings*Math.PI*2;v.push(...profile(p,a));}}
 for(let i=0;i<stations;i++)for(let j=0;j<rings;j++){let a=i*rings+j,b=i*rings+(j+1)%rings,c=a+rings,d=b+rings;idx.push(a,c,b,b,c,d)}
 for(let j=1;j<rings-1;j++){idx.push(0,j,j+1);let k=stations*rings;idx.push(k,k+j+1,k+j)}
 return geom(T,v,idx)
}
function patch(T,n,m,profile){const v=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)v.push(...profile(i/n,j/m));for(let i=0;i<n;i++)for(let j=0;j<m;j++){let a=i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}return geom(T,v,ix)}
function merge(T,meshes){let p=[],n=[],ind=[];let V=new T.Vector3(),N=new T.Vector3(),mx=new T.Matrix4(),nm=new T.Matrix3();for(let m of meshes){m.updateMatrix();mx.copy(m.matrix);nm.getNormalMatrix(mx);let a=m.geometry.attributes.position,b=m.geometry.attributes.normal,ix=m.geometry.index,base=p.length/3;for(let k=0;k<a.count;k++){V.fromBufferAttribute(a,k).applyMatrix4(mx);N.fromBufferAttribute(b,k).applyMatrix3(nm).normalize();p.push(V.x,V.y,V.z);n.push(N.x,N.y,N.z)}for(let k=0;k<(ix?.count||a.count);k++)ind.push(base+(ix?ix.getX(k):k))}
 let out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('normal',new T.Float32BufferAttribute(n,3));out.setIndex(ind);return out}
function make(T,type,color,lod){
 const S=styles[type%styles.length],L=S.L,w=S.W/2,r=S.r,zMin=-L/2,zMax=L/2,ax=S.wb/2,steps=lod?42:72,cross=lod?16:24;
 const paint=new T.MeshPhysicalMaterial({color,metalness:.47,roughness:.22,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.2,side:T.DoubleSide});
 const glass=new T.MeshPhysicalMaterial({color:'#1e343e',metalness:.18,roughness:.095,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.5});
 const rubber=new T.MeshStandardMaterial({color:'#181b1b',roughness:.91,metalness:.02});
 const trim=new T.MeshStandardMaterial({color:'#283033',roughness:.40,metalness:.22});
 const chrome=new T.MeshStandardMaterial({color:'#b3bfc4',roughness:.23,metalness:.85});
 const light=new T.MeshPhysicalMaterial({color:'#f1f0dc',roughness:.17,metalness:.04,clearcoat:1,emissive:'#fff1c5',emissiveIntensity:.04});
 const red=new T.MeshPhysicalMaterial({color:'#a92528',roughness:.2,metalness:.09,clearcoat:1,emissive:'#a20000',emissiveIntensity:.08});
 const plate=new T.MeshStandardMaterial({color:'#deded4',roughness:.65});
 const entries=new Map();const add=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);if(!entries.has(mat))entries.set(mat,[]);entries.get(mat).push(m);return m};
 const box=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,lod?10:16,lod?7:10),wheel=new T.CylinderGeometry(1,1,1,lod?16:24,1),torus=new T.TorusGeometry(1,.025,6,lod?18:28,Math.PI);
 const profile=[[-.5,.70,S.hood*.86],[-.47,.90,S.hood*.94],[-.36,.99,S.hood],[-.18,1.00,S.hood+.015],[.13,1.0,S.hood+.015],[.30,.99,S.hood+.012],[.43,.89,S.hood*.94],[.485,.72,S.hood*.80],[.5,.57,S.hood*.72]];
 let body=loft(T,steps,cross,(t,a)=>{let q=t-.5,z=q*L,ww=w*interpolated(profile,q,1),top=interpolated(profile,q,2),u=Math.sin(a),c=Math.cos(a),x=ww*Math.sign(u)*Math.abs(u)**.35;
  let high=Math.sign(c)*Math.abs(c)**.44,base=r*.90,y=base+(top-base)*(high+1)*.5;
  // Each fender lower edge rises around the physical tyre radius.
  let d=Math.min(Math.abs(z-ax),Math.abs(z+ax)),arch=d<r+.045?r+.028+Math.sqrt(Math.max(0,(r+.045)**2-d*d)):0;
  if(c<.07&&arch>0)y=Math.max(y,arch*Math.pow(Math.abs(u),4));return [x,y,z]
 });add(body,paint);
 // Smooth glazed greenhouse: steep compact/SUV profiles versus sedan rear rake.
 let capRear=S.cabinRear,capFront=S.cabinFront,roofY=S.H,baseY=S.hood-.058;
 const cabKeys=[[0,.83,baseY+.05],[.13,.90,baseY+.20],[.32,S.roofWidth,roofY-.015],[.65,S.roofWidth,roofY],[.83,.91,baseY+.23],[1,.86,baseY+.04]];
 const cabinSurface=(t,a,offset=0)=>{let z=capRear+(capFront-capRear)*t,ww=w*interpolated(cabKeys,t,1),top=interpolated(cabKeys,t,2),u=Math.sin(a),c=Math.cos(a);return [(ww+offset)*Math.sign(u)*Math.abs(u)**.40,baseY+(top-baseY)*Math.max(0,c)**.40+offset,z]};
 let cab=loft(T,lod?22:38,lod?16:24,cabinSurface);add(cab,glass);
 // The roof follows the exact cabin surface; no floating planar lid.
 const roof=patch(T,lod?20:32,16,(a,b)=>cabinSurface(.29+.39*a,(b*2-1)*.90,.009));add(roof,paint);
 // Pillars and waist/door lines: separate slender three-dimensional trim.
 for(let side of [-1,1]){
  // Window pillars laid directly on the curved greenhouse surface.
  for(let [t,width] of [[.21,.025],[.50,.018],[.78,.033]]){
   const pillar=patch(T,3,12,(a,b)=>cabinSurface(t+(a-.5)*width,side*(.86+.68*b),.012));add(pillar,paint)
  }
  add(box,chrome,side*w*.96,baseY+.043,(capFront+capRear)/2,.018,.023,(capFront-capRear)*.91);
  for(let z of [-.47,.65])add(ball,chrome,side*w*.99,S.hood-.075,z,.016,.012,.075);
  add(ball,trim,side*(w+.095),S.hood+.08,.90,.16,.064,.115,0,side*.14,0);
  add(ball,paint,side*(w+.10),S.hood+.103,.91,.147,.040,.11);
  for(let z of [-ax,ax]){
   let x=side*(w-.05);
   add(wheel,rubber,x,r,z,r,.228,r,0,0,Math.PI/2);
   add(wheel,chrome,x+side*.115,r,z,r*.68,.026,r*.68,0,0,Math.PI/2);
   add(wheel,trim,x+side*.132,r,z,r*.23,.021,r*.23,0,0,Math.PI/2);
   for(let j=0;j<5;j++){let a=j*Math.PI*2/5;add(box,chrome,x+side*.145,r+Math.cos(a)*r*.34,z+Math.sin(a)*r*.34,.018,r*.45,.035,a,0,0);}
   // actual fender arch lip, follows the wheel circumference
   add(wheel,trim,side*(w-.09),r,z,r+.018,.12,r+.018,0,0,Math.PI/2)
  }
 }
 // Front bumper/grille and shaped lights, back tail lights.
 for(let side of [-1,1]){
  add(box,trim,side*w*.63,S.hood*.72,zMax-.035,w*.34,.108,.047,0,side*.25,0);
  add(box,light,side*w*.63,S.hood*.72,zMax-.009,w*.30,.061,.025,0,side*.25,0);
  add(box,chrome,side*w*.63,S.hood*.69,zMax+.002,w*.29,.012,.010,0,side*.25,0);
  add(box,red,side*w*.64,S.hood*.79,zMin+.018,w*.33,.075,.040,0,-side*.15,0);
 }
 add(box,trim,0,S.hood*.60,zMax-.018,w*1.15,.115,.045);
 for(let j=-2;j<=2;j++)add(box,chrome,0,S.hood*.59+j*.018,zMax+.007,w*1.05,.008,.007);
 add(box,plate,0,S.hood*.45,zMax+.006,.39,.10,.016);
 add(box,plate,0,S.hood*.52,zMin-.006,.39,.10,.016);
 add(box,trim,0,r*.85,zMin-.015,w*1.53,.09,.06);
 let parts=[];for(let [m,meshes] of entries)parts.push({geometry:merge(T,meshes),material:m});
 return {style:S,parts,paint,glass,light,red}
}
K.template=function(T,type,color,lod=true){let by=cache.get(T);if(!by){by=new Map();cache.set(T,by)}let col=typeof color==='string'?color:palettes[Math.abs(color||0)%palettes.length],key=[type,col,!!lod].join('|');if(!by.has(key))by.set(key,make(T,type,col,lod));return by.get(key)}
K.create=function(T,type,color,lod=true){let data=K.template(T,type,color,lod),group=new T.Group();for(let p of data.parts){let m=new T.Mesh(p.geometry,p.material);m.castShadow=true;m.receiveShadow=true;group.add(m)}group.userData.vehicle=data;return group}
K.styles=styles;K.palette=palettes;
})(typeof window!=='undefined'?window:globalThis);

/* Authored road vehicles adapted from tevy.dev, CC0 1.0. The exact source
   hashes and conversion details are in vehicles/SOURCES.md. Geometry is
   normalized and batched by physical material; high detail retains rotating
   wheel assemblies. All meshes decoded ahead of time for mobile browsers. */
(function(g){
const K=g.KuboVehicles,original=K.create,originalTemplate=K.template;
const names=['family-sedan','hatchback','suv','kei-van','delivery-van'];
K.styles[3]={...K.styles[3],H:1.91};
K.styles.push({name:'delivery',L:5.35,W:2.04,H:2.50,wb:3.45,r:.36});
const assets=new Map(),templates=new Map(),pending=new Map();
let loadedFar=false;
function combine(T,arr){
 const out=new T.BufferGeometry(),position=[],normal=[],uv=[],uv1=[],indices=[];
 let hasUV=arr.some(a=>a.hasAttribute('uv')),hasUV1=arr.some(a=>a.hasAttribute('uv1')||a.hasAttribute('uv2'));
 let n=0;
 for(let geo of arr){
  let p=geo.attributes.position,v=geo.attributes.normal,u=geo.attributes.uv,u1=geo.attributes.uv1||geo.attributes.uv2,ix=geo.index;
  for(let j=0;j<p.count;j++){
   position.push(p.getX(j),p.getY(j),p.getZ(j));normal.push(v?.getX(j)||0,v?.getY(j)||0,v?.getZ(j)||0);
   if(hasUV)uv.push(u?.getX(j)||0,u?.getY(j)||0);
   if(hasUV1)uv1.push(u1?.getX(j)||u?.getX(j)||0,u1?.getY(j)||u?.getY(j)||0);
  }
  let count=ix?.count||p.count;for(let j=0;j<count;j++)indices.push(n+(ix?ix.getX(j):j));n+=p.count;
 }
 out.setAttribute('position',new T.Float32BufferAttribute(position,3));out.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 if(hasUV)out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(hasUV1)out.setAttribute('uv1',new T.Float32BufferAttribute(uv1,2));
 out.setIndex(indices);out.computeBoundingBox();out.computeBoundingSphere();return out;
}
function findWheel(o){while(o){if(/^wheel_(FL|FR|RL|RR)$/.test(o.name))return o;o=o.parent;}return null}
function classify(m){let n=m.name.toLowerCase();if(n.startsWith('paint'))return 'paint';if(n==='glass')return 'glass';if(/light_front|projector/.test(n))return 'front';if(/light_rear|lamp_red/.test(n))return 'rear';return n;}
function prepareMaterial(T,src,kind,color,lod){
 let m=src.clone();
 if(kind==='paint'){
  m.color.set(color);m.metalness=.32;m.roughness=.27;
  if(m.isMeshPhysicalMaterial){m.clearcoat=.88;m.clearcoatRoughness=.15;}
 }
 if(kind==='glass'){m.color.set('#23343e');m.roughness=.13;m.metalness=.38;m.opacity=1;m.transparent=false;m.depthWrite=true;if(m.isMeshPhysicalMaterial){m.transmission=0;m.clearcoat=.85;m.clearcoatRoughness=.11}}
 if(kind==='front'){m.emissive.set('#eee9cd');m.emissiveIntensity=.045}
 if(kind==='rear'){m.emissive.set('#b2161e');m.emissiveIntensity=.08}
 if(m.isMeshPhysicalMaterial){m.transmission=0;}
 m.envMapIntensity=kind==='paint'||kind==='glass'?1.15:.82;
 return m;
}
async function load(T,type,lod){
 const key=type+':'+lod;if(assets.has(key))return assets.get(key);if(pending.has(key))return pending.get(key);
 let promise=(async()=>{
  let path='./vehicles/'+names[type]+'-'+(lod?'far':'near')+'.glb';
  const buffer=await fetch(path).then(r=>{if(!r.ok)throw Error('vehicle '+path+' '+r.status);return r.arrayBuffer()});
  const model=await new Promise((res,rej)=>new g.MansionGLTFLoader().parse(buffer,'',res,rej));const sc=model.scene;sc.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(sc),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),S=K.styles[type];
  if(!size.x||!size.y||!size.z)throw Error('vehicle bounds '+path);
  const scale=new T.Vector3((S.W+.17)/size.x,S.H/size.y,S.L/size.z);
  const normalized=new T.Matrix4().makeScale(scale.x,scale.y,scale.z).multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  const buckets=new Map(),wheelPos=new Map();
  sc.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.position||Array.isArray(o.material))return;
   const source=o.material,kind=classify(source);
   if(/interior|^leather$|^seat$|^belt$|^fabric$|^screen$/.test(kind)||/steering_wheel|interior/.test(o.name))return;
   const wheel=lod?null:findWheel(o),part=wheel?wheel.name:'body';
   let geo=o.geometry.clone(),transform=new T.Matrix4().multiplyMatrices(normalized,o.matrixWorld);
   let mirror=transform.determinant()<0;geo.applyMatrix4(transform);
   if(mirror){let ix=geo.index;if(ix){for(let j=0;j<ix.count;j+=3){let a=ix.getX(j+1);ix.setX(j+1,ix.getX(j+2));ix.setX(j+2,a);}}}
   if(wheel){let p=wheel.getWorldPosition(new T.Vector3()).applyMatrix4(normalized);wheelPos.set(part,p);geo.translate(-p.x,-p.y,-p.z);}
   // The original materials retain their AO and normal maps; merge only
   // geometries actually using the same material and wheel assembly.
   if(lod&&type===0&&kind==='lamp_housing'){
    let idx=geo.index,positions=geo.attributes.position,frontIx=[],backIx=[],n=idx?.count||positions.count;
    for(let i=0;i<n;i+=3){let a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
     ((positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3>0?frontIx:backIx).push(a,b,c)}
    if(frontIx.length){let front=geo.clone();front.setIndex(frontIx);let k=part+':frontlamp';if(!buckets.has(k))buckets.set(k,{part,source:source.clone(),kind:'front',geometries:[]});buckets.get(k).geometries.push(front)}
    if(!backIx.length){geo.dispose();return}geo.setIndex(backIx);
   }
   let farKind=kind;
   if(lod&&!source.map&&!source.normalMap&&!source.aoMap){
    if(/trim|panel_gap|rim_paint|^rack$/.test(kind))farKind='trim';
    else if(/chrome|reflector|rim_machined|brake_disc|lamp_housing/.test(kind))farKind='metal';
    else if(/light_rear|lamp_red/.test(kind))farKind='rear';
   }
   let k=part+':'+(lod&&!source.map&&!source.normalMap&&!source.aoMap?farKind:source.uuid);
   if(!buckets.has(k))buckets.set(k,{part,source,kind,geometries:[]});buckets.get(k).geometries.push(geo);
  });
  let parts=[];for(let entry of buckets.values()){let geo=combine(T,entry.geometries);entry.geometries.forEach(x=>x.dispose());parts.push({part:entry.part,source:entry.source,kind:entry.kind,geometry:geo})}
  let a={style:S,parts,wheelPos,name:names[type],lod};assets.set(key,a);return a;
 })();pending.set(key,promise);try{return await promise}finally{pending.delete(key)}
}
K.prepare=async function(T,includeNear=false){
 if(!g.MansionGLTFLoader)return;
 await Promise.all(names.map((_,i)=>load(T,i,true)));loadedFar=true;
 if(includeNear)await Promise.all(names.map((_,i)=>load(T,i,false)));
 
};
K.assetReady=(type,lod=true)=>assets.has(type+':'+!!lod);
K.requestNear=(T,type)=>load(T,type,false);
K.template=function(T,type,color,lod=true){
 type=((type%names.length)+names.length)%names.length;const actual=assets.get(type+':'+!!lod)||assets.get(type+':true');
 if(!actual)return originalTemplate(T,type%4,color,lod);
 const col=typeof color==='string'?color:K.palette[Math.abs(color||0)%K.palette.length],k=type+':'+actual.lod+':'+col;
 if(templates.has(k))return templates.get(k);
 let mats=new Map(),front=[],rear=[],parts=actual.parts.map(a=>{
  if(!mats.has(a.source)){let m=prepareMaterial(T,a.source,a.kind,col,actual.lod);mats.set(a.source,m);if(a.kind==='front')front.push(m);if(a.kind==='rear')rear.push(m)}
  return {part:a.part,geometry:a.geometry,material:mats.get(a.source)}
 });
 let data={...actual,parts,front,rear,light:front[0]||new T.MeshStandardMaterial(),red:rear[0]||new T.MeshStandardMaterial(),real:true};templates.set(k,data);return data;
};
K.create=function(T,type,color,lod=true){
 let data=K.template(T,type,color,lod);
 if(!data.real)return original(T,type%4,color,lod);
 const group=new T.Group(),wheels=new Map(),lights=new Map();for(let m of [...data.front,...data.rear])lights.set(m,m.clone());
 for(let p of data.parts){let base=group;if(p.part!=='body'){if(!wheels.has(p.part)){let g=new T.Group();g.position.copy(data.wheelPos.get(p.part));wheels.set(p.part,g);group.add(g)}base=wheels.get(p.part)}
  let mesh=new T.Mesh(p.geometry,lights.get(p.material)||p.material);mesh.castShadow=true;mesh.receiveShadow=true;base.add(mesh);
 }
 group.userData.vehicle={...data,front:data.front.map(m=>lights.get(m)),rear:data.rear.map(m=>lights.get(m))};group.userData.vehicleLights=[...lights.values()];group.userData.wheels=[...wheels.values()];return group;
};
K.setNight=function(asset,night){
 for(let m of asset.front||[asset.light])m.emissiveIntensity=night?1.2:.04;
 for(let m of asset.rear||[asset.red])m.emissiveIntensity=night?.58:.08;
};
K.spin=function(group,radians){for(let w of group.userData.wheels||[])w.rotation.x=radians};
})(typeof window!=='undefined'?window:globalThis);
