/* Visible facial expressions on the actual textured 3D mesh. The landmark
 * profiles are hand-measured from neutral orthographic renders of each
 * licensed resident asset. The source mesh's eyes are a single surface:
 * this is restrained eyelid/lip/cheek deformation, not a fabricated
 * separate eyeball or mouth cavity. */
function sculptFaceShapes(mesh,key){
 const profile=window.SCULPT_FACE_PROFILE?.[key];if(!profile)return null;
 const g=mesh.geometry,p=g.attributes.position;if(!p)return null;
 const vs=[],V=new THREE.Vector3(),height=profile.height;
 mesh.updateWorldMatrix(true,true);mesh.skeleton.update();
 for(let i=0;i<p.count;i++){mesh.getVertexPosition(i,V).applyMatrix4(mesh.matrixWorld);vs.push(V.clone())}
 const morphNames=['faceBlink','faceSmile','faceJaw','faceBrow'],arrays=morphNames.map(()=>new Float32Array(p.count*3)),counts=[0,0,0,0];
 // Determine the front skin's actual depth near the feature. A rear head,
 // hair behind the ears, and cloth under the neck must never deform.
 function depthAt(x,y,rx,ry){
  let list=vs.filter(v=>Math.abs(v.x-x)<rx*1.25&&Math.abs(v.y-y)<ry*1.25).map(v=>v.z).sort((a,b)=>b-a);
  return list.length?list[Math.floor(list.length*.16)]:Infinity
 }
 const eyes=profile.eyes.map(e=>[...e,depthAt(...e)]);
 const mouth=[...profile.mouth,depthAt(...profile.mouth)];
 if(eyes.some(e=>!Number.isFinite(e[4]))||!Number.isFinite(mouth[4]))return null;
 let [mx,my,mw,mh,mz]=mouth;
 const inv=new THREE.Matrix3().setFromMatrix4(mesh.bindMatrix.clone().invert()),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const region=(v,cx,cy,rx,ry,z0)=>{
  let dx=(v.x-cx)/rx,dy=(v.y-cy)/ry;
  let rad=dx*dx+dy*dy;
  if(rad>=1.6||v.z<z0-height*.04)return 0;
  return smooth((1.6-rad)/.90)*smooth((v.z-z0+height*.04)/(height*.030))
 };
 for(let i=0;i<vs.length;i++){
  const v=vs[i];if(v.y<profile.chin-height*.02||v.y>profile.brow+height*.04)continue;
  let blink=0,brow=0,smileX=0,smileY=0,jaw=0;
  for(let [ex,ey,ew,eh,ez] of eyes){
   let w=region(v,ex,ey,ew,eh,ez);
   // Compress the visible opening along the eyelid axis. Preserve the
   // brow and nose bridge, taper at both canthi.
   if(w>.01)blink+=(ey-v.y)*.47*w;
   let by=profile.brow,bw=region(v,ex,by,ew*1.05,eh*.66,ez);
   if(bw>.01)brow+=height*.0023*bw;
  }
  let ww=region(v,mx,my,mw*1.12,mh*1.1,mz);
  if(ww>.01){
   let dx=(v.x-mx)/mw,corner=smooth(Math.abs(dx)*1.25);
   smileY=height*.0036*ww*corner;
   smileX=Math.sign(dx)*height*.0018*ww*corner;
  }
  // Jaw/lower lip motions are deliberately small: the scanned source
  // contains no open-mouth topology. Never tear an invented hole.
  let below=my-v.y,lower=region(v,mx,my-mh*.58,mw*.94,mh*1.65,mz);
  if(below>-.001&&lower>.01)jaw=-height*.0047*lower*smooth((below+.001)/(mh*.57));
  function place(k,x,y,z){if(Math.abs(x)+Math.abs(y)+Math.abs(z)<1e-7)return;V.set(x,y,z).applyMatrix3(inv);arrays[k].set(V.toArray(),i*3);counts[k]++}
  place(0,0,blink,0);place(1,smileX,smileY,0);place(2,0,jaw,0);place(3,0,brow,0)
 }
 if(counts[0]<4||counts[1]<3)return null;
 const morphs=g.morphAttributes.position||[],names={...mesh.morphTargetDictionary};
 for(let i=0;i<morphNames.length;i++){names[morphNames[i]]=morphs.length;const attr=new THREE.Float32BufferAttribute(arrays[i],3);attr.name=morphNames[i];morphs.push(attr)}
 g.morphAttributes.position=morphs;g.morphTargetsRelative=true;mesh.updateMorphTargets();mesh.morphTargetDictionary=names;
 return {counts,eyes,mouth}
}
function applyVisibleSculptFace(q){
 let d=q.sculpted;if(!d)return;
 const f=q.faceValues||{},blink=Math.max(f.eyeBlinkLeft||0,f.eyeBlinkRight||0),smile=Math.min(1,((f.mouthSmileLeft||0)+(f.mouthSmileRight||0))/.6),jaw=Math.min(1,(f.jawOpen||0)/.20),brow=Math.min(1,(f.browInnerUp||0)/.18);
 const values={faceBlink:blink,faceSmile:smile,faceJaw:jaw,faceBrow:brow};
 let applied=0;
 for(let root of [d.root,d.headParts?.head,q.bathHead]){
  if(!root?.visible)continue;
  root.traverse(o=>{if(!o.morphTargetInfluences||!o.morphTargetDictionary)return;for(let [key,v] of Object.entries(values)){let i=o.morphTargetDictionary[key];if(i!==undefined){o.morphTargetInfluences[i]=v;applied++}}})
 }
 d.faceObservation={...values,applied};
}
