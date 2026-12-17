const $ = s => document.querySelector(s)
const tabs = Array.from(document.querySelectorAll('nav button'))
const video = $('video'), player = $('aside'), rail = $('#rail')
let saved = {}, section = 0, index = 0, list = films, timer, previous
try { saved = JSON.parse(localStorage.sala || '{}') } catch {}
function update(data) {
  const id = list[index].id
  saved[id] = Object.assign({}, saved[id], data)
  try { localStorage.sala = JSON.stringify(saved) } catch {}
}
function details() {
  const film = list[index]
  document.body.classList.toggle("alternate", !!film && film.id!==34)
  if(film) document.body.style.setProperty("--art","url(art/"+film.id+".jpg)")
  $('article div').style.display = film ? 'flex' : 'none'
  $('small').textContent = film ? [film.year, film.minutes+' min','internet archive'].filter(Boolean).join('   ·   ') : ''
  $('h1').textContent = film ? film.title : tabs[section].textContent
  $('h1').style.fontSize = film && film.title.length > 17 ? '4.2vw' : ''
  $('p').textContent = !film ? (section===1 ? 'aquí aparecerán las películas que dejés a medias.' : 'guardá una película desde inicio.') :
    film.id===34 ? 'en la sierra de oaxaca, tizoc conoce a maría. entre los dos nace un amor que desafía a sus familias.' : ''
  if (!film) return
  const state = saved[film.id] || {}
  $('#play span').textContent = state.time ? 'continuar desde '+clock(state.time) : 'reproducir'
  $('#save').textContent = state.favorite ? 'quitar de favoritas' : '+ favoritas'
  $('h2').textContent = (section ? tabs[section].textContent : 'cine en español')+'  ·  '+(index+1)+' / '+list.length
}
function render(target) {
  list = selectFilms(films,saved,section)
  index = Math.max(0,Math.min(index,list.length-1))
  tabs.forEach((tab,i)=>tab.setAttribute('aria-current',i===section))
  rail.textContent = $('h2').textContent = ''
  const start = Math.max(0,Math.min(index-2,list.length-5))
  list.slice(start,start+5).forEach((f,i)=>{
    const card = document.createElement('button')
    card.className = 'card'
    card.innerHTML = '<img alt=""><span></span>'
    card.firstChild.src = 'art/'+f.id+'.jpg'
    card.lastChild.textContent = f.title
    card.onfocus = () => { index=start+i; details() }
    card.onclick = () => { index=start+i; details(); play() }
    rail.appendChild(card)
  })
  details()
  if (!list.length) tabs[section].focus()
  else (target==='rail' ? rail.children[index-start] : target).focus()
}
tabs.forEach((tab,i)=>tab.onclick=()=>{ section=i; index=0; render($('#play')) })
$('#save').onclick=()=>{
  update({favorite:!saved[list[index].id]?.favorite})
  render($('#save'))
}
function clock(s) {
  return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
}
function message(text) {
  clearTimeout(timer)
  $('output').hidden = false
  $('output').textContent = text || clock(video.currentTime)+' / '+clock(video.duration||0)+'   ·   ok para '+(video.paused?'continuar':'pausar')+'   ·   izquierda y derecha para saltar 15 s'
  if (!text && !video.paused) timer=setTimeout(()=>$('output').hidden=true,3000)
}
function persist() {
  if (!player.hidden && video.readyState>=1 && video.currentTime>0)
    update({time:resume(video.currentTime,video.duration),date:Date.now()})
}
function closePlayer() {
  persist()
  player.hidden=true
  video.pause()
  video.removeAttribute('src')
  video.load()
  render(previous)
}
function failed() {
  if (!player.hidden) message('no se pudo reproducir. pulsá atrás para elegir otra película.')
}
function play() {
  previous=document.activeElement.className==='card'?'rail':$('#play')
  player.hidden=false
  message('cargando película…')
  video.src=list[index].url
  video.play().catch(failed)
}
$('#play').onclick=play
video.onloadedmetadata=()=>{
  const time=saved[list[index].id]?.time
  if(time && time<video.duration) video.currentTime=time
}
video.onplaying=()=>message()
video.onwaiting=()=>message('cargando película…')
video.onerror=failed
video.onended=closePlayer
video.onpause=()=>{persist();message()}
setInterval(persist,5000)
document.onvisibilitychange=()=>{if(document.hidden) video.pause()}
document.onkeydown=e=>{
  const k=e.keyCode, back=[8,27,10009].includes(k)
  if(!player.hidden){
    e.preventDefault()
    if(back || k===413) return closePlayer()
    if([13,32,10252,415,19].includes(k)){
      if(k===19 || (!video.paused && k!==415)) video.pause()
      else video.play().catch(failed)
    }
    if((k===37 || k===39) && video.duration)
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(k===37?-15:15)))
    if(!video.error && video.readyState) message()
    return
  }
  const el=document.activeElement, tab=tabs.indexOf(el), card=el.className==='card'
  if(back){
    e.preventDefault()
    if(card) $('#play').focus()
    else if(section) tabs[0].click()
    else if(window.tizen) tizen.application.getCurrentApplication().exit()
    return
  }
  if(k<37 || k>40) return
  e.preventDefault()
  if(k===38) return (card?$('#play'):tabs[section]).focus()
  if(k===40) return tab>=0 ? el.click() : render('rail')
  const delta=k-38
  if(tab>=0) (tabs[tab+delta]||el).focus()
  else if(card){index+=delta;render('rail')}
  else $(delta>0?'#save':'#play').focus()
}
if(window.tizen) for(const key of ['MediaPlayPause','MediaPlay','MediaPause','MediaStop']){
  try{tizen.tvinputdevice.registerKey(key)}catch{}
}
function tick(){ $('time').textContent=new Date().toTimeString().slice(0,5) }
tick()
setInterval(tick,10000)
render($('#play'))
