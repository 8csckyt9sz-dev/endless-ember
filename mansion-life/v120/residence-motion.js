/* Actual licensed upper-body animation retargeting. Source:
 * Quaternius Universal Animation Library Standard, CC0 1.0.
 * Animation samples are world-space deltas extracted from six actual
 * clips. Navigation, floor contact, grip IK and seat transfers are never
 * replaced by root motion. */
const RES_MOTION_ORDER=['spine01','spine02','spine03','neck01','head','claviclel','upperarml','lowerarml','handl','clavicler','upperarmr','lowerarmr','handr'];
function restoreResidenceMotion(q){
 q.motionObservation=null;if(!q.motionRestore)return;
 for(const [b,quat] of q.motionRestore)b.quaternion.copy(quat);
 q.motionRestore=null;q.motionHands=null;
 q.group.updateMatrixWorld(true)
}
function residenceMotionPartner(q,r,listener=false){
 if(!state?.residents)return null;
 let pos=q.group.position,near=null,dist=1.35,own=residentRoom(state,r);
 for(const p of state.residents){
  if(p===r||listener&&(!['交流','寄り添う'].includes(p.action)||p.remaining<=0)||p.outside||p.inLift||p.route?.length||p.action==='睡眠'||p.action==='入浴'||p.action==='トイレ')continue;
  let cell=residentRoom(state,p);
  if(own&&cell&&own.u!==cell.u)continue;
  let w=personCoord(p);if(Math.abs(w.y-pos.y)>.15)continue;
  let d=Math.hypot(w.x-pos.x,w.z-pos.z);if(d<=.22||d>=dist)continue;
  // A conversation requires line of sight through the actual partition.
  const floor=Math.round((pos.y-.03)/H),walls=(navigation(state).obstacles[floor]||[]).filter(o=>o.type==='wall'||o.type==='wardrobe'||o.type==='fridge');
  let occluded=false;for(let t=.12;t<.95;t+=.12){let x=pos.x+(w.x-pos.x)*t,z=pos.z+(w.z-pos.z)*t;if(walls.some(o=>x>=o.x0&&x<=o.x1&&z>=o.z0&&z<=o.z1)){occluded=true;break}}
  if(!occluded){near={id:p.id,pos:w,d};dist=d}
 }
 return near
}
function residenceSocialFacing(q,r,now,partner){
 if(!partner){q.socialYaw=null;return}
 let a=Math.atan2(partner.pos.x-q.group.position.x,partner.pos.z-q.group.position.z),old=q.socialYaw??q.group.rotation.y;
 let delta=Math.atan2(Math.sin(a-old),Math.cos(a-old)),elapsed=Math.max(16,Math.min(100,(now-(q.socialTime||now-16))));
 q.socialYaw=old+delta*Math.min(1,elapsed/170);
 q.socialTime=now;q.group.rotation.y=q.socialYaw;q.group.updateMatrixWorld(true)
}
function residenceMotionLayer(q,r,now,kind){
 const data=window.RESIDENCE_MOTION;if(!data||!q.rig||!q.rest)return;
 let clip,weight=.7,phase,partner=null,walk=kind==='walk',seat=kind==='seat'||kind==='seat-talk',
 talk=kind==='talk'||kind==='seat-talk';
 // A nearby actual interlocutor may listen and turn as well. This is
 // reciprocal rather than a staged animation directed at someone's back.
 let listening=false;
 if(kind==='idle'){partner=residenceMotionPartner(q,r,true);if(partner){listening=true;residenceSocialFacing(q,r,now,partner)}else q.socialYaw=null;}
 if(talk){
  partner=residenceMotionPartner(q,r);
  if(!partner)talk=false;
  if(talk&&!seat)residenceSocialFacing(q,r,now,partner);
 }
 if(walk){clip=r.age>=65||r.job==='会社員'?'Walk_Formal_Loop':'Walk_Loop';weight=.45;}
 else if(seat){clip=talk?'Sitting_Talking_Loop':'Sitting_Idle_Loop';weight=talk?.60:.48}
 else{clip=talk?'Idle_Talking_Loop':'Idle_Loop';weight=talk?.62:listening?.70:.56;}
 let src=data.clips[clip];if(!src)return;
 const scale=q.height/1.15;
 // The same distance drives the original planted-foot gait, so the new
 // authored upper-body animation does not run ahead of the actual walker.
 const elapsed=Math.max(0,Math.min(180,now-(q.motionClockAt??now)));q.motionClockAt=now;q.motionClock=(q.motionClock||0)+(speed?elapsed:0);
 phase=walk?(((q.gaitDistance||0)/(.4*scale)+(r.id||0)*.111)%1+1)%1:
    (((q.motionClock*.001+(r.id||0)*.613)/src.duration)%1+1)%1;
 const f=phase*(src.frames-1),a=Math.floor(f),b=Math.min(src.frames-1,a+1),mix=f-a;
 q.group.updateMatrixWorld(true);
 const gq=q.group.getWorldQuaternion(new THREE.Quaternion()),ginv=gq.clone().invert();
 const o=q.group.position,floor=Math.round((o.y-.03)/H);
 let clearance=1;
 for(const ob of navigation(state).obstacles[floor]||[]){
   if(seat&&r.use&&ob.i===r.use.i)continue;
   clearance=Math.min(clearance,Math.hypot(Math.max(ob.x0-o.x,0,o.x-ob.x1),Math.max(ob.z0-o.z,0,o.z-ob.z1)));
 }
 let reach=clamp((clearance-.12)/.34,.16,1);
 const targets=[];
 const far=!focusRoom&&zoom<1.35;for(const name of RES_MOTION_ORDER){if(far&&/clavicle|hand|lowerarm/.test(name))continue;
  let bone=q.bones[name],seq=src.bones[name];if(!bone||!seq)continue;
  let dq=new THREE.Quaternion().fromArray(seq,a*4).normalize().slerp(new THREE.Quaternion().fromArray(seq,b*4).normalize(),mix);
  let upper=/arm|hand|clavicle/.test(name),max=upper?(walk?.19:talk?.52:.22):(walk?.18:talk?.20:.12),
      cap=upper?Math.max(.03,max*reach):max;
  if(seat&&upper)cap=Math.min(cap,talk?.28:.12);
  let angle=2*Math.acos(Math.min(1,Math.abs(dq.w)));
  let amount=Math.min(weight,angle>1e-5?cap/angle:1);
  dq=new THREE.Quaternion().slerp(dq,amount);
  targets.push({bone,base:bone.getWorldQuaternion(new THREE.Quaternion()),dq,local:bone.quaternion.clone()})
 }
 q.motionRestore=targets.map(it=>[it.bone,it.local]);
 for(let {bone,base,dq} of targets){
  let desired=gq.clone().multiply(dq).multiply(ginv).multiply(base),parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(parent.invert().multiply(desired));bone.updateWorldMatrix(true,true)
 }
 if(talk&&!far){
  let values={};for(let side of ['l','r']){
   let total=0,n=0;for(let finger of ['index','middle','ring','pinky']){
    let seq=src.bones[finger+'02'+side];if(!seq)continue;
    let dq=new THREE.Quaternion().fromArray(seq,a*4).normalize().slerp(new THREE.Quaternion().fromArray(seq,b*4).normalize(),mix);
    total+=2*Math.acos(Math.min(1,Math.abs(dq.w)));n++;
   }values[side]=clamp(.14+(n?total/n:0)*.25,.12,.47)
  }
  q.motionHands=values;
 }
 q.motionObservation={clip,phase,partner:partner?.id??null,listening,bones:targets.length,clearance};
}
