/* Architectural residential redesign.
   All furnishings are actual 3D surfaces, instanced using the same physical
   anchor, rotation and contact coordinates as the housing simulator.
   No room image, baked character or screenshots are used. */
function installResidenceGeometry(){
 const ring=(t,e)=>Math.sign(t)*Math.pow(Math.abs(t),e);
 function upholstery(profile,n=48){
  const p=[],uv=[],idx=[];
  for(let i=0;i<profile.length;i++){
   const [h,rx,rz,ex]=profile[i];
   for(let j=0;j<=n;j++){
    const a=j/n*Math.PI*2;
    p.push(ring(Math.cos(a),ex)*rx,h,ring(Math.sin(a),ex)*rz);uv.push(j/n,i/(profile.length-1));
   }
  }
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<n;j++){
   const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 geo.resCushion=upholstery([[-.5,0,0,.62],[-.49,.32,.32,.40],[-.45,.43,.43,.38],[-.31,.48,.48,.36],[-.04,.50,.50,.35],[.20,.49,.49,.35],[.37,.47,.47,.36],[.46,.40,.40,.38],[.49,.28,.28,.43],[.50,0,0,.65]]);
 geo.resCushionLow=upholstery([[-.5,0,0,.62],[-.45,.43,.43,.38],[-.04,.50,.50,.35],[.37,.47,.47,.36],[.46,.40,.40,.38],[.50,0,0,.65]],16);
 geo.resPiping=upholstery([[-.5,0,0,.5],[-.45,.45,.45,.36],[-.08,.50,.50,.36],[.43,.46,.46,.36],[.5,0,0,.5]],40);
 geo.resSeat=upholstery([[-.5,0,0,.7],[-.49,.37,.39,.45],[-.37,.46,.47,.42],[0,.50,.50,.42],[.24,.49,.48,.44],[.43,.42,.41,.48],[.5,0,0,.65]],40);
 geo.resSeatLow=upholstery([[-.5,0,0,.7],[-.37,.46,.47,.42],[0,.50,.50,.42],[.43,.42,.41,.48],[.5,0,0,.65]],16);
 // Shaped plywood chair shell: width varies from the seat to the shoulder,
 // with a gentle lumbar curve instead of a rectangular plank.
 let vp=[],vt=[],vi=[],nx=20,ny=16;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   let u=(i/nx-.5)*2,v=j/ny;vp.push(u*(.48-.08*v+.045*Math.sin(v*Math.PI)),v-.5,-.18+.19*u*u+.075*Math.sin(v*Math.PI));vt.push(i/nx,v);
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i,b=a+nx+1;vi.push(a,b,a+1,b,b+1,a+1)}
 let shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));shell.setAttribute('uv',new THREE.Float32BufferAttribute(vt,2));shell.setIndex(vi);shell.computeVertexNormals();geo.resChairBack=shell;
}
function residenceFurniture(c,x,z,y,sty){
 const r=(c.rot||0)*Math.PI/2,C=Math.cos(r),S=Math.sin(r),style=Math.max(0,styles.indexOf(sty));
 const P=(sh,a,h,b,w,hh,d,m,rx=0,rz=0)=>addShape(!wantMeshDetail()&&geo[sh+'Low']?sh+'Low':sh,m,x+C*a+S*b,y+h,z-S*a+C*b,w,hh,d,r,rx,rz);
 const B=(a,h,b,w,hh,d,m)=>P('box',a,h,b,w,hh,d,m),Q=(a,h,b,w,hh,d,m)=>P('rounded',a,h,b,w,hh,d,m);
 const F=(a,h,b,w,hh,d,m,rx=0,rz=0)=>P('resCushion',a,h,b,w,hh,d,m,rx,rz);
 const oak=mat(['#c0a17c','#b6a48c','#a38e75','#c7b397'][style],'woodpanel'),white=mat('#f1f0eb','paint'),trim=mat('#293035','',.45),
 steel=mat('#a6aaa7','',.26),linen=mat('#ece7dc','fabric'),fabric=mat(['#a79b8b','#777a75','#9b9b97','#b5a495'][style],'fabric'),
 contrast=mat(['#596a63','#a07d68','#6c8290','#776b62'][style],'fabric'), seam=mat('#8f8a7f','fabric');
 function legs(w,d,h,m=trim){for(let a of [-w/2,w/2])for(let b of [-d/2,d/2])P('cyl',a,h/2,b,.033,h,.033,m)}
 function chair(a,b,back=false){const dir=back?-1:1;for(let xx of [-.14,.14])for(let zz of [-.135,.135])P('cyl',a+xx,.142,b+zz,.033,.279,.033,oak,zz*dir*.32,xx*.32);
  P('resSeat',a,.31,b,.385,.075,.375,fabric);
  for(let q of [-.135,.135])B(a+q,.46,b-dir*.14,.027,.29,.035,oak);
  let m=oak;m.side=THREE.DoubleSide;P('resChairBack',a,.50,b-dir*.15,.37,.27,.10,m,dir*.10,0);
  F(a,.48,b-dir*.123,.32,.205,.048,fabric,dir*.10);
 }
 if(c.f==='kitchen'){
   // A real recessed stainless basin, continuous worktop around both
   // fixtures, flush induction cooktop, appliance doors and actual faucet.
   // Layout, rig anchors and activity props all share these coordinates.
   const premium=c.grade==='premium',cab=mat(premium?'#a39682':['#d4c2a6','#a3a9a1','#b6bbc0','#d8d5ca'][style],'woodpanel'),
   surface=mat(premium?'#d5dce0':'#e6e3dd','concrete'),black=mat('#222629','',.25),inox=mat('#b7bfbe','',.23),basin=mat('#8a9395','',.32);
   B(0,.055,0,.85,.10,.65,trim);Q(0,.365,0,.92,.64,.715,cab);
   for(let j=0;j<3;j++){
    let x=-.303+j*.303;Q(x,.362,.361,.286,.52,.034,cab);B(x,.563,.382,.11,.021,.021,inox)
   }
   B(-.245,.352,.385,.31,.275,.021,trim);Q(-.245,.355,.400,.276,.214,.014,black);B(-.245,.491,.407,.25,.030,.018,inox);for(let i=0;i<4;i++)P('cyl',-.34+.062*i,.528,.405,.045,.014,.045,trim,Math.PI/2);
   // Counter is made of four pieces around the actual basin cavity.
   Q(-.239,.729,0,.454,.044,.738,surface);Q(.423,.729,0,.078,.044,.738,surface);
   Q(.198,.729,-.268,.386,.044,.20,surface);Q(.198,.729,.292,.386,.044,.152,surface);
   B(.204,.690,.01,.335,.019,.442,basin);
   for(let x of [.033,.375])B(x,.712,.01,.035,.064,.445,inox);
   for(let z of [-.207,.228])B(.204,.712,z,.377,.064,.036,inox);
   for(let x of [.019,.386])Q(x,.753,.01,.027,.012,.456,inox);
   for(let z of [-.214,.235])Q(.203,.753,z,.38,.012,.028,inox);
   P('cyl',.204,.701,.034,.052,.009,.052,trim);P('cyl',.204,.707,.034,.035,.006,.035,inox);
   Q(-.212,.757,.013,.408,.014,.532,black);
   for(let [x,z,radius] of [[-.205,.105,.165],[-.205,-.146,.135],[-.348,-.005,.088]]){
    P('cyl',x,.768,z,radius,.007,radius,trim);P('cyl',x,.772,z,radius*.89,.003,radius*.89,black);
   }
   for(let i=0;i<4;i++)B(-.34+.035*i,.770,.24,.019,.003,.009,mat('#c2c1b7'));
   P('cyl',.205,.808,-.178,.044,.102,.044,inox);Q(.205,.858,-.029,.047,.043,.299,inox);P('cyl',.205,.844,.119,.033,.042,.033,inox);
   Q(.255,.786,-.179,.048,.024,.021,inox);return true;
 }
 if(c.f==='bed'){
   let L=bedLength(c),half=L/2;
   // Floating plinth with upholstered outer rail, upholstered headboard
   // with seams and a separate tufted mattress, no rusty metal bedframe.
   if(style===1){
    // Timber drawer-bed with recessed handles and continuous headboard.
    Q(0,.137,0,.78,.245,L-.025,oak);
    for(let a of [-.394,.394])for(let z of [-L*.22,L*.22]){
     B(a,.125,z,.014,.16,L*.39,white);Q(a+(a<0?-.01:.01),.163,z,.029,.025,.13,trim)
    }
    Q(0,.41,-half+.050,.78,.47,.092,oak);
    for(let j=-2;j<=2;j++)B(j*.132,.49,-half+.103,.112,.25,.016,fabric);
   }else if(style===2){
    // Open dark steel frame and slender vertical tubes.
    for(let a of [-.366,.366])for(let b of [-half+.05,half-.05])P('cyl',a,.16,b,.047,.32,.047,trim);
    for(let a of [-.361,.361])B(a,.194,0,.044,.066,L-.055,trim);
    B(0,.194,-half+.045,.69,.066,.04,trim);B(0,.194,half-.045,.69,.066,.04,trim);
    for(let a of [-.35,.35])P('cyl',a,.451,-half+.055,.049,.49,.049,trim);
    P('cyl',0,.681,-half+.055,.047,.70,.047,trim,0,Math.PI/2);
    Q(0,.45,-half+.080,.68,.35,.075,fabric);
   }else if(style===3){
    // Japanese platform bed with continuous wood edge and broad headboard.
    B(0,.060,0,.64,.10,L-.18,trim);Q(0,.14,0,.79,.15,L-.025,oak);
    B(0,.385,-half+.048,.79,.39,.093,oak);
    Q(0,.36,-half+.108,.68,.27,.058,contrast);
   }else{
    legs(.58,L-.22,.105);Q(0,.12,0,.78,.15,L-.025,oak);
    Q(0,.21,0,.764,.077,L-.041,fabric);
    Q(0,.44,-half+.061,.78,.52,.107,fabric);
    for(let a of [-.24,0,.24])Q(a,.45,-half+.115,.225,.35,.055,fabric);
   }
   F(0,.295,0,.736,.15,L-.082,linen);
   F(-.00,.386,-half+.195,.53,.092,.235,mat('#fbf8f0','fabric'),-.045);
   const z0=-half+.32,z1=half-.03;
   bedCoverDrawing=true;P('realDuvet',0,.415,(z0+z1)/2,.733,.086,z1-z0,contrast);
   F(0,.437,z0+.05,.690,.042,.112,linen);
   Q(0,.438,half-.18,.65,.022,.22,mat('#d5cdc0','fabric'));bedCoverDrawing=false;return true;
 }
 if(c.f==='sofa'){
   // Solid hardwood plinth, sculpted lumbar cushions, seams and thin arms.
   if(style===1){
     // Mid-century wood frame. Side arms are open, frame legs visible.
     for(let a of [-.36,.36])for(let b of [-.23,.23])P('cyl',a,.128,b,.059,.245,.059,oak,b*.25,a*.25);
     B(0,.16,0,.87,.09,.56,oak);B(0,.22,0,.86,.13,.59,fabric);
     for(let a of [-.40,.40]){Q(a,.391,0,.095,.06,.61,oak);B(a,.277,-.20,.056,.24,.065,oak);B(a,.277,.20,.056,.24,.065,oak)}
     Q(0,.445,-.239,.87,.38,.107,fabric);
     F(0,.327,.035,.773,.13,.46,fabric);
     for(let a of [-.18,.18])F(a,.48,-.169,.36,.30,.135,fabric,-.16);
   }else if(style===2){
     // Contemporary deep track-arm with visible narrow metal support.
     for(let a of [-.31,.31])B(a,.048,0,.035,.09,.48,trim);
     Q(0,.17,0,.87,.155,.59,fabric);
     for(let a of [-.382,.382])Q(a,.315,0,.126,.27,.61,fabric);
     Q(0,.436,-.23,.876,.39,.15,fabric);
     F(0,.318,.04,.73,.13,.46,fabric);
     F(0,.48,-.165,.733,.29,.156,fabric,-.10);
   }else if(style===3){
     // Three-segment tufted bench with chunky upholstered envelope.
     B(0,.054,0,.75,.10,.51,oak);Q(0,.18,0,.90,.19,.63,fabric);
     for(let a of [-.381,.381])F(a,.366,0,.13,.22,.62,fabric);
     F(0,.443,-.21,.90,.36,.19,fabric,-.12);
     for(let a of [-.24,0,.24]){
      F(a,.318,.042,.229,.135,.46,fabric);F(a,.48,-.127,.228,.29,.135,fabric,-.08);
      for(let h of [.43,.52])P('ball',seam,a,h,-.053,.017,.018,.017);
     }
   }else{
     legs(.76,.45,.104,oak);Q(0,.13,0,.87,.09,.59,oak);
     Q(0,.22,0,.90,.15,.63,fabric);
     Q(0,.43,-.242,.90,.35,.129,fabric);
     for(let a of [-.385,.385])F(a,.362,.008,.118,.245,.61,fabric,0,a<0?-.035:.035);
     for(let a of [-.181,.181]){
      F(a,.318,.041,.351,.137,.46,fabric);
      F(a,.485,-.174,.348,.308,.145,fabric,-.10);
      Q(a,.271,.263,.324,.012,.009,seam);
     }
   }
   F(-.271,.49,-.037,.204,.193,.084,contrast,-.16,.13);
   F(.267,.48,-.031,.191,.181,.085,linen,-.16,-.13);return true;
 }
 if(c.f==='wardrobe'){
   // Flat-panel Japanese storage: recessed toe-kick, carcass, rail and
   // panel gap. Handle is a physical recessed continuous vertical channel.
   B(0,.694,-.02,.704,1.30,.419,white);B(0,.036,0,.65,.072,.39,trim);
   B(0,1.357,-.018,.72,.04,.45,oak);
   if(style===1){
     // Full-height sliding panels on two offsets, fingers recessed in handle channel.
     for(let a of [-.167,.167]){B(a,.71,a<0?.213:.232,.35,1.24,.023,oak);B(a+(a<0?.13:-.13),.76,a<0?.23:.25,.017,.24,.009,trim);}
     for(let h of [.09,1.331])B(0,h,.237,.686,.022,.042,steel);
   }else if(style===2){
     // Lower dresser with three drawers + upper double-door wardrobe.
     for(let j=0;j<3;j++){Q(0,.158+j*.125,.220,.671,.115,.04,white);Q(0,.176+j*.125,.247,.17,.022,.022,steel)}
     for(let a of [-.175,.175]){Q(a,.900,.217,.339,.852,.041,white);Q(a+(a<0?.12:-.12),.835,.246,.018,.17,.020,steel)}
   }else{
     for(let a of [-.175,.175]){Q(a,.712,.217,.339,1.255,.041,oak);
      B(a+(a<0?.139:-.139),.764,.240,.015,.245,.005,trim);Q(a+(a<0?.13:-.13),.764,.249,.018,.214,.015,steel)}
   }
   return true;
 }
 if(c.f==='table'){
   if(style===1||style===3){P('cyl',0,.255,0,.083,.46,.083,trim);P('cyl',0,.029,0,.42,.04,.42,trim);P('cyl',0,.54,0,.625,.052,.625,oak);}
   else{legs(.49,.49,.51);Q(0,.54,0,.626,.052,.626,oak);}
   Q(-.16,.573,-.17,.18,.009,.14,mat('#d9d2c5','fabric'));P('cyl',-.16,.585,-.17,.09,.012,.09,white);P('cyl',-.16,.619,-.17,.047,.057,.047,mat('#c3b3a3','',.4));chair(0,.43,true);return true;
 }
 if(c.f==='desk'){
   legs(.76,.4,.555);Q(0,.59,0,.88,.05,.515,oak);
   Q(-.278,.32,-.02,.245,.45,.411,white);
   for(let a of [.205,.38]){B(-.278,a,.199,.215,.15,.02,oak);Q(-.278,a+.04,.219,.096,.016,.016,steel)}
   Q(.137,.625,-.045,.315,.021,.223,trim);for(let a=0;a<9;a++)for(let b=0;b<4;b++)B(-.005+a*.031,.639,-.111+b*.034,.026,.008,.026,mat('#454c52'));
   Q(.137,.77,-.162,.351,.269,.047,trim);B(.137,.77,-.134,.328,.242,.008,mat('#9fb3c0','',.28));B(.137,.659,-.16,.034,.105,.039,trim);Q(.137,.626,-.128,.152,.019,.109,steel);
   chair(.137,.43,true);return true;
 }
 if(c.f==='chair'){chair(0,0,false);return true}
 if(c.f==='tv'){
   legs(.748,.295,.09);Q(0,.193,0,.86,.255,.42,oak);
   for(let a of [-.216,.216]){Q(a,.195,.221,.410,.22,.025,white);B(a,.299,.239,.29,.013,.013,trim)}
   Q(0,.354,-.048,.19,.036,.13,steel);
   Q(0,.623,-.051,.785,.443,.026,trim);
   B(0,.627,-.034,.760,.420,.006,mat('#263b46','',.24));B(0,.83,-.026,.72,.007,.008,mat('#95a2aa','',.4));
   Q(0,.361,.128,.48,.039,.075,trim);return true;
 }
 return false;
}
// Real cut-wall construction. Exposed cuts reveal gypsum faces and core,
// without the opaque colored bars that previously looked like furniture.
function residenceCutWall(x,z,y,dx,dz,h,sty,door){
 const mx=x+.5+dx*.5,mz=z+.5+dz*.5,along=dz!==0;
 const plaster=mat('#edece6','paint'),core=mat('#b1b1a9','concrete'),skirt=mat('#a19a8d','woodpanel'),edge=mat('#f8f6ed','paint');
 function p(a,b,w,hh,d,m,n=0){box(mx+(along?a:0)+dx*n,y+b,mz+(along?0:a)+dz*n,along?w:d,hh,along?d:w,m)}
 function run(a,w){p(a,h/2,w,h,.094,plaster);p(a,h-.024,w,.049,.077,core);for(let n of [-.045,.045])p(a,h-.016,w,.031,.013,edge,n);for(let n of [-.054,.054])p(a,.039,w,.075,.012,skirt,n)}
 if(door){run(-.404,.192);run(.404,.192);p(0,.025,.615,.045,.104,mat('#bfb6a5','woodpanel'))}else run(0,1);
}
installResidenceGeometry();
// High-dynamic-range window illumination from a CC0 captured light probe.
// It is used exclusively for material lighting/reflections, never as a room
// image or as the scene background. Furniture/walls remain interactive 3D.
async function prepareResidenceEnvironment(){
 if(renderer.isSoftware)return;
 try{
 const b=new Uint8Array(await (await fetch('./lighting/lebombo.hdr')).arrayBuffer());let off=0,line=()=>{let st=off;while(off<b.length&&b[off]!==10)off++;return new TextDecoder().decode(b.subarray(st,off++)).trim()};
 if(!line().startsWith('#?'))throw Error('HDR header');
 let t;while((t=line())!==''){if(off>=b.length)throw Error('HDR format')}
 let m=line().match(/-Y\s+(\d+)\s+\+X\s+(\d+)/);if(!m)throw Error('Unsupported HDR layout');const h=+m[1],w=+m[2],rows=new Uint8Array(w*4),rgb=new Uint16Array(w*h*4);
 for(let y=0;y<h;y++){
  if(b[off++]!==2||b[off++]!==2||((b[off++]<<8)|b[off++])!==w)throw Error('Invalid HDR scanline');
  for(let ch=0;ch<4;ch++){let x=0;while(x<w){let n=b[off++];if(!n)throw Error('Invalid HDR run');if(n>128){n-=128;let val=b[off++];rows.fill(val,ch*w+x,ch*w+x+n)}else{rows.set(b.subarray(off,off+n),ch*w+x);off+=n}x+=n;}}
  for(let x=0;x<w;x++){let v=rows[3*w+x],scale=v?Math.pow(2,v-136):0,q=((h-1-y)*w+x)*4;
   for(let ch=0;ch<3;ch++)rgb[q+ch]=THREE.DataUtils.toHalfFloat(Math.min(65000,rows[ch*w+x]*scale*.34));rgb[q+3]=THREE.DataUtils.toHalfFloat(1);
  }
 }
 let tx=new THREE.DataTexture(rgb,w,h,THREE.RGBAFormat,THREE.HalfFloatType);tx.mapping=THREE.EquirectangularReflectionMapping;tx.needsUpdate=true;let pm=new THREE.PMREMGenerator(renderer);pm.compileEquirectangularShader();let rt=pm.fromEquirectangular(tx);scene.environment=rt.texture;pm.dispose();tx.dispose();
 }catch(e){console.warn('Residence HDR fallback',e.message)}
}
function residenceStreetContext(){
 // Same world block as exterior, including the four streets and fixed
 // parcels. Only omit near-side buildings which would hide the cut.
 const grass=mat('#75876b','concrete'),pave=mat('#bebdb7','concrete'),asphalt=residenceAsphalt(),line=mat('#e6e0cf'),curb=mat('#aaaead','concrete');
 box(W/2,-.32,D/2,W+70,.43,D+70,grass);
 box(W/2,-.085,D/2,W+4,.12,D+4,pave);residenceParkingApron();
 const fx=Math.round(Math.cos(angle)),fz=Math.round(Math.sin(angle));
 for(let z of [-4,D+4]){
  box(W/2,-.057,z,W+68,.11,3.5,asphalt);
  for(let x=-20;x<W+20;x+=2.1)box(x,.005,z,1.3,.012,.035,line);
  for(let a of [-1,1]){
   box(W/2,.008,z+a*1.85,W+68,.12,.14,curb);
   box(W/2,.013,z+a*2.28,W+68,.10,.72,pave);
  }
 }
 for(let x of [-9,W+9]){
  box(x,-.057,D/2,3.25,.11,D+70,asphalt);
  for(let z=-22;z<D+22;z+=2.1)box(x,.005,z,.034,.012,1.1,line);
  for(let a of [-1,1]){box(x+a*1.73,.008,D/2,.14,.12,D+70,curb);box(x+a*2.16,.013,D/2,.65,.1,D+70,pave);}
 }
 for(let x of [-9,W+9])for(let z of [-4,D+4]){
  box(x,.016,z,3.45,.016,3.65,asphalt);
  for(let j=-2;j<=2;j++){box(x+j*.50,.032,z-2.02,.24,.010,.74,line);box(x+j*.50,.032,z+2.02,.24,.010,.74,line)}
 }
 for(let lot of residenceNeighborhoodLots()){
  if((lot.x-W/2)*fx+(lot.z-D/2)*fz>2)continue;
  drawNeighborLot(lot)
 }
 // Streetlamps have actual tapered arms, with lights on the carriageway,
 // and the tree strips are set behind curbs rather than in the road.
 for(let side of [-1,1]){
  let z=side<0?-6.4:D+6.4;
  if((z-D/2)*fz>2)continue;
  for(let x=1;x<W;x+=4.1){box(x,.028,z,1.8,.06,.65,mat('#81916c','concrete'));tree(x,z,1.4+x%2*.2)}
  for(let x of [-2,W*.5,W+2]){
    let zx=side<0?-2.37:D+2.37,m=mat('#727f7e','',.4);
    addShape('cyl',m,x,1.05,zx,.052,2.1,.052);box(x,2.08,zx+side*.24,.045,.046,.49,m);box(x,2.065,zx+side*.47,.19,.055,.26,m);box(x,2.033,zx+side*.47,.15,.013,.23,mat('#e2e4db','',.28));
  }
 }
}

function residenceCurtainGeometry(){
 const g=new THREE.PlaneGeometry(1,1,32,18),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),t=x+.5,h=y+.5;
  p.setXYZ(i,x*(1+.13*(1-h)),y+.006*Math.sin(t*9*Math.PI)*(1-h),Math.sin(t*10*Math.PI)*(.12+.043*(1-h))+.035*Math.sin(t*4.2*Math.PI+h*2));
 }
 p.needsUpdate=true;g.computeVertexNormals();return g;
}
geo.resCurtain=residenceCurtainGeometry();
function residenceCurtains(x,z,y,dx,dz,w,low,high,sty){
 const hh=high-low,angle=dx?Math.PI/2:0,a=(dx?0:1),b=(dx?1:0);
 let cloth=mat('#d9d4c9','fabric');cloth.side=THREE.DoubleSide;
 for(let side of [-1,1]){
  const xx=x+.5+dx*.36+a*side*w*.41,zz=z+.5+dz*.36+b*side*w*.41;
  addShape('resCurtain',cloth,xx,y+(high+low)/2,zz,w*.229,hh+.12,.21,angle);
  for(let j=0;j<5;j++){const off=(j-2)*w*.045;box(xx+a*off,y+high+.074,zz+b*off,.014,.060,.014,mat('#92948e','',.33))}
 }
 const xx=x+.5+dx*.35,zz=z+.5+dz*.35;box(xx,y+high+.075,zz,dz?w+.115:.025,.023,dx?w+.115:.025,anodized);
}
const studioClearPane=new THREE.MeshPhysicalMaterial({color:'#c6d7dc',roughness:.095,metalness:.03,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide});
function residenceFloorMaterial(sty){
 // Project planks in actual world coordinates instead of restarting a
 // wood texture on each 1.5 m simulation cell.
 const key='residence-floor:'+sty.wood;if(materials.has(key))return materials.get(key);
 const m=new THREE.MeshStandardMaterial({map:texture('wood',sty.wood),roughness:.64,color:0xffffff});
 m.userData={base:sty.wood,kind:'wood'};let actual=surfaceTextures.get('wood');if(actual?.n){m.normalMap=actual.n;m.normalScale.setScalar(.18)};m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  vec4 floorPoint=vec4(position,1.0);
  #ifdef USE_INSTANCING
  floorPoint=instanceMatrix*floorPoint;
  #endif
  floorPoint=modelMatrix*floorPoint;
  #ifdef USE_MAP
  vMapUv=(mapTransform*vec3(floorPoint.xz*vec2(.42,.66),1.0)).xy;
  #endif
  #ifdef USE_NORMALMAP
  vNormalMapUv=(normalMapTransform*vec3(floorPoint.xz*vec2(.42,.66),1.0)).xy;
  #endif
  `);
 };
 m.customProgramCacheKey=()=> 'architectural-world-plank';
 materials.set(key,m);return m;
}

// Original 3D meal geometry, not flat plates with a brown sphere. One
// reusable indexed surface for rice grains, broccoli, omelet/fish portions.
// The dining action still uses the actual plate and hand grip anchor.
(function(){
 const grain=new THREE.SphereGeometry(1,6,4),gp=grain.attributes.position,gi=grain.index;
 function clusters(seed,count,mode){
  let v=[],uv=[],idx=[],rng=seed;
  const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<count;i++){
   let a=rand()*Math.PI*2,r=Math.sqrt(rand())*.39,x=Math.cos(a)*r,z=Math.sin(a)*r,y=.12+.22*Math.sqrt(Math.max(0,1-(r/.43)**2))*rand();
   let scale=mode==='rice'?[.037+rand()*.012,.025,.017+rand()*.008]:[.07+rand()*.03,.06+rand()*.015,.08+rand()*.03],rot=rand()*Math.PI;
   const q=v.length/3;
   for(let j=0;j<gp.count;j++){let px=gp.getX(j)*scale[0],py=gp.getY(j)*scale[1],pz=gp.getZ(j)*scale[2];v.push(x+Math.cos(rot)*px+Math.sin(rot)*pz,y+py,z-Math.sin(rot)*px+Math.cos(rot)*pz);uv.push(.5+x,.5+z)}
   for(let j=0;j<gi.count;j++)idx.push(q+gi.getX(j));
  }
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
 }
 geo.resRice=clusters(7123,150,'rice');geo.resFlorets=clusters(172,35,'broccoli');
 geo.mealDish=new THREE.LatheGeometry([[0,-.035],[.31,-.035],[.44,-.015],[.50,.03],[.50,.065],[.46,.06],[.39,.015],[.29,-.006],[0,-.006]].map(([x,y])=>new THREE.Vector2(x,y)),48);
 geo.resPan=new THREE.LatheGeometry([[0,-.43],[.39,-.43],[.46,-.37],[.50,.35],[.50,.48],[.44,.48],[.42,.36],[.38,-.21],[0,-.21]].map(([x,y])=>new THREE.Vector2(x,y)),40);
})();
function residenceMeal(B,variant){
 const porcelain=mat('#f3f1e6','',.35),rim=mat('#839b91','',.35),rice=mat('#f0ebd5','',.83),salad=mat('#678e46','',.72),fish=mat('#ce8e58','',.63),curry=mat('#9b602c','',.75);
 B('mealDish',porcelain,0,.591,0,.245,.20,.245);
 B('torus',rim,0,.605,0,.216,.216,.014).rotation.x=-Math.PI/2;
 if(variant===0){
   B('resRice',rice,-.039,.607,0,.15,.093,.15);
   B('rounded',curry,.054,.613,.001,.103,.019,.147);
   for(let k=0;k<5;k++){let a=k*2.399;B('rounded',mat(k%2?'#b97844':'#9c5735'),.052+.031*Math.cos(a),.634,.045*Math.sin(a),.022,.013,.025);}
 }else if(variant===1){
   B('resRice',rice,-.06,.61,-.025,.105,.085,.11);
   B('resSeat',fish,.03,.618,.030,.104,.043,.064).rotation.y=.42;
   for(let j=0;j<5;j++){let v=B('rounded',mat('#e4b67b'),.006+j*.012,.640,.017+j*.004,.006,.006,.046);v.rotation.y=.42}
   B('resFlorets',salad,.062,.611,-.050,.067,.09,.071);
 }else{
   B('resSeat',mat('#dfa946'),-.028,.627,0,.16,.051,.11).rotation.z=.04;
   for(let j=0;j<4;j++)B('rounded',mat('#c77642'),-.064+j*.023,.650,.005,.015,.004,.009);
   B('resFlorets',salad,.07,.612,-.038,.075,.081,.073);
   for(let j=0;j<3;j++)B('ball',mat('#ce6850'),.06+j*.018,.628,.026+.009*Math.sin(j),.019,.016,.021);
 }
 // Extra napkin and chopsticks beside the meal are independent objects.
 B('rounded',mat('#ddd8c6','fabric'),.159,.573,.035,.061,.008,.13);
 B('cyl',mat('#8f6f4b','woodpanel'),.151,.585,.035,.008,.13,.008).rotation.x=Math.PI/2;
 B('cyl',mat('#8f6f4b','woodpanel'),.166,.585,.035,.008,.13,.008).rotation.x=Math.PI/2;
}
// Screen-size LOD for a multi-storey building section. At overview scale a
// bed is only a few dozen pixels long: preserve its actual mattress/rails,
// orientation and furniture type, omit only subpixel upholstery seams,
// switches and handles. Close observation still uses full geometry.
function residenceOverview(){return view3==='section'&&!focusRoom&&state.floors.length>=3&&zoom<1.85;}
function residenceOverviewFurniture(c,x,z,y,sty){
 if(!residenceOverview())return false;
 const r=(c.rot||0)*Math.PI/2,C=Math.cos(r),S=Math.sin(r),oak=mat(sty.wood,'woodpanel'),white=mat('#e7e7df'),cloth=mat(sty.sofa,'fabric'),dark=mat('#39433f'),steel=mat('#b8c2bf','',.39);
 const P=(sh,a,h,b,w,hh,d,m)=>addShape(sh,m,x+C*a+S*b,y+h,z-S*a+C*b,w,hh,d,r);
 const B=(a,h,b,w,hh,d,m)=>P('box',a,h,b,w,hh,d,m),Q=(a,h,b,w,hh,d,m)=>P('rounded',a,h,b,w,hh,d,m),F=(a,h,b,w,hh,d,m)=>P('resCushionLow',a,h,b,w,hh,d,m);
 switch(c.f){
 case 'bed':{
  let L=bedLength(c),half=L/2;
  Q(0,.15,0,.78,.20,L-.03,oak);F(0,.295,0,.736,.15,L-.082,white);Q(0,.42,-half+.06,.78,.48,.09,cloth);F(0,.386,-half+.195,.53,.09,.235,white);
  bedCoverDrawing=true;P('realDuvet',0,.415,.12,.73,.08,L-.35,cloth);bedCoverDrawing=false;return true;}
 case 'sofa':
  Q(0,.16,0,.87,.18,.59,oak);F(0,.318,.04,.76,.13,.46,cloth);Q(0,.45,-.22,.88,.36,.14,cloth);
  for(let a of [-.38,.38])F(a,.35,0,.13,.25,.61,cloth);return true;
 case 'wardrobe':
  Q(0,.69,0,.71,1.34,.45,oak);for(let a of [-.17,.17])B(a,.70,.233,.323,1.25,.022,white);B(0,.75,.25,.023,.25,.02,dark);return true;
 case 'table':case 'desk':{
  let isDesk=c.f==='desk',w=isDesk?.88:.63,d=isDesk?.515:.63,h=isDesk?.59:.54;
  if(sty===styles[1]||sty===styles[3]){
   P('cyl',0,h*.48,0,.075,h,.075,dark);P('cyl',0,h,0,w,.05,d,oak)
  }else{for(let a of [-w*.39,w*.39])for(let b of [-d*.37,d*.37])B(a,h*.5,b,.041,h,.041,oak);Q(0,h,0,w,.05,d,oak)}
  if(isDesk){B(-.27,.32,-.02,.24,.45,.41,white);Q(.137,.77,-.16,.35,.27,.04,dark);B(.137,.77,-.134,.328,.24,.011,steel)}
  const a=isDesk?.14:0;for(let bx of [-.14,.14])for(let bz of [-.14,.14])B(a+bx,.15,.43+bz,.033,.30,.033,oak);
  Q(a,.31,.43,.385,.072,.375,cloth);Q(a,.49,.58,.36,.27,.06,cloth);return true;}
 case 'tv':Q(0,.19,0,.86,.25,.42,oak);Q(0,.62,-.05,.79,.44,.025,dark);B(0,.63,-.031,.73,.396,.009,mat('#749095','',.36));return true;
 case 'fridge':B(0,.68,-.265,.63,1.33,.052,white);B(0,.034,0,.63,.068,.58,white);B(0,1.33,0,.63,.065,.58,white);for(let a of [-.295,.295])B(a,.68,0,.038,1.29,.58,white);for(let h of [.29,.65,1.02])B(0,h,0,.55,.025,.51,white);studioFridgeDoor(c,x,z,y,r,white,dark);return true;
 case 'kitchen':Q(0,.36,0,.93,.70,.72,oak);B(0,.729,0,.93,.044,.738,white);Q(-.20,.757,.0,.39,.018,.43,dark);Q(.205,.752,.02,.35,.014,.43,steel);return true;
 case 'sink':Q(0,.30,0,.57,.60,.47,white);Q(0,.62,0,.60,.07,.50,steel);B(0,.83,-.20,.055,.13,.055,steel);return true;
 case 'washer':Q(0,.34,0,.62,.66,.60,white);P('ball',0,.31,.315,.43,.43,.055,dark);return true;
 case 'chair':for(let a of [-.14,.14])for(let b of [-.14,.14])B(a,.15,b,.035,.30,.035,oak);Q(0,.31,0,.38,.073,.375,cloth);Q(0,.49,-.16,.36,.27,.06,cloth);return true;
 }
 return false;
}
