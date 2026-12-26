import {empowerElite} from './legacy.mjs'
import {W,H,dt,distance,clamp} from './physics.mjs'
import {enemies} from './content.mjs'

export function spawn(g,type,x,y){
  const base=enemies[type],hp=Math.round(base.hp*(1+.12*(g.stage-1))*1.65**g.depth)
  const e={...base,type,x,y,hp,max:hp,origin:x,age:0,hit:0,ice:0,phase:1,
    timer:type==='warden'?1.5:2+g.rand()*2,pattern:0}
  g.foes.push(e)
  return e
}
export function formation(g){
  g.waveTime=0
  g.stage=(g.wave-1)%5+1
  g.depth=Math.floor((g.wave-1)/5)
  g.banner=1.45;g.reinforce=g.stage>=2&&g.stage<5?1:0
  if(g.stage===5){
    g.boss=spawn(g,'warden',280,128)
    g.emit('boss',g.boss)
    return
  }
  const cols=6+Math.floor(g.stage/2),gap=488/(cols-1)
  const pattern=Math.floor(g.rand()*3)
  for(let row=0;row<(g.stage>2?3:2);row++)for(let i=0;i<cols;i++){
    const offset=[Math.abs(i-(cols-1)/2)*15,i%2*33,Math.sin(i*1.1)*22][pattern]
    let type='imp'
    if(row===0&&g.stage>=2&&i%3===1)type='archer'
    else if(row===1&&g.stage>=2&&i%3===1)type='guard'
    else if((row>0||g.stage>2)&&g.rand()<.28)type='bat'
    if(g.stage>=3&&row===0&&i===3)type='cantor'
    if(g.stage===4&&row===1&&i===5)type='hive'
    spawn(g,type,36+i*gap,78+row*68+offset)
  }
  empowerElite(g)
  g.emit('wave',g.p)
}
function shoot(g,e,count,spread,speed){
  const a=Math.atan2(g.p.y-e.y,g.p.x-e.x)
  for(let i=0;i<count;i++){
    const dir=a+(i-(count-1)/2)*spread
    g.bolts.push({x:e.x,y:e.y,vx:Math.cos(dir)*speed,vy:Math.sin(dir)*speed,r:7})
  }
  g.emit('volley',e)
}
function warden(g,e){
  if(e.phase===1&&e.hp<=e.max*.5){
    e.phase=2
    g.banner=1.25
    g.emit('boss',e)
    for(const x of [70,490])spawn(g,'bat',x,210)
  }
  const rage=e.phase===2
  e.x=280+Math.sin(e.age*.94)*(rage?180:125)
  e.y=132+Math.sin(e.age*1.9)*36
  if(e.echo>0){
    e.echo-=dt
    if(e.echo<=0)shoot(g,e,4,.34,304)
  }
  if(e.timer<=0){
    if(e.pattern++%2===0)shoot(g,e,rage?7:5,.245,rage?252:215)
    else{
      for(const x of [g.p.x, ...(rage?[g.p.x+(g.p.x>280?-155:155)]:[])]){
        g.fissures.push({x,y:360,time:1.05})
      }
      g.emit('warning',e)
    }
    if(rage){
      // A delayed second fan makes reversing direction a tactical decision.
      e.echo=.72
    }
    e.timer=rage?1.7:2.1
  }
}
export function stepEnemies(g){
  const p=g.p
  if(g.reinforce&&(g.waveTime>6||g.foes.length<=3)){
    g.reinforce=0
    for(let i=0;i<7;i++)spawn(g,i%2===0?"archer":"bat",55+i*75,48+Math.abs(i-3)*20)
  }
  for(const e of g.foes){
    if(e.dead)continue
    e.age+=dt;e.timer-=dt;e.hit-=dt;e.ice-=dt
    if(e.type==='warden'){warden(g,e);continue}
    if(e.root>0){e.root-=dt;continue}
    if(e.elite&&(e.volleyTime-=dt)<=0){shoot(g,e,3,.32,218);e.volleyTime=3.1}
    if(e.type==='cantor'&&e.timer<=0){
      const ally=g.foes.find(f=>f!==e&&!f.dead&&f.hp<f.max&&distance(f,e)<230)
      if(ally){ally.hp=Math.min(ally.max,ally.hp+22);g.emit('mend',e,ally)}
      e.timer=1.65
    }
    if(e.type==='hive'&&e.timer<=0&&(e.brood||0)<3){
      e.brood=(e.brood||0)+1
      spawn(g,'bat',clamp(e.x+35,32,W-32),Math.max(32,e.y-40))
      e.timer=2.2
    }
    const k=e.speed*dt*(e.ice>0||e.dragTime>0?.5:1)*(1+g.depth*.14)
    if(e.y<325&&e.age<11&&!(e.dragTime>0)){
      e.y+=k
      e.x=e.origin+Math.sin(e.age*(e.type==='bat'?3:1.2))*13
    }else{
      const m=distance(e,p)||1
      e.x+=(p.x-e.x)/m*k*1.32
      e.y+=(p.y-e.y)/m*k*1.32
    }
    if(e.type==='archer'&&e.timer<=0){shoot(g,e,1,0,180);e.timer=3.6}
    if(distance(e,p)<e.r+p.r){
      g.hurt(e.damage)
      e.y=Math.max(e.r,e.y-64)
    }
  }
  for(const b of g.bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt
    if(distance(b,p)<p.r+b.r){g.hurt(13);b.dead=true}
  }
  g.bolts=g.bolts.filter(b=>!b.dead&&b.x>=0&&b.x<=W&&b.y>=0&&b.y<=H)
  for(const f of g.fissures){
    f.time-=dt
    if(f.time<=0&&f.time>-.24&&Math.abs(f.x-p.x)<45)g.hurt(22)
  }
  g.fissures=g.fissures.filter(f=>f.time>-.24)
}
