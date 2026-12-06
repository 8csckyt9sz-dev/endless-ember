(() => {
  "use strict";
  const labels={
    return:"飛ぶ数と往復する距離",
    bounce:"連鎖する回数と次の敵までの距離",
    trail:"残す帯の本数と幅",
    mine:"置く数と爆発範囲",
    guard:"周りに置く数と迎撃範囲"
  };
  function stats(w,rank) {
    const n=Math.max(0,rank-1), growth=[3,6,10,15,20].filter(v=>rank>=v).length;
    const wide=w.pattern==="mine"||w.pattern==="guard";
    return {growth,count:w.count+growth,
      reach:w.reach*(1+.036*Math.min(n,17)),
      radius:w.radius*(1+(wide?.031:.024)*Math.min(n,19)),
      damage:w.damage*(1+.12*n),
      cooldown:Math.max(.95,w.cool/(1+.024*n))+.24,
      jump:(84+(Number(w.id.slice(1))%3)*13)*(1+.031*Math.min(n,19))};
  }
  function describe(w,rank) {
    const cur=stats(w,rank),next=stats(w,rank+1);
    const noun={return:"枚",bounce:"連鎖",trail:"本",mine:"個",guard:"基"}[w.pattern];
    const count=cur.count!==next.count?cur.count+"→"+next.count+noun:next.count+noun;
    const reach= w.pattern==="bounce" ? "連鎖距離" : (w.pattern==="return"?"飛距離":w.pattern==="trail"?"帯の幅":"範囲");
    const key=w.pattern==="bounce"?"jump":w.pattern==="return"?"reach":"radius";
    const from=Math.round(cur[key]),to=Math.round(next[key]);
    const detail=from!==to?reach+" "+from+"→"+to:reach+" "+to;
    const round=x=>Number(x.toFixed(1));
    const interval=Number(cur.cooldown.toFixed(2))!==Number(next.cooldown.toFixed(2))?"／間隔 "+cur.cooldown.toFixed(2)+"→"+next.cooldown.toFixed(2)+"秒":"";
    return count+"／"+detail+"／基本威力 "+round(cur.damage)+"→"+round(next.damage)+interval+"。";
  }
  window.CrewWeaponLevels={stats,describe,labels};
})();
