(() => {
  "use strict";
  // Each landmark displays the new crew member's own tool, not a salvage icon.
  const silhouettes={
    mikage:"M-9-11V-4L-3 0V10H2V0L8-4V-11M-9-9H-5V-5L0-2L4-5V-9H8",
    akane:"M0-12L4-10L8-9L9-5L12 0L10 4L8 9L4 9L0 12L-4 9L-9 8L-9 4L-12 0L-10-4L-8-9L-4-9ZM3 0A3 3 0 1 1-3 0A3 3 0 1 1 3 0",
    rindo:"M-12-8H5V-11H11V-1H5V-4H0V12H-4V-4H-12ZM-11-8V-4",
    kurobe:"M0-4V-11H6V-4M-9-4H10L13 0L10 6H-10L-13 2ZM-8 1H8M-5 6V10H6V6",
    sumire:"M-9 10H-3V4L7-1L10-6L8-11L2-5L0-8L-3-3L-2 0L-9 4Z",
    ibuki:"M-9-6H-2L11-11V8L-2 3H-9ZM-3 3L-3 10H-7V4M11-7L8-2L11 3",
    kotetsu:"M4-8A6 6 0 1 1-8-8A6 6 0 1 1 4-8ZM-4-9L0-11M-2-2L6 12M3-1L10 10",
    yura:"M-9-9L4-10L9-2L5 5L-9 3ZM-8-5H3V1H-8M-4 4V11H3V5",
    kagari:"M-11 5L4 0L11 6L9 9H-11ZM0 2L-1-4L-7-7M-7-7L-5-11L0-8L-2-5",
    nagi:"M-10-11L-11-5L-8 0H-4L4 11L8 8L0-3L2-6L1-11L-3-6Z",
    miharu:"M-10 9L6-11L11-7L-4 13ZM1-5L4-2M-3 0L0 3M-7 5L-4 8",
    towa:"M-5-12H5L10-6V2L5 8H-5L-10 2V-6ZM4-2A4 4 0 1 1-4-2A4 4 0 1 1 4-2M-2 8V12",
    ryoka:"M-9-5H9V3H-9ZM0-5V-10M-6-10H6M-6 3V9H6V3M-10-7V5M10-7V5",
    sabi:"M-8 10C-16 6-6 0-3 5L8-10L10-10L5 1L-3 9C-4 13-8 13-8 10ZM2 4L-7-10H-10L-5 0M2 4C9-1 13 7 7 11C1 15-1 8 2 4Z",
    suzune:"M-3-9V-12H3V-9M-4-9Q-9-7-9 2L-12 6H12L9 2Q9-7 4-9ZM-3 7Q0 13 3 7",
    kei:"M-8 11L-1 4M-2 4L3-1M2-2L8-10M-5 7L-3 9M5-5L8-3M7-11H11V-7",
    hinata:"M-11 8V-1Q-11-11-1-11H11V-4H-1Q-4-4-4 0V8ZM-12 8H-3V11H-12ZM8-12V-3",
    fubuki:"M-12-2L9-5L12 3L-8 8L-12 5ZM-5-2L-7-9L1-12L4-6M-9 4L9 0",
    hisui:"M-8 9L4-8L7-12L9-6L-4 12ZM-5 5L-1 8",
    makoto:"M-4-11H4V-7Q13-4 9 5L4 10H-4L-9 5Q-13-4-4-7ZM0-4Q-7-4-5 3L-2 6H2L5 3Q7-4 0-4Z",
    sazanami:"M-11-5H4V8H-11ZM4-4H8L11 0V4H4M-7-5V-10H0V-5M-7 0H0M-7 4H0",
    matoi:"M0-10L-1 12M-10-10L10-10L7-5H-7ZM-10-5L-10 3M-5-5L-5 5M5-5L5 5M10-5L10 3",
    kuzumi:"M-5-11H6V5L2 11H-2L-5 5ZM-5-5L6-1M-5 0L6 4M-4 5L3 8",
    azuma:"M-9 9L8-11L11-8L-6 12ZM-10 6L-3 12M3-11L11-5",
    karin:"M-8 10L1 0L7-10L11-6L7 2L2 3L-5 12ZM-2 6L-10-2L-9-7L-5-4L-1 1M4 3L9 8",
    rokka:"M-11-7L8-11L12-2L9 8L-10 11L-13 2ZM-7-3L5-6L7 5L-6 7ZM-9-9V-12M7-11V-13",
    soma:"M-12 1H-6L7-9L11-7L8-3L2 1L1 8L-5 10L-6 6H-12ZM2-1L6 1",
    kiri:"M-9 10L-3 2L-2-4L7-9L10-6L1-1V5L-6 12ZM8-10L10-13M11-8L14-9",
    sora:"M-3-11H4V-5Q-5-1-2 4Q2 8 8 1V6Q6 12-1 12Q-10 12-10 3Q-10-3-3-7Z",
    yomogi:"M0-12L3-5L10-8L8-1L13 3L6 5L7 11L0 8L-6 12L-6 5L-13 3L-8-1L-10-8L-3-5ZM0-3L3 0L0 3L-3 0Z"
  };
  const art=Object.fromEntries(Object.entries(silhouettes).map(([id,shape])=>[id,new Path2D(shape)]));
  function tool(g,id,x,y,t,tone){
    if(!art[id])return false;
    g.save();g.translate(x,y-15+Math.sin(t*2.4)*1.2);
    g.fillStyle="#223036";g.fill(art[id],"evenodd");
    g.lineCap="round";g.lineJoin="round";g.lineWidth=4.2;g.strokeStyle="#142024";g.stroke(art[id]);
    g.lineWidth=1.9;g.strokeStyle=tone;g.stroke(art[id]);
    g.restore();return true;
  }
  function crate(g,x,y,weapon,carried=false){
    g.save();g.translate(x,y);if(carried)g.scale(.62,.62);
    else{g.fillStyle="#080c10aa";g.beginPath();g.ellipse(0,8,17,6,0,0,Math.PI*2);g.fill();}
    g.fillStyle="#222b31";g.strokeStyle="#14191d";g.lineWidth=2;g.beginPath();g.rect(-15,-8,30,16);g.fill();g.stroke();
    g.fillStyle=weapon.color;g.fillRect(-12,-6,24,2);g.fillRect(-2,0,4,5);
    g.fillStyle="#a5a49a";g.fillRect(-12,-2,2,9);g.fillRect(10,-2,2,9);
    g.strokeStyle="#8e8d80";g.lineWidth=1.2;g.strokeRect(-4,-12,8,4);
    g.restore();
  }
  function guide(g,tx,ty,x,y,w,h){
    const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
    if(!Number.isFinite(d)||d<18)return;
    const ux=dx/d,uy=dy/d;
    const inset=Math.min(31,w*.2);
    const left=inset,right=w-inset,top=Math.min(144,h*.31),bottom=h-Math.min(72,h*.18);
    // Keep the arrow on the player → monument ray, including at corners.
    const edgeX=ux>0?(right-x)/ux:ux<0?(left-x)/ux:Infinity;
    const edgeY=uy>0?(bottom-y)/uy:uy<0?(top-y)/uy:Infinity;
    const edge=Math.min(edgeX,edgeY);
    const visible=d<=edge;
    const offset=Math.max(0,Math.min(edge,visible?Math.min(d-16,Math.max(42,d*.60)):d-14));
    arrow(g,x+ux*offset,y+uy*offset,Math.atan2(dy,dx));
  }
  function arrow(g,x,y,angle){
    g.save();g.translate(x,y);g.rotate(angle);
    g.beginPath();g.moveTo(-14,-3.5);g.lineTo(-1,-3.5);g.lineTo(-1,-9);
    g.lineTo(13,0);g.lineTo(-1,9);g.lineTo(-1,3.5);g.lineTo(-14,3.5);g.closePath();
    g.strokeStyle="#192125";g.lineJoin="round";g.lineWidth=3.5;g.stroke();g.fillStyle="#eee0a0";g.fill();
    g.restore();
  }
  window.CrewSalvage={tool,crate,guide};
})();
