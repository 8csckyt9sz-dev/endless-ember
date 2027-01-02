/* Candidate high-detail resident art pipeline.
   Sculpted CC0 PBR character meshes are separate from the existing simulation rig.
   Rest-space bone offsets transfer animation to the new meshes, keeping the
   physical navigation grid and activity controller intact.
   Do not publish until every pose, clothing transition and iPhone budget is verified. */
const sculptAssets=new Map(),sculptDetails=new Map(),sculptPending=new Map(),sculptRetry=new Map(),sculptLastUse=new Map();
const sculptMap=[
 ['pelvis','hips','spine01','spine02'],
 ['spine01','spine02','spine02','spine01'],
 ['spine02','spine01','spine03','spine'],
 ['spine03','spine','neck01','neck'],
 ['neck01','neck','head','head'],
 ['head','head',null,null],
 ['claviclel','leftshoulder','upperarml','leftarm'],
 ['upperarml','leftarm','lowerarml','leftforearm'],
 ['lowerarml','leftforearm','handl','lefthand'],
 ['handl','lefthand','middle01l',null],
 ['clavicler','rightshoulder','upperarmr','rightarm'],
 ['upperarmr','rightarm','lowerarmr','rightforearm'],
 ['lowerarmr','rightforearm','handr','righthand'],
 ['handr','righthand','middle01r',null],
 ['thighl','leftupleg','calfl','leftleg'],
 ['calfl','leftleg','footl','leftfoot'],
 ['footl','leftfoot','balll','lefttoebase'],
 ['balll','lefttoebase',null,null],
 ['thighr','rightupleg','calfr','rightleg'],
 ['calfr','rightleg','footr','rightfoot'],
 ['footr','rightfoot','ballr','righttoebase'],
 ['ballr','righttoebase',null,null]
];
/* Visible hand flexion for palm-only character rigs. Compute each hand's
   bind-space wrist/forearm direction and distal surface from its own skin
   weights. Bend only fingers, never the palm or sleeve. The grip anchor
   follows the actual new hand bone and the utensil follows that anchor. */
function sculptHandShapes(mesh){
 const g=mesh.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
 if(!pa||!si||!sw)return {};
 const result={},morphs=[],names={},basis=new THREE.Vector3();
 for(let [side,word,idx] of [['l','left',0],['r','right',1]]){
  let handIndex=mesh.skeleton.bones.findIndex(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===word+'hand'),arm=mesh.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===word+'forearm');
  if(handIndex<0||!arm){morphs.push(new THREE.Float32BufferAttribute(new Float32Array(pa.count*3),3));continue}
  let hand=mesh.skeleton.bones[handIndex],wrist=hand.getWorldPosition(new THREE.Vector3()),elbow=arm.getWorldPosition(new THREE.Vector3()),axis=wrist.clone().sub(elbow).normalize();
  // First measure the actual distal end. The model may have asymmetric hand shape.
  const owned=[],point=new THREE.Vector3();
  for(let i=0;i<pa.count;i++){
   let weight=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===handIndex)weight+=sw.getComponent(i,k);
   if(weight<.35)continue;
   point.fromBufferAttribute(pa,i).applyMatrix4(mesh.bindMatrix);let s=point.clone().sub(wrist).dot(axis);if(s>0)owned.push({i,p:point.clone(),s,weight});
  }
  if(owned.length<10){morphs.push(new THREE.Float32BufferAttribute(new Float32Array(pa.count*3),3));continue;}
  owned.sort((a,b)=>b.s-a.s);let tip=owned.slice(0,Math.max(4,Math.round(owned.length*.12))).reduce((v,o)=>v.add(o.p),new THREE.Vector3()).multiplyScalar(1/Math.max(4,Math.round(owned.length*.12)));
  axis=tip.sub(wrist).normalize();
  for(let v of owned)v.s=v.p.clone().sub(wrist).dot(axis);
  owned.sort((a,b)=>b.s-a.s);const length=owned[Math.floor(owned.length*.025)].s;if(length<.045||length>.28){morphs.push(new THREE.Float32BufferAttribute(new Float32Array(pa.count*3),3));continue;}
  // A-pose palms face forward. Use visible lateral spread to find the thin
  // palm-normal direction; choose the sign facing the torso's front.
  let front=new THREE.Vector3(0,0,1);
  front.addScaledVector(axis,-front.dot(axis)).normalize();
  if(front.lengthSq()<.5)front.set(1,0,0).addScaledVector(axis,-axis.x).normalize();
  let normal=front.clone(),lat=new THREE.Vector3().crossVectors(axis,normal).normalize();
  // Use projected covariance: the thin dimension of the hand is the
  // normal. This adapts to models whose palms are naturally angled inward.
  let cov00=0,cov11=0,cov01=0,c0=0,c1=0,mid=owned.filter(a=>a.s>length*.15&&a.s<length*.61);
  if(mid.length>5){
   for(let a of mid){let p=a.p.clone().sub(wrist);c0+=p.dot(normal);c1+=p.dot(lat)}c0/=mid.length;c1/=mid.length;
   for(let a of mid){let p=a.p.clone().sub(wrist),u=p.dot(normal)-c0,v=p.dot(lat)-c1;cov00+=u*u;cov11+=v*v;cov01+=u*v}
   let theta=.5*Math.atan2(2*cov01,cov00-cov11)+Math.PI/2;
   let n=normal.clone().multiplyScalar(Math.cos(theta)).addScaledVector(lat,Math.sin(theta));if(n.dot(front)<0)n.negate();normal=n.normalize();
  }
  // Seam-safe physical grip, near centre of palm. Curl progresses towards
  // the tip and leaves each model's finger silhouettes intact.
  const pivot=length*.51,arcLen=Math.max(length-pivot,.004),radius=arcLen/1.5,delta=new Float32Array(pa.count*3);
  for(let a of owned){
   let d=a.s-pivot;if(d<=0)continue;let th=Math.min(d/arcLen,1.12)*1.5;
   let bend=axis.clone().multiplyScalar(radius*Math.sin(th)-d).addScaledVector(normal,radius*(1-Math.cos(th)));
   bend.multiplyScalar(Math.min(1,a.weight/.82));bend.applyMatrix3(new THREE.Matrix3().setFromMatrix4(mesh.bindMatrix.clone().invert()));delta.set(bend.toArray(),a.i*3)
  }
  morphs.push(new THREE.Float32BufferAttribute(delta,3));names['grasp_'+side]=idx;
  let palmPoint=wrist.clone().addScaledVector(axis,length*.40).addScaledVector(normal,length*.09);
  let gripLocal=hand.worldToLocal(palmPoint),inv=hand.getWorldQuaternion(new THREE.Quaternion()).invert(),basis=palmBasis(axis.clone().applyQuaternion(inv),normal.clone().applyQuaternion(inv));result[side]={gripLocal,length,basis,vertices:owned.length};
 }
 g.morphTargetsRelative=true;g.morphAttributes.position=morphs;
 mesh.updateMorphTargets();mesh.morphTargetDictionary=names;
 return result;
}

async function requestSculptAsset(key,high=false){
 const cache=high?sculptDetails:sculptAssets,tag=key+'|'+high;
 if(cache.has(key))return cache.get(key);if(sculptPending.has(tag))return sculptPending.get(tag);if((sculptRetry.get(tag)||0)>Date.now())return null;
 let task=(async()=>{try{let loader=new window.MansionGLTFLoader(),r=await fetch('./resident-sculpted'+(high?'':'-mobile')+'/'+key+'.glb');if(!r.ok)throw Error(r.status);let a=await r.arrayBuffer(),g=await new Promise((res,rej)=>loader.parse(a,'',res,rej));g.scene.updateMatrixWorld(true);let bounds=new THREE.Box3().setFromObject(g.scene),size=bounds.getSize(new THREE.Vector3());if(size.y<.1||size.y>4)throw Error('Character bounds '+size.y);
 let meshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh){let hands=sculptHandShapes(o),face=typeof sculptFaceShapes==='function'?sculptFaceShapes(o,key):null;let p=o.geometry.attributes.position,v=new THREE.Vector3(),low=[];o.skeleton.update();for(let i=0;i<p.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);if(v.y<bounds.min.y+size.y*.12)low.push([i,v.y]);}low.sort((a,b)=>a[1]-b[1]);meshes.push({mesh:o,hands,face,indices:low.slice(0,140).map(a=>a[0]),bones:o.skeleton.bones.map(b=>b.name).join('|')});}});
 let asset={scene:g.scene,bounds,size,meshes};cache.set(key,asset);sculptRetry.delete(tag);if(high)sculptLastUse.set(key,performance.now());renderDirty=true;return asset;
 }catch(e){sculptRetry.set(tag,Date.now()+30000);console.warn('Sculpt candidate',key,e.message);return null;}finally{sculptPending.delete(tag)}})();
 sculptPending.set(tag,task);return task;
}
async function prepareSculptedResidents(s){
 if(renderer.isSoftware)return;
 let keys=new Set((s?.residents||[]).map(r=>sculptName(null,r)).filter(Boolean));
 if(!keys.size)keys=new Set(['woman-in-sweater','business-woman','man-in-t-shirt']);
 await Promise.all([...keys].map(k=>requestSculptAsset(k,false)));
}
function updateSculptedDetail(q,want){
 let d=q.sculpted;if(!d||!d.headParts)return;
 let low=sculptAssets.get(d.key),hi=sculptDetails.get(d.key);
 if(want&&!hi){requestSculptAsset(d.key,true);return;}
 let mode=!!(want&&hi);if(mode)sculptLastUse.set(d.key,performance.now());if(mode===!!d.high)return;
 let source=mode?hi:low,targets=[];d.root.traverse(o=>{if(o.isSkinnedMesh)targets.push(o)});
 if(!source||source.meshes.length!==targets.length)return;
 if(targets.some((o,i)=>o.skeleton.bones.map(b=>b.name).join('|')!==source.meshes[i].bones))return;
 for(let i=0;i<targets.length;i++){let m=source.meshes[i].mesh;targets[i].geometry=m.geometry;targets[i].material=m.material;targets[i].updateMorphTargets();targets[i].morphTargetDictionary=m.morphTargetDictionary;}
 d.headParts.footSamples=targets.map((o,i)=>({mesh:o,samples:source.meshes[i].indices}));
 d.high=mode;d.hands=source.meshes.find(v=>v.hands?.l&&v.hands?.r)?.hands||d.hands;
}
function sculptName(q,r){
 let given=(r.name||'').split(' ').pop(),id=Math.abs(r.id||0),
 female=q?(/female/.test(q.rigKind)):['陽菜','葵','美咲','結衣','凛','彩乃'].includes(given)||(!['大翔','直樹','蓮','翔太','悠斗','智也'].includes(given)&&id%2===1);
 if(r.age<13)return null;
 if(r.age<19)return female?'teen-girl-casual':'teen-character-casual';
 if(r.age>=65)return female?'elderly-woman':'senior-man';
 if(female)return r.job==='会社員'?'business-woman':id%2?'woman-in-sweater':'woman-casual-knit';
 return id%2===0?'man-base':'man-in-t-shirt';
}
function setupSculptedResident(q,r){
 let key=sculptName(q,r),asset=sculptAssets.get(key);if(!asset||!q.rig||!q.bones.pelvis)return;
 let root=window.mansionCloneSkinned(asset.scene),body=q.body;
 let factor=q.height/asset.size.y;
 root.scale.setScalar(factor);root.position.set(-(asset.bounds.min.x+asset.bounds.max.x)*.5*factor,-asset.bounds.min.y*factor,-(asset.bounds.min.z+asset.bounds.max.z)*.5*factor);
 root.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
 body.add(root);
 q.group.updateMatrixWorld(true);let nodes={};root.traverse(o=>{if(o.isBone)nodes[o.name.replace(/[^a-z0-9]/gi,'').toLowerCase()]=o});
 let links=[],quat=b=>b.getWorldQuaternion(new THREE.Quaternion()),pos=b=>b.getWorldPosition(new THREE.Vector3());
 // Root poses are normalized in body space. For each segment, align its
 // rest direction before calibrating independent target bone axes.
 for(let [s,t,sc,tc] of sculptMap){
 let a=q.bones[s],b=nodes[t];if(!a||!b)continue;
 let qa=quat(a),qb=quat(b),correction=new THREE.Quaternion();
 if(sc&&tc&&q.bones[sc]&&nodes[tc]){
  let src=pos(q.bones[sc]).sub(pos(a)).normalize(),dst=pos(nodes[tc]).sub(pos(b)).normalize();
  if(src.lengthSq()>.5&&dst.lengthSq()>.5)correction.setFromUnitVectors(dst,src);
 }
 let offset=qa.clone().invert().multiply(correction.multiply(qb));
 links.push({a,b,offset,s,t});
 }
 if(links.length<17){body.remove(root);return;}
 const sp=q.bones.pelvis,tp=nodes.hips;
 const sourceRest=body.worldToLocal(pos(sp)),targetRest=body.worldToLocal(pos(tp)); 
 q.sculpted={root,nodes,links,sourceRest,targetRest,key,rootRestY:root.position.y,hands:asset.meshes.find(v=>v.hands?.l&&v.hands?.r)?.hands};
 // Harmonize only long-bone lengths with physical driver, keeping the
 // sculpted face/torso. Small persistent adjustments eliminate disembodied
 // wrist/foot offsets without changing limb length between actions.
 for(let [side,sideWord] of [['l','left'],['r','right']]){
  for(let [ss,st,tt,tc] of [['upperarm','lowerarm','arm','forearm'],['lowerarm','hand','forearm','hand'],['thigh','calf','upleg','leg'],['calf','foot','leg','foot']]){
   let a=q.bones[ss+side],b=q.bones[st+side],c=nodes[sideWord+tt],e=nodes[sideWord+tc];if(!a||!b||!c||!e)continue;
   let from=pos(a).distanceTo(pos(b)),to=pos(c).distanceTo(pos(e));
   if(to>.015)e.position.multiplyScalar(Math.min(1.18,Math.max(.85,from/to)));
   e.updateWorldMatrix(true,true);
  }
  let from=q.bones['upperarm'+side],to=nodes[sideWord+'arm'];
  if(from&&to){let a=pos(from),b=pos(to),shift=a.sub(b),d=Math.min(.035,shift.length());if(d>1e-5){shift.setLength(d);to.position.copy(to.parent.worldToLocal(b.add(shift)));to.updateWorldMatrix(true,true);}}
 }
 q.sculpted.restNodes=Object.values(nodes).map(n=>[n,n.position.clone()]);
 const mouthFace=asset.meshes.find(v=>v.face?.mouth)?.face?.mouth;
 if(mouthFace&&nodes.head)q.sculpted.mouthLocal=nodes.head.worldToLocal(root.localToWorld(new THREE.Vector3(mouthFace[0],mouthFace[1],mouthFace[4]+.004)));
 q.sculpted.headParts=sculptedHeadGeometry(q,root,nodes);if(q.sculpted.headParts)q.highBathHead=true;
 let srcHead=q.bones.head.getWorldPosition(new THREE.Vector3()),skin=q.normalWardrobeMeshes.find(o=>o.material?.name==='Human.body');if(skin){q.sculpted.oldHeadThreshold=skin.worldToLocal(srcHead).y+.015;}
 q.rig.visible=false;
}
function updateSculptedResident(q,r,now){
 if(!q.rig)return;
 if(!q.sculpted){
  if(q.bathHead?.visible)return;let key=sculptName(q,r);if(!key)return;
  if(!sculptAssets.has(key)){requestSculptAsset(key,false);return;}
  // Loading may finish when an actor is already using a fixture: calibrate
  // the asset in the saved reference rest pose, then restore the live pose.
  const snapshot=q.rest.map(([b])=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]),bodyPos=q.body.position.clone(),bodyQ=q.body.quaternion.clone(),bodyScale=q.body.scale.clone();
  resetRigPose(q);q.body.position.set(0,0,0);q.body.quaternion.identity();q.body.scale.setScalar(1);q.group.updateMatrixWorld(true);setupSculptedResident(q,r);
  for(let [b,p,rot,sc] of snapshot){b.position.copy(p);b.quaternion.copy(rot);b.scale.copy(sc)}q.body.position.copy(bodyPos);q.body.quaternion.copy(bodyQ);q.body.scale.copy(bodyScale);q.group.updateMatrixWorld(true);
 }
 let d=q.sculpted;if(!d)return;
 updateSculptedDetail(q,!!focusRoom||zoom>=3.2||typeof follow!=='undefined'&&follow&&selectedPerson===r.id);
 // Never render a clothed model in the bath. The bath avatar will be
 // replaced by its own sliced head only after identity verification.
 // Until that is implemented, candidate remains PRIVATE.
 if(q.bathHead?.visible){d.root.visible=false;q.rig.visible=false;q.sculptContact={};if(typeof applyVisibleSculptFace==='function')applyVisibleSculptFace(q);return;}
 if(q.nightwearActive&&d.headParts){d.root.visible=false;q.rig.visible=true;concealOldFace(q,true);d.headParts.head.visible=true;if(typeof applyVisibleSculptFace==='function')applyVisibleSculptFace(q);return;}
 if(d.headParts)d.headParts.head.visible=false;d.root.visible=true;q.rig.visible=false;concealOldFace(q,false);d.root.position.y=d.rootRestY;for(let [n,p] of d.restNodes||[])n.position.copy(p);
 q.group.updateMatrixWorld(true);
 const hip=d.nodes.hips,source=q.body.worldToLocal(q.bones.pelvis.getWorldPosition(new THREE.Vector3())),delta=source.sub(d.sourceRest),desired=q.body.localToWorld(d.targetRest.clone().add(delta));
 hip.position.copy(hip.parent.worldToLocal(desired));
 hip.updateWorldMatrix(true,true);
 for(let {a,b,offset} of d.links){
   let desired=a.getWorldQuaternion(new THREE.Quaternion()).multiply(offset);
   let up=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
   b.quaternion.copy(up.multiply(desired));b.updateWorldMatrix(true,true);
 }
 keepSculptedFooting(q,r);
 sculptContactIK(q,r);
 updateSculptHandFlex(q,r,now);if(typeof applyVisibleSculptFace==='function')applyVisibleSculptFace(q);
}
// Extract the actual same resident head in rest coordinates for privacy-safe
// bathing and clothing changes. No texture-only substitute is used.
function sculptedHeadGeometry(q,root,nodes){
 root.updateWorldMatrix(true,true);q.body.updateWorldMatrix(true,true);
 let inv=q.body.matrixWorld.clone().invert(),cut=q.body.worldToLocal(nodes.head.getWorldPosition(new THREE.Vector3())).y-.018;
 let pieces=[],bounds=new THREE.Box3(),footSamples=[];
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index,mx=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(mx);
  o.skeleton.update();
  let vert=Array.from({length:p.count},(_,i)=>o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mx));
  let arr=[],norm=[],tex=[],headShapes={};
  // Preserve actual facial surface expressions across clothing and bath.
  const morphNames=['faceBlink','faceSmile','faceJaw','faceBrow'],originalInfluences=o.morphTargetInfluences?.slice()||[];
  for(let name of morphNames){let index=o.morphTargetDictionary?.[name];if(index===undefined)continue;
   o.morphTargetInfluences[index]=1;let delta=Array.from({length:p.count},(_,i)=>o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mx).sub(vert[i]));o.morphTargetInfluences[index]=originalInfluences[index]||0;headShapes[name]={delta,arr:[]};
  }
  for(let k=0;k<(idx?.count||p.count);k+=3){let ids=[0,1,2].map(j=>idx?idx.getX(k+j):k+j);
   if(ids.some(i=>vert[i].y<cut))continue;
   for(let i of ids){let v=vert[i];bounds.expandByPoint(v);arr.push(v.x,v.y,v.z);let nn=new THREE.Vector3().fromBufferAttribute(n,i).applyMatrix3(nm).normalize();norm.push(nn.x,nn.y,nn.z);if(uv)tex.push(uv.getX(i),uv.getY(i));for(let sh of Object.values(headShapes))sh.arr.push(...sh.delta[i].toArray());}
  }
  if(arr.length){let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));if(tex.length)geo.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));pieces.push({geo,material:o.material,headShapes});}
  let low=vert.map((v,i)=>({v,i})).filter(a=>a.v.y<q.height*.12).sort((a,b)=>a.v.y-b.v.y);
  let samples=low.slice(0,Math.min(140,low.length)).map(v=>v.i);
  footSamples.push({mesh:o,samples});
 });
 if(bounds.isEmpty())return;
 let head=new THREE.Group(),bath=new THREE.Group(),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 // Preserve the actual head's proportions and image-map UVs.
 let sourceHead=q.body.worldToLocal(q.bones.head.getWorldPosition(new THREE.Vector3()));
 const yShift=sourceHead.y-(cut+.018)-.035,xShift=sourceHead.x-center.x,zShift=sourceHead.z-q.body.worldToLocal(nodes.head.getWorldPosition(new THREE.Vector3())).z;
 let sourceToBone=new THREE.Matrix4().multiplyMatrices(q.bones.head.matrixWorld.clone().invert(),q.body.matrixWorld);
 function addHeadShapes(g,shapes,matrix){let names=Object.keys(shapes);if(!names.length)return;g.morphTargetsRelative=true;g.morphAttributes.position=names.map(name=>{let src=shapes[name].arr,dst=new Float32Array(src.length),v=new THREE.Vector3();for(let i=0;i<src.length;i+=3){v.fromArray(src,i).applyMatrix3(matrix).toArray(dst,i)}let a=new THREE.Float32BufferAttribute(dst,3);a.name=name;return a})}
 for(let {geo:orig,material,headShapes} of pieces){
  let g=orig.clone();g.translate(xShift,yShift,zShift);g.applyMatrix4(sourceToBone);addHeadShapes(g,headShapes,new THREE.Matrix3().setFromMatrix4(sourceToBone));let m=new THREE.Mesh(g,material);m.userData.bathGeometry=true;head.add(m);
  g=orig.clone();g.translate(-center.x,-bounds.min.y,-center.z);const scale=Math.min(.25/size.x,.25/size.y,.25/size.z);g.scale(scale,scale,scale);addHeadShapes(g,headShapes,new THREE.Matrix3().set(scale,0,0,0,scale,0,0,0,scale));m=new THREE.Mesh(g,material);m.userData.bathGeometry=true;bath.add(m);
 }
 // A short anatomical neck joins the actual same face to the cotton
 // sleepwear collar; the standing head must never float above the body.
 let neckMaterial=new THREE.MeshStandardMaterial({color:'#d5ab91',roughness:.69});
 try{let image=pieces[0]?.material?.map?.image;if(image){
   const cv=document.createElement('canvas');cv.width=cv.height=128;let cx=cv.getContext('2d');cx.drawImage(image,0,0,128,128);
   const pixels=cx.getImageData(0,0,128,128).data,samples=[];
   for(let part of pieces){let uv=part.geo.attributes.uv,p=part.geo.attributes.position;if(!uv)continue;
    for(let i=0;i<p.count;i+=5){let X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
     if(Math.abs(X-center.x)>.047||Y>bounds.min.y+size.y*.55||Z<center.z)continue;
     let u=Math.max(0,Math.min(127,Math.floor(uv.getX(i)*128))),v=Math.max(0,Math.min(127,Math.floor((1-uv.getY(i))*128))),o=(v*128+u)*4;
     let a=pixels[o],b=pixels[o+1],c=pixels[o+2];if(a>125&&a>b*1.04&&b>c*1.04&&a-c>12&&a-c<110)samples.push([a,b,c]);
    }
   }
   if(samples.length>8){let rgb=[0,1,2].map(ch=>samples.map(s=>s[ch]).sort((a,b)=>a-b)[Math.floor(samples.length*.6)]/255);
    if(rgb[0]>.56&&rgb[1]>.38)neckMaterial.color.setRGB(...rgb,THREE.SRGBColorSpace)}
 }}catch(e){}
 for(let part of pieces)part.geo.dispose();
 let neckGeo=new THREE.CylinderGeometry(.036,.047,.068,24,6);neckGeo.scale(1,1,.89);neckGeo.translate(sourceHead.x,sourceHead.y-.075,sourceHead.z+.008);neckGeo.applyMatrix4(sourceToBone);let neckMesh=new THREE.Mesh(neckGeo,neckMaterial);neckMesh.userData.bathGeometry=true;neckMaterial.userData.residentOwn=true;head.add(neckMesh);
 q.bones.head.add(head);head.visible=false;
 if(q.bathHead){q.bathHead.traverse(o=>{if(o.userData.bathGeometry)o.geometry.dispose()});q.group.remove(q.bathHead)}
 q.group.add(bath);bath.visible=false;q.bathHead=bath;
 return {head,footSamples,cut};
}
function concealOldFace(q,visible){
 for(let entry of q.meshLOD){
  let m=entry.mesh,name=(m.name+' '+m.material?.name).toLowerCase();
  if(/eyebrow|eyelash|low-poly|short0|long0|bob0|ponytail/.test(name))m.visible=!visible;
 }
 // The skin geometry includes both head and hands. Cut only the head at
 // the bind-space neck height, with the separate face fitted to its bone.
 for(let mesh of q.nightwearMeshes||[]){
  if(mesh.name!=='nightwear skin with bare feet')continue;
  if(!mesh.userData.headCutSetup){
    let material=mesh.material.clone(),old=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{old?.call(material,shader);shader.vertexShader='varying float restHeadY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestHeadY=position.y;');shader.fragmentShader='varying float restHeadY;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(restHeadY>'+((q.sculpted.oldHeadThreshold||1.5).toFixed(5))+')discard;');};
    material.customProgramCacheKey=()=> 'sculpt-night-skin-'+q.rigKind;
    material.userData.residentOwn=true;mesh.material=material;mesh.userData.headCutSetup=true;
  }
 }
}
function keepSculptedFooting(q,r){
 let d=q.sculpted;if(!d?.headParts||r.use?.mode==='toilet'||r.use?.mode==='seat'||r.use?.mode==='chair'||r.action==='睡眠'||r.inLift||r.liftWaiting)return;
 const group=q.group,inv=group.matrixWorld.clone().invert();let min=Infinity,v=new THREE.Vector3();
 for(let {mesh,samples} of d.headParts.footSamples){
  mesh.skeleton.update();let matrix=new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld);
  for(let i of samples){mesh.getVertexPosition(i,v);v.applyMatrix4(matrix);min=Math.min(min,v.y);}
 }
 if(Number.isFinite(min)){let delta=Math.max(-.09,Math.min(.09,-min));d.root.position.y+=delta;d.root.updateWorldMatrix(true,true)}
 // Stationary stance: correct asymmetric soles on the actual fitted model,
 // without suppressing toe-off during walking, stairs or seat transitions.
 if(!q.visualWalking&&!q.visualBlend){
  let ground=sculptFootGround(q),max=Math.max(ground.left,ground.right);
  if(Number.isFinite(max)&&max>.009&&max<.065){
   let settle=Math.min(.026,max*.72);d.root.position.y-=settle;d.root.updateWorldMatrix(true,true);
   for(let side of ['left','right']){
    let a=d.nodes[side+'upleg'],b=d.nodes[side+'leg'],c=d.nodes[side+'foot'];
    if(!a||!b||!c)continue;
    for(let pass=0;pass<2;pass++){
     let dy=sculptFootGround(q)[side];if(!Number.isFinite(dy)||Math.abs(dy)<.003)break;
     let target=c.getWorldPosition(new THREE.Vector3());target.y+=.001-dy;
     sculptTwoLink(a,b,c,target,b.getWorldPosition(new THREE.Vector3()));
    }
   }
  }
 }
}
// Retargeted limbs use the NEW model's own segment lengths, not the old
// mannequin's angles alone. Keep new visible wrists at physical grip points
// and shoes on the same floor/seat contact geometry.
function sculptAimWorld(bone,child,wanted){
 let q=bone.getWorldQuaternion(new THREE.Quaternion()),parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
 let a=bone.getWorldPosition(new THREE.Vector3()),b=child.getWorldPosition(new THREE.Vector3()),cur=b.sub(a).normalize();
 if(cur.lengthSq()<.5||wanted.lengthSq()<1e-8)return;
 q.premultiply(new THREE.Quaternion().setFromUnitVectors(cur,wanted.clone().normalize()));
 bone.quaternion.copy(parent.invert().multiply(q));bone.updateWorldMatrix(true,true);
}
function sculptTwoLink(upper,lower,end,target,originalBend){
 let a=upper.getWorldPosition(new THREE.Vector3()),b=lower.getWorldPosition(new THREE.Vector3()),c=end.getWorldPosition(new THREE.Vector3()),L=a.distanceTo(b),R=b.distanceTo(c);
 if(L<.015||R<.015)return null;
 let delta=target.clone().sub(a),dist=delta.length();if(dist<.007)return null;let dir=delta.normalize();
 let reach=Math.max(Math.abs(L-R)+.002,Math.min(dist,L+R-.002));
 let k=(L*L-R*R+reach*reach)/(2*reach),offset=Math.sqrt(Math.max(0,L*L-k*k)),bend=(originalBend||b).clone().sub(a);
 bend.addScaledVector(dir,-bend.dot(dir));if(bend.lengthSq()<1e-7)bend.set(0,-1,0).addScaledVector(dir,dir.y);bend.normalize();
 let joint=a.clone().addScaledVector(dir,k).addScaledVector(bend,offset),tip=a.clone().addScaledVector(dir,reach);
 let keep=end.getWorldQuaternion(new THREE.Quaternion());
 sculptAimWorld(upper,lower,joint.clone().sub(a));sculptAimWorld(lower,end,tip.clone().sub(joint));
 end.quaternion.copy(end.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keep));end.updateWorldMatrix(true,true);
 return end.getWorldPosition(new THREE.Vector3()).distanceTo(target);
}
function actualSculptGrip(q,s){
 let d=q.sculpted,b=d?.nodes[s==='l'?'lefthand':'righthand'],p=d?.hands?.[s]?.gripLocal;
 return b&&p?b.localToWorld(p.clone()):null;
}
function updateSculptHandFlex(q,r,now){
 const d=q.sculpted,act=r.action,using=activeUse(r)&&!r.route.length,tool=q.toolContact,grasp={l:.12,r:.12};
 if(using){
  if(act==='料理')grasp.l=grasp.r=.80;
  else if(act==='食事'||act==='カフェで食事'){grasp.l=.30;grasp.r=.76}
  else if(act==='読書')grasp.l=grasp.r=.43;
  else if(act==='食材を出す'||act==='商品を選ぶ'||act==='買い物')grasp.r=.70;
  else if(['ゲーム','在宅勤務','洗面','手洗い','洗濯','共用洗濯'].includes(act)){grasp.l=.22+.12*Math.sin(now*.010);grasp.r=.22+.12*Math.cos(now*.010);}
 }
 if(q.motionHands){grasp.l=q.motionHands.l;grasp.r=q.motionHands.r;}if(act==='寄り添う'&&q.togetherGrip){grasp.r=.40+.14*q.togetherGrip.blend;grasp.l=.14;}
 d.root.traverse(o=>{if(o.isSkinnedMesh&&o.morphTargetInfluences){o.morphTargetInfluences[0]=grasp.l;o.morphTargetInfluences[1]=grasp.r;}});
 if(using&&tool&&q.utensils?.[tool.kind]?.visible){
  let actual=actualSculptGrip(q,tool.side);
  if(actual){let actualLocal=q.group.worldToLocal(actual);q.utensils[tool.kind].position.copy(actualLocal);
   q.sculptContact.gripError=actualLocal.distanceTo(tool.grip);q.sculptContact.visibleTipError=actualLocal.clone().addScaledVector(tool.direction,tool.kind==='spoon'?.087:.153).distanceTo(tool.desired);}
 }
}
function sculptContactIK(q,r){
 let d=q.sculpted;if(!d)return;
 let active=activeUse(r)&&!r.route.length&&q.visualActive!==false, seated=active&&['seat','chair','toilet'].includes(r.use?.mode)&&(!q.visualBlend||q.visualBlend.raw>.94);
 let using=(r.action==='寄り添う'&&!!q.togetherGrip)||active&&['料理','食事','カフェで食事','洗面','手洗い','洗濯','共用洗濯','在宅勤務','ゲーム','読書','食材を出す','買い物','商品を選ぶ','日用品の買い物'].includes(r.action);
 q.sculptContact={};const pos=n=>n?.getWorldPosition(new THREE.Vector3());
 // Natural anticipatory reach: move the visible torso about its waist
 // when the fitted character's shoulders differ from the driver. This
 // preserves bone lengths, planted feet and actual fixture grip targets.
 if(using&&!seated){
  let spine=d.nodes.spine02,shoulders=[],reachShift=new THREE.Vector3(),needs=0;
  for(let [s,t] of [['l','left'],['r','right']]){
   let a=d.nodes[t+'arm'],b=d.nodes[t+'forearm'],c=d.nodes[t+'hand'],g=pos(q.bones['hand'+s]);if(!a||!b||!c||!g)continue;
   let ap=pos(a),dist=g.distanceTo(ap),max=ap.distanceTo(pos(b))+pos(b).distanceTo(pos(c))-.006;
   shoulders.push(ap);if(dist>max+.008){reachShift.add(g.sub(ap).normalize().multiplyScalar(Math.min(.052,dist-max)));needs++;}
  }
  if(spine&&needs&&shoulders.length){
   reachShift.multiplyScalar(1/needs);let pivot=pos(spine),center=shoulders.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(1/shoulders.length),axis=center.clone().sub(pivot),dest=axis.clone().add(reachShift);
   if(axis.lengthSq()>.004&&dest.lengthSq()>.004){
    let rot=new THREE.Quaternion().setFromUnitVectors(axis.normalize(),dest.normalize()),theta=2*Math.acos(Math.min(1,Math.abs(rot.w)));
    if(theta>.16)rot.identity().slerp(new THREE.Quaternion().setFromUnitVectors(center.clone().sub(pivot).normalize(),center.clone().sub(pivot).add(reachShift).normalize()),.16/theta);
    let w=spine.getWorldQuaternion(new THREE.Quaternion()).premultiply(rot);spine.quaternion.copy(spine.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w));spine.updateWorldMatrix(true,true);
   }
  }
 }
 for(let [s,t] of [['l','left'],['r','right']]){
  if(using){let a=d.nodes[t+'arm'],b=d.nodes[t+'forearm'],c=d.nodes[t+'hand'],target=pos(q.bones['hand'+s]),bend=pos(q.bones['lowerarm'+s]);if(a&&b&&c&&target){
   const tool=q.toolContact;
   const palm=q.palmContacts?.[s];
   if(s==='r'&&r.action==='寄り添う'&&q.togetherGrip){let grip=actualSculptGrip(q,s);if(grip)target.copy(pos(c)).add(q.group.localToWorld(q.togetherGrip.desired.clone()).sub(grip))}
   else if(palm?.desired&&(!tool||tool.side!==s)){let grip=actualSculptGrip(q,s);if(grip)target.copy(pos(c)).add(q.group.localToWorld(palm.desired.clone()).sub(grip))}
   if(tool?.side===s&&q.utensils?.[tool.kind]?.visible){
    if(tool.kind==='spoon'&&q.mealLift>.01&&d.mouthLocal&&d.nodes.head){
     let actual=q.group.worldToLocal(d.nodes.head.localToWorld(d.mouthLocal.clone())),driver=mouthPosition(q),shift=actual.sub(driver).multiplyScalar(q.mealLift);
     if(shift.length()<.16){tool.desired.add(shift);tool.grip.add(shift);}
    }
    let hand=d.hands?.[s];
    if(hand?.basis&&tool.normal){
     const targetQ=q.group.getWorldQuaternion(new THREE.Quaternion()).multiply(palmBasis(tool.direction,tool.normal)).multiply(hand.basis.clone().invert());
     c.quaternion.copy(c.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(targetQ));c.updateWorldMatrix(true,true)
    }
    let grip=actualSculptGrip(q,s);if(grip)target.copy(pos(c)).add(q.group.localToWorld(tool.grip.clone()).sub(grip));
   }
   if(!seated){
     let ap=pos(a),delta=target.clone().sub(ap),dist=delta.length(),max=ap.distanceTo(pos(b))+pos(b).distanceTo(pos(c))-.004;
     if(dist>max+.008){
      // Clavicle protraction of a few centimetres permitted by anatomy.
      let clav=d.nodes[t+'shoulder'];if(clav){let pivot=pos(clav),cur=ap.clone().sub(pivot),wanted=cur.clone().addScaledVector(delta.normalize(),Math.min(.022,dist-max));if(cur.lengthSq()>.0004&&wanted.lengthSq()>.0004)sculptAimWorld(clav,a,wanted);}
     }
   }
   q.sculptContact['hand'+s]=sculptTwoLink(a,b,c,target,bend)
  }}
  if(seated){let a=d.nodes[t+'upleg'],b=d.nodes[t+'leg'],c=d.nodes[t+'foot'],target=pos(q.bones['foot'+s]),bend=pos(q.bones['calf'+s]);if(a&&b&&c&&target){
   // The visible model's shoe sole (not the hidden driver's ankle pivot)
   // determines where the foot must touch the actual floor.
   let ground=sculptFootGround(q)[t],now=pos(c);
   if(Number.isFinite(ground)){
    let hip=q.group.worldToLocal(pos(a)),knee=q.group.worldToLocal(pos(b)),ankle=q.group.worldToLocal(now);
    let L=pos(a).distanceTo(pos(b)),R=pos(b).distanceTo(now),height=ankle.y-ground+.002;
    const maxH=Math.sqrt(Math.max(.0001,(L+R-.006)**2-(hip.y-height)**2));
    let dx=knee.x-hip.x,dz=Math.max(.07,knee.z-hip.z+.015),span=Math.hypot(dx,dz);if(span>maxH){dx*=maxH/span;dz*=maxH/span}
    target=q.group.localToWorld(new THREE.Vector3(hip.x+dx,height,hip.z+dz));
   }
   q.sculptContact['foot'+s]=sculptTwoLink(a,b,c,target,bend);
   // Residual contact falls within millimetres unless a limited reach is
   // unavoidable; repeat from the actual shoe sole after the first pose.
   let restGround=sculptFootGround(q)[t];
   if(Number.isFinite(restGround)&&Math.abs(restGround)>.008){
    let newTarget=pos(c);newTarget.y-=restGround;
    q.sculptContact['foot'+s]=sculptTwoLink(a,b,c,newTarget,pos(b));
   }
  }}
 }
 if(seated)q.sculptContact.soleGround=sculptFootGround(q);
}
function sculptFootGround(q){
 const d=q.sculpted,out={left:Infinity,right:Infinity};
 if(!d?.headParts)return out;let inv=q.group.matrixWorld.clone().invert(),v=new THREE.Vector3();
 for(let {mesh,samples} of d.headParts.footSamples){
  mesh.skeleton.update();const mx=new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),p=mesh.geometry.attributes.position;
  for(let i of samples){if(i>=p.count)continue;let name=p.getX(i)>=0?'left':'right';mesh.getVertexPosition(i,v).applyMatrix4(mx);out[name]=Math.min(out[name],v.y)}
 }
 return out;
}
// Loose, genuinely shaped homewear with cloth folds and a shirt hem.
// Work in the fitted garment's bind coordinates; the existing skin weights
// and physical bed/chair pose controller remain in place.
function residenceNightwearShape(g,material){
 if(g.userData.residenceLoose)return;
 const p=g.attributes.position,original=new Float32Array(p.array),n=p.count;
 g.computeBoundingBox();let box=g.boundingBox,span=box.max.y-box.min.y;
 if(span<.2)return;
 const values=Array.from({length:n},(_,i)=>[original[i*3],original[i*3+1],original[i*3+2]]);
 for(let i=0;i<n;i++){
   let [x,y,z]=values[i],h=(y-box.min.y)/span,leg=h<.53,arm=h>.65&&Math.abs(x)>.17;
   let neighbors=values.filter(a=>Math.abs(a[1]-y)<span*.037&&(!leg&&!arm||Math.sign(a[0])===Math.sign(x))&&(!arm||Math.abs(a[0])>.14));
   if(neighbors.length<4)continue;
   let cx=(Math.min(...neighbors.map(a=>a[0]))+Math.max(...neighbors.map(a=>a[0])))/2,cz=(Math.min(...neighbors.map(a=>a[2]))+Math.max(...neighbors.map(a=>a[2])))/2;
   let expand=leg?1+.09*Math.sin(Math.PI*Math.max(0,Math.min(1,h/.53)))**.55:arm?1.035:1+.095*Math.exp(-Math.pow((h-.645)/.15,2));
   let theta=Math.atan2(z-cz,x-cx),fold=(leg?.0018:.0021)*Math.sin(theta*4+y*12)*Math.sin(Math.PI*h);
   let xx=cx+(x-cx)*expand+Math.cos(theta)*fold,zz=cz+(z-cz)*expand+Math.sin(theta)*fold;
   let yy=y;if(!leg&&!arm)yy-=span*.011*Math.exp(-Math.pow((h-.59)/.09,2));
   p.setXYZ(i,xx,yy,zz);
 }
 // Seam-aware Taubin relaxation: improve the draped contour without
 // shrinking the fabric through the body. Weld only for smoothing by
 // original bind-space coordinates, without merging the actual UV seams.
 const groups=[],gids=new Int32Array(n),groupMap=new Map();
 for(let i=0;i<n;i++){let k=[original[i*3],original[i*3+1],original[i*3+2]].map(v=>Math.round(v*100000)).join(':');let idx=groupMap.get(k);if(idx===undefined){idx=groups.length;groupMap.set(k,idx);groups.push({ids:[],near:new Set(),value:new THREE.Vector3()})}gids[i]=idx;let a=groups[idx];a.ids.push(i);a.value.add(new THREE.Vector3().fromBufferAttribute(p,i));}
 for(let a of groups)a.value.multiplyScalar(1/a.ids.length);
 let ind=g.index,N=ind?.count||n;
 for(let i=0;i<N;i+=3){let t=[0,1,2].map(j=>gids[ind?ind.getX(i+j):i+j]);for(let j=0;j<3;j++){let a=t[j],b=t[(j+1)%3];if(a===b)continue;groups[a].near.add(b);groups[b].near.add(a)}}
 for(let pass=0;pass<6;pass++){
  let strength=pass%2?-.29:.32,vals=groups.map(a=>{if(a.near.size<3)return a.value.clone();let avg=[...a.near].reduce((n,i)=>n.add(groups[i].value),new THREE.Vector3()).multiplyScalar(1/a.near.size);let shift=avg.sub(a.value).multiplyScalar(strength);if(shift.length()>.005)shift.setLength(.005);return a.value.clone().add(shift)});
  for(let i=0;i<vals.length;i++)groups[i].value.copy(vals[i])
 }
 for(let a of groups)for(let i of a.ids)p.setXYZ(i,a.value.x,a.value.y,a.value.z);
 // Avoid hard discontinuities at duplicate UV-seam vertices while
 // maintaining garment shape and skin weights.
 p.needsUpdate=true;g.computeVertexNormals();let normal=g.attributes.normal,byCoord=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(':');
 for(let i=0;i<n;i++){let k=key(i),v=byCoord.get(k)||new THREE.Vector3();v.add(new THREE.Vector3().fromBufferAttribute(normal,i));byCoord.set(k,v)}
 for(let i=0;i<n;i++){let v=byCoord.get(key(i)).clone().normalize();normal.setXYZ(i,v.x,v.y,v.z)}normal.needsUpdate=true;g.computeBoundingBox();g.userData.residenceLoose=true;
}
function evictSculptedDetails(){
 if(sculptDetails.size<=2)return;
 let live=new Set([...personMeshes.values(),...staffMeshes.values()].filter(q=>q.sculpted?.high).map(q=>q.sculpted.key));
 for(let [key,asset] of sculptDetails){
  if(live.has(key)||performance.now()-(sculptLastUse.get(key)||0)<12000)continue;
  let seen=new Set();asset.scene.traverse(o=>{if(o.isMesh){
    if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}
    for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m||seen.has(m))continue;seen.add(m);for(let v of Object.values(m))if(v?.isTexture&&!seen.has(v)){seen.add(v);v.dispose()}m.dispose()}
  }});
  sculptDetails.delete(key);sculptLastUse.delete(key);if(sculptDetails.size<=2)break;
 }
}
