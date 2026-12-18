import './coast.js'
import './geo.js'
import './extra.js'
import { areas, areaNames, fish, channel, usingBundledRules, pacificDate, queryDate, unknownTable, loadMap } from './map-data'

const $=id=>document.getElementById(id),names=['Map','Fish ID','Catch','License','Settings'],icons=['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16','M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M5 5h14v16H5zM9 3h6v4H9zM8 12h8m-8 4h6','M2 5h20v14H2zM5 15q3-5 6 0m-1-5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M14 10h5m-5 4h5','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 0v5m0 14v5M0 12h5m14 0h5']
const places=areas.map(id=>areaNames[id])
const full=['Chinook Salmon','Coho Salmon','Pink Salmon','Dungeness Crab','Chum Salmon','Spot Shrimp']
const states=['Open','Restricted','Closed','','Release only']
const fills=['#55cbb2','#edb34a','#bac8db','#d8c8ef','#2563eb']
let table=unknownTable(),alerts=null,limits=[],snapshotRules=null,loading=true
document.title='PNW Angler • '+channel
document.querySelector('#bar b').textContent=channel.toUpperCase()
const escape=value=>{
  const text=document.createElement('span')
  text.textContent=value
  return text.innerHTML
}
const alertFor=i=>alerts?.some(alert=>alert.areaId===areas[a]&&alert.speciesId===fish[i])
let page='Map',a=areas.indexOf('9'),s=0,snap=50,wide=false,fold=false,expandedRule=null
const badge=v=>states[v] ? '<span class="badge S'+v+'">'+states[v].toUpperCase()+'</span>' : ''
const dialog=(title,body,label='Done')=>{$('pop').innerHTML='<div class="line"><b class="eyebrow">PNW ANGLER</b><button aria-label="Close" onclick="this.closest(\'dialog\').close()">×</button></div><h2>'+title+'</h2>'+body+'<button class="primary" onclick="this.closest(\'dialog\').close()">'+label+'</button>';if(!$('pop').open)$('pop').showModal()}
window.mode=w=>{wide=w&&!matchMedia('(max-width:740px)').matches;fold=false;refresh()}
window.navigate=(p,ar,sp)=>{page=names.includes(p)?p:'Map';if(page==='Map')window.ang.leaveFishId();if(areas.includes(String(ar)))a=areas.indexOf(String(ar));if(fish.includes(sp))s=fish.indexOf(sp);if(full.includes(sp))s=full.indexOf(sp);fold=false;$('pop').close();refresh()}
window.choose=(i,j)=>{a=i;s=j;expandedRule=null;if(snap!==50)snap=50;navigate('Map')}
window.resizeSheet=n=>{if(wide)fold=!fold;else snap=n;refresh()}
window.moreFish=()=>dialog('Select species',full.map((x,i)=>`<button class="item" onclick="choose(${a},${i})">${x}</button>`).join(''))
window.showAlerts=()=>{
  const rows=alerts?.map(alert=>'<p>Area '+escape(alert.areaId)+' · '+escape(alert.title)+'</p>').join('')
  const empty=alerts===null ? 'Alerts are unavailable.' : 'No alerts to display.'
  dialog('Emergency alerts', rows||'<p>'+empty+'</p>')
}
window.rule=i=>{
  expandedRule=expandedRule===i ? null : i
  s=i
  refresh()
  $('rule-toggle-'+i).focus()
}
function ruleCard(i){
  const expanded=expandedRule===i
  const limit=limits[a]?.[i]
  const snapshot=snapshotRules?.[a]?.[i]
  return `<div class="rule-card ${i===s?'selected':''}">
    <button class="${i===s?'active':''}" id="rule-toggle-${i}" aria-expanded="${expanded}" aria-controls="rule-detail-${i}" onclick="rule(${i})">
      <span class="line"><strong>${full[i]}${alertFor(i)?' <small class="S1">ALERT</small>':''}</strong>${badge(table[a][i])}</span>
      <span class="muted">${expanded?'Hide rule details ⌃':'Show rule details ⌄'}</span>
    </button>
    <div id="rule-detail-${i}" class="rule-detail" ${expanded?'':'hidden'}>
      <p>Marine Area ${areas[a]} · ${places[a]}</p>
      ${snapshot ? `<p><strong>Season</strong> ${escape(snapshot.season)}</p><p>${escape(snapshot.detail)}</p>` : ''}
      ${limit ? `<p><strong>Limit</strong> ${escape(limit)}</p>` : ''}
    </div>
  </div>`
}
function map(){
const shownStatuses = new Set(table.map(row=>row[s]))
const legend = states.map((name,i)=>name && shownStatuses.has(i) ? `<i style="background:${fills[i]}"></i>${name}` : '').join('')
return `<div id="map"><div id="viewport" style="bottom:${wide?0:snap}%">
<div id="geo" aria-label="Puget Sound map. Arrow keys pan, plus and minus zoom, Home resets." tabindex="0" role="region"></div>
<div id="actions"><div id="mapBtns"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Reset map" title="Fit all areas">⌖</button></div></div>
<div id="mapCredit"><span id="failed"></span>Approx. areas · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></div></div>
<div id="tools"><div class="line"><input id="q" type="search" aria-label="Search species" placeholder="Search species…"><button style="background:#f59e0b;padding:10px" aria-label="Emergency alerts" onclick="showAlerts()">${alerts?.length ? "Alerts · "+alerts.length : "Alerts"}</button></div>
<div class="strip">${fish.slice(0,4).map((x,i)=>`<button class="${i===s?'picked':''}" onclick="choose(${a},${i})">${x}</button>`).join('')}<button class="dark" onclick="moreFish()">More Species…</button></div>
${legend ? `<div id="legend">${legend}</div>` : ''}<div id="results"></div></div>
${wide&&fold?'<button style="position:absolute;left:10px;bottom:26px" onclick="resizeSheet(50)">Show area rules</button>':''}</div>
${wide&&fold?'':`<section id="rules" style="height:${wide?100:snap}%">${wide?'<div class="line" id="inspector"><span style="color:#5eead4">AREA RULES INSPECTOR</span><button class="dark" onclick="resizeSheet(50)">Collapse</button></div>':''}
<div id="head"><button class="handle" aria-label="Resize area rules" onclick="resizeSheet(${snap===88?18:snap===18?50:88})"></button><h2>Marine Area ${areas[a]}</h2><small>${places[a]}</small></div>
<div id="cards">${[s,...fish.map((x,i)=>i).filter(i=>i!==s)].map(ruleCard).join('')}</div></section>`}`
}
window.refresh=()=>{
$('app').className=wide?'wide':'';$('mobile').className=wide?'':'on';$('desktop').className=wide?'on':''
$('clock').innerHTML='<span>'+new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+'</span><span>PNW Angler</span>'
$('nav').innerHTML=names.map((n,i)=>`<button class="${n===page?'on':''}" onclick="navigate('${n}')"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[i]}"/></svg>${n}</button>`).join('')
$('main').innerHTML=page==='Map'?map():'<div id="other">'+window.other(page,areas[a],fish[s],areas)+'</div>'
window.renderGeo({areas,a,s,states,table,visible:page==='Map'})
if(page!=='Map')return
const q=$('q'),r=$('results')
q.oninput=q.onfocus=()=>{
  const term=q.value.toLowerCase().trim()
  r.innerHTML=term ? full.map((name,i)=>name.toLowerCase().includes(term)
    ? `<button onclick="choose(${a},${i})">${name}</button>` : '').join('') || '<p>No species found.</p>' : ''
}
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
mode(false)

const syncTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Los_Angeles', month:'short', day:'numeric', year:'numeric',
  hour:'numeric', minute:'2-digit', timeZoneName:'short',
})
const snapshotDateFormat = new Intl.DateTimeFormat('en-US', { dateStyle:'medium', timeZone:'UTC' })
function showDataSource(syncedAt, snapshotDate, { archived=false, unavailable=false }={}) {
  const status = $('data-source')
  status.hidden = !snapshotDate && !syncedAt && !unavailable
  if (!snapshotDate && !syncedAt) {
    status.textContent = unavailable ? 'Regulations unavailable' : ''
    return
  }
  const time = document.createElement('time')
  time.dateTime = snapshotDate || syncedAt
  time.textContent = snapshotDate
    ? snapshotDateFormat.format(new Date(snapshotDate))
    : syncTimeFormat.format(new Date(syncedAt))
  status.replaceChildren(snapshotDate ? 'WDFW snapshot · ' : 'Synced on ', time)
  if (archived) status.append(' · Archived')
}

async function reloadRules() {
  showDataSource(null, null)
  loading=true
  table=unknownTable()
  alerts=null
  limits=[]
  snapshotRules=null
  if(page==='Map')refresh()
  try {
    const result=await loadMap()
    table=result.table
    alerts=result.alerts
    limits=result.limits
    snapshotRules=result.snapshotRules
    showDataSource(result.syncedAt, result.snapshotDate, {archived:result.archived})
    result.areaNames.forEach((name,i)=>{if(name)places[i]=escape(name)})
    result.speciesNames.forEach((name,i)=>{if(name)full[i]=escape(name)})
  } catch {
    if (channel==='Stable') showDataSource(null, null, {unavailable:true})
  } finally {
    loading=false
    if(page==='Map')refresh()
  }
}

reloadRules()
if (!usingBundledRules) {
  // Hide old decisions before requesting new evidence, including on resume.
  const checkRefresh=()=>{
    if(document.hidden||loading)return
    if(Date.now()-lastRequest<300000 && queryDate===pacificDate())return
    lastRequest=Date.now()
    if($('pop').open && page==='Map')$('pop').close()
    reloadRules()
  }
  let lastRequest=Date.now()
  setInterval(checkRefresh,1000)
  document.addEventListener('visibilitychange',checkRefresh)
  window.addEventListener('pageshow',checkRefresh)
}
