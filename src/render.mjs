import {W,H,clamp} from './physics.mjs'
const frames={
  hero:[18,48,465,397,62], imp:[565,48,366,405,43],bat:[990,72,530,320,49],
  archer:[43,518,410,460,42],guard:[534,518,426,460,52],warden:[992,451,522,535,126]
}
const atlas=new Image()
atlas.src='assets/cast.webp'
const aqua='#66ffea',gold='#ffd77d',red='#ff5777'
export class Renderer{
  items=[]; shake=0;stop=0
  constructor(canvas,settings){
    this.canvas=canvas;this.c=canvas.getContext('2d');this.settings=settings
    this.resize()
  }
  resize(){
    const ratio=clamp(devicePixelRatio*this.canvas.clientWidth/W,1,2)
    this.canvas.width=W*ratio;this.canvas.height=H*ratio
    this.c.setTransform(ratio,0,0,ratio,0,0)
    this.c.imageSmoothingQuality='high'
  }
  effect(kind,o,data){
    const {x,y}=o,s=this.settings
    const color=kind==='crit'?gold:kind==='hurt'?red:kind==='kill'?'#d296ff':aqua
    if(s.shake){
      if(kind==='hurt')this.shake=6
      if(kind==='pulse'||kind==='boss')this.shake=3
      if(kind==='crit')this.stop=.021
    }
    const add=(mode,life,props={})=>{
      if(this.items.length<270)this.items.push({mode,x,y,color,life,max:life,...props})
    }
    if(kind==='arc')add('arc',.14,{tx:data.x,ty:data.y})
    if(kind==='pulse'||kind==='nova')add('ring',.36,{r:kind==='pulse'?760:105})
    if(s.numbers&&['crit','hit','hurt'].includes(kind))add('number',.49,{y:y-15,x:x+Math.random()*18-9,
      text:(kind==='hurt'?'-':'')+data+(kind==='crit'?'!':''),color:kind==='hit'?'#fdf6ec':color})
    if(!s.fx)return
    let amount=({kill:11,hit:3,wall:3,crit:8,hurt:9,xp:2})[kind]||0
    while(amount--){
      const a=Math.random()*6.28,v=50+Math.random()*130
      add('spark',.15+Math.random()*.32,{vx:Math.cos(a)*v,vy:Math.sin(a)*v})
    }
  }
  dot(x,y,r,color){
    const c=this.c
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  ring(x,y,r,color,line=2){
    const c=this.c
    c.strokeStyle=color;c.lineWidth=line;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
  }
  line(x,y,tx,ty,col,width=1){
    const c=this.c
    c.beginPath();c.strokeStyle=col;c.lineWidth=width;c.moveTo(x,y);c.lineTo(tx,ty);c.stroke()
  }
  sprite(type,x,y,t,hurt){
    const c=this.c,[sx,sy,w,h,size]=frames[type],height=size*h/w
    const bob=Math.sin(t*(type==='bat'?10:4)+sx)*3
    c.fillStyle='#0304159c';c.beginPath();c.ellipse(x,y+height*.44,size*.36,6,0,0,Math.PI*2);c.fill()
    if(hurt&&this.settings.fx)c.filter='brightness(1.75)'
    if(atlas.naturalWidth)c.drawImage(atlas,sx/2,sy/2,w/2,h/2,Math.round(x-size/2),Math.round(y-height/2+bob),size,height)
    c.filter='none'
  }
  draw(g,input,delta){
    const c=this.c,p=g.p,t=g.t
    c.clearRect(0,0,W,H);c.save()
    c.textAlign='center'
    this.shake=Math.max(0,this.shake-delta*28)
    if(this.shake)c.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake)
    if(this.settings.fx)for(const x of [18,W-18])for(const y of [195,484]){
      this.dot(x,y,17+Math.sin(t*7)*4,'#ffb32916')
      for(let j=0;j<4;j++)this.dot(x+Math.sin(t*3+j)*6,y-(t*32+j*12)%48,1.4,gold)
    }
    for(const f of g.fissures){
      c.fillStyle=f.time>0?'#ec21452c':'#ff5169c9'
      c.fillRect(f.x-45,0,90,H)
      for(const sign of [-1,1])this.line(f.x+45*sign,0,f.x+45*sign,H,red,2)
      if(f.time>0)this.line(f.x,0,f.x,H,'#ff8696aa',Math.max(1,90*(1-f.time)))
    }
    if(input.aim){
      c.setLineDash([4,8]);this.line(p.x,p.y,input.aim.x,input.aim.y,aqua,2);c.setLineDash([])
      this.ring(input.aim.x,input.aim.y,11,aqua)
    }
    for(const gem of g.gems){
      c.save();c.translate(gem.x,gem.y);c.rotate(Math.PI/4)
      c.fillStyle='#37b8eb';c.fillRect(-6,-6,12,12);c.fillStyle='#c9ffff';c.fillRect(-4,-4,6,6);c.restore()
    }
    for(const e of g.foes){
      const {x,y,r,type}=e
      if(e.ice>0)this.ring(x,y,r+4,'#65d6ff',2)
      if(type==='warden'||type==='archer'){
        if(e.timer<.65||e.echo>0){
          this.ring(x,y,r+6+24*(e.echo>0?e.echo:e.timer),red,3)
          if(type==='archer'||e.echo>0||e.pattern%2===0)this.line(x,y,p.x,p.y,'#ff745077',2)
        }
        if(e.phase===2)this.ring(x,y,58,'#f169be88',4)
      }
      this.sprite(type,x,y,t,e.hit>0)
      if(e.hp<e.max&&type!=='warden'){
        c.fillStyle='#180b1a';c.fillRect(x-16,y-r-12,32,5)
        c.fillStyle=red;c.fillRect(x-15,y-r-11,30*e.hp/e.max,3)
      }
    }
    if(p.inv>0)this.ring(p.x,p.y,31,'#ffecb3bb')
    c.save();c.translate(p.x,p.y+23);c.scale(1,.32);this.ring(0,0,28,aqua);c.restore()
    this.sprite('hero',p.x-3,p.y,t,false)
    this.dot(p.x,p.y,3,'#ecffff')
    for(const s of g.shots){
      const col=s.scale>1?gold:aqua
      if(this.settings.fx)for(let i=0;i<s.trail.length;i+=4){
        c.globalAlpha=.04+i*.019;this.dot(s.trail[i],s.trail[i+1],s.r*(.28+i/25),col)
      }
      c.globalAlpha=1
      this.dot(s.x,s.y,s.r*2,col+'26');this.dot(s.x,s.y,s.r,col);this.dot(s.x,s.y,s.r*.62,'#fff')
    }
    for(const b of g.bolts){
      this.dot(b.x,b.y,14,'#ff253e52');this.dot(b.x,b.y,9,'#ff404d');this.dot(b.x,b.y,5,'#fff3b7')
    }
    for(const q of this.items){
      const k=q.life/q.max
      c.globalAlpha=Math.min(1,k*2)
      if(q.mode==='spark'){q.x+=q.vx*delta;q.y+=q.vy*delta;this.dot(q.x,q.y,2.7*k,q.color)}
      if(q.mode==='arc')this.line(q.x,q.y,q.tx,q.ty,'#c7a6ff',4*k)
      if(q.mode==='number'){
        c.font='bold 17px sans-serif';c.lineWidth=3;c.strokeStyle='#0a091a';c.fillStyle=q.color
        q.y-=58*delta;c.strokeText(q.text,q.x,q.y);c.fillText(q.text,q.x,q.y)
      }
      if(q.mode==='ring')this.ring(q.x,q.y,q.r*(1-k),q.color,3*k)
      q.life-=delta
    }
    this.items=this.items.filter(q=>q.life>0)
    c.globalAlpha=1
    if(g.boss){
      c.fillStyle='#09091add';c.fillRect(78,6,404,39)
      c.fillStyle='#ffe2c0';c.font='bold 14px Georgia';c.fillText('ABYSS WARDEN   ·   '+(g.boss.phase===2?'II':'I'),280,25)
      c.fillStyle='#492344';c.fillRect(90,31,380,6)
      c.fillStyle='#ff6097';c.fillRect(90,31,380*Math.max(0,g.boss.hp/g.boss.max),6)
    }
    if(g.banner>0){
      c.globalAlpha=Math.min(1,g.banner*3)
      c.fillStyle='#090a1bcb';c.fillRect(120,310,320,53)
      c.fillStyle=gold;c.font='bold 21px Georgia';c.fillText(g.boss?(g.boss.phase===2?'CROWN UNBOUND':'ABYSS WARDEN'):'WAVE  '+g.wave,280,344)
    }
    c.restore()
  }
}
