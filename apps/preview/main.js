import './coast.js'
import './geo.js'
import './extra.js'
import { areas, fish, channel, demo, pacificDate, queryDate, unknownTable, loadMap, warning } from './map-data'

const $=id=>document.getElementById(id),names=['Map','Fish ID','Catch','License','Settings'],icons=['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16','M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M5 5h14v16H5zM9 3h6v4H9zM8 12h8m-8 4h6','M2 5h20v14H2zM5 15q3-5 6 0m-1-5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M14 10h5m-5 4h5','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 0v5m0 14v5M0 12h5m14 0h5']
const places=areas.map(()=>'Coverage unavailable')
const full=[...fish]
const states=['Open','Restricted','Closed','Unknown','Release only']
const statusLabel=['Opening','Restriction','Closure','Unknown • Check official rules','Catch and release only']
const fills=['#55cbb2','#edb34a','#bac8db','#d8c8ef','#2563eb']
let table=unknownTable(),alerts=null,rules=[],loading=true
const originLabel=demo?'SAMPLE':channel==='Stable'?'API':'TEST API'
document.title='PNW Angler • '+channel
document.querySelector('#bar b').textContent=channel.toUpperCase()+' • '+originLabel
const escape=value=>{
  const text=document.createElement('span')
  text.textContent=value
  return text.innerHTML
}
const alertFor=i=>alerts?.some(alert=>alert.areaId===areas[a]&&alert.speciesId===fish[i])
const stateNote=()=>loading?'Loading rules…':warning(rules[a],alerts)
const official='<a href="https://wdfw.wa.gov/fishing/regulations" target="_blank" rel="noopener">Check official WDFW rules ↗</a>'
let page='Map',a=1,s=0,snap=50,wide=false,fold=false
const badge=v=>'<span class="badge S'+v+'">'+states[v].toUpperCase()+'</span>'
const dialog=(title,body,label='Done')=>{$('pop').innerHTML='<div class="line"><b class="eyebrow">UNOFFICIAL PROTOTYPE NOTICE</b><button aria-label="Close notice" onclick="this.closest(\'dialog\').close()">×</button></div><h2>'+title+'</h2>'+body+'<button class="primary" onclick="this.closest(\'dialog\').close()">'+label+'</button>';if(!$('pop').open)$('pop').showModal()}
window.notice=()=>dialog('Approximate Boundaries & Mock Data','<p><b>PNW Angler ('+channel+')</b> uses '+originLabel+' rules. Fish IDs, catch records and licenses are simulated.</p><p>Boundaries are approximate. Never use this demo for navigation, species identification or fishing decisions. Verify current rules and emergency orders before fishing.</p><p>'+official+'</p>',page==='Map'?'Continue to Map':'Close')
window.mode=w=>{wide=w&&!matchMedia('(max-width:740px)').matches;fold=false;refresh()}
window.navigate=(p,ar,sp)=>{page=names.includes(p)?p:'Map';if(areas.includes(String(ar)))a=areas.indexOf(String(ar));if(fish.includes(sp))s=fish.indexOf(sp);if(full.includes(sp))s=full.indexOf(sp);fold=false;$('pop').close();refresh()}
window.choose=(i,j)=>{a=i;s=j;if(snap!==50)snap=50;navigate('Map')}
window.resizeSheet=n=>{if(wide)fold=!fold;else snap=n;refresh()}
window.moreFish=()=>dialog('Select species',full.map((x,i)=>`<button class="item" onclick="choose(${a},${i})">${x}</button>`).join(''))
window.showAlerts=()=>{
  const rows=alerts?.map(alert=>{
    const area=areas.indexOf(alert.areaId),species=fish.indexOf(alert.speciesId)
    const title=escape(alert.title)
    if(area<0||species<0)return '<p>'+title+' • Check WDFW</p>'
    return `<button class="item" onclick="choose(${area},${species})">Area ${areas[area]} · ${title} ›</button>`
  }).join('')
  dialog(originLabel+' alerts', (rows||'<p>Check WDFW. No verified alerts to display.</p>')+official)
}
window.rule=i=>{
  s=i;refresh()
  const response=rules[a]
  const row=response?.rows.find(r=>r.speciesId===fish[i])
  const detail=response?`<p>Source • ${escape(response.datasetVersion)}<br>Confidence • ${escape(row?.confidence??'unknown')}<br>Updated • ${escape(response.lastUpdated)}</p>`:''
  dialog(full[i]+' • Area '+areas[a],
    originLabel+' '+badge(table[a][i])+'<p>'+places[a]+' · '+queryDate+'</p><p>'+stateNote()+'. Verify retention limits and gear rules with WDFW.</p>'+detail+official)
}
function map(){
return `<div id="map"><div id="viewport" style="bottom:${wide?0:snap}%">
<div id="geo" aria-label="Puget Sound demo map. Arrow keys pan, plus and minus zoom, Home resets." tabindex="0" role="region"></div>
<div id="actions"><div id="mapBtns"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Reset map" title="Fit all areas">⌖</button></div></div>
<div id="mapCredit"><span id="failed"></span>Approx. areas · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></div></div>
<div id="tools"><div class="line"><input id="q" type="search" aria-label="Search areas or species" placeholder="Area 9, 10, 11, 8-2 or species..."><button style="background:#f59e0b;padding:10px" aria-label="Emergency alerts" onclick="showAlerts()">! ${alerts?.length??"?"}</button></div>
<div class="strip">${fish.slice(0,4).map((x,i)=>`<button class="${i===s?'picked':''}" onclick="choose(${a},${i})">${x}</button>`).join('')}<button class="dark" onclick="moreFish()">More Species…</button></div>
<div id="legend">${full[s]} ${states.map((x,i)=>`<i style="background:${i===2?'#bac8db':fills[i]}"></i>${x}`).join('')}</div><div id="results"></div></div>
${wide&&fold?'<button style="position:absolute;left:10px;bottom:26px" onclick="resizeSheet(50)">Show area rules</button>':''}</div>
${wide&&fold?'':`<section id="rules" style="height:${wide?100:snap}%">${wide?'<div class="line" id="inspector"><span style="color:#5eead4">AREA RULES INSPECTOR</span><button class="dark" onclick="resizeSheet(50)">Collapse</button></div>':''}
<div id="head"><button class="handle" aria-label="Resize area rules" onclick="resizeSheet(${snap===88?18:snap===18?50:88})"></button><div class="line"><h2>Marine Area ${areas[a]}</h2><div class="strip">${areas.map((n,i)=>`<button class="${a===i?'dark':''}" onclick="choose(${i},${s})">${n}</button>`).join('')}</div></div><b class="badge S${table[a][s]}">${full[s]} • ${states[table[a][s]].toUpperCase()} · ${originLabel}</b><br><small role="status">${places[a]} • ${stateNote()} • ${queryDate}</small></div>
<div id="cards">${[s,...fish.map((x,i)=>i).filter(i=>i!==s)].map(i=>`<button class="${i===s?'active':''}" onclick="rule(${i})"><span class="line"><strong>${full[i]}${i===s?' <small style="color:#0f766e">ACTIVE</small>':''}${alertFor(i)?' <small class="S1">ALERT</small>':''}</strong>${badge(table[a][i])}</span>${statusLabel[table[a][i]]}<br><span class="muted">Live rules unknown • Check WDFW ↗</span></button>`).join('')}${official}</div></section>`}`
}
window.refresh=()=>{
$('app').className=wide?'wide':'';$('mobile').className=wide?'':'on';$('desktop').className=wide?'on':''
$('clock').innerHTML='<span>'+new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+'</span><button style="background:transparent;color:#5eead4;padding:2px" onclick="notice()">'+channel.toUpperCase()+' • UNOFFICIAL '+originLabel+' ⓘ</button>'
$('nav').innerHTML=names.map((n,i)=>`<button class="${n===page?'on':''}" onclick="navigate('${n}')"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[i]}"/></svg>${n}</button>`).join('')
$('main').innerHTML=page==='Map'?map():'<div id="other">'+window.other(page,areas[a],fish[s])+'</div>'
window.renderGeo({areas,a,s,states,table,visible:page==='Map'})
if(page!=='Map')return
const q=$('q'),r=$('results')
q.oninput=q.onfocus=()=>{let term=q.value.toLowerCase().trim();r.innerHTML=areas.map((n,i)=>('marine area '+n+' ma '+n+' '+places[i]).toLowerCase().includes(term)?`<button onclick="choose(${i},${s})">Area ${n} • ${places[i]}</button>`:'').join('')+full.map((n,i)=>term&&n.toLowerCase().includes(term)?`<button onclick="choose(${a},${i})">${n}</button>`:'').join('')||'<p>No match. Try MA 10 or Coho.</p>'}
q.onkeydown=e=>{if(e.key==='Escape')r.innerHTML='';if(e.key==='Enter')r.querySelector('button')?.click()}
$('main').onclick=e=>{if(e.target!==q)r.innerHTML=''}
if(wide)return
const h=$('head'),sheet=$('rules')
h.onpointerdown=e=>{if(e.target.closest('button:not(.handle)'))return
let y=e.clientY,delta=0
h.onpointermove=v=>{delta=(y-v.clientY)*100/$('main').clientHeight;if(Math.abs(delta)>1){h.setPointerCapture(v.pointerId);sheet.style.height=Math.min(88,Math.max(18,snap+delta))+'%';$('viewport').style.bottom=sheet.style.height}}
h.onpointerup=h.onpointercancel=()=>{h.onpointermove=null;if(Math.abs(delta)>1){let n=snap+delta;snap=n<34?18:n>69?88:50;refresh()}else sheet.style.height=snap+'%'}}
}
matchMedia('(max-width:740px)').onchange=()=>mode(false)
mode(false);notice()

async function reloadRules() {
  loading=true
  table=unknownTable()
  alerts=null
  rules=[]
  if(page==='Map')refresh()
  try {
    const result=await loadMap()
  table=result.table
  rules=result.rules
  alerts=result.alerts
  result.areaNames.forEach((name,i)=>{if(name)places[i]=escape(name)})
  result.speciesNames.forEach((name,i)=>{if(name)full[i]=escape(name)})
  } catch {
  table=unknownTable()
  alerts=null
  rules=[]
  } finally {
  loading=false
  if(page==='Map')refresh()
  }
}

reloadRules()
if(!demo){
  // Hide old decisions before requesting new evidence, including on resume.
  const checkRefresh=()=>{
    if(document.hidden||loading)return
    if(Date.now()-lastRequest<300000 && queryDate===pacificDate())return
    lastRequest=Date.now()
    if($('pop').open && $('pop').querySelector('.badge'))$('pop').close()
    reloadRules()
  }
  let lastRequest=Date.now()
  setInterval(checkRefresh,1000)
  document.addEventListener('visibilitychange',checkRefresh)
  window.addEventListener('pageshow',checkRefresh)
}
