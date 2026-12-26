export const heroes=[
  {id:'warden',name:'Vanguard',icon:'blade',color:'#f38b74',unlock:0,
    desc:'100 HP. Rift Pulse blocks the next hit within 1.2 seconds.'},
  {id:'duelist',name:'Duelist',icon:'arrow',color:'#a7c7ff',unlock:0,
    desc:'80 HP. Moving 320 units charges a triple-damage volley. Move 15% faster.'},
  {id:'weaver',name:'Riftweaver',icon:'wave',color:'#d9a2ff',unlock:250,
    desc:'90 HP. Every 10 direct hits recharge Pulse by 1 second. Pulse launches two more orbs.'},
  {id:'oracle',name:'Oracle',icon:'eye',color:'#a9ffd0',unlock:0,win:true,
    desc:'75 HP. Every fourth volley predicts a critical strike and fires an extra orb.'}
]
export function available(hero,profile){
  return profile.best>=hero.unlock&&(!hero.win||profile.wins>0)
}
export function specialize(g,id){
  g.hero=heroes.find(h=>h.id===id)||heroes[0]
  if(id==='duelist'){g.p.hp=g.p.max=80;g.move*=1.15}
  if(id==='weaver'){g.p.hp=g.p.max=90;g.extra+=2}
  if(id==='oracle')g.p.hp=g.p.max=75
}
export const relics=[
  {id:'compass',name:'Broken Compass',icon:'bank',desc:'After the first wall bounce each orb turns toward the nearest foe.'},
  {id:'chalice',name:'Blood Chalice',icon:'heart',desc:'Every eighth kill restores 5 HP. Defeating a Warden restores 15 HP.'},
  {id:'prism',name:'Cut Prism',icon:'star',desc:'Every third volley launches two more orbs.'},
  {id:'crown',name:'Fallen Crown',icon:'sun',desc:'Direct hits deal 60% more damage to elite enemies and the Warden.'},
  {id:'locket',name:'Moon Locket',icon:'orb',desc:'Gain a shield against the first hit of every new wave.'},
  {id:'coil',name:'Storm Coil',icon:'bolt',desc:'A critical hit arcs 65% of its damage to a second enemy within 190 units.'}
]
export function offerRelic(g){
  const pool=relics.filter(r=>!g.relics.includes(r.id))
  if(!pool.length)return false
  g.choices=[]
  while(g.choices.length<3&&pool.length){
    const [r]=pool.splice(Math.floor(g.rand()*pool.length),1)
    g.choices.push({...r,label:'Relic',color:'#ffd886',describe:()=>r.desc,apply:()=>{
      g.relics.push(r.id);g.treasure=false;g.emit('fusion',g.p)
    }})
  }
  g.mode='upgrade'
  return true
}
export function empowerElite(g){
  if(g.stage!==2&&g.stage!==4)return
  const e=g.foes.find(f=>f.type==='guard')
  if(!e)return
  e.elite=true;e.hp=e.max*=2.6;e.volleyTime=2.3
}
