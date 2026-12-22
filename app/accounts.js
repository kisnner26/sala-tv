function localAccount(storage){
  const key='sala.profiles'
  let snapshot=storage.getItem(key)??null
  let people=JSON.parse(snapshot??'[]')
  const ids=new Set()
  if(!Array.isArray(people) || people.some(p=>{
    if(!p || typeof p.id!=='string' || !p.id || ids.has(p.id) ||
       typeof p.name!=='string' || !p.name.trim())return true
    ids.add(p.id)
    return ('hash' in p || 'salt' in p) &&
      !(typeof p.hash==='string' && p.hash && typeof p.salt==='string' && p.salt)
  }))throw Error('perfiles ilegibles')
  const historySnapshots=new Map()
  let epoch=0
  function checkProfiles(){
    if((storage.getItem(key)??null)!==snapshot)throw Error('los perfiles cambiaron · volvé a abrir sala')
  }
  const unlocked=new Set()
  async function digest(pin,salt){
    if(!/^\d{4}$/.test(pin))throw Error('usá cuatro números')
    if(!globalThis.crypto?.subtle)throw Error('este navegador no admite pin')
    const bytes=s=>new TextEncoder().encode(s)
    const material=await crypto.subtle.importKey('raw',bytes(pin),'PBKDF2',false,['deriveBits'])
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:210000},material,256)
    return Array.from(new Uint8Array(bits)).join('.')
  }
  function save(next){
    checkProfiles()
    const encoded=JSON.stringify(next)
    storage.setItem(key,encoded)
    snapshot=encoded
    people=next
  }
  function historyKey(id){return id==='first'?'sala':'sala.history.'+id}
  function requireAccess(id){
    if(!unlocked.has(id))throw Error('desbloqueá el perfil')
    return historyKey(id)
  }
  return {
    list:()=>people.map(({id,name,avatar,hash})=>({id,name,avatar,locked:!!hash})),
    lock(){epoch++;unlocked.clear()},
    async unlock(id,pin){
      const attempt=epoch
      const p=people.find(p=>p.id===id)
      if(!p || (p.hash && await digest(pin,p.salt)!==p.hash))return false
      if(attempt!==epoch || !people.includes(p))return false
      checkProfiles()
      unlocked.add(id)
      return true
    },
    async put({id,name,avatar,pin}){
      name=name.trim()
      if(!name || name.length>18)throw Error('escribí un nombre de hasta 18 caracteres')
      if(people.some(p=>p.id!==id && p.name.toLowerCase()===name.toLowerCase()))throw Error('ese nombre ya existe')
      if(id)requireAccess(id)
      else if(people.length>=6)throw Error('máximo de seis perfiles')
      const entry={...people.find(p=>p.id===id),name,avatar}
      if(!id)entry.id=people.length?crypto.getRandomValues(new Uint32Array(4)).join('-'):'first'
      if(pin!==undefined){
        delete entry.salt
        delete entry.hash
        if(pin!==''){
          entry.salt=crypto.getRandomValues(new Uint32Array(4)).join('-')
          entry.hash=await digest(pin,entry.salt)
        }
      }
      save(id?people.map(p=>p.id===id?entry:p):people.concat(entry))
      unlocked.add(entry.id)
      return entry.id
    },
    appearance(id,values){
      requireAccess(id)
      if(values)save(people.map(p=>p.id===id?{...p,appearance:{...values}}:p))
      return {...people.find(p=>p.id===id).appearance}
    },
    remove(id){
      const history=requireAccess(id)
      if(people.length<2)throw Error('conservá al menos un perfil')
      save(people.filter(p=>p.id!==id))
      unlocked.delete(id)
      historySnapshots.delete(id)
      storage.removeItem(history)
      storage.removeItem('sala.pair.'+id)
    },
    read(id){
      const history=requireAccess(id)
      historySnapshots.set(id,undefined)
      const raw=storage.getItem(history)??null
      const data=JSON.parse(raw??'{}')
      if(!data || typeof data!=='object' || Array.isArray(data))throw Error('historial ilegible')
      historySnapshots.set(id,raw)
      return data
    },
    write(id,data){
      const history=requireAccess(id)
      checkProfiles()
      const current=storage.getItem(history)??null
      if(current!==(historySnapshots.has(id)?historySnapshots.get(id):null))
        throw Error('el historial cambió')
      const next=JSON.stringify(data)
      storage.setItem(history,next)
      historySnapshots.set(id,next)
    }
  }
}
if(typeof module!=='undefined')module.exports=localAccount
