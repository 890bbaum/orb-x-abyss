import {offerRelic,specialize} from './legacy.mjs'
import {launch,orbChoices,orbImpact,elements,orbit} from './orbs.mjs'
import {W,H,dt,clamp,distance,random,Grid,advance} from './physics.mjs'
import {deal} from './content.mjs'
import {formation,stepEnemies} from './encounter.mjs'

export class Game{
  relics=[];charge=0;shield=0;treasure=false
  move=265;grace=.8;boost=1.5
  p={x:280,y:612,hp:100,max:100,inv:0,r:13}
  mode='play';t=0;wave=1;kills=0;score=0;level=1;xp=0;need=12
  power=18;rate=.34;multi=1;size=1;bounce=5;pierce=0;chain=0;bank=0
  crit=10;pull=120;bonus=0;period=7;cool=0;extra=0;cast=0;hits=0
  build={};foes=[];shots=[];pool=[];bolts=[];fissures=[];gems=[];grid=new Grid()
  loadout=['aether'];volley=0;rifts=[];echoes=[];healed=0;petals=0
  constructor(seed,emit=()=>{},starter='aether',hero='warden'){
    specialize(this,hero)
    this.loadout=[starter]
    this.seed=seed;this.rand=random(seed);this.emit=emit
    formation(this)
  }
  nearest(s){
    let target=null,best=Infinity
    for(const e of this.foes)if(!e.dead){
      const d=distance(s,e)
      if(d<best){best=d;target=e}
    }
    return target
  }
  orb(o,a,scale=1,shard=false,type=this.loadout[0]){
    if(this.shots.length>=144)return
    const s=this.pool.pop()||{trail:[]},r=7*this.size*(shard?.65:1)
    s.trail.length=0
    const fusion=shard?null:this.fusion
    Object.assign(s,{type,fusion,guaranteed:false,returnAt:0,sprouted:false,thorn:false,angle:0,starWait:0,
      stars:!shard&&(type==='star'||fusion?.a==='star')})
    Object.assign(s,{x:clamp(o.x,r,W-r),y:clamp(o.y,r,H-r),r,vx:650*Math.cos(a),vy:650*Math.sin(a),
      life:shard?1.25:3.6,scale,shard,left:shard?2:this.bounce,pierce:this.pierce+(!shard&&(type==="blade"||fusion?.b==="blade")?2:0),skip:null,walls:0})
    this.shots.push(s)
    return s
  }
  pulse(){
    if(this.mode!=='play'||this.cool>0)return
    this.cool=this.period
    if(this.hero.id==='warden')this.shield=Math.max(this.shield,1.2)
    this.bolts.length=0
    for(const s of this.shots){
      const e=this.nearest(s)
      if(!e)break
      const a=Math.atan2(e.y-s.y,e.x-s.x)
      s.vx=710*Math.cos(a);s.vy=710*Math.sin(a)
      s.skip=null;s.scale=Math.max(s.scale,this.boost);s.left+=2
    }
    const e=this.nearest(this.p)||{x:280,y:0}
    const a=Math.atan2(e.y-this.p.y,e.x-this.p.x)
    for(let i=-2-this.extra;i<=2;i++)this.orb(this.p,a+(i+this.extra/2)*.23,this.boost,false,this.loadout[Math.abs(i)%this.loadout.length])
    this.emit('pulse',this.p)
  }
  hurt(n){
    if(this.p.inv>0)return
    if(this.shield>0){this.shield=0;this.p.inv=.6;this.emit('heal',this.p);return}
    this.p.hp=Math.max(0,this.p.hp-n)
    this.p.inv=this.grace
    this.emit('hurt',this.p,n)
    if(this.p.hp===0)this.mode='dead'
  }
  damage(e,n,crit=false){
    if(e.dead)return
    n=Math.max(1,Math.round(n))
    e.hp-=n;e.hit=.11
    this.emit(crit?'crit':'hit',e,n)
    if(e.hp>0)return
    e.dead=true
    this.kills++;this.score+=e===this.boss?150:10
    if(e.elite)this.treasure=true
    if(this.relics.includes('chalice')){
      const heal=e===this.boss?15:(this.kills%8===0?5:0)
      if(heal){this.p.hp=Math.min(this.p.max,this.p.hp+heal);this.emit('heal',this.p)}
    }
    this.gems.push({x:e.x,y:e.y,age:0,value:e===this.boss?30:3+this.bonus})
    this.emit('kill',e)
  }
  impact=(s,e)=>{
    if(!e){
      if(s.walls===1&&this.relics.includes('compass')){
        const f=this.nearest(s)
        if(f){
          const a=Math.atan2(f.y-s.y,f.x-s.x)
          s.vx=650*Math.cos(a);s.vy=650*Math.sin(a)
        }
      }
      this.emit('wall',s);return
    }
    const crit=s.guaranteed||this.rand()*100<this.crit
    const bank=this.bank+(!s.shard&&(s.type==='aether'||s.fusion?.a==='aether')?.28:0)
    const blade=!s.shard&&(s.type==='blade'||s.fusion?.b==='blade')&&['guard','warden'].includes(e.type)
    const crown=(e.elite||e===this.boss)&&this.relics.includes('crown')
    const n=this.power*s.scale*(crown?1.6:1)*(blade?1.4:1)*(1+s.walls*bank)*(crit?2:1)*(e.ice>0?1.25:1)
    this.damage(e,n,crit)
    if(crit&&this.relics.includes('coil')){
      const f=this.foes.find(f=>f!==e&&!f.dead&&distance(f,e)<190)
      if(f){this.damage(f,n*.65);this.emit('arc',e,f)}
    }
    orbImpact(this,s,e,n)
    if(this.frost)e.ice=2
    if(e!==this.boss)e.y=Math.max(e.r,e.y-3)
    if(crit&&this.split&&!s.shard)for(const angle of [-.8,.8]){
      const child=this.orb(s,Math.atan2(s.vy,s.vx)+angle,.6,true)
      if(child)child.skip=e
    }
    if(this.chain){
      let count=this.chain
      for(const f of this.foes)if(f!==e&&!f.dead&&distance(f,e)<145){
        this.damage(f,n*.5);this.emit('arc',e,f)
        if(!--count)break
      }
    }
    if(this.hero.id==='weaver'&&(this.hits+1)%10===0)this.cool=Math.max(0,this.cool-1)
    if(++this.hits%6===0&&this.nova){
      this.emit('nova',e)
      for(const f of this.foes)if(!f.dead&&distance(f,e)<105)this.damage(f,n*.8)
    }
  }
  levelCheck(){
    if(this.treasure){
      if(offerRelic(this))return
      this.treasure=false
    }
    if(this.xp<this.need)return
    this.xp-=this.need;this.need+=7;this.level++
    this.choices=orbChoices(this,deal(this))
    if(this.choices.length){this.mode='upgrade';this.emit('level',this.p)}
    else this.p.hp=Math.min(this.p.max,this.p.hp+10)
  }
  choose(i){
    if(this.mode!=='upgrade'||!this.choices[i])return
    const u=this.choices[i]
    u.apply(this)
    if(!u.label)this.build[u.id]=(this.build[u.id]||0)+1
    this.mode='play';this.levelCheck()
  }
  nextWave(){
    this.shield=this.relics.includes('locket')?Infinity:0
    this.rifts.length=0;this.echoes.length=0;this.healed=0;this.wave++;this.mode='play';this.boss=null
    this.p.hp=Math.min(this.p.max,this.p.hp+8)
    this.p.inv=1;this.cast=0;this.cool=0
    this.pool.push(...this.shots);this.shots.length=0
    this.foes.length=0;this.bolts.length=0;this.fissures.length=0
    formation(this);this.levelCheck()
  }
  step(input={}){
    if(this.mode!=='play')return
    this.t+=dt;this.waveTime+=dt;this.banner-=dt;this.cool=Math.max(0,this.cool-dt)
    const p=this.p
    p.inv-=dt;this.shield=Math.max(0,this.shield-dt)
    const px=p.x,py=p.y
    let x=input.x||0,y=input.y||0
    if(input.drag){x=clamp(input.drag.x,22,W-22)-p.x;y=clamp(input.drag.y,355,H-26)-p.y}
    const speed=Math.min(input.drag?1:Infinity,this.move*dt/(Math.hypot(x,y)||1))
    p.x=clamp(p.x+x*speed,22,W-22);p.y=clamp(p.y+y*speed,355,H-26)
    if(this.hero.id==='duelist')this.charge=Math.min(320,this.charge+Math.hypot(p.x-px,p.y-py))
    elements(this)
    stepEnemies(this)
    if(this.mode==='dead')return
    const target=input.aim||this.nearest(p)
    this.cast-=dt
    if(this.cast<=0&&target&&this.foes.length){
      this.cast=this.rate
      const a=Math.atan2(target.y-p.y,target.x-p.x)
      launch(this,a)
    }
    this.grid.rebuild(this.foes)
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i]
      s.trail.push(s.x,s.y)
      if(s.trail.length>20)s.trail.splice(0,2)
      advance(s,this.grid,dt,this.impact)
      orbit(this,s)
      s.life-=dt
      if(s.life<=0||s.left<0){this.pool.push(s);this.shots.splice(i,1)}
    }
    this.foes=this.foes.filter(e=>!e.dead)
    const won=this.boss?.dead
    for(const gem of this.gems){
      gem.age+=dt
      const m=distance(gem,p)
      if(won||m<22){this.xp+=gem.value;gem.got=true;this.emit('xp',gem)}
      else if(m<this.pull||gem.age>.76||!this.foes.length){
        const f=Math.min(1,dt*820/m)
        gem.x+=(p.x-gem.x)*f;gem.y+=(p.y-gem.y)*f
      }
    }
    this.gems=this.gems.filter(gem=>!gem.got)
    if(won){this.mode='won';this.emit('win',p);return}
    this.levelCheck()
    if(!this.reinforce&&this.mode==='play'&&!this.foes.length&&!this.gems.length)this.nextWave()
  }
}
