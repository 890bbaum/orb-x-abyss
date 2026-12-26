import {heroes,relics} from './legacy.mjs'
import {recipes} from './orbs.mjs'
const key='orbabyss-v2'
function validInt(x){return Number.isSafeInteger(x)&&x>=0}
export function normalize(data,reduce=false){
  if(![1,2].includes(data?.version)||!validInt(data.best))throw Error('Invalid save')
  const base={version:2,best:data.best,wins:0,sfx:50,ui:50,shake:!reduce,fx:!reduce,numbers:true,
    runs:0,kills:0,depth:0,hero:'warden',relics:[],fusions:[],mastery:{}}
  for(const k of ['sfx','ui'])if(Number.isFinite(data[k]))base[k]=Math.max(0,Math.min(100,data[k]))
  for(const k of ['shake','fx','numbers'])if(typeof data[k]==='boolean')base[k]=data[k]
  for(const k of ['wins','runs','kills','depth'])if(validInt(data[k]))base[k]=data[k]
  if(heroes.some(h=>h.id===data.hero))base.hero=data.hero
  for(const h of heroes)if(validInt(data.mastery?.[h.id]))base.mastery[h.id]=data.mastery[h.id]
  if(Array.isArray(data.relics))base.relics=relics.map(r=>r.id).filter(k=>data.relics.includes(k))
  if(Array.isArray(data.fusions))base.fusions=recipes.map(r=>r.name).filter(k=>data.fusions.includes(k))
  return base
}
export function readSave(storage,reduce=false){
  let best=0
  try{
    const old=Number(storage.getItem('orbabyss-best'))
    if(validInt(old))best=old
    for(const slot of [key,key+'-backup','orbabyss-v1','orbabyss-v1-backup']){
      try{
        const data=normalize(JSON.parse(storage.getItem(slot)),reduce)
        data.best=Math.max(best,data.best);return data
      }catch{}
    }
  }catch{}
  return normalize({version:2,best},reduce)
}
export function saveProfile(storage,data){
  try{
    const json=JSON.stringify(normalize(data))
    storage.setItem(key,json);storage.setItem(key+'-backup',json)
    return true
  }catch{return false}
}
export function checkpoint(data,g){
  data.best=Math.max(data.best,g.score);data.depth=Math.max(data.depth,g.wave)
  const kills=g.kills-(g.recorded||0)
  data.kills+=kills;g.recorded=g.kills
  data.mastery[g.hero.id]=(data.mastery[g.hero.id]||0)+kills
  for(const id of g.relics)if(!data.relics.includes(id))data.relics.push(id)
  if(g.fusion&&!data.fusions.includes(g.fusion.name))data.fusions.push(g.fusion.name)
}
