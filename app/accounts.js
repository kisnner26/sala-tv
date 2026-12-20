function localAccount(storage){
  const key='sala.profiles'
  let people=JSON.parse(storage.getItem(key)||'[]')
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
    storage.setItem(key,JSON.stringify(next))
    people=next
  }
  function historyKey(id){return id==='first'?'sala':'sala.history.'+id}
  function requireAccess(id){
    if(!unlocked.has(id))throw Error('desbloqueá el perfil')
    return historyKey(id)
  }
  return {
    list:()=>people.map(({id,name,avatar,hash})=>({id,name,avatar,locked:!!hash})),
    lock:()=>unlocked.clear(),
    async unlock(id,pin){
      const p=people.find(p=>p.id===id)
      if(!p || (p.hash && await digest(pin,p.salt)!==p.hash))return false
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
    remove(id){
      const history=requireAccess(id)
      if(people.length<2)throw Error('conservá al menos un perfil')
      save(people.filter(p=>p.id!==id))
      unlocked.delete(id)
      storage.removeItem(history)
    },
    read(id){return JSON.parse(storage.getItem(requireAccess(id))||'{}')||{}},
    write(id,data){storage.setItem(requireAccess(id),JSON.stringify(data))}
  }
}
if(typeof module!=='undefined')module.exports=localAccount
