const key='orbabyss-v1'
export function readSave(storage,reduce=false){
  const base={version:1,best:0,wins:0,sfx:50,ui:50,shake:!reduce,fx:!reduce,numbers:true}
  try{
    base.best=Math.max(0,Number(storage.getItem('orbabyss-best'))||0)
    for(const slot of [key,key+'-backup']){
      try{
        const data=JSON.parse(storage.getItem(slot))
        if(data?.version!==1||!Number.isSafeInteger(data.best)||data.best<0)continue
        for(const k of ['sfx','ui'])if(Number.isFinite(data[k]))base[k]=Math.max(0,Math.min(100,data[k]))
        for(const k of ['shake','fx','numbers'])if(typeof data[k]==='boolean')base[k]=data[k]
        if(Number.isSafeInteger(data.wins)&&data.wins>=0)base.wins=data.wins
        base.best=Math.max(base.best,data.best)
        break
      }catch{}
    }
  }catch{}
  return base
}
export function saveProfile(storage,data){
  try{
    const json=JSON.stringify(data)
    storage.setItem(key,json)
    storage.setItem(key+'-backup',json)
    return true
  }catch{return false}
}
