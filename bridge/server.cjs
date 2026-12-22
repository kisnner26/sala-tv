const http=require('node:http')
const os=require('node:os')
const fs=require('node:fs')
const path=require('node:path')
const {randomInt,randomBytes}=require('node:crypto')
const qr=require('qrcode')
const token=()=>randomBytes(24).toString('hex')
const keys=[13,27,37,38,39,40,10252,412,417,77,187,189]
function address(){
  const host=process.env.SALA_IP || Object.values(os.networkInterfaces()).flat()
    .find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
  if(!host || !require('node:net').isIPv4(host) || !/^(127\.0\.0\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))throw Error('indicá SALA_IP con la ip privada de la mac')
  return host
}
function create(host,port=8791){
  const base='http://'+host+':'+port
  const code=String(randomInt(10000000,100000000))
  const rooms=new Map()
  let failures=0,reset=0
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-store')
    const send=(data,status=200)=>{
      if(res.destroyed||res.writableEnded)return
      res.writeHead(status,{'Content-Type':'application/json'})
      res.end(JSON.stringify(data))
    }
    const deny=()=>send({},403)
    if(req.headers.host!==host+':'+port)return deny()
    const url=req.url
    if(req.method==='GET'){
      const remote=['/remote','/remote.js','/remote.css'].includes(url)
      if(!remote && !/^\/(?:|[\w-]+\.(?:css|js|jpg|png)|(?:stills|art)\/[\w-]+\.jpg)$/.test(url))return deny()
      const name=url==='/'?'index.html':url==='/remote'?'remote.html':url.slice(1)
      const file=path.join(__dirname,remote?'.':'../app',name)
      if(!fs.existsSync(file))return send({},404)
      res.setHeader('X-Frame-Options','DENY')
      if(remote)res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'")
      res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png'})[name.split('.').pop()])
      if(/\.(jpg|png)$/.test(name))res.setHeader('Cache-Control','private,max-age=86400')
      return fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
    }
    if(url!=='/sala'||![base,'null',undefined].includes(req.headers.origin))return deny()
    if(req.headers.origin==='null'){
      res.setHeader('Access-Control-Allow-Origin','null')
      res.setHeader('Access-Control-Allow-Headers','content-type')
      res.setHeader('Access-Control-Allow-Methods','POST')
    }
    if(req.method==='OPTIONS')return send({})
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')return deny()
    try{
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>400000)return deny()}
      const {op,auth,key,progress,revision}=JSON.parse(raw)
      const now=Date.now()
      for(const [id,r] of rooms)if(now-r.last>86400000)rooms.delete(id)
      if(op==='create'){
        if(now>reset){reset=now+60000;failures=0}
        if(failures>=6||rooms.size>=32)return deny()
        if(auth!==code){failures++;return deny()}
        const id=token()
        rooms.set(id,{last:now,queue:[],data:new Map(),revision:0})
        return send({auth:id})
      }
      if(typeof auth!=='string'||auth.length!==48)return deny()
      const room=rooms.get(auth)||[...rooms.values()].find(r=>r.client===auth||r.invite===auth)
      if(!room)return deny()
      if(room.invite===auth){
        if(op!=='join'||now>room.until)return deny()
        room.invite=null
        room.client=token()
        room.wake?.()
        return send({auth:room.client})
      }
      room.last=now
      const tv=rooms.has(auth)
      if(tv && op==='invite'){
        room.invite=token()
        room.until=now+120000
        return send({image:await qr.toDataURL(base+'/remote#'+room.invite,{width:420,margin:3})})
      }
      if(tv && op==='close'){rooms.delete(auth);room.wake?.();return send({})}
      if(tv && op==='cancel'){room.invite=null;return send({})}
      if(!tv && op==='key' && keys.includes(key)){
        if(room.queue.length>=12 || now-(room.poll||0)>20000)return send({},409)
        room.queue.push({key,now})
        room.wake?.()
        return send({})
      }
      if(op!=='sync'||!Array.isArray(progress)||progress.length>1000)return deny()
      for(const item of progress){
        if(!Array.isArray(item))continue
        const [id,time,date]=item
        if(typeof id!=='string'||id.length>160||!Number.isFinite(time)||time<0||time>86400||
          !Number.isSafeInteger(date)||date>now+300000||date<1||date<=(room.data.get(id)?.date||0))continue
        if(room.data.size<2000||room.data.has(id))room.data.set(id,{time,date,rev:++room.revision})
      }
      if(!tv && progress.length)room.wake?.()
      const reply=()=>{
        const updates=[]
        for(const [id,v] of room.data)if(v.rev>revision)updates.push([id,v.time,v.date])
        const commands=tv?room.queue.splice(0).filter(c=>Date.now()-c.now<2500).map(c=>c.key):[]
        send({commands,updates,revision:room.revision,paired:!!room.client && !room.invite})
      }
      if(tv){
        room.poll=now
        room.wake?.()
        if(revision===room.revision&&!room.queue.length&&!progress.length){
          const timer=setTimeout(finish,12000)
          function finish(){
            if(room.wake!==finish)return
            clearTimeout(timer)
            room.wake=null
            if(!res.destroyed)reply()
          }
          room.wake=finish
          res.once('close',finish)
          return
        }
      }
      reply()
    }catch{send({},400)}
  })
  return {server,base,code}
}
module.exports={create,address}
if(require.main===module){
  const host=address()
  const {server,base,code}=create(host)
  server.listen(8791,host,()=>console.log('sala local',base,'· código de la mac',code))
}
