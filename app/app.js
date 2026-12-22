const $ = s => document.querySelector(s)
const tvMode=!!window.tizen || /Tizen|SMART-TV/i.test(navigator.userAgent)
const backdrop=$('#backdrop')
document.body.classList.toggle('tv',tvMode)
const device=$('#device')
if(window.tizen){
  const api=document.createElement('script')
  api.src='$WEBAPIS/webapis/webapis.js'
  document.head.appendChild(api)
}
function readDevice(getter){
  try{return getter() || 'sin datos'}catch{return 'sin datos'}
}
device.onclick=()=>{
  opener=device
  menu.textContent=''
  menu.hidden=false
  const panel=document.createElement('div')
  panel.className='info'
  const lines=window.tizen?[
    'modelo · '+readDevice(()=>webapis.productinfo.getModel()),
    'plataforma · '+readDevice(()=>webapis.productinfo.getModelCode()),
    'tizen · '+readDevice(()=>tizen.systeminfo.getCapability('http://tizen.org/feature/platform.version'))
  ]:['vista previa en navegador']
  lines.push('sala 1.8.1 · '+films.length+' películas', 'ok reproduce o pausa · atrás vuelve', 'izquierda y derecha saltan '+playback.jumpSeconds()+' segundos')
  const report=playback.diagnostics()
  if(report)lines.push(report)
  panel.textContent=lines.join('\n')
  panel.classList.add('diagnostics')
  const metrics=document.createElement('div')
  metrics.id='metrics'
  panel.appendChild(metrics)
  const network=navigator.connection
  const signal=navigator.onLine===false?'sin red':'red disponible'
  const rate=network?.downlink?' · estimación '+network.downlink+' mbps':''
  const latency=network?.rtt?' · '+network.rtt+' ms':''
  metrics.textContent=signal+rate+latency+' · midiendo interfaz…'
  let frames=0,start
  function sample(t){
    if(!panel.isConnected || menu.hidden || document.hidden)return
    if(start===undefined)start=t
    if(t-start<1000){frames++;requestAnimationFrame(sample);return}
    metrics.textContent=signal+rate+latency+' · interfaz '+Math.round(frames*1000/(t-start))+' fps · '+rail.childElementCount+' tarjetas en pantalla y reserva'
  }
  requestAnimationFrame(sample)
  if(playback.available()){
    const engine=document.createElement('button')
    engine.id='engine'
    const label=()=>{engine.textContent='reproductor · '+(playback.nativeEnabled()?'samsung avplay':'web')}
    label()
    engine.onclick=()=>{playback.toggleNative();label()}
    panel.appendChild(engine)
  }
  const pair=document.createElement('button')
  pair.id='pair'
  pair.textContent='mando y progreso'
  pair.onclick=link.showPanel
  panel.insertBefore(pair,panel.querySelector('#engine'))
  const close=document.createElement('button')
  close.textContent='volver'
  close.onclick=()=>{menu.hidden=true;device.focus()}
  panel.appendChild(close)
  menu.appendChild(panel)
  close.focus()
}
const tabs = Array.from(document.querySelectorAll('nav [data-tab]'))
const sidebar=$('nav')
const library=$('#library')
const inLibrary=()=>[1,2,3,8].includes(section)
function libraryMode(enabled){
  const buttons=Array.from(sidebar.children)
  buttons.forEach((button,i)=>button.hidden=(i>=buttons.indexOf($('#returnNav')))!==enabled)
  library.setAttribute('aria-expanded',enabled)
  library.setAttribute('aria-current',inLibrary())
}
let navOrigin
function enterNav(){
  navOrigin=document.activeElement
  libraryMode(inLibrary())
  active().focus()
}
library.onclick=()=>{libraryMode(true);(inLibrary()?active():$('[data-tab="1"]')).focus()}
$('#returnNav').onclick=()=>{libraryMode(false);library.focus()}
const player = $('aside'), rail = $('#rail'), menu = $('#menu')
const search = $('#search'), tools = $('#tools')
const visible = parent => Array.from(parent.children).filter(el=>!el.hidden)
const actions = ()=>visible($('article div'))
const genres = [...new Set(films.flatMap(f=>f.genres))].sort()
const options = {
  genre:['todos los géneros',...genres],
  length:['duración','hasta 90 min','más de 90 min','largometrajes','cortos'],
  order:['orden original','título a–z','más recientes','más cortas']
}
let section=0, index=0, list=films, saved={}, filters={}, previous, opener
let account, temporary=false
try{
  account=localAccount(localStorage)
}catch{
  // La sesión temporal nunca lee ni sustituye los datos del dispositivo.
  temporary=true
  const memory=new Map()
  account=localAccount({
    getItem:key=>memory.get(key),
    setItem:(key,value)=>memory.set(key,value),
    removeItem:key=>memory.delete(key)
  })
}
let profileId
// La vista previa no modifica el perfil hasta pulsar guardar.
const preferences=$('#preferences')
const lookGroups=[[
  ['glass','cristal',['líquido','transparente','ahumado']],
  ['scene','fondo',['cine','oscuro','monocromo']],
  ['reading','texto',['normal','grande']],
  ['covers','portadas',['con título','solo imagen','título al pie']],
  ['motion','movimiento',['suave','reducido']],
  ['clock','reloj',['visible','oculto']]
],[
  ['home','al entrar',['inicio','películas','para ti','ver después','seguir viendo']],
  ['focus','selección',['normal','reforzada']],
  ['corners','esquinas',['redondas','rectas','suaves']],
  ['summary','sinopsis',['completa','breve','oculta']],
  ['badges','año en portada',['oculto','visible']],
  ['efficiency','rendimiento',['automático','ahorro']]
],[
  ['cinema','modo cine',['apagado','activo']],
  ['preload','precarga',['automática','solo imágenes','apagada']]
],[
  ['jump','salto',['15 s','5 s','10 s','30 s']],
  ['delay','ocultar controles',['4 s','2 s','6 s','10 s']],
  ['hud','controles',['normal','grandes']],
  ['finish','hora de fin',['visible','oculta']],
  ['counter','contador',['restante','duración']]
]]
function applyLook(values){
  for(const [key,,labels] of lookGroups.flat()){
    const i=labels.indexOf(values[key])
    const value=String(Math.max(0,i))
    if(document.body.dataset[key]!==value)document.body.dataset[key]=value
  }
}
$('#style').onclick=()=>{
  const original=account.appearance(profileId)
  let draft={...original}
  const rows=$('#lookRows')
  const groups=Array.from($('#lookTabs').children)
  let looks,items
  preferences.hidden=false
  $('#lookError').textContent=''
  function preview(){
    applyLook(draft)
    looks.forEach(([key,,labels],i)=>{
      rows.children[i].querySelector('span').textContent=labels[document.body.dataset[key]]
    })
  }
  const change=(i,step)=>{
    const [key,,labels]=looks[i]
    draft[key]=labels[(Number(document.body.dataset[key])+step+labels.length)%labels.length]
    preview()
  }
  function selectGroup(n){
    looks=lookGroups[n]
    groups.forEach((b,i)=>b.setAttribute('aria-pressed',n===i))
    rows.textContent=''
    looks.forEach(([,title],i)=>{
      const row=document.createElement('button')
      row.append(title,document.createElement('span'))
      row.onclick=()=>change(i,1)
      rows.appendChild(row)
    })
    items=Array.from(preferences.querySelectorAll('#lookRows button,.lookActions button'))
    preview()
  }
  groups.forEach((b,i)=>b.onclick=()=>{selectGroup(i);rows.firstChild.focus()})
  const close=values=>{
    applyLook(values)
    details()
    preferences.hidden=true
    $('#style').focus()
  }
  $('#lookDefault').onclick=()=>{draft={};preview()}
  $('#lookCancel').onclick=()=>close(original)
  $('#lookSave').onclick=()=>{
    try{close(account.appearance(profileId,draft))}
    catch{$('#lookError').textContent='no se pudo guardar el cambio en este dispositivo'}
  }
  preferences.onkeydown=e=>{
    const k=e.keyCode,i=items.indexOf(e.target)
    if(![8,9,27,37,38,39,40,10009].includes(k))return
    e.preventDefault()
    e.stopPropagation()
    if([8,27,10009].includes(k))return close(original)
    const step=k===37||k===38||e.shiftKey?-1:1
    if(k===9){
      const all=groups.concat(items)
      return all[(all.indexOf(e.target)+step+all.length)%all.length].focus()
    }
    if(groups.includes(e.target)){
      if(k===40)return rows.firstChild.focus()
      if(k===38)return
      const n=(groups.indexOf(e.target)+step+groups.length)%groups.length
      selectGroup(n)
      return groups[n].focus()
    }
    if(i===0 && k===38)return groups[lookGroups.indexOf(looks)].focus()
    if(k===37||k===39){
      if(i<looks.length)return change(i,step)
      return move(items.slice(looks.length),e.target,step)
    }
    if(i>=looks.length)return rows.lastChild.focus()
    if(i===looks.length-1 && step===1)return $('#lookSave').focus()
    move(items,e.target,step)
  }
  selectGroup(0)
  rows.firstChild.focus()
}
const pendingHistory=new Map()
const storageWarning=$('#storageWarning')
function writeHistory(){
  try{
    account.write(profileId,saved)
    pendingHistory.delete(profileId)
    storageWarning.hidden=!temporary
    return true
  }catch{
    pendingHistory.set(profileId,saved)
    storageWarning.hidden=false
    return false
  }
}
function update(data,id=list[index].id) {
  saved[id]=Object.assign({},saved[id],data)
  if(Number.isFinite(data.time) && data.date)link.changed(id)
  return writeHistory()
}
const grid=()=>[4,5,7].includes(section)
function selection(){
  if(section===6)return recommend(films,upcoming,saved)
  if(section!==7)return browse(films,saved,section,grid()?filters:{})
  const matches=filmMatcher(filters.query)
  return upcoming.filter(f=>
    (!filters.wish || saved[f.id]?.wish) &&
    (!filters.year || filters.year===f.year) &&
    matches(f))
}
$('#wishlist').onclick=()=>{filters.wish=!filters.wish;apply($('#wishlist'))}
$('#year').onclick=()=>{
  const years=[0,2026,2025,2024]
  filters.year=years[(years.indexOf(filters.year||0)+1)%years.length]
  apply($('#year'))
}
const tabFor=tab=>Number(tab.dataset.tab||0)
const active=()=>tabs.find(tab=>tabFor(tab)===section)
const sheet=$('#sheet')
let sheetOrigin
function edition(f){
  if(!f?.subtitled || !saved[f.id]?.original)return f
  return {...f,url:f.subtitled,fallback:null}
}
$('#version').onclick=()=>{
  update({original:!saved[list[index].id]?.original})
  refreshSheet()
}
function refreshSheet(){
  const f=list[index], state=saved[f.id]||{}
  $('#version').hidden=!f.subtitled
  $('#version').textContent=state.original?'original + sub. es':'español'
  $('#version').setAttribute('aria-pressed',!!state.original)
  const queued=f.url?state.later:state.wish
  $('#queue span').textContent=queued?'quitar de lista':f.url?'ver después':'guardar estreno'
  $('#queue').setAttribute('aria-pressed',!!queued)
  $('#like').setAttribute('aria-pressed',state.rating===1)
  $('#dislike').setAttribute('aria-pressed',state.rating===-1)
  const info=[f.url?'disponible ahora':'sin reproducción',queued?'guardada':'',state.rating===1?'te gusta':state.rating===-1?'no te gusta':'']
  if(f.subtitled)info[0]=state.original?'audio original · subtítulos en español':'audio español · otra versión disponible'
  if($('#plot').scrollHeight>$('#plot').clientHeight)info.push('subí o bajá para leer')
  $('#status').textContent=info.filter(Boolean).join('  ·  ')
}
function openSheet(origin){
  const f=list[index]
  sheetOrigin=origin
  sheet.hidden=false
  anticipate(f)
  $('#still').onerror=()=>{$('#still').onerror=null;$('#still').src='icon.png'}
  $('#still').src=f.art || (f.id===208?'wing.jpg':f.id===34?'hero.jpg':'art/'+f.id+'.jpg')
  $('#filmTitle').textContent=f.title
  $('#filmTitle').className=f.title.length>45?'extended':f.title.length>18?'long':''
  $('#filmGenres').textContent=f.genres.slice(0,3).join('  ·  ')
  $('#filmData').textContent=[f.year,f.minutes?f.minutes+' min':''].filter(Boolean).join('   ·   ')
  $('#quality').hidden=!f.quality
  $('#quality').textContent=f.quality||''
  $('#director').hidden=!f.director
  $('#director bdi').textContent=f.director||''
  $('#plot').textContent=f.plot
  $('#plot').scrollTop=0
  $('#watch').hidden=!f.url
  const progress=f.url && saved[f.id]?.time
  const remaining=f.minutes*60-(progress||0)
  $('#finish').dataset.seconds=remaining
  $('#finish').hidden=!f.url || !(remaining>0)
  tick()
  $('#watch span').textContent=progress?'continuar':'reproducir'
  $('#watched').hidden=$('#startOver').hidden=!progress
  if(progress){
    const minutes=Math.ceil(f.minutes-progress/60)
    $('#watched i').style.width=Math.min(100,progress/(f.minutes*.6))+'%'
    $('#watched span').textContent=clock(progress)+(minutes>0?' · ≈ '+minutes+' min restantes':'')
  }
  const copy=$('#sheet .copy')
  copy.classList.remove('tall')
  if(copy.getBoundingClientRect().top<$('.filmBar').getBoundingClientRect().bottom+12)copy.classList.add('tall')
  refreshSheet()
  visible($('#choices'))[0].focus()
}
function closeSheet(){
  sheet.hidden=true
  const id=list[index].id
  const next=selection()
  const position=next.findIndex(f=>f.id===id)
  if(position>=0)index=position
  render(sheetOrigin,next)
}
function queue(){
  const f=list[index], state=saved[f.id]||{}
  update(f.url?{later:state.later?0:Date.now()}:{wish:!state.wish})
  if(sheet.hidden)render($('#later'))
  else refreshSheet()
}
$('#later').onclick=$('#queue').onclick=queue
$('#more').onclick=()=>openSheet($('#more'))
$('#dismiss').onclick=closeSheet
function playFromSheet(restart){
  sheet.hidden=true
  play(restart,sheetOrigin==='rail'?'rail':$('#play'))
}
$('#watch').onclick=()=>playFromSheet(false)
$('#startOver').onclick=()=>playFromSheet(true)
for(const [selector,value] of [['#like',1],['#dislike',-1]]){
  $(selector).onclick=()=>{
    update({rating:saved[list[index].id]?.rating===value?0:value})
    refreshSheet()
  }
}
function clock(s){
  const pad=value=>String(Math.floor(value)).padStart(2,'0')
  const minutes=Math.floor(s/60)
  return (minutes>=60?Math.floor(minutes/60)+':'+pad(minutes%60):minutes)+':'+pad(s%60)
}
let artTimer,previewTimer
const neighbors=[new Image(),new Image()]
function anticipate(film){
  clearTimeout(previewTimer)
  const {efficiency,preload}=document.body.dataset
  const network=navigator.connection
  const blocked=!film || efficiency==='1' || preload==='2' || network?.saveData ||
    /2g/.test(network?.effectiveType||'') || navigator.onLine===false
  const video=!blocked && film.url && preload!=='1' && network?.effectiveType!=='3g' &&
    !search.matches(':focus') && (!tvMode || document.activeElement?.classList.contains('card') || !sheet.hidden)
  playback.prepare(video?edition(film):null)
  if(blocked)return
  previewTimer=setTimeout(()=>{
    if(document.hidden || !player.hidden || !menu.hidden || !preferences.hidden || !$('#profiles').hidden)return
    for(const [i,offset] of [1,5].entries()){
      const next=list[index+offset]
      if(!next || cardAt(index+offset)?.firstChild.complete)continue
      neighbors[i].decoding='async'
      neighbors[i].src=next.art||'art/'+next.id+'.jpg'
    }
  },350)
}
function details(){
  rail.querySelector('.current')?.classList.remove('current')
  cardAt(index)?.classList.add('current')
  clearTimeout(artTimer)
  const film=list[index]
  anticipate(film)
  if(section===7){
    document.body.classList.remove('alternate','wing')
    $('article div').style.display='none'
    $('h1').textContent=film?film.title:'sin resultados'
    $('h2').textContent='sin reproducción · '+list.length+' fichas'
    $('em').textContent=film?'ok para ver ficha'+'   ·   '+(index+1)+' / '+list.length:'probá otro filtro'
    $('p').textContent=film?film.plot:''
    return
  }
  document.body.classList.toggle('alternate',!!film && film.id!==34 && film.id!==208)
  document.body.classList.toggle('wing',film?.id===208)
  if(film && film.id!==34 && film.id!==208 && document.body.dataset.efficiency!=='1'){
    const paint=()=>backdrop.style.setProperty('--art','url('+(film.art||'art/'+film.id+'.jpg')+')')
    if(tvMode && backdrop.style.getPropertyValue('--art'))artTimer=setTimeout(paint,180)
    else paint()
  }
  $('article div').style.display=film?'flex':'none'
  if(!grid())$('small').textContent=film?[film.year,film.minutes+' min',film.short?'corto':'',film.quality,...film.genres].filter(Boolean).join('   ·   '):''
  $('h1').textContent=film?film.title:grid()?'sin resultados':active().textContent
  $('h1').style.fontSize=film && film.title.length>17?'4.2vw':''
  if(!grid())$('p').textContent=film ? (film.reason?film.reason+' · ':'')+film.plot :
    ({1:'aquí aparecerán las películas que dejés a medias.',2:'guardá una película desde inicio.',3:'aquí aparecerán las películas que veás.',8:'elegí ver después en la ficha de una película.'})[section]||'ya exploraste todos los títulos disponibles.'
  if(film){
    $('#later').setAttribute('aria-label',saved[film.id]?.later?'quitar de mi lista':'ver después')
    $('#later').setAttribute('aria-pressed',!!saved[film.id]?.later)
  }
  $('em').textContent=film?(grid()?[film.year,film.minutes+' min',film.short?'corto':'',film.quality,...film.genres].filter(Boolean).join('  ·  '):(index+1)+' / '+list.length):''
  $('h2').textContent=grid()?(list.length?list.length+' títulos':'probá otro título o limpiá los filtros'):film?(section?active().textContent:'todas las películas ↓'):''
  if(!film)return
  const state=saved[film.id]||{}
  $('#play span').textContent=state.time?'continuar '+clock(state.time):'reproducir'
  $('#save').setAttribute('aria-label',state.favorite?'quitar de favoritas':'favoritas')
  $('#save').setAttribute('aria-pressed',!!state.favorite)
  $('#restart').hidden=!state.time
  $('#remove').hidden=section!==3 && section!==1
  $('#random').hidden=list.length<2 || (section!==0 && !grid())

}
function cardAt(i){
  return tvMode?rail.querySelector('[data-index="'+i+'"]'):rail.children[i]
}
function refreshCard(card,film){
  const state=saved[film.id]
  if(section===7){
    const label=film.year+' · '+(state?.wish?'guardada':film.director)
    if(card.lastChild.textContent!==label)card.lastChild.textContent=label
    card.setAttribute('aria-pressed',!!state?.wish)
  }else{
    card.lastChild.style.width=Math.min(100,(state?.time||0)/(film.minutes*.6))+'%'
  }
}
function makeCard(){
  const card=document.createElement('button')
  card.className='card'
  card.setAttribute('aria-haspopup','dialog')
  card.onfocus=()=>{
    const next=Number(card.dataset.index)
    if(index===next && card.classList.contains('current'))return anticipate(list[index])
    index=next
    details()
  }
  card.onclick=()=>{index=Number(card.dataset.index);openSheet('rail')}
  card.innerHTML=section===7?'<img alt=""><strong></strong><small></small>':'<img alt=""><span></span><u></u>'
  const image=card.firstChild
  image.loading='lazy'
  image.decoding='async'
  image.onerror=()=>{if(image.getAttribute('src')!=='icon.png')image.src='icon.png'}
  return card
}
function bindCard(card,i){
  const film=list[i]
  card.dataset.index=i
  card.dataset.year=film.year||''
  card.classList.toggle('current',i===index)
  if(tvMode){
    card.style.gridRow=String(Math.floor(i/5)+1)
    card.style.gridColumn=String(i%5+1)
  }
  card.firstChild.src=film.art||'art/'+film.id+'.jpg'
  card.children[1].textContent=film.title
  refreshCard(card,film)
}
function mountRows(center){
  const row=Math.floor(center/5)
  const first=tvMode?Math.max(0,(row-5)*5):0
  const end=tvMode?Math.min(list.length,(row+6)*5):list.length
  const live=new Set(), spare=[]
  for(const card of rail.children){
    const i=+card.dataset.index
    if((i<first || i>=end) && document.activeElement!==card)spare.push(card)
    else live.add(i)
  }
  const batch=document.createDocumentFragment()
  for(let i=first;i<end;i++){
    if(live.has(i))continue
    const card=spare.pop()||makeCard()
    bindCard(card,i)
    if(!card.parentNode)batch.appendChild(card)
  }
  for(const card of spare)card.remove()
  if(batch.childElementCount)rail.appendChild(batch)
}
if(tvMode){
  let pending=false, lastRow=-1, lastList
  function scrollRows(){
    if(pending || !list.length)return
    pending=true
    requestAnimationFrame(()=>{
      pending=false
      if(!list.length)return
      const area=grid()?rail:$('main')
      const pitch=rail.scrollHeight/Math.ceil(list.length/5)
      if(!(pitch>0))return
      const row=Math.floor(area.scrollTop/pitch)
      if(lastList===list && lastRow===row)return
      lastList=list
      lastRow=row
      mountRows(Math.min(list.length-1,5*row+5))
    })
  }
  rail.addEventListener('scroll',scrollRows)
  $('main').addEventListener('scroll',scrollRows)
}
function render(target,next=selection()){
  const reuse=list.length===next.length && rail.childElementCount>0 &&
    next.every((film,i)=>film.id===list[i].id) &&
    document.body.classList.contains('future')===(section===7)
  list=next
  index=Math.max(0,Math.min(index,list.length-1))
  document.body.classList.toggle('grid',grid())
  tools.hidden=!grid()
  document.body.classList.toggle('future',section===7)
  search.hidden=section!==5 && section!==7
  search.placeholder=section===7?'título, director o año':'título, género, director o año'
  for(const name of ['genre','order','length','unseen','recent']) $('#'+name).hidden=section===7
  $('#wishlist').hidden=$('#year').hidden=section!==7
  $('#wishlist').setAttribute('aria-pressed',!!filters.wish)
  $('#year').textContent=filters.year||'todos los años'
  libraryMode(false)
  tabs.forEach(tab=>tab.setAttribute('aria-current',tab===active()))
  $('#genre').textContent=filters.genre||options.genre[0]
  $('#length').textContent=options.length[filters.duration||0]
  $('#order').textContent=options.order[filters.order||0]
  $('#recent').textContent=filters.release?'estrenos '+filters.release:filters.recent?'desde 2023':'estrenos'
  $('#recent').setAttribute('aria-pressed',!!(filters.release||filters.recent))
  $('#unseen').setAttribute('aria-pressed',!!filters.unseen)
  if(!reuse)rail.textContent=''
  else for(const card of rail.children)refreshCard(card,list[card.dataset.index])
  if(tvMode)rail.style.gridTemplateRows=list.length?'repeat('+Math.ceil(list.length/5)+',var(--row-height))':'none'
  if(!reuse || (tvMode && !cardAt(index)))mountRows(index)
  details()
  if(target==='rail')target=cardAt(index)
  if(!list.length && !tools.contains(target)) target=grid()?$('#reset'):active()
  if(sidebar.contains(target))libraryMode(inLibrary())
  if(!target || target.hidden) target=section===7?search:$('#play')
  navOrigin=null
  if(!index){rail.scrollTop=0;$('main').scrollTop=0}
  target.focus()
}
function focusMovie(i){
  i=Math.max(0,Math.min(i,list.length-1))
  if(tvMode && !cardAt(i))mountRows(i)
  const card=cardAt(i)
  if(!card)return
  card.focus({preventScroll:true})
  card.scrollIntoView({block:'nearest'})
}
$('main').addEventListener('focusin',e=>{
  if(!grid() && e.target.closest('article'))$('main').scrollTop=0
})
tabs.forEach(tab=>tab.onclick=()=>{
  section=tabFor(tab)
  filters={}
  search.value=''
  index=0
  render(section===5?search:grid()?'rail':$('#play'))
})
function apply(target){index=0;render(target)}
search.oninput=()=>{filters.query=search.value;apply(search)}
$('#reset').onclick=()=>{filters={};search.value='';apply($('#reset'))}
$('#recent').onclick=()=>{
  const latest=Math.max(...films.filter(f=>!f.short).map(f=>f.year))
  const choices=[0,latest,latest-1,2023]
  const current=filters.release||(filters.recent?2023:0)
  const next=choices[(choices.indexOf(current)+1)%choices.length]
  filters.release=next>2023?next:0
  filters.recent=next===2023
  apply($('#recent'))
}
$('#unseen').onclick=()=>{filters.unseen=!filters.unseen;apply($('#unseen'))}
for(const key of Object.keys(options)){
  const control=$('#'+key)
  control.onclick=()=>{
    opener=control
    menu.textContent=''
    menu.hidden=false
    options[key].forEach((label,i)=>{
      const button=document.createElement('button')
      button.textContent=label
      button.onclick=()=>{
        filters[key==='length'?'duration':key]=key==='genre'?genres[i-1]:i
        menu.hidden=true
        apply(control)
      }
      menu.appendChild(button)
      if(label===control.textContent)button.focus()
    })
  }
}
$('#save').onclick=()=>{
  update({favorite:!saved[list[index].id]?.favorite})
  render($('#save'))
}
$('#remove').onclick=()=>{update({date:0,time:0});render($('#play'))}
$('#random').onclick=()=>{
  index=(index+1+Math.floor(Math.random()*(list.length-1)))%list.length
  render(grid()?'rail':$('#play'))
}
const playback=createPlayer((id,data)=>update(data,id),()=>{
  const current=list[index].id
  const next=selection()
  const position=next.findIndex(f=>f.id===current)
  if(position>=0) index=position
  render(previous,next)
},step=>{
  if(list.length<2)return
  index=(index+step+list.length)%list.length
  return {item:edition(list[index]),seconds:saved[list[index].id]?.time}
})
function play(restart=false,origin=$('#play')){
  if(!list[index]?.url)return
  previous=origin
  playback.open(edition(list[index]),restart?0:saved[list[index].id]?.time)
}
$('#play').onclick=()=>play()
$('#restart').onclick=()=>play(true)
function move(row,el,delta){(row[row.indexOf(el)+delta]||el).focus()}
document.addEventListener('keyup',e=>{
  if(!player.hidden)playback.releaseKey(e.keyCode)
})
document.onkeydown=e=>{
  if(!$('#profiles').hidden || !preferences.hidden)return
  const k=e.keyCode, back=[8,27,10009].includes(k)
  if(!player.hidden){
    if(!back && ![13,32,37,38,39,40,413,415,19,10252,412,417,10232,10233,77,187,189,107,109].includes(k))return
    e.preventDefault()
    if(!e.repeat || k===37 || k===39) playback.key(k,k===37 || k===39)
    return
  }
  if(!sheet.hidden){
    if(k===13 && e.repeat){e.preventDefault();return}
    if(back){e.preventDefault();closeSheet()}
    else if(k===9 || (k>=37 && k<=40)){
      e.preventDefault()
      if(k===38 || k===40)$('#plot').scrollTop+=(k===38?-1:1)*$('#plot').clientHeight*.8
      else{
        const choices=visible($('#choices'))
        if(k===9){
          const step=e.shiftKey?-1:1
          choices[(choices.indexOf(document.activeElement)+step+choices.length)%choices.length].focus()
        }else move(choices,document.activeElement,k===37?-1:1)
      }
    }
    return
  }
  const el=document.activeElement, card=el.classList.contains('card')
  if(!menu.hidden){
    if(k===9){e.preventDefault();return}
    if(back){e.preventDefault();if(menu.querySelector('.pairing'))link.dismiss();menu.hidden=true;opener.focus()}
    if(k>=37 && k<=40){
      e.preventDefault()
      if(el.closest('.info'))move(Array.from(menu.querySelectorAll('button,input')),el,k===37||k===38?-1:1)
      else move(visible(menu),el,[-1,-3,1,3][k-37])
    }
    return
  }
  if(sidebar.contains(el)){
    if(!back && (k<37 || k>40))return
    e.preventDefault()
    if(k===38 || k===40)return move(visible(sidebar),el,k-39)
    if(back || k===37){
      if(library.hidden)return $('#returnNav').click()
      if(navOrigin?.isConnected && !navOrigin.hidden){
        const origin=navOrigin
        navOrigin=null
        libraryMode(false)
        return origin.focus()
      }
      if(!list.length && !grid())return tabs[0].click()
      return render(grid()?'rail':$('#play'))
    }
    if(el===active() && list.length)return render(grid()?'rail':$('#play'))
    return el.click()
  }
  if(el===search){
    if(k===13 || k===65376){e.preventDefault();return render('rail')}
    if(k===8 || (k===37 && search.selectionStart) || (k===39 && search.selectionEnd<search.value.length))return
  }
  if(back){
    e.preventDefault()
    if(section) tabs[0].click()
    else if(card) $('#play').focus()
    else if(window.tizen) tizen.application.getCurrentApplication().exit()
    return
  }
  if(k<37 || k>40)return
  e.preventDefault()
  const horizontal=k===37 || k===39, delta=k-38
  if(k===37 && (el===actions()[0] || el===visible(tools)[0] || (card && index===0)))return enterNav()
  if(tools.contains(el)){
    if(horizontal)move(visible(tools),el,delta)
    else if(k===38)enterNav()
    else if(list.length)focusMovie(index)
  }else if(card){
    if(k===37 && index%5===0)return enterNav()
    if(horizontal)return focusMovie(index+delta)
    if(k===38 && index<5)return (grid()?visible(tools)[0]:$('#play')).focus()
    if(k===40 && Math.floor(index/5)===Math.floor((list.length-1)/5))return
    focusMovie(index+(k===38?-5:5))
  }else if(horizontal)move(actions(),el,delta)
  else if(!grid() && k===38)enterNav()
  else focusMovie(index)
}
if(window.tizen) for(const key of ['MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaTrackPrevious','MediaTrackNext','MediaRewind','MediaFastForward']){
  try{tizen.tvinputdevice.registerKey(key)}catch{}
}
function tick(){
  const now=Date.now()
  const stamp=new Date(now).toTimeString().slice(0,5)
  if($('time').textContent!==stamp)$('time').textContent=stamp
  if(sheet.hidden || $('#finish').hidden)return
  const end=now+Number($('#finish').dataset.seconds)*1000
  $('#finish span').textContent='termina a las '+new Date(end).toTimeString().slice(0,5)
}
tick()
setInterval(tick,10000)
if(temporary)storageWarning.textContent='sesión temporal · tus cambios se perderán al cerrar sala'
const link=salaLink()
$('#people').addEventListener('click',link.stop)
profileScreen(account,id=>{
  profileId=id
  applyLook(account.appearance(id))
  storageWarning.hidden=!temporary
  try{
    saved=pendingHistory.get(id)||account.read(id)
  }catch{
    saved={}
    storageWarning.hidden=false
  }
  if(pendingHistory.has(id))writeHistory()
  promoteWishes(films,saved,Date.now())
  const landing=[0,4,6,8,1][document.body.dataset.home]
  $('[data-tab="'+landing+'"]').click()
  link.activate(id)
},temporary)
