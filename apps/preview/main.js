import './coast.js'
import './geo.js'
import './extra.js'
import { dialog } from './dialog.js'
import { clearFishIdAccess, fishIdInviteToken, requestFishIdAccess, restoreFishIdAccess } from './fish-id-access.js'
import { areas, areaNames, fish, defaultSpeciesNames, originalSpeciesCount, channel, usingSnapshot, pacificDate, queryDate, unknownTable, loadMap, loadMarineBoundaries } from './map-data'
import { seasonSummary, illustrativeRules } from './rule-summary.js'
import { isBeachSpecies } from '../../packages/regulations/src/snapshot-species'

const $=id=>document.getElementById(id),names=['Map','Fish ID','Catch','License','Settings'],icons=['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16','M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M5 5h14v16H5zM9 3h6v4H9zM8 12h8m-8 4h6','M2 5h20v14H2zM5 15q3-5 6 0m-1-5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M14 10h5m-5 4h5','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 0v5m0 14v5M0 12h5m14 0h5']
const places=areas.map(id=>areaNames[id])
const full=[...defaultSpeciesNames]
let speciesIndices=full.slice(0,originalSpeciesCount).map((_,i)=>i)
const states=['Open','Restricted','Closed','','Release only']
const fills=['#55cbb2','#edb34a','#bac8db','#d8c8ef','#2563eb']
const badgeTextColors=['#123d35','#492d04','#26384c','#4c2370','#ffffff']
const sampleRules=!__STABLE__&&usingSnapshot&&new URLSearchParams(location.search).get('sample')==='1'
let table=unknownTable(),alerts=null,limits=[],snapshotRules=null,snapshotArchived=false,loading=true
let marineBoundaries=null,boundariesUnavailable=false,boundariesLoading=false
document.title='PNW Angler • '+channel
document.querySelector('#bar b').textContent=channel.toUpperCase()
const escape=value=>{
  const text=document.createElement('span')
  text.textContent=value
  return text.innerHTML
}
const alertFor=i=>alerts?.some(alert=>alert.areaId===areas[a]&&alert.speciesId===fish[i])
const narrowViewport=matchMedia('(max-width:740px)')
const nav=$('nav'),viewsButton=$('views-toggle'),viewMenu=$('view-menu')
let page='Map',a=areas.indexOf('9'),s=0,snap=50,wide=!narrowViewport.matches,rulesOpen=true,expandedRule=null
const badge=v=>states[v] ? '<span class="badge S'+v+'"'+(__STABLE__?'':' style="background:'+fills[v]+';color:'+badgeTextColors[v]+'"')+'>'+states[v].toUpperCase()+'</span>' : ''
window.navigate=(p,ar,sp,accessOptions)=>{
  const next=names.includes(p)?p:'Map'
  const hostedFishId=next==='Fish ID'&&!__FISH_ID_DEV__
  if(hostedFishId&&!fishIdInviteToken())restoreFishIdAccess()
  if(next!=='Fish ID')clearFishIdAccess()
  page=next
  if(page==='Map')window.ang.leaveFishId()
  if(areas.includes(String(ar)))a=areas.indexOf(String(ar))
  if(fish.includes(sp))s=fish.indexOf(sp)
  if(full.includes(sp))s=full.indexOf(sp)
  $('pop').close()
  refresh()
  if(hostedFishId&&!fishIdInviteToken()){
    requestFishIdAccess(()=>{
      window.ang.leaveFishId()
      navigate(next,ar,sp)
      const heading=$('other')?.querySelector('h2')
      if(heading){
        heading.tabIndex=-1
        heading.focus({preventScroll:true})
      }
    },accessOptions)
  }
}
window.choose=(i,j)=>{
  const scrollTop=$('cards')?.scrollTop??0
  a=i
  s=j
  expandedRule=null
  snap=50
  navigate('Map')
  return revealRule(j,scrollTop)
}
window.resizeSheet=n=>{snap=n;refresh()}
window.fishIt=()=>{
  if(__STABLE__)return
  navigate('Catch')
  window.ang.startTrip()
}

window.chooseSpecies=i=>{
  const picker=$('species-search')
  if(picker?.contains(document.activeElement))document.activeElement.blur()
  rulesOpen=true
  window.choose(a,i)
  scrollRuleToTop(i)?.focus({preventScroll:true})
}

function revealRule(i,scrollTop){
  const cards=$('cards'),header=$('rule-toggle-'+i)
  if(!cards||!header)return
  cards.scrollTop=scrollTop
  const {top,bottom}=header.getBoundingClientRect()
  const viewTop=cards.getBoundingClientRect().top+cards.clientTop
  const viewBottom=viewTop+cards.clientHeight
  if(top<viewTop)cards.scrollTop+=top-viewTop
  else if(bottom>viewBottom)cards.scrollTop+=bottom-viewBottom
  return header
}

function ruleTopInset(cards){
  return cards.getBoundingClientRect().top+cards.clientTop+parseFloat(getComputedStyle(cards).paddingTop)
}

function scrollRuleToTop(i){
  const cards=$('cards'),header=$('rule-toggle-'+i)
  if(!cards||!header)return
  const card=header.closest('.rule-card'),last=cards.lastElementChild
  const style=getComputedStyle(cards)
  const top=card.getBoundingClientRect().top
  const inset=parseFloat(style.paddingTop)
  const offset=cards.scrollTop+top-ruleTopInset(cards)
  // Give the final cards enough room to reach the same top inset.
  const remaining=last.getBoundingClientRect().bottom-top+parseFloat(getComputedStyle(last).marginBottom)
  const tail=Math.max(0,Math.ceil(cards.clientHeight-inset-parseFloat(style.paddingBottom)-remaining))
  cards.style.setProperty('--rule-scroll-tail',tail+'px')
  cards.scrollTop=offset
  return header
}

function wireSpeciesSearch(previous){
  const picker=$('species-search'),input=$('q'),results=$('results')
  const close=()=>results.replaceChildren()
  const show=()=>{
    const term=input.value.trim().toLowerCase()
    const matches=speciesIndices.filter(i=>full[i].toLowerCase().includes(term))
    results.innerHTML=matches.map(i=>`<button type="button" data-species-index="${i}" onclick="chooseSpecies(${i})">${full[i]}</button>`).join('')||'<p role="status">No species found.</p>'
    results.scrollTop=0
  }
  input.onfocus=input.oninput=show
  input.onclick=()=>{if(!results.hasChildNodes())show()}
  picker.onfocusout=event=>{
    if(event.relatedTarget&&!picker.contains(event.relatedTarget))close()
  }
  picker.onkeydown=event=>{
    if(event.key==='Escape'&&results.hasChildNodes()){
      event.preventDefault()
      input.focus({preventScroll:true})
      close()
    }else if(event.target===input&&!event.isComposing&&event.key==='Enter'){
      event.preventDefault()
      results.querySelector('button')?.click()
    }else if(event.target===input&&event.key==='ArrowDown'){
      if(!results.hasChildNodes())show()
      const option=results.querySelector('button')
      if(option){
        event.preventDefault()
        option.focus()
      }
    }
  }
  if(previous){
    input.value=previous.value
    input.focus({preventScroll:true})
    if(!previous.open)close()
    results.scrollTop=previous.scrollTop
    if(previous.index!==undefined)results.querySelector(`[data-species-index="${previous.index}"]`)?.focus({preventScroll:true})
  }
}

function setViewsOpen(open) {
  viewsButton.setAttribute('aria-expanded',open)
  nav.hidden=wide&&!open
}
viewsButton.onclick=()=>{
  viewsButton.focus()
  setViewsOpen(nav.hidden)
}
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#species-search'))$('results')?.replaceChildren()
})
document.addEventListener('click',event=>{
  if(wide&&!nav.hidden&&!viewMenu.contains(event.target))setViewsOpen(false)
})
viewMenu.addEventListener('focusout',event=>{
  if(wide&&!nav.hidden&&event.relatedTarget&&!viewMenu.contains(event.relatedTarget))setViewsOpen(false)
})
viewMenu.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!nav.hidden){
    event.preventDefault()
    setViewsOpen(false)
    viewsButton.focus()
  }
})
nav.innerHTML=names.map((name,i)=>`<button type="button"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[i]}"/></svg>${name}</button>`).join('')
const viewButtons=Array.from(nav.querySelectorAll('button'))
viewButtons.forEach((button,i)=>button.onclick=()=>{
  if(wide){
    setViewsOpen(false)
    viewsButton.focus()
  }
  navigate(names[i])
})

function updateNavigation() {
  const host=wide?viewMenu:$('app')
  if(nav.parentElement!==host){
    host.append(nav)
    nav.setAttribute('aria-label',wide?'Menu':'Bottom navigation')
    setViewsOpen(false)
  }
  viewButtons.forEach((button,i)=>{
    const current=names[i]===page
    button.classList.toggle('on',current)
    if(current)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  })
}
window.showAlerts=()=>{
  const rows=alerts?.map(alert=>'<p>Area '+escape(alert.areaId)+' · '+escape(alert.title)+'</p>').join('')
  const empty=alerts===null ? 'Alerts are unavailable.' : 'No alerts to display.'
  dialog('Emergency alerts', rows||'<p>'+empty+'</p>')
}
window.rule=i=>{
  const id='rule-toggle-'+i
  const previousHeader=$(id)
  const top=previousHeader.getBoundingClientRect().top
  const wasAtTop=Math.abs(previousHeader.closest('.rule-card').getBoundingClientRect().top-ruleTopInset($('cards')))<=1
  const switchingSpecies=s!==i
  expandedRule=expandedRule===i ? null : i
  s=i
  refresh()
  const header=$(id)
  if(switchingSpecies||wasAtTop)scrollRuleToTop(i)
  else $('cards').scrollTop+=header.getBoundingClientRect().top-top
  header.focus({preventScroll:true})
}
function ruleCard(i){
  const expanded=expandedRule===i
  const limit=limits[a]?.[i]
  const snapshot=snapshotRules?.[a]?.[i]
  const species=fish[i]
  const beach=isBeachSpecies(species)
  const razorClams=species==='Razor Clams'
  const unavailable=usingSnapshot&&!loading&&(snapshotArchived||!snapshot)
  const season=seasonSummary(snapshot,snapshotArchived,unavailable)
  const ruleStatus=loading?'Loading rules…':table[a][i]===3?'Status unavailable':''
  const summary=snapshotArchived?'Archived rules — check official sources.':snapshot?.detail||''
  const summaryLimit=snapshotArchived?'':limit
  const ruleNotice=snapshotArchived
    ? 'This snapshot is archived. Check official sources for current status and limits.'
    : 'Rule details are unavailable for this area and species.'
  return `<div class="rule-card ${i===s?'selected':''}">
    <button class="${i===s?'active':''}" id="rule-toggle-${i}" aria-expanded="${expanded}" aria-controls="rule-detail-${i}" onclick="rule(${i})">
      <span class="line"><strong>${full[i]}${alertFor(i)?' <small class="S1">ALERT</small>':''}</strong>${badge(table[a][i])}</span>
      ${__STABLE__?'':`<span class="rule-summary">${sampleRules?'<span class="sample-label">Fictional sample</span>':''}${ruleStatus?`<span class="muted">${ruleStatus}</span>`:''}<span class="rule-season"><span>${escape(season.title)}</span><strong>${escape(season.text)}</strong></span>${season.missingOpening?'<span class="muted">Latest opening dates not supplied</span>':''}${summary?`<span class="rule-extract">${escape(summary)}</span>`:''}${summaryLimit?`<span class="rule-extract"><strong>Limit:</strong> ${escape(summaryLimit)}</span>`:''}</span>`}
      <span class="muted">${expanded?'Hide rule details ⌃':'Show rule details ⌄'}</span>
    </button>
    <div id="rule-detail-${i}" class="rule-detail" ${expanded?'':'hidden'}>
      <p>Marine Area ${areas[a]} · ${places[a]}</p>
      ${unavailable?`<p>${ruleNotice}</p>`:''}
      ${snapshot ? `<p><strong>Season</strong> ${escape(snapshot.season)}</p><p>${escape(snapshot.detail)}</p>` : ''}
      ${limit ? `<p><strong>Limit</strong> ${escape(limit)}</p>` : ''}
      ${!__STABLE__&&!sampleRules&&snapshot?.sourceUrl&&!beach?`<div class="rule-links">${[snapshot.sourceUrl,...(snapshot.additionalSourceUrls||[])].map((url,index)=>`<a href="${escape(url).replace(/"/g,'&quot;')}" target="_blank" rel="noopener">${index?'Additional source '+index:'Rule source'}</a>`).join('')}</div>`:''}
      ${beach&&(snapshot||unavailable) ? `<div class="rule-links">
        <a href="${razorClams?'https://wdfw.wa.gov/razorclams':'https://wdfw.wa.gov/places-to-go/shellfish-beaches'}" target="_blank" rel="noopener">${razorClams?'Confirmed razor clam digs':'Find a shellfish beach'}</a>
        <a href="https://fortress.wa.gov/doh/biotoxin/biotoxin.html" target="_blank" rel="noopener">Shellfish Safety Map</a>
      </div>` : unavailable?`<div class="rule-links"><a href="https://wdfw.wa.gov/fishing/regulations" target="_blank" rel="noopener">Current WDFW regulations</a></div>`:''}
    </div>
  </div>`
}
function map(){
const shownStatuses = new Set(table.map(row=>row[s]))
const legend = states.map((name,i)=>name && shownStatuses.has(i) ? `<i style="background:${fills[i]}"></i>${name}` : '').join('')
return `<div id="map"><div id="viewport" style="bottom:${wide?0:snap}%">
<div id="geo" aria-label="Washington marine map. Arrow keys pan, plus and minus zoom, Home resets." tabindex="0" role="region"></div>
<div id="actions"><div id="mapBtns"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Show your location" title="Show your location">⌖</button></div></div>
<div id="mapCredit"><span id="location-status" role="status"></span><span id="failed"></span>Approx. areas · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://map.openseamap.org/legend.php?lang=en&amp;page=license" target="_blank" rel="noopener">© OpenSeaMap</a></div></div>
<div id="tools"><div class="line"><div id="species-search"><input id="q" type="search" aria-label="Search species" aria-controls="results" placeholder="Search species…"><div id="results" class="dropdown-options" role="group" aria-label="Species results"></div></div><button style="background:#f59e0b;padding:10px" aria-label="Emergency alerts" onclick="showAlerts()">${alerts?.length ? "Alerts · "+alerts.length : "Alerts"}</button>
${wide?`<button id="rules-toggle" aria-label="Area rules" aria-controls="rules" aria-expanded="${rulesOpen}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/></svg>Rules</button>`:''}</div>
<div class="strip">${fish.slice(0,4).map((x,i)=>`<button class="${i===s?'picked':''}" onclick="chooseSpecies(${i})">${x}</button>`).join('')}</div>
${legend ? `<div id="legend">${legend}</div>` : ''}</div></div>
<section id="rules" aria-label="Area rules" style="height:${wide?100:snap}%" ${wide&&!rulesOpen?'inert':''}>
<div id="head">${wide?'':`<button class="handle" aria-label="Resize area rules" onclick="resizeSheet(${snap===88?18:snap===18?50:88})"></button>`}<h2>Marine Area ${areas[a]}</h2><small>${places[a]}</small></div>
<div id="cards">${speciesIndices.map(ruleCard).join('')}</div>${__STABLE__?'':`<footer class="rule-footer"><button type="button" class="fish-it" onclick="fishIt()">Fish it <span>· Log trip</span></button>${usingSnapshot?`<a class="sample-toggle" href="${sampleRules?'./':'?sample=1'}">${sampleRules?'Real rules':'Sample rules'}</a>`:''}</footer>`}</section>`
}
window.refresh=()=>{
const oldPicker=$('species-search'),oldResults=$('results'),focused=document.activeElement,oldCards=$('cards')
const previousSearch=page==='Map'&&oldPicker?.contains(focused)
  ? {value:$('q').value,open:oldResults.hasChildNodes(),scrollTop:oldResults.scrollTop,index:focused.dataset.speciesIndex}
  : null
const previousScroll=oldCards?.scrollTop??0
const previousTail=oldCards?.style.getPropertyValue('--rule-scroll-tail')??''
$('app').classList.toggle('wide',wide)
updateNavigation()
$('main').innerHTML=page==='Map'?map():'<div id="other">'+window.other(page,areas[a],fish[s],areas)+'</div>'
window.renderGeo({areas,a,s,states,table,visible:page==='Map',marineBoundaries,boundariesUnavailable})
if(page!=='Map')return
const cards=$('cards')
cards.style.setProperty('--rule-scroll-tail',previousTail)
cards.scrollTop=previousScroll
wireSpeciesSearch(previousSearch)
if(wide){
  const toggle=$('rules-toggle'),panel=$('rules')
  toggle.onclick=()=>{
    rulesOpen=!rulesOpen
    if(!rulesOpen&&panel.contains(document.activeElement))toggle.focus()
    panel.inert=!rulesOpen
    toggle.setAttribute('aria-expanded',rulesOpen)
  }
  return
}
const h=$('head'),sheet=$('rules')
h.onpointerdown=e=>{if(e.target.closest('button:not(.handle)'))return
let y=e.clientY,delta=0
h.onpointermove=v=>{delta=(y-v.clientY)*100/$('main').clientHeight;if(Math.abs(delta)>1){h.setPointerCapture(v.pointerId);sheet.style.height=Math.min(88,Math.max(18,snap+delta))+'%';$('viewport').style.bottom=sheet.style.height}}
h.onpointerup=h.onpointercancel=()=>{h.onpointermove=null;if(Math.abs(delta)>1){let n=snap+delta;snap=n<34?18:n>69?88:50;refresh()}else sheet.style.height=snap+'%'}}
}
narrowViewport.addEventListener('change',({matches})=>{
  wide=!matches
  refresh()
})
refresh()

const syncTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Los_Angeles', month:'short', day:'numeric', year:'numeric',
  hour:'numeric', minute:'2-digit', timeZoneName:'short',
})
const snapshotDateFormat = new Intl.DateTimeFormat('en-US', { dateStyle:'medium', timeZone:'UTC' })
function showDataSource(syncedAt, snapshotDate, { unavailable=false }={}) {
  const status = $('data-source')
  status.hidden = !snapshotDate && !syncedAt && !unavailable
  if(sampleRules){
    status.hidden=false
    status.textContent='SAMPLE RULES · Fictional example, not fishing guidance'
    return
  }
  if (!snapshotDate && !syncedAt) {
    status.textContent = unavailable ? 'Regulations unavailable' : ''
    return
  }
  const time = document.createElement('time')
  time.dateTime = snapshotDate || syncedAt
  time.textContent = snapshotDate
    ? snapshotDateFormat.format(new Date(snapshotDate))
    : syncTimeFormat.format(new Date(syncedAt))
  status.replaceChildren('WDFW regulation updated ', time)
}

async function reloadBoundaries() {
  if(marineBoundaries||boundariesLoading)return
  boundariesLoading=true
  boundariesUnavailable=false
  try {
    marineBoundaries=await loadMarineBoundaries()
  } catch {
    boundariesUnavailable=true
  } finally {
    boundariesLoading=false
    if(page==='Map')refresh()
  }
}

async function reloadRules() {
  showDataSource(null, null)
  loading=true
  table=unknownTable()
  alerts=null
  limits=[]
  snapshotRules=null
  snapshotArchived=false
  void reloadBoundaries()
  if(page==='Map')refresh()
  try {
    if(sampleRules){
      const result=illustrativeRules(areas,fish,unknownTable)
      table=result.table
      limits=result.limits
      snapshotRules=result.snapshotRules
      showDataSource(null,null)
      return
    }
    const result=await loadMap()
    table=result.table
    alerts=result.alerts
    limits=result.limits
    snapshotRules=result.snapshotRules
    snapshotArchived=result.archived
    showDataSource(result.syncedAt, result.snapshotDate)
    result.areaNames.forEach((name,i)=>{if(name)places[i]=escape(name)})
    result.speciesNames.forEach((name,i)=>{if(name)full[i]=escape(name)})
    speciesIndices=full.flatMap((_,i)=>i<originalSpeciesCount||result.speciesNames[i]?[i]:[])
    if(!speciesIndices.includes(s)){
      s=0
      expandedRule=null
    }
  } catch {
    if (usingSnapshot) showDataSource(null, null, {unavailable:true})
  } finally {
    loading=false
    if(page==='Map')refresh()
  }
}

reloadRules()
// Hide old decisions before requesting new evidence, including on resume.
const checkRefresh=()=>{
  if(sampleRules||document.hidden||loading)return
  if(Date.now()-lastRequest<300000 && queryDate===pacificDate())return
  lastRequest=Date.now()
  if($('pop').open && page==='Map')$('pop').close()
  reloadRules()
}
let lastRequest=Date.now()
setInterval(checkRefresh,1000)
document.addEventListener('visibilitychange',checkRefresh)
window.addEventListener('pageshow',checkRefresh)
