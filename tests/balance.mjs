import {Game} from '../src/game.mjs'
for(const style of ['stationary','strafe','pulse']){
  const rows=[]
  for(let seed=1;seed<=40;seed++){
    const g=new Game(seed)
    let bossAt=0
    for(let tick=0;tick<120*240;tick++){
      while(g.mode==='upgrade')g.choose(0)
      if(g.mode!=='play')break
      if(!bossAt&&g.boss)bossAt=g.t
      if(style==='pulse'&&g.cool===0&&g.waveTime>.95)g.pulse()
      g.step({x:style==='stationary'?0:Math.sign(Math.cos(g.t*1.6))})
    }
    rows.push({won:+(g.mode==='won'),dead:+(g.mode==='dead'),boss:+!!bossAt,level:g.level,seconds:g.t,score:g.score,hp:g.p.hp})
  }
  console.log(style,Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.reduce((s,r)=>s+r[k],0)/40])))
}
