/* Geometry-only additions: molded ceramic shells, true curved surfaces,
 * glass-front washer, upholstered folds. All sizes fit the existing interaction envelope. */
function installRealPropGeometry(){
 const superRing=(a,b,e,t)=>[a*Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),e),b*Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),e)];
 function shell(rings,n=64){let v=[],i=[],uv=[];for(let row=0;row<rings.length;row++){let [y,a,b,e,offZ]=rings[row];for(let j=0;j<=n;j++){let t=j/n*Math.PI*2,[x,z]=superRing(a,b,e,t);v.push(x,y,z+(offZ||0));uv.push(j/n,row/Math.max(1,rings.length-1));}}
 for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){let a=r*(n+1)+j,b=a+n+1;i.push(a,a+1,b,b,a+1,b+1)}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(i);g.computeVertexNormals();return g;}
 // The cavity is part of the same continuous surface, with a rounded lip and sloping back.
 geo.realTub=shell([[-.5,.39,.40,.48],[-.43,.46,.46,.46],[-.2,.48,.49,.48],[.34,.50,.50,.44],[.47,.50,.50,.40],[.5,.48,.48,.40],[.48,.43,.43,.55],[.35,.41,.40,.68],[-.16,.29,.29,.78],[-.25,.22,.21,.85],[-.255,.001,.001,1]],72);
 geo.realBowl=shell([[-.5,.28,.25,1,-.13],[-.41,.32,.30,.9,-.10],[-.18,.27,.27,.9,-.07],[.08,.41,.39,.9,0],[.33,.50,.49,1,.02],[.47,.50,.49,1,.02],[.50,.46,.45,1,.02],[.43,.40,.40,1,.02],[.24,.29,.29,1,.01],[-.05,.18,.17,1,.01],[-.14,.075,.06,1,.01],[-.15,.001,.001,1,.01]],64);
 // True continuous sink bowl with rim and concavity, no flat blue sticker.
 geo.realSink=shell([[-.5,.22,.23,.65],[-.43,.32,.34,.58],[-.15,.43,.44,.52],[.39,.50,.50,.42],[.50,.48,.48,.42],[.43,.42,.42,.50],[.23,.39,.40,.56],[-.22,.25,.28,.72],[-.34,.16,.18,.80],[-.35,.001,.001,1]],56);
 // Continuous curved handheld shower hose, actual tube topology.
 geo.showerHose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(.05,.454,.39),new THREE.Vector3(.096,.447,.373),new THREE.Vector3(.146,.455,.343),new THREE.Vector3(.182,.56,.327),new THREE.Vector3(.193,.786,.331),new THREE.Vector3(.166,.917,.326)]),24,.006,8,false);
 geo.realSeat=shell([[-.5,.47,.49,1,0],[-.2,.50,.50,1,0],[.30,.50,.50,1,0],[.5,.45,.46,1,0],[.38,.39,.41,1,0],[-.17,.37,.39,1,0],[-.5,.39,.41,1,0]],64);
 // A sewn duvet: permanent folds and draping modeled as surface topology.
 let v=[],uv=[],idx=[],N=32,L=44;
 for(let z=0;z<=L;z++)for(let x=0;x<=N;x++){let u=x/N,w=z/L,X=u-.5,Z=w-.5,edge=Math.max(Math.abs(X),Math.abs(Z)),drape=-.45*Math.pow(Math.max(0,(edge-.40)/.10),1.65);let y=.21+Math.sin(u*19+Math.sin(w*7)*1.7)*.09*Math.pow(Math.sin(w*Math.PI),.5)+Math.sin(u*39+w*8)*.035+drape;if(w<.08)y+=.11*Math.sin(w/.08*Math.PI);v.push(X,y,Z);uv.push(u,w);}
 for(let z=0;z<L;z++)for(let x=0;x<N;x++){let a=z*(N+1)+x,b=a+N+1;idx.push(a,b,a+1,b,b+1,a+1)}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();geo.realDuvet=g;
}
function drawRealCeramic(c,x,z,y,sty){
 let r=(c.rot||0)*Math.PI/2,C=Math.cos(r),S=Math.sin(r);const shape=(key,a,b,d,w,h,l,m,rx=0)=>addShape(key,m,x+C*a+S*d,y+b,z-S*a+C*d,w,h,l,r,rx);
 let porcelain=mat('#f4f3ef','',.32),chrome=mat('#a2a9aa','',.14),dark=mat('#292e2c','',.55),rubber=mat('#5b5f5e','',.58);porcelain.side=THREE.DoubleSide;
 if(c.f==='bath'){
  shape('realTub',0,.234,0,.46,.435,.89,porcelain);
  // Base and drain, actual faucet and hot/cold mixer rather than cubes.
  shape('rounded',0,.025,0,.38,.05,.72,porcelain);
  shape('cyl',0,.142,.22,.068,.012,.068,chrome);
  shape('cyl',.13,.455,.34,.027,.12,.027,chrome);
  shape('rounded',.13,.508,.285,.027,.027,.145,chrome);
  shape('cyl',.13,.495,.225,.027,.023,.027,chrome);
  shape('rounded',.05,.454,.39,.075,.035,.032,chrome);
  // Handheld shower assembly at the faucet end of the tub. All components
  // remain inside the footprint and clear of the bathing head at the other end.
  shape('cyl',.166,.735,.353,.022,.54,.022,chrome);
  shape('rounded',.166,.92,.338,.054,.035,.07,chrome);
  shape('showerHose',0,0,0,1,1,1,rubber);
  shape('rounded',.166,.961,.326,.031,.112,.039,chrome,-.22);
  shape('ball',.166,1.024,.298,.087,.075,.060,chrome);
  shape('ball',.166,1.015,.270,.068,.055,.019,mat('#687b80','',.45));
  for(let a of [-.018,0,.018])for(let b of [-.017,0,.017])shape('ball',.166+a,1.015+b,.259,.006,.006,.006,dark);
  return true;
 }
 if(c.f==='toilet'){
  shape('realBowl',0,.185,.045,.326,.36,.435,porcelain);
  shape('realSeat',0,.363,.062,.335,.034,.399,mat('#f2efe8','',.35));
  shape('rounded',0,.420,-.198,.355,.28,.15,porcelain);
  shape('rounded',0,.568,-.198,.355,.027,.15,porcelain);
  shape('cyl',.085,.587,-.199,.042,.012,.042,chrome);
  // Separate seat hinge caps and flush button, never placed across the approach.
  for(let a of [-.102,.102])shape('rounded',a,.375,-.117,.064,.038,.050,porcelain);
  shape('rounded',.085,.594,-.199,.035,.009,.021,mat('#788b8c','',.24));
  // water surface sits inside the genuine hollow cavity.
  shape('ball',0,.272,.074,.177,.009,.213,mat('#acc0bf','',.18));
  return true;
 }
 if(c.f==='kitchen'||c.f==='sink'){
  let premium=c.grade==='premium',cabinet=mat(premium?'#a09a8a':sty.wood,'woodpanel'),front=mat(premium?'#cccfc7':'#e4ddcf','paint'),top=mat(premium?'#d4d5cc':'#e4e5df','concrete'),steel=mat('#a5afb1','',.23),glass=mat('#272f32','',.19),foot=mat('#635d56');
  let B=(a,b,d,w,h,l,m)=>shape('box',a,b,d,w,h,l,m),R=(a,b,d,w,h,l,m)=>shape('rounded',a,b,d,w,h,l,m),tube=(a,b,d,w,h,l,rx=0)=>shape('cyl',a,b,d,w,h,l,chrome,rx);
  const faucet=(a,b,d,reach)=>{tube(a,b+.048,d,.034,.096,.034);tube(a,b+.121,d,.026,.10,.026);R(a,b+.177,d+reach*.5,.026,.031,reach+.025,chrome);tube(a,b+.158,d+reach,.027,.038,.027);R(a+.026,b+.035,d,.052,.018,.018,chrome);};
  if(c.f==='kitchen'){
   // Counter physically surrounds a recessed stainless sink. Left burner
   // coordinates agree with the live cooking-pan/use animation.
   B(0,.045,0,.77,.085,.55,foot);
   B(-.214,.32,0,.392,.52,.60,cabinet);B(.217,.275,0,.39,.43,.60,cabinet);
   B(.217,.52,-.24,.39,.06,.12,cabinet);
   B(.217,.52,.24,.39,.06,.12,cabinet);
   for(let a of [-.387,.013,.405])B(a,.525,0,.026,.20,.60,cabinet);
   R(-.213,.656,0,.418,.053,.61,top);
   for(let d of [-.25,.25])R(.213,.656,d,.422,.053,.105,top);
   for(let a of [.035,.391])R(a,.656,0,.062,.053,.40,top);
   shape('realSink',.213,.600,0,.322,.157,.402,steel);
   shape('cyl',.213,.55,.04,.048,.008,.048,chrome);
   // Cooktop has two recessed glass burner rings and actual knob / touch controls.
   R(-.205,.70,0,.36,.027,.47,glass);
   for(let d of [-.10,.10]){shape('cyl',-.205,.718,d,.176,.012,.176,mat('#363e41','',.26));shape('cyl',-.205,.724,d,.147,.009,.147,glass);for(let k=0;k<4;k++)R(-.282+k*.051,.724,d+.066,.022,.007,.017,mat('#777c7c'));}
   for(let k=0;k<3;k++)R(-.31+k*.10,.717,.195,.022,.007,.015,mat('#c8d5d1'));
   faucet(.213,.676,-.232,.21);
   for(let a of [-.278,-.082,.217]){let w=a>.1?.36:.177;
    R(a,.30,.313,w,.46,.027,front);R(a,.49,.338,Math.min(.115,w*.62),.018,.029,chrome);
   }
   R(-.205,.572,.313,.370,.077,.027,front);R(-.205,.578,.338,.13,.018,.029,chrome);
   return true;
  }
  // Bathroom vanity with actual concave porcelain basin, drain and tap
  // matching the wash animation spout at z=0 and y=.72.
  B(0,.045,0,.49,.09,.43,foot);B(0,.27,0,.51,.40,.45,cabinet);
  for(let a of [-.12,.12]){R(a,.285,.234,.227,.34,.024,front);R(a,.415,.258,.075,.016,.022,chrome);}
  B(0,.48,-.18,.55,.075,.08,porcelain);B(0,.48,.18,.55,.075,.08,porcelain);
  for(let a of [-.235,.235])B(a,.48,0,.08,.075,.38,porcelain);
  shape('realSink',0,.478,0,.41,.15,.36,porcelain);shape('cyl',0,.430,.02,.040,.008,.04,chrome);
  faucet(0,.551,-.16,.16);
  return true;
 }
 if(c.f==='washer'){
  let steel=mat('#d8d9d5','',.29),panel=mat('#353b40','',.25),glass=mat('#364954','',.16);
  shape('rounded',0,.334,0,.54,.66,.53,steel);
  shape('rounded',0,.579,.268,.51,.17,.03,porcelain);
  shape('rounded',-.13,.59,.287,.145,.09,.014,glass);
  shape('cyl',.17,.585,.285,.082,.035,.082,chrome,Math.PI/2);
  shape('torus',0,.289,.279,.40,.40,.10,chrome);
  shape('cyl',0,.29,.283,.333,.028,.333,glass,Math.PI/2);
  shape('cyl',0,.29,.307,.29,.025,.29,mat('#71848b','',.11),Math.PI/2);
  shape('rounded',.17,.29,.332,.046,.09,.025,panel);
  return true;
 }
 return false;
}
