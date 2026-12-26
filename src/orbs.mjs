import {clamp,W,H,distance,dt} from './physics.mjs'

// A pair alternates casts until fused. An evolution combines both passives on
// every cast and adds a third interaction. All proc damage ends at Game.damage.
const definitions=[
 ['aether','Aether','orb','#61ffe7',435,'Gain 28% damage per wall hit.'],
 ['spark','Spark','bolt','#fcee79',870,'Chain to two nearby targets at 45% power.'],
 ['ember','Ember','sun','#ff8747',300,'Burn for 20% power every 0.4 s, four times.'],
 ['frost','Frost','ice','#88dfff',1080,'Chill for 2 s. A second hit roots normal foes for 1 s.'],
 ['venom','Venom','star','#abef63',238,'Stack lasting venom up to five times. Each stack deals 12% power every 0.5 s.'],
 ['blade','Blade','blade','#d8eaff',680,'Slice through two targets. Deal 40% more to guards and the Warden.'],
 ['star','Star','star','#ffcc74',1010,'Two orbiting stars brush enemies for 35% power.'],
 ['gravity','Gravity','wave','#b8a0fc',164,'Pull nearby enemies toward each impact and slow them for 1 s.'],
 ['echo','Echo','pair','#f1a4ff',755,'Repeat each volley after 0.28 s at 55% power.'],
 ['void','Void','eye','#aa7dff',134,'Leave a rift that pulses three times for 20% power.'],
 ['thorn','Thorn','arrow','#63dc94',535,'Launch three short-lived thorns on the first hit for 36% power.'],
 ['bloom','Bloom','heart','#ff89b4',595,'Heal 2 HP every fifth direct hit, up to 16 HP per wave.']
]
export const orbs=Object.fromEntries(definitions.map(([id,name,icon,color,hz,desc])=>[id,{id,name,icon,color,hz,desc}]))
export const recipes=[
 ['aether','spark','Stormglass','Chains gain a target with every bank, up to five.'],
 ['ember','frost','Thermal Rupture','Hitting a chilled target detonates heat in a 90-unit radius.'],
 ['venom','blade','Toxic Guillotine','Each pierced enemy spreads a poison stack to nearby foes.'],
 ['star','gravity','Collapsing Galaxy','Each pull detonates a star for 60% damage.'],
 ['echo','void','Abyssal Reflection','Echoes hit at 85% power and open wider rifts.'],
 ['thorn','bloom','Briar Crown','Thorns return to strike for 60% power and count toward healing. Heals release a nova.']
].map(([a,b,name,desc])=>({a,b,name,desc}))
export function recipeFor(id){return recipes.find(r=>r.a===id||r.b===id)}
export function partner(id){const r=recipeFor(id);return r.a===id?r.b:r.a}
export function equipment(g){
  return g.fusion?.name||g.loadout.map(id=>orbs[id].name).join(' + ')
}
export function orbChoices(g,hand){
  if(g.fusion)return hand
  if(g.loadout.length===1){
    const first=g.loadout[0],match=partner(first)
    const pool=Object.keys(orbs).filter(k=>k!==first&&k!==match)
    const other=()=>pool.splice(Math.floor(g.rand()*pool.length),1)[0]
    return [match,other(),other()].map(id=>({
      ...orbs[id],label:id===match?'Resonant pair':'Alternate cast',
      describe:()=>orbs[id].desc,apply:()=>{g.loadout.push(id);g.pairedAt=g.level}
    }))
  }
  if(g.level<g.pairedAt+2)return hand
  const [a,b]=g.loadout
  if(partner(a)===b){
    const r=recipeFor(a)
    hand.unshift({id:'fusion',name:r.name,icon:'sun',label:'Fuse both orbs',color:'#ffdc94',
      describe:()=>r.desc,apply:()=>{g.fusion=r;g.emit('fusion',g.p)}})
  }else{
    const id=partner(a)
    hand.unshift({...orbs[id],label:'Replace '+orbs[b].name,describe:()=>orbs[id].desc+' Enables fusion.',
      apply:()=>{g.loadout[1]=id;g.pairedAt=g.level-1}})
  }
  return hand.slice(0,3)
}
export function launch(g,a){
  const type=g.loadout[g.volley++%g.loadout.length]
  const prophecy=g.hero.id==='oracle'&&g.volley%4===0
  const extra=g.relics.includes('prism')&&g.volley%3===0?2:0
  const count=g.multi+Number(prophecy)+extra
  const charged=g.charge>=320
  if(charged)g.charge=0
  for(let i=0;i<count;i++){
    const angle=a+(i-(count-1)/2)*.115
    const orb=g.orb(g.p,angle,charged?3:1,false,type)
    if(orb)orb.guaranteed=prophecy
    if(type==='echo'||g.fusion?.a==='echo')g.echoes.push({time:.28,x:g.p.x,y:g.p.y,angle,type})
  }
  g.emit('cast',g.p,orbs[type].hz)
}
function venom(e,n){
  e.poison=Math.min(5,(e.poison||0)+1)
  e.toxin=n*.12;e.tick??=.5
}
function area(g,e,r,n){
  g.emit('nova',e,r)
  for(const f of g.foes)if(!f.dead&&distance(f,e)<r)g.damage(f,n)
}
function bloom(g){
  if(++g.petals%5||g.healed>=16||g.p.hp===g.p.max)return
  g.healed+=2;g.p.hp=Math.min(g.p.max,g.p.hp+2);g.emit('heal',g.p)
  if(g.fusion?.a==='thorn')area(g,g.p,180,g.power*2)
}
export function orbImpact(g,s,e,n){
  if(s.shard){
    if(s.thorn&&s.fusion)bloom(g)
    return
  }
  const has=id=>s.type===id||s.fusion?.a===id||s.fusion?.b===id
  if(has('spark')){
    let targets=2+(s.fusion?Math.min(s.walls,3):0)
    for(const f of g.foes)if(f!==e&&!f.dead&&distance(f,e)<150){
      g.damage(f,n*.45);g.emit('arc',e,f)
      if(!--targets)break
    }
  }
  if(has('ember')){
    if(s.fusion&&e.ice>0)area(g,e,90,n)
    e.burn=4;e.heat=n*.2;e.fireTick??=.4
  }
  if(has('frost')){
    if(e.ice>0&&e!==g.boss)e.root=1
    e.ice=2
  }
  if(has('venom')){
    venom(e,n)
    if(s.fusion)for(const f of g.foes)if(f!==e&&distance(e,f)<120)venom(f,n)
  }
  if(has('gravity')){
    g.emit('pull',e)
    for(const f of g.foes)if(f!==e&&f!==g.boss&&distance(e,f)<155){
      f.dragTime=1;f.pullX=e.x;f.pullY=e.y
    }
    if(s.fusion)area(g,e,110,n*.6)
  }
  if(has('void')&&g.rifts.length<18)g.rifts.push({x:e.x,y:e.y,r:s.fusion?94:60,count:3,timer:.28,n:n*.2})
  if(has('bloom'))bloom(g)
  if(has('thorn')&&!s.sprouted){
    s.sprouted=true
    for(let i=0;i<3;i++){
      const thorn=g.orb(s,Math.atan2(s.vy,s.vx)+i*2.094,.36,true,'thorn')
      if(thorn){
        thorn.life=.48;thorn.skip=e;thorn.thorn=true;thorn.fusion=s.fusion
        if(s.fusion){thorn.scale=.6;thorn.returnAt=.34}
      }
    }
  }
}
export function orbit(g,s){
  if(s.returnAt&&s.life<=s.returnAt){
    s.returnAt=0
    const f=g.nearest(s)
    if(f){
      const a=Math.atan2(f.y-s.y,f.x-s.x)
      s.vx=Math.cos(a)*730;s.vy=Math.sin(a)*730;s.skip=null
    }
  }
  if(!s.stars)return
  s.angle+=dt*13;s.starWait-=dt
  if(s.starWait>0)return
  const dx=Math.cos(s.angle)*30,dy=Math.sin(s.angle)*30
  for(const f of g.foes)if(!f.dead){
    const x=s.x-f.x,y=s.y-f.y
    if(Math.min(Math.hypot(x-dx,y-dy),Math.hypot(x+dx,y+dy))<f.r+5){
      g.damage(f,g.power*.35);s.starWait=.12;break
    }
  }
}
export function elements(g){
  for(const o of g.echoes)if((o.time-=dt)<=0)g.orb(o,o.angle,g.fusion?.a==="echo"?.85:.55,false,o.type)
  if(g.echoes.length)g.echoes=g.echoes.filter(o=>o.time>0)
  for(const z of g.rifts)if((z.timer-=dt)<=0){z.timer=.28;z.count--;area(g,z,z.r,z.n)}
  if(g.rifts.length)g.rifts=g.rifts.filter(z=>z.count>0)
  for(const e of g.foes){
    if(e.burn&&(e.fireTick-=dt)<=0){g.damage(e,e.heat);e.fireTick=.4;if(!--e.burn)e.fireTick=null}
    if(e.poison&&(e.tick-=dt)<=0){g.damage(e,e.toxin*e.poison);e.tick=.5}
    if(e.dragTime>0){
      e.dragTime-=dt
      e.x=clamp(e.x+(e.pullX-e.x)*dt*2,e.r,W-e.r)
      e.y=clamp(e.y+(e.pullY-e.y)*dt*2,e.r,H-e.r)
      e.origin=e.x
    }
  }
}
