// slaycrock v2: 3xMBT, hpFrac targeting, hold objectives, halt+lead firing, hull facing
const FP = 65536, FULL = 4096;
let rules, map, side, hill, lastTarget = {};
function dist(ax,ay,bx,by){return Math.hypot(bx-ax,by-ay);}
function angleTo(ax,ay,bx,by){return Math.round((Math.atan2(by-ay,bx-ax)/(2*Math.PI))*FULL)&(FULL-1);}
function angDiff(a,b){let d=(b-a)&(FULL-1);return d>FULL/2?d-FULL:d;}
function passable(x,y){const tx=Math.floor(x/FP),ty=Math.floor(y/FP);if(tx<0||ty<0||tx>=map.width||ty>=map.height)return false;return (rules.terrainSpeed[map.terrain[ty*map.width+tx]]??0)>0;}
function pickObjective(objectives,x,y){
  let best=null,score=-1;
  for(const o of objectives||[]){
    const d=dist(x,y,o.x,o.y)/FP;
    // hold what we own: staying scores; value weight, centre bonus via weight already
    let v=o.weight*10/(1+d);
    if(o.owner===side&&o.state==="held") v+= (d< (o.radius/FP)) ? 50 : 5/(1+d); // stay inside
    if(o.state==="contested") v+=3/(1+d);
    if(v>score){score=v;best=o;}
  }
  return best?[best.x,best.y,best]:[hill[0],hill[1],null];
}
globalThis.controller={
  draft(h){const d=h.draft;if(!d)return undefined;const pick=["mbt","mbt","apc"];
    const cost=pick.reduce((c,k)=>c+(d.costs[k]??99),0);
    return cost<=d.budget&&pick.every(k=>d.roster.includes(k))?pick:undefined;},
  hello(h){rules=h.rules;map=h.map;side=h.side;lastTarget={};
    hill=[Math.floor(map.width/2)*FP+FP/2,Math.floor(map.height/2)*FP+FP/2];},
  tick(o){
    const units=[];
    for(const u of o.units){
      if(!u.alive)continue;
      const spec=rules.units[u.kind];
      const order={id:u.id};
      // target selection: skip drones for mbt (antiAir false), shots-to-kill + distance + threat
      let target=null,best=Infinity,bestScore=Infinity;
      for(const c of o.contacts){
        if(c.kind==="drone" && spec.gun && spec.gun.antiAir===false) continue;
        const d=dist(u.x,u.y,c.x,c.y);
        const maxHp=rules.units[c.kind]?.hp??100;
        const hp=(c.hpFrac??65536)/65536*maxHp;
        const dmg=Math.max(1,(spec.gun?.damage??10)-10);
        const shots=Math.ceil(hp/dmg);
        const threat=(c.kind==="mbt"||c.kind==="missile"||c.kind==="artillery")?6:(c.kind==="apc"?2:0);
        let score=0.3*(d/FP)+4*shots-threat;
        if(lastTarget[u.id]===c.id) score-=4;
        if(d>spec.gun.maxRange) score+=20; // prefer in-range
        if(score<bestScore){bestScore=score;best=d;target=c;}
      }
      if(target) lastTarget[u.id]=target.id;
      const inRange=target&&best<=spec.gun.maxRange*0.95;
      const engageRange=spec.gun.maxRange*0.75;
      let goal=pickObjective(o.objectives,u.x,u.y);
      let moveGoal=[goal[0],goal[1]];
      // if on held objective and inside radius, stay
      const obj=goal[2];
      const onObj=obj&&dist(u.x,u.y,obj.x,obj.y)<obj.radius*0.7;
      if(target&&best<engageRange) moveGoal=null; // halt and shoot
      else if(onObj&&obj.owner===side) moveGoal=null;
      else if(target&&best<spec.gun.maxRange&&u.reload===0) moveGoal=null;
      if(moveGoal&&o.canMove){
        let want=angleTo(u.x,u.y,moveGoal[0],moveGoal[1]);
        const offsets=[0,341,-341,683,-683,1024,-1024];
        for(const off of offsets){const a=(want+off)&(FULL-1);const rad=(a/FULL)*2*Math.PI;
          if(passable(u.x+Math.cos(rad)*FP*1.5,u.y+Math.sin(rad)*FP*1.5)){want=a;break;}}
        const d=angDiff(u.heading,want);
        order.steer=Math.max(-FP,Math.min(FP,Math.round((d/spec.turnRate)*FP)));
        order.throttle=Math.abs(d)>512?Math.round(FP*0.2):FP;
        if(u.blocked){order.throttle=-FP;order.steer=FP;}
      } else if(o.canMove){
        // halt fully; face hull toward target (front armor) only while reloading
        order.throttle=0;
        if(target&&u.reload>10){
          const want=angleTo(u.x,u.y,target.x,target.y);
          const d=angDiff(u.heading,want);
          order.steer=Math.max(-FP,Math.min(FP,Math.round((d/spec.turnRate)*FP)));
        } else order.steer=0;
      }
      if(target&&spec.gun.mode==="direct"){
        // lead target iteratively
        let ax=target.x,ay=target.y;
        const ss=spec.gun.shellSpeed||FP;
        for(let i=0;i<2;i++){
          const t=dist(u.x,u.y,ax,ay)/ss;
          const rad=(target.heading/FULL)*2*Math.PI;
          ax=target.x+Math.cos(rad)*(target.speed||0)*t;
          ay=target.y+Math.sin(rad)*(target.speed||0)*t;
        }
        order.aimAt=[Math.round(ax),Math.round(ay)];
        const aimed=Math.abs(angDiff(u.turret,angleTo(u.x,u.y,ax,ay)))<=spec.gun.aimTolerance;
        const halted=!moveGoal;
        if(u.reload===0&&aimed&&best<=spec.gun.maxRange&&(halted||Math.abs(u.speed||0)<FP*0.02))
          order.fire=[Math.round(ax),Math.round(ay)];
        else if(u.reload===0&&aimed&&best<=spec.gun.maxRange&&best<engageRange)
          order.fire=[Math.round(ax),Math.round(ay)];
      }
      units.push(order);
    }
    return {units};
  }
};
