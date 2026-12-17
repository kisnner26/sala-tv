const $ = s => document.querySelector(s)
const tabs = Array.from(document.querySelectorAll('nav button'))
const video = $('video'), player = $('aside'), rail = $('#rail')
let saved = {}, section = 0, index = 0, list = films, timer, previous
try { saved = JSON.parse(localStorage.sala || '{}') } catch {}
function update(data,id=list[index].id) {
  saved[id] = Object.assign({}, saved[id], data)
  try { localStorage.sala = JSON.stringify(saved) } catch {}
}
function details() {
  const film = list[index]
  playback.prepare(film)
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
const playback=createPlayer((id,data)=>update(data,id),()=>render(previous))
function play() {
  previous=document.activeElement.className==='card'?'rail':$('#play')
  playback.open(list[index],saved[list[index].id]?.time)
}
$('#play').onclick=play
document.onkeydown=e=>{
  const k=e.keyCode, back=[8,27,10009].includes(k)
  if(!player.hidden){
    e.preventDefault()
    if(!e.repeat || k===37 || k===39) playback.key(k)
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
