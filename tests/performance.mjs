import {Game} from '../src/game.mjs'
for(const count of [12,144]){
  const g=new Game(121)
  g.wave=3;g.nextWave()
  g.foes.forEach(e=>{e.hp=e.max=1e10;e.speed=0})
  g.reinforce=0;g.cast=1e6;g.p.inv=1e6
  const samples=[]
  for(let i=0;i<12000;i++){
    while(g.shots.length<count)g.orb(g.p,i+g.shots.length)
    const start=performance.now()
    g.step()
    samples.push(performance.now()-start)
    if(g.mode!=='play'||g.shots.some(s=>!Number.isFinite(s.x+s.y)))throw Error('invalid simulation')
  }
  samples.sort((a,b)=>a-b)
  console.log(count+' orbs, 24 enemies, milliseconds/tick, median and p95:',samples[6000],samples[11400])
}
