// Solo modifica la salida que va a firmarse.
const fs=require('node:fs')
const path=require('node:path')
const base='http://'+require('./server.cjs').address()+':8791'
const out=path.join(__dirname,'../app/.buildResult')
function patch(file,from,to){
  const dest=path.join(out,file)
  const text=fs.readFileSync(dest,'utf8')
  if(!text.includes(from)||text.includes(base))throw Error('ejecutá primero tizen build-web')
  fs.writeFileSync(dest,text.replace(from,to))
}
patch('index.html',"connect-src 'self'", "connect-src 'self' "+base)
patch('config.xml','</widget>','  <access origin="'+base+'"/>\n</widget>')
patch('link.js',"const salaHost=''","const salaHost='"+base+"'")
console.log('puente de sala',base)
