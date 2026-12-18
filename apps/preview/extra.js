import { FishIdentificationError, fetchFishIdGuide, fetchFishIdGuideImage, fishIdentificationAvailability, identifyFish } from '../../packages/api-client/index'
import { clearFishIdAccess, fishIdInviteToken, forgetFishIdAccess, hasRememberedFishIdInvite, isFishIdInviteChange } from './fish-id-access.js'
import {
  clearFishIdHistoryScope, clearHostedFishIdHistory, fishIdHistoryLimit, fishIdHistoryScope,
  makeFishIdThumbnail, readFishIdHistory,
  storeFishIdResult, storeFishIdSelection, storeFishIdThumbnail,
} from './fish-id-history'
import { tripHistory, leaveTrips } from './trip-history.js'
import {
  addCatch, catchClipTypes, catchLifeStages, catchSpecies, centimetersPerInch, clearCatches, deleteCatch,
  isCatchKey, isCatchLength, isCatchSalmon, minimumCatchInches, readCatchLengthUnit, readCatches, writeCatchLengthUnit,
} from './catch-storage'

(()=>{
let log=[],draft=null,catchMessage='',settingsMessage='',unitMessage='',current,area,species,areas
let metric=readCatchLengthUnit()==='cm'
let photoRecognitionEnabled=__FISH_ID_DEV__
let availabilityCheck,guideCheck,catalog,guideError,selectedGuide=-1
let selectedGuideGroup=0
const guideProfileId='fish-id-guide-profile'
const guideSpeciesId='fish-id-guide-species'
let guideImageLoad
const wdfwIndex='https://wdfw.wa.gov/species-habitats/species'
const salmonIdCard='https://wdfw.wa.gov/sites/default/files/2024-08/pacific-salmon-id-card-2024-4.pdf'
const rockfishIdCard='https://wdfw.wa.gov/sites/default/files/2025-03/rockfish-id-chart-2025.pdf'
const wdfwReproductionNotice='This is a reproduction of a Washington Department of Fish and Wildlife document and is not the official document or regulations of the Washington Department of Fish and Wildlife. The accuracy of the reproduction cannot be guaranteed by WDFW.'
const guideGroups=[
  {label:'Salmon',name:/\bsalmon\b/i},
  {label:'Rockfish',name:/\brockfish\b/i},
  {label:'Trout',name:/\btrout\b/i},
  {label:'Other'},
]
const imageTypes=['image/jpeg','image/png','image/webp']
const maxPhotoBytes=20_000_000
let photo=null,photoUrl='',recognition=null,matches=null,selectedMatch=null,photoMessage=''
const historyTime=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const historyPageSize=5
let recentIdentifications=[],activeIdentification=null,lastViewedIdentification=null,historyInvite
let identificationExpanded=false
let historyLoad
let visibleHistoryCount=historyPageSize
const escapeText=value=>{
  const element=document.createElement('span')
  element.textContent=value
  return element.innerHTML
}
const button=(title,action,active=false)=>`<button type="button" onclick="ang.${action}" class="${active?'on':''}">${title}</button>`
const heading=(sub,title,action='')=>`${sub?`<small>${sub}</small>`:''}<div class="line"><h2>${title}</h2>${action}</div>`
const expandChevron='<svg class="expand-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
const catchLengthUnits=[['in','Inches'],['cm','Centimeters']]
const displayedLength=new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
const length=inches=>`${displayedLength.format(metric?inches*centimetersPerInch:inches)} ${metric?'cm':'in'}`
const speciesLabel=species=>isCatchSalmon(species)?`${species} Salmon`:species==='Crab'?'Dungeness Crab':species

function dropdown(id,label,values,value,{name,placeholder=''}={}){
  const items=values.map(item=>typeof item==='string'?[item,item]:item)
  const selected=items.find(([choice])=>choice===value)
  return `<div class="dropdown" data-placeholder="${placeholder}">
<label id="${id}-label" for="${id}">${label}</label>
<button class="dropdown-toggle" id="${id}" type="button" aria-labelledby="${id}-label" aria-describedby="${id}-value" aria-controls="${id}-options" aria-expanded="false" onclick="ang.toggleDropdown(this)">
<span class="dropdown-value" id="${id}-value">${selected?.[1]??placeholder}</span>${expandChevron}
</button>
<div class="dropdown-options" id="${id}-options" role="group" aria-label="${label} options" hidden>
${items.map(([choice,text])=>`<button type="button" value="${choice}" aria-pressed="${choice===value}" onclick="ang.chooseDropdown(this)">
<span>${text}</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button>`).join('')}
</div>${name?`<input type="hidden" name="${name}" value="${selected?.[0]??''}">`:''}</div>`
}

function catchDraft(selectedSpecies,selectedArea){
  return {
    species:catchSpecies.includes(selectedSpecies)?selectedSpecies:catchSpecies[0],
    area:areas.includes(selectedArea)?selectedArea:areas[0],
    length:'',
    clipType:'',
    lifeStage:'',
  }
}

function readCatchDraft(form){
  const data=new FormData(form)
  const species=data.get('kind')
  const salmon=isCatchSalmon(species)
  return {
    species,
    area:data.get('zone'),
    length:data.get('len'),
    clipType:salmon?data.get('clipType')??'':'',
    lifeStage:salmon?data.get('lifeStage')??'':'',
  }
}

function setCatchMessage(message){
  catchMessage=message
  const feedback=document.getElementById('catch-message')
  if(feedback)feedback.textContent=message
}

function renderCatchList(){
  const list=document.getElementById('catch-list')
  if(list){
    const openRows=new Set(Array.from(list.querySelectorAll('details[open]'),row=>row.dataset.catchId))
    list.innerHTML=catchRows(openRows)
  }
}

window.addEventListener('storage',event=>{
  if(current==='Catch'&&(event.key===null||isCatchKey(event.key)))renderCatchList()
  if(!__FISH_ID_DEV__&&isFishIdInviteChange(event)){
    if(event.oldValue)void discardInviteHistory(event.oldValue)
    clearIdentificationHistory()
    if(current==='Fish ID'){
      clearFishIdAccess()
      window.ang.leaveFishId()
      navigate('Fish ID',area,species)
    }
  }
})

const openDropdown=()=>document.querySelector('.dropdown-toggle[aria-expanded="true"]')?.closest('.dropdown')

function setDropdownOpen(dropdown,open,returnFocus=false){
  const toggle=dropdown.querySelector('.dropdown-toggle')
  dropdown.querySelector('.dropdown-options').hidden=!open
  toggle.setAttribute('aria-expanded',open)
  if(returnFocus)toggle.focus()
}

function showDropdownValue(dropdown,selected){
  let label=dropdown.dataset.placeholder
  dropdown.querySelectorAll('.dropdown-options button').forEach(option=>{
    const pressed=option.value===selected
    option.setAttribute('aria-pressed',pressed)
    if(pressed)label=option.querySelector('span').textContent
  })
  dropdown.querySelector('.dropdown-value').textContent=label
  dropdown.querySelector('.dropdown-toggle').removeAttribute('aria-invalid')
}

function dismissOutsideDropdown(event){
  const dropdown=openDropdown()
  if(dropdown&&!dropdown.contains(event.target))setDropdownOpen(dropdown,false)
}

document.addEventListener('click',dismissOutsideDropdown)
document.addEventListener('focusin',dismissOutsideDropdown)
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return
  const dropdown=openDropdown()
  if(dropdown?.contains(event.target)){
    event.preventDefault()
    setDropdownOpen(dropdown,false,true)
  }
})

function clearPhoto(){
  recognition?.abort()
  if(photoUrl.startsWith('blob:'))URL.revokeObjectURL(photoUrl)
  photo=null
  photoUrl=''
  recognition=null
  photoMessage=''
  activeIdentification=null
  identificationExpanded=false
  return clearMatches()
}

function clearIdentificationHistory(){
  recentIdentifications=[]
  activeIdentification=null
  identificationExpanded=false
  lastViewedIdentification=null
  historyInvite=undefined
  historyLoad=undefined
  visibleHistoryCount=historyPageSize
}

function restoreIdentification(entry){
  clearPhoto()
  if(!entry||!hasPhotoAccess())return
  activeIdentification=lastViewedIdentification=entry
  identificationExpanded=true
  photoUrl=entry.thumbnail??(entry.photo?URL.createObjectURL(entry.photo):'')
  matches=entry.matches
  selectedMatch=entry.selectedMatch??topMatch(matches)
  photoMessage=identificationMessage(entry)
}

function topMatch(groups){
  return groups.reduce((best,[first])=>!best||first.confidence>best.confidence?first:best,null)
}

function matchMessage(groups){
  return groups.length? `${groups.length} fish detected.` :
    'No fish detected. Try a clearer photo with the whole fish visible.'
}

function identificationMessage(entry){
  return matchMessage(entry.matches)+(entry.saved===false?' This result is available in this tab until you refresh.':'')
}

async function discardInviteHistory(invite){
  const scope=await fishIdHistoryScope(invite,false)
  if(scope&&!hasRememberedFishIdInvite(invite))clearFishIdHistoryScope(scope)
}

async function loadIdentificationHistory(invite){
  const attempt=Symbol()
  historyLoad=attempt
  const scope=await fishIdHistoryScope(invite,__FISH_ID_DEV__)
  if(!scope||historyLoad!==attempt||current!=='Fish ID'||invite!==fishIdInviteToken())return
  if(!__FISH_ID_DEV__&&!hasRememberedFishIdInvite(invite))return
  const stored=readFishIdHistory(scope)
  if(!stored)return
  const byId=new Map(stored.map(entry=>[entry.id,{...entry,saved:true}]))
  for(const entry of recentIdentifications){
    if(!entry.saved||byId.has(entry.id))byId.set(entry.id,entry)
  }
  recentIdentifications=[...byId.values()]
    .sort((a,b)=>b.date.valueOf()-a.date.valueOf()||b.id.localeCompare(a.id)).slice(0,fishIdHistoryLimit)
  const hasActive=recentIdentifications.includes(activeIdentification)
  if(activeIdentification?!hasActive:!photo&&!photoMessage&&recentIdentifications.length){
    restoreIdentification(recentIdentifications[0])
    document.getElementById('fish-id-controls').innerHTML=photoControls()
    if(selectedMatch)openMatchProfile()
    else updateGuideProfile()
  }
  const activeIndex=recentIdentifications.indexOf(activeIdentification)
  if(activeIndex>=visibleHistoryCount)visibleHistoryCount=Math.ceil((activeIndex+1)/historyPageSize)*historyPageSize
  updateRecognition()
}

async function persistIdentification(entry,invite){
  const scope=await fishIdHistoryScope(invite,__FISH_ID_DEV__)
  if(!(__FISH_ID_DEV__||hasRememberedFishIdInvite(invite)))return
  entry.saved=Boolean(scope&&storeFishIdResult(scope,entry))
  if(!entry.saved&&entry===activeIdentification){
    photoMessage=identificationMessage(entry)
    updateRecognition()
  }
  const thumbnail=await makeFishIdThumbnail(entry.photo)
  entry.photo=null
  entry.thumbnail=thumbnail
  if(entry.saved&&thumbnail&&(__FISH_ID_DEV__||hasRememberedFishIdInvite(invite)))storeFishIdThumbnail(scope,entry.id,thumbnail)
}

async function persistIdentificationSelection(entry,invite){
  const scope=await fishIdHistoryScope(invite,__FISH_ID_DEV__)
  if(scope&&(__FISH_ID_DEV__||hasRememberedFishIdInvite(invite)))storeFishIdSelection(scope,entry)
}

function clearMatches(){
  const hadMatch=Boolean(selectedMatch)
  matches=null
  selectedMatch=null
  return hadMatch
}

async function checkHostedRecognition(){
  if(__FISH_ID_DEV__)return
  const controller=new AbortController()
  availabilityCheck=controller
  try{
    const availability=await fishIdentificationAvailability(
      AbortSignal.any([controller.signal,AbortSignal.timeout(4_000)]),
    )
    if(availabilityCheck===controller){
      photoRecognitionEnabled=availability.enabled&&availability.accessCodeRequired
    }
  }catch{
    // The guide is loaded separately from recognition availability.
  }finally{
    if(availabilityCheck===controller){
      availabilityCheck=undefined
      if(photoRecognitionEnabled)document.getElementById('fish-id-input').accept=imageTypes.join(',')
      document.getElementById('fish-id-actions').innerHTML=photoActions()
      updateRecognition()
    }
  }
}

function hasPhotoAccess(){
  return __FISH_ID_DEV__||Boolean(fishIdInviteToken())
}

function canChoosePhoto(){
  return hasPhotoAccess()&&photoRecognitionEnabled
}

function photoStatus(){
  if(!hasPhotoAccess())return 'Enter an invite code to use photo identification.'
  if(photoRecognitionEnabled||photoMessage)return photoMessage
  if(availabilityCheck)return 'Checking whether photo identification is available…'
  return 'Photo identification is unavailable. Use the WDFW species guide or reopen Fish ID to try again.'
}

function canIdentifyPhoto(){
  return canChoosePhoto()&&Boolean(photo)&&!recognition&&!activeIdentification
}

function submitDisabled(){
  return !canIdentifyPhoto()||Boolean(recognitionPhotoError(photo))
}

function updateRecognition(focusId){
  const status=document.getElementById('fish-id-status')
  if(!status)return
  status.textContent=photoStatus()
  const history=document.getElementById('fish-id-history')
  const activeElement=document.activeElement
  const resultFocus=history.contains(activeElement)&&activeElement.id
  history.innerHTML=identificationHistory()
  const input=document.getElementById('fish-id-input')
  input.disabled=!canChoosePhoto()
  input.closest('label').classList.toggle('locked',input.disabled)
  const submit=document.getElementById('fish-id-submit')
  if(submit)submit.disabled=submitDisabled()
  if(focusId||resultFocus)document.getElementById(focusId||resultFocus)?.focus({preventScroll:true})
}

function recognitionPhotoError(file){
  if(!imageTypes.includes(file.type)||!file.size)return 'Choose a readable JPEG, PNG, or WebP photo.'
  if(file.size>maxPhotoBytes)return 'Choose a photo that is 20 MB or smaller.'
  return ''
}

async function identifyPhoto(){
  if(!canIdentifyPhoto())return
  const invalidPhoto=recognitionPhotoError(photo)
  if(invalidPhoto){
    photoMessage=invalidPhoto
    updateRecognition('fish-id-input')
    return
  }
  const inviteToken=fishIdInviteToken()
  const controller=new AbortController()
  recognition=controller
  activeIdentification=null
  identificationExpanded=false
  document.getElementById('fish-id-controls').innerHTML=photoControls()
  if(clearMatches())updateGuideProfile()
  photoMessage='Identifying fish…'
  updateRecognition('fish-id-status')
  try{
    const {fish}=await identifyFish(photo,AbortSignal.any([controller.signal,AbortSignal.timeout(30_000)]),{inviteToken})
    if(recognition!==controller)return
    matches=fish.map(({matches:candidates})=>[...candidates].sort((a,b)=>b.confidence-a.confidence).slice(0,3))
    selectedMatch=topMatch(matches)
    photoMessage=matchMessage(matches)
    // History IDs must not depend on randomUUID support in the browser.
    const bytes=crypto.getRandomValues(new Uint8Array(16))
    bytes[6]=(bytes[6]&15)|64
    bytes[8]=(bytes[8]&63)|128
    const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('')
    const id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
    const entry={id,photo,matches,selectedMatch,date:new Date()}
    recentIdentifications=[entry,...recentIdentifications].slice(0,fishIdHistoryLimit)
    activeIdentification=lastViewedIdentification=entry
    identificationExpanded=true
    historyInvite=inviteToken
    photo=null
    void persistIdentification(entry,inviteToken).catch(()=>{
      entry.saved=false
      if(entry===activeIdentification){
        photoMessage=identificationMessage(entry)
        updateRecognition()
      }
    })
    document.getElementById('fish-id-controls').innerHTML=photoControls()
    // Guide rendering is optional and must not invalidate recognition.
    if(selectedMatch){
      try{openMatchProfile()}catch{ /* Keep the recognized matches visible. */ }
    }
  }catch(error){
    if(recognition!==controller)return
    const status=error instanceof FishIdentificationError?error.status:0
    if(status===403&&!__FISH_ID_DEV__){
      reopenInvite()
      return
    }
    else if(status===413)photoMessage='Choose a photo that is 20 MB or smaller.'
    else if(status===415)photoMessage='Choose a readable JPEG, PNG, or WebP photo.'
    else if(status===422)photoMessage='Choose a larger, clear photo of the fish.'
    else {
      if(!__FISH_ID_DEV__)photoRecognitionEnabled=false
      const nextStep=__FISH_ID_DEV__?'Try again or use the WDFW species guide below.':'Use the WDFW species guide or reopen Fish ID to try again.'
      photoMessage=(status===429
        ? 'Fish identification is busy or the service has reached its usage limit.'
        : 'Fish identification is unavailable.')+' '+nextStep
    }
  }finally{
    if(recognition===controller){
      recognition=null
      updateRecognition()
    }
  }
}

window.ang={
 identifyPhoto,
 showMoreIdentifications(){
   const next=recentIdentifications[visibleHistoryCount]
   if(!next)return
   visibleHistoryCount+=historyPageSize
   updateRecognition('fish-id-recent-'+next.id)
 },
 showIdentification(id){
   const entry=recentIdentifications.find(candidate=>candidate.id===id)
   if(!entry||!hasPhotoAccess())return
   if(entry===activeIdentification){
     identificationExpanded=!identificationExpanded
     updateRecognition('fish-id-recent-'+id)
     return
   }
   restoreIdentification(entry)
   document.getElementById('fish-id-controls').innerHTML=photoControls()
   updateRecognition('fish-id-recent-'+id)
   if(selectedMatch)openMatchProfile()
   else updateGuideProfile()
 },
 selectGuideGroup: updateGuideGroup,
 selectGuide(index){
   selectedGuide=index
   selectedMatch=null
   clearPressedMatch()
   updateGuideProfile()
 },
 toggleGuidePhotos(guide){
   if(!guide.isConnected)return
   if(guide.open)loadGuideImages()
   else clearGuideImages()
 },
 selectMatch(fishIndex,matchIndex){
   const match=matches?.[fishIndex]?.[matchIndex]
   if(!match)return
   if(match===selectedMatch){
     openMatchProfile(false)
     return
   }
   clearPressedMatch()
   selectedMatch=match
   if(activeIdentification){
     activeIdentification.selectedMatch=match
     void persistIdentificationSelection(activeIdentification,fishIdInviteToken())
   }
   document.getElementById('fish-id-match-'+fishIndex+'-'+matchIndex)?.setAttribute('aria-pressed','true')
   openMatchProfile()
 },
 upload(file){
   if(!file||!canChoosePhoto())return
   if(clearPhoto())updateGuideProfile()
   photoMessage=recognitionPhotoError(file)
   if(!photoMessage){
     photo=file
     photoUrl=URL.createObjectURL(file)
   }
   document.getElementById('fish-id-controls').innerHTML=photoControls()
   const focus=photo?'fish-id-submit':'fish-id-status'
   updateRecognition(focus)
 },
 leaveFishId(){
   if(current!=='Fish ID')return
   clearPhoto()
   historyLoad=undefined
   availabilityCheck?.abort()
   availabilityCheck=undefined
   guideCheck?.abort()
   guideCheck=undefined
   clearGuideImages()
   catalog=undefined
   guideError=false
   selectedGuide=-1
   selectedGuideGroup=0
   photoRecognitionEnabled=__FISH_ID_DEV__
   current=undefined
 },
 startCatch(){
   draft=catchDraft(species,area)
   setCatchMessage('')
   refresh()
   document.getElementById('catch-species')?.focus()
 },
 editCatch(form){
   draft=readCatchDraft(form)
   const fields=form.querySelector('#salmon-fields')
   const salmon=isCatchSalmon(draft.species)
   fields.hidden=!salmon
   fields.disabled=!salmon
   if(!salmon){
     for(const input of fields.querySelectorAll('input[type="hidden"]')){
       input.value=''
       showDropdownValue(input.closest('.dropdown'),'')
     }
   }
 },
 cancelCatch(){
   draft=null
   setCatchMessage('')
   refresh()
   document.getElementById('add-catch')?.focus()
 },
 remove(catchId,control){
   const row=control.closest('details')
   const focusRow=row.nextElementSibling||row.previousElementSibling
   try{
     deleteCatch(catchId)
   }catch{
     setCatchMessage('This catch could not be deleted. Try again when browser storage is available.')
     return
   }
   log=log.filter(entry=>entry.id!==catchId)
   setCatchMessage('')
   renderCatchList()
   const next=Array.from(document.querySelectorAll('#catch-list details')).find(entry=>entry.dataset.catchId===focusRow?.dataset.catchId)
   const focus=next?.querySelector('summary')||document.getElementById('add-catch')||document.getElementById('catch-species')
   focus?.focus()
 },
 save(form){
   draft=readCatchDraft(form)
   const salmon=isCatchSalmon(draft.species)
   const lengthInches=draft.length===''?undefined:Number(draft.length)/(metric?centimetersPerInch:1)
   if(!catchSpecies.includes(draft.species)||!areas.includes(draft.area)||
      (lengthInches!==undefined&&!isCatchLength(lengthInches))){
     setCatchMessage('Choose a species and area, and enter a valid catch length.')
     return
   }
   const validClip=catchClipTypes.includes(draft.clipType)
   if(salmon&&(!validClip||!catchLifeStages.includes(draft.lifeStage))){
     setCatchMessage(validClip?'Choose a life stage for this salmon.':'Choose a clip type for this salmon.')
     const trigger=document.getElementById(validClip?'catch-life-stage':'catch-clip-type')
     trigger.setAttribute('aria-invalid','true')
     trigger.focus()
     return
   }
   try{
     const entry=addCatch({
       species:draft.species,
       areaId:draft.area,
       lengthInches,
       origin:salmon?draft.clipType:undefined,
       lifeStage:salmon?draft.lifeStage:undefined,
     })
     log.unshift(entry)
   }catch{
     setCatchMessage('Couldn’t save this catch. Your entry is still here so you can try again.')
     return
   }
   this.cancelCatch()
 },
 toggleDropdown(trigger){
   const dropdown=trigger.closest('.dropdown')
   const previous=openDropdown()
   if(previous)setDropdownOpen(previous,false)
   if(previous!==dropdown)setDropdownOpen(dropdown,true)
   trigger.focus()
 },
 chooseDropdown(option){
   const dropdown=option.closest('.dropdown')
   const input=dropdown.querySelector('input[type="hidden"]')
   if(input){
     input.value=option.value
     showDropdownValue(dropdown,option.value)
     this.editCatch(input.form)
     setCatchMessage('')
   }else{
     try{
       metric=writeCatchLengthUnit(option.value)==='cm'
       unitMessage=''
     }catch{
       unitMessage='Couldn’t save the catch length preference. Your previous choice is still in use.'
     }
     showDropdownValue(dropdown,metric?'cm':'in')
     document.getElementById('unit-message').textContent=unitMessage
   }
   setDropdownOpen(dropdown,false,true)
 },
 deleteSavedCatches(){
   if(!confirm('Delete all catches saved in this browser?'))return
   try{
     clearCatches()
     log=[]
     settingsMessage='Saved catches deleted.'
   }catch{
     settingsMessage='Couldn’t delete all saved catches. Try again when browser storage is available.'
   }
   document.getElementById('settings-message').textContent=settingsMessage
 }
}

function photoPreview(){
  return photoUrl?`<div class="photo-preview"><img alt="Selected fish photo" src="${photoUrl}"></div>`:''
}

function photoControls(){
  return `<label class="upload${canChoosePhoto()?'':' locked'}">${photo||activeIdentification?'Change photo':'Choose photo'}<input id="fish-id-input" type="file" ${canChoosePhoto()?'':'disabled'} accept="${photoRecognitionEnabled?imageTypes.join(','):'image/*'}" onchange="ang.upload(this.files[0])"></label>
${photo&&!activeIdentification?photoPreview():''}
${photo?'<p id="fish-id-disclosure">Identify fish sends the original photo and any embedded metadata, including location if present, to Fishial.</p>':''}`
}

function photoActions(){
  return `${hasPhotoAccess()?'':'<button type="button" onclick="navigate(\'Fish ID\')">Enter invite code</button>'}
<form onsubmit="event.preventDefault();ang.identifyPhoto()">
<button id="fish-id-submit" class="on identify" type="submit" aria-describedby="fish-id-status fish-id-disclosure" ${submitDisabled()?'disabled':''}>Identify fish</button>
</form>`
}

function photoResults(){
  return matches?.length?`<h3>Possible matches</h3>
${matches.map((candidates,fishIndex)=>`<div class="box fish-match" role="group" aria-labelledby="fish-id-fish-${fishIndex}">
<h4 id="fish-id-fish-${fishIndex}">Fish ${fishIndex+1}</h4>
<ol>${candidates.map((match,matchIndex)=>`<li><button class="fish-match-choice${matchIndex===0?' fish-match-best':''}" id="fish-id-match-${fishIndex}-${matchIndex}"
type="button" aria-controls="${guideProfileId}" aria-pressed="${match===selectedMatch}" onclick="ang.selectMatch(${fishIndex},${matchIndex})">
<strong>${escapeText(match.commonName)}</strong>
<em>${escapeText(match.scientificName)}</em>
<span class="fish-match-detail">${Math.round(match.confidence*100)}% confidence
${matchIndex===0?'<span class="fish-match-top">Top match</span>':''}</span></button></li>`).join('')}</ol></div>`).join('')}`:''
}

function identificationHistory(){
  const emptyResults='<div id="fish-id-results"></div>'
  if(!hasPhotoAccess()||!recentIdentifications.length)return emptyResults
  return `<section class="box" id="fish-id-recent" aria-labelledby="fish-id-recent-heading">
  <h3 id="fish-id-recent-heading">Recent identifications</h3>
  <ul>${recentIdentifications.slice(0,visibleHistoryCount).map(entry=>{
    const open=entry===activeIdentification&&identificationExpanded
    const id=entry.id
    return `<li>
      <button type="button" id="fish-id-recent-${id}" class="${open?'on':''}" aria-expanded="${open}"
        aria-controls="fish-id-recent-details-${id}" data-id="${id}" onclick="ang.showIdentification(this.dataset.id)">
        <span>${escapeText(topMatch(entry.matches)?.commonName??'No matches')} · <time datetime="${entry.date.toISOString()}">${escapeText(historyTime.format(entry.date))}</time></span>
        ${expandChevron}
      </button>
      <div id="fish-id-recent-details-${id}"${open?'':' hidden'}>${open?`${photoPreview()}<div id="fish-id-results">${photoResults()}</div>`:''}</div>
    </li>`
  }).join('')}</ul>
  ${visibleHistoryCount<recentIdentifications.length?'<button type="button" onclick="ang.showMoreIdentifications()">Show more</button>':''}
  ${identificationExpanded?'':emptyResults}</section>`
}

function reopenInvite(){
  clearIdentificationHistory()
  forgetFishIdAccess()
  navigate('Map')
  navigate('Fish ID',area,species,{revoked:true})
}

async function loadSpeciesGuide(){
  const controller=new AbortController()
  guideCheck=controller
  try{
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(8_000)])
    const entries=await fetchFishIdGuide(signal,fishIdInviteToken())
    if(guideCheck!==controller)return
    catalog=entries
    const match=selectedMatch&&catalog[currentGuideIndex()]
    if(match)selectedGuideGroup=guideGroupIndex(match)
  }catch(error){
    if(guideCheck!==controller)return
    if(error instanceof FishIdentificationError&&error.status===403&&!__FISH_ID_DEV__){
      reopenInvite()
      return
    }
    guideError=true
  }finally{
    if(guideCheck===controller){
      guideCheck=undefined
      document.getElementById('fish-id-guide-options').innerHTML=guideShortcuts()
      updateGuideProfile()
    }
  }
}

const escapeAttribute=value=>escapeText(value).replace(/"/g,'&quot;')
const guideLink=(url,label)=>`<a href="${escapeAttribute(url)}" target="_blank" rel="noopener">${label}</a>`

function clearGuideImages(){
  const state=guideImageLoad
  if(!state)return
  guideImageLoad=undefined
  state.controller.abort()
  for(const img of state.images){
    const url=img.getAttribute('src')
    if(url){
      img.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
    img.hidden=true
  }
}

function loadGuideImages(){
  if(guideImageLoad||!document.getElementById('fish-id-guide')?.open)return
  const images=document.getElementById(guideProfileId)?.querySelectorAll('img[data-guide-asset]')
  if(!images?.length)return
  const controller=new AbortController()
  guideImageLoad={controller,images}
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(8_000)])
  const inviteToken=fishIdInviteToken()
  for(const img of images)void loadGuideImage(img,signal,controller.signal,inviteToken)
}

async function loadGuideImage(img,signal,cancel,inviteToken){
  const unavailable=img.nextElementSibling
  unavailable.hidden=true
  try{
    const image=await fetchFishIdGuideImage(img.dataset.guideAsset,signal,inviteToken)
    if(cancel.aborted||!img.isConnected)return
    const url=URL.createObjectURL(image)
    img.src=url
    await img.decode()
    if(!cancel.aborted&&img.isConnected)img.hidden=false
  }catch(error){
    if(cancel.aborted||!img.isConnected)return
    if(error instanceof FishIdentificationError&&error.status===403&&!__FISH_ID_DEV__){
      reopenInvite()
      return
    }
    const url=img.getAttribute('src')
    if(url){
      img.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
    unavailable.hidden=false
  }
}

function guidePhotos(photos){
  if(!photos?.length)return ''
  return `<div${photos.length>1?' class="guide-photos"':''}>
${photos.map(photo=>`<figure class="guide-image">
<img data-guide-asset="${escapeAttribute(photo.asset)}" alt="${escapeAttribute(photo.alt)}" hidden>
<p class="guide-image-status" hidden>Image unavailable.</p>
<figcaption>${photo.label?`<strong>${escapeText(photo.label)}</strong>`:''}
${photo.notes?`<p>${escapeText(photo.notes)}</p>`:''}
${guideLink(photo.sourceUrl,escapeText(photo.credit))}</figcaption></figure>`).join('')}
</div>`
}

function salmonCardProfile(entry){
  const card=entry.salmonCard
  const views=[['body','Full body'],['jaw','Jaw'],['tail','Tail']]
  return `<p class="guide-phase">Marine phase</p>
${guidePhotos(entry.photos)||`<dl>${views.map(([part,label])=>`<dt>${label}</dt><dd>${escapeText(card[part])}</dd>`).join('')}</dl>`}
<p>${guideLink(salmonIdCard+'#page=1','Full-body ID card')} · ${guideLink(salmonIdCard+'#page=2','Jaw and tail ID card')}</p>`
}

function rockfishCardProfile(entry){
  const profile=entry.rockfishProfile
  const page=['copper','quillback'].includes(profile.assetId)?2:1
  return `${guidePhotos(entry.photos)}
<p>${escapeText(profile.description)}</p>
<p>${guideLink(rockfishIdCard+'#page='+page,'WDFW Rockfish ID card')} · ${guideLink(entry.sourceUrl,'WDFW species profile')}</p>`
}

function guideProfile(entry){
  if(!entry)return ''
  const genericProfile=`${guidePhotos(entry.photos)}
<p>${escapeText(entry.traits)}</p>
${guideLink(entry.sourceUrl,'WDFW identification reference')}`
  return `<div class="box"><h3>${escapeText(entry.commonName)}</h3>
<em>${escapeText(entry.scientificName)}</em>
${entry.salmonCard?salmonCardProfile(entry):entry.rockfishProfile?rockfishCardProfile(entry):genericProfile}
${entry.photos?.length?`<details class="guide-notice"><summary>WDFW source notice</summary><p>${wdfwReproductionNotice}</p></details>`:''}</div>`
}

function clearPressedMatch(){
  document.querySelector('#fish-id-results .fish-match-choice[aria-pressed="true"]')?.setAttribute('aria-pressed','false')
}

function currentGuideIndex(){
  if(!selectedMatch)return selectedGuide
  const name=selectedMatch.scientificName.trim().toLowerCase()
  return catalog?.findIndex(entry=>entry.scientificName.trim().toLowerCase()===name)??-1
}

function currentGuideProfile(){
  const entry=catalog?.[currentGuideIndex()]
  if(entry)return guideProfile(entry)
  let message=''
  if(hasPhotoAccess()){
    if(guideError)message='The species guide is unavailable.'
    else if(!catalog)message='Loading species guide…'
    else if(selectedMatch)message='No WDFW guide entry is available for this match.'
    else if(!catalog.length)message='No guide entries are available.'
    else return ''
  }
  return `<p>${message} ${guideLink(wdfwIndex,'Browse WDFW species')}</p>`
}

function updateGuideProfile(){
  const profile=document.getElementById(guideProfileId)
  if(!profile)return
  clearGuideImages()
  profile.innerHTML=currentGuideProfile()
  const activeGuide=currentGuideIndex()
  document.getElementById(guideSpeciesId)?.querySelectorAll('button').forEach(button=>{
    if(Number(button.value)===activeGuide)button.setAttribute('aria-current','true')
    else button.removeAttribute('aria-current')
  })
  loadGuideImages()
}

function openMatchProfile(refreshProfile=true){
  document.getElementById('fish-id-guide').open=true
  const match=catalog?.[currentGuideIndex()]
  if(match)updateGuideGroup(guideGroupIndex(match))
  if(refreshProfile)updateGuideProfile()
}

function guideGroupIndex(entry){
  const index=guideGroups.findIndex(group=>group.name?.test(entry.commonName))
  return index===-1?guideGroups.length-1:index
}

function guideSpecies(){
  const activeGuide=currentGuideIndex()
  const choices=catalog.map((entry,index)=>{
    if(guideGroupIndex(entry)!==selectedGuideGroup)return ''
    return `<button type="button" value="${index}" ${index===activeGuide?'aria-current="true"':''} onclick="ang.selectGuide(${index})">${escapeText(entry.commonName)}</button>`
  }).join('')
  return choices||'<p>No species in this category.</p>'
}

function updateGuideGroup(index){
  const row=document.getElementById(guideSpeciesId)
  if(!row||index===selectedGuideGroup)return
  selectedGuideGroup=index
  document.querySelectorAll('#fish-id-guide-options .guide-shortcuts button').forEach(button=>{
    button.setAttribute('aria-pressed',Number(button.value)===index)
  })
  row.setAttribute('aria-label',`${guideGroups[index].label} species`)
  row.innerHTML=guideSpecies()
  row.scrollLeft=0
}

function guideShortcuts(){
  if(!catalog?.length)return ''
  const shortcuts=guideGroups.map((group,index)=>
    `<button type="button" value="${index}" aria-pressed="${index===selectedGuideGroup}" aria-controls="${guideSpeciesId}" onclick="ang.selectGuideGroup(${index})">${group.label}</button>`).join('')
  return `<div class="guide-shortcuts" role="group" aria-label="Species categories">${shortcuts}</div>
<div class="guide-species" id="${guideSpeciesId}" role="group" aria-label="${guideGroups[selectedGuideGroup].label} species">${guideSpecies()}</div>`
}

function identify(){
const guideOpen=document.getElementById('fish-id-guide')?.open??Boolean(selectedMatch)
return heading('','Fish ID','<b>Marine Area '+area+'</b>')+
`<div id="fish-id-controls">${photoControls()}</div>
<div id="fish-id-actions">${photoActions()}</div>
<div id="fish-id-status" tabindex="-1" role="status">${photoStatus()}</div>
<div id="fish-id-history">${identificationHistory()}</div>
<details class="box fish-guide" id="fish-id-guide" ontoggle="ang.toggleGuidePhotos(this)"${guideOpen?' open':''}>
<summary>WDFW species guide</summary><div id="fish-id-guide-options">${guideShortcuts()}</div>
<div id="${guideProfileId}" aria-live="polite">${currentGuideProfile()}</div>
</details>`
}

function catchRows(openRows=new Set()){
  let warning=''
  try{
    log=readCatches()
  }catch{
    warning='<p class="warn" role="status">Saved catches are unavailable in this browser right now.</p>'
  }
  const rows=log.map(entry=>`<details class="catch-row" data-catch-id="${entry.id}" ${openRows.has(entry.id)?'open':''}>
  <summary><span class="catch-summary"><strong>${speciesLabel(entry.species)}</strong><span>Area ${entry.areaId}${entry.origin?` · ${entry.origin}`:''}</span></span></summary>
  <div class="catch-detail">${entry.lengthInches!==undefined||entry.lifeStage||entry.clipType?`<div>
  ${entry.lengthInches!==undefined?`<p>Length <strong>${length(entry.lengthInches)}</strong></p>`:''}
  ${entry.lifeStage?`<p>Life stage <strong>${entry.lifeStage}</strong></p>`:''}
  ${entry.clipType?`<p>Recorded clip <strong>${entry.clipType}</strong></p>`:''}
  </div>`:''}
  <button type="button" onclick="ang.remove('${entry.id}',this)">Delete</button></div></details>`).join('')
  return warning+(rows||(!warning?'<p>No catches yet.</p>':''))
}

function catches(){
  const add=draft?'':'<button id="add-catch" class="on" type="button" onclick="ang.startCatch()">Add catch</button>'
  const minimum=metric?minimumCatchInches*centimetersPerInch:minimumCatchInches
  const salmon=isCatchSalmon(draft?.species)
  return (__STABLE__?'':tripHistory(area,species))+heading('','Catch Record',add)+`
<p class="catch-hint">Saved in this browser.</p>
${draft?`<form class="box" oninput="ang.editCatch(this)" onsubmit="event.preventDefault();ang.save(this)">
${dropdown('catch-species','Species',catchSpecies,draft.species,{name:'kind'})}
${dropdown('catch-area','Area',areas,draft.area,{name:'zone'})}
<fieldset id="salmon-fields" ${salmon?'':'hidden disabled'}>
${dropdown('catch-clip-type','Clip type',catchClipTypes,draft.clipType,{name:'clipType',placeholder:'Choose clip type'})}
${dropdown('catch-life-stage','Life stage',catchLifeStages,draft.lifeStage,{name:'lifeStage',placeholder:'Choose life stage'})}
</fieldset>
<label>Length (${metric?'cm':'in'}, optional)<input type="number" step="any" min="${minimum}" name="len" value="${draft.length}"></label>
<div class="catch-actions"><button class="on" type="submit">Save catch</button>${button('Cancel','cancelCatch()')}</div>
</form>`:''}
<p id="catch-message" class="warn" role="status">${catchMessage}</p>
<div id="catch-list">${catchRows()}</div>`
}
function license(){return heading('Washington','License & Catch Card')+`
<div class="box"><a class="license-sign-in" href="https://fishhunt.dfw.wa.gov/login" target="_blank" rel="noopener" aria-description="Opens in a new tab">Sign in to WDFW</a></div>`}
function settings(){
  const selected=metric?'cm':'in'
  return heading('','Settings')+`
<section class="box"><h3>Measurements</h3>
${dropdown('catch-length-toggle','Catch length',catchLengthUnits,selected)}
<p id="unit-message" class="warn" role="status">${unitMessage}</p></section>
<section class="box"><h3>Catch data</h3>
<button class="delete-catches" type="button" onclick="ang.deleteSavedCatches()">Delete saved catches</button>
<p id="settings-message" role="status">${settingsMessage}</p></section>`}
window.other=(name,a,s,availableAreas)=>{
areas=availableAreas
const changed=species!==s||area!==a;area=a;species=s
if(name!=='Fish ID')window.ang.leaveFishId()
if(name==='Fish ID'&&current!==name){
  const invite=fishIdInviteToken()
  if(!__FISH_ID_DEV__&&(!hasPhotoAccess()||historyInvite!==invite))clearIdentificationHistory()
  if(!hasPhotoAccess())clearHostedFishIdHistory()
  historyInvite=invite
  restoreIdentification(lastViewedIdentification)
  if(hasPhotoAccess()){
    void loadIdentificationHistory(invite)
    void checkHostedRecognition()
    void loadSpeciesGuide()
  }
}else if(name==='Fish ID'&&changed){
  clearPhoto()
}
if(name==='Fish ID'){
  clearGuideImages()
  queueMicrotask(()=>{
    if(current!=='Fish ID')return
    loadGuideImages()
  })
}
if(name!=='Catch'){
  if(!__STABLE__)leaveTrips()
  draft=null
  catchMessage=''
}
current=name
return `<style>
.extra{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:#f6f9fc;color:#101c31;padding:20px 4% 60px;font:13px/1.5 system-ui;text-align:left}
.extra .wrap{max-width:690px;margin:auto}.extra small{color:#087871;text-transform:uppercase;letter-spacing:.08em;font-weight:800}.extra h2{font:bold 21px system-ui;margin:5px 0 14px;flex:1}.extra h3{font:bold 15px system-ui;margin:8px 0}.extra .line{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.extra button,.extra .upload{border:1px solid #dde4ea;border-radius:10px;background:#edf2f7;color:#152238;padding:9px 11px;margin:2px;cursor:pointer;font:bold 12px system-ui}.extra .on,.extra .upload{background:#087872;color:white}.extra .upload{display:block;position:relative;text-align:center;padding:13px}.extra .upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.extra .upload.locked,.extra .upload.locked input{cursor:default}.extra .upload.locked{opacity:.65}.extra .upload:focus-within{outline:2px solid blue}.extra .box{background:white;border:1px solid #dee6ed;border-radius:16px;padding:14px;margin:12px 0}.extra b{color:#096d62;background:#d1f7ed;padding:4px 7px;border-radius:8px;font-size:11px}.extra .warn{padding:12px;background:#fff6d9;color:#784411;border-radius:10px}.extra img{max-width:100%;max-height:210px}.extra progress{width:100%;accent-color:#087872;display:block;margin:8px 0}.extra hr{opacity:.23;margin:16px 0}.extra form label{display:block;margin:8px 0}.extra form input[type=number]{box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}
.extra .identify{min-height:44px;width:100%;margin:8px 0 0}.extra .identify:disabled{cursor:default;opacity:.65}.extra .photo-preview{display:grid;place-items:center;background:white;border:1px solid #dee6ed;border-radius:12px;margin-top:12px;padding:8px}.extra .photo-preview img{display:block;height:auto;object-fit:contain}.extra #fish-id-status:not(:empty){margin:10px 0}.extra .guide-phase{font-weight:700}.extra .guide-photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.extra .guide-photos .guide-image{margin:0}.extra .guide-photos .guide-image:first-child{grid-column:1/-1}.extra .guide-image{margin:12px 0}.extra .guide-photos figcaption p{margin:2px 0 0}.extra .guide-notice{font-size:11px;color:#475569;margin-top:8px}.extra .guide-notice summary{cursor:pointer}.extra .guide-image img{display:block;width:100%;height:auto;max-height:240px;object-fit:contain;object-position:center;border-radius:10px;background:#f6f9fc}.extra .guide-image figcaption{font-size:11px;margin-top:5px;overflow-wrap:anywhere}.extra .guide-photos figcaption{font-size:inherit}
.extra #fish-id-guide-options{--guide-panel-border:#80b7b0;--guide-panel-background:#d5eae7}
.extra .guide-shortcuts,.extra .guide-species{display:flex;gap:6px;overflow-x:auto}
.extra .guide-shortcuts{position:relative;z-index:1;padding:4px 4px 12px;scrollbar-width:none}
.extra .guide-shortcuts::-webkit-scrollbar{display:none}
.extra .guide-shortcuts button{position:relative;padding-inline:8px}
@media (max-width:360px){.extra .guide-shortcuts button{padding-inline:5px}}
.extra .guide-shortcuts button[aria-pressed="true"]::after{
  content:"";position:absolute;left:50%;bottom:-17px;width:10px;height:10px;
  transform:translateX(-50%) rotate(45deg);pointer-events:none;
  background:var(--guide-panel-background);border:solid var(--guide-panel-border);border-width:1px 0 0 1px;
}
.extra .guide-species{
  margin-top:-1px;padding:8px;border:1px solid var(--guide-panel-border);
  border-radius:12px;background:var(--guide-panel-background);
}
.extra .guide-shortcuts button,.extra .guide-species button{flex:none;white-space:nowrap;border-radius:30px;min-height:44px;margin:0}
.extra .guide-shortcuts button[aria-pressed="true"],.extra .guide-species button[aria-current="true"]{background:#087872;color:white}
.extra .guide-species p{margin:6px 0;color:#475569}
.extra .fish-guide summary{cursor:pointer;font-weight:700}.extra .fish-guide[open] summary{margin-bottom:10px}
.extra .fish-match h4{margin:0}.extra .fish-match ol{margin:8px 0 0;padding-inline-start:20px}.extra .fish-match li+li{margin-top:6px}
.extra #fish-id-recent>ul{list-style:none;padding:0;margin:7px 0 0}.extra #fish-id-recent>ul>li>button{width:100%;margin:2px 0;text-align:start}.extra #fish-id-recent>ul>li+li{margin-top:4px}
.extra .guide-image img[hidden]{display:none}
.extra .fish-match-choice{display:grid;gap:3px;width:100%;min-height:44px;margin:0;background:white;color:#101c31;text-align:start;overflow-wrap:anywhere}
.extra .fish-match-best{border-color:#bb873f;background:#fffaf0}
.extra .fish-match-choice:hover{border-color:#087872}
.extra .fish-match-choice[aria-pressed="true"]{border-color:#087872;background:#e8f9f6}
.extra .fish-match-choice:focus-visible{outline:2px solid #087872;outline-offset:2px}
.extra .fish-match-choice em,.extra .fish-match-detail{color:#475569;font-weight:400}
.extra .fish-match-detail{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
.extra .fish-match-top{border-radius:12px;padding:2px 7px;font-size:11px;font-weight:700;background:#fff1c7;color:#754718}
.extra .trip-form :is(select,textarea,input:not([type=file])){box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;border-radius:7px;background:white;color:#101c31;font:16px system-ui}.extra .trip-form textarea{resize:vertical}.extra .trip-form input[type=file]{display:block;max-width:100%;margin-top:6px}.extra .trip-counts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.extra .trip-actions{display:flex;gap:8px;margin-top:10px}.extra .trip-actions button{min-height:44px}.extra .trip-actions button:disabled{opacity:.5;cursor:default}.extra .trip-help{color:#475569;font-size:11px}.extra .trip-row{background:white;border:1px solid #dee6ed;border-radius:12px;margin:7px 0}.extra .trip-row summary{cursor:pointer;position:relative;padding:12px 14px;min-height:72px}.extra .trip-row summary:has(.trip-cover){padding-right:94px}.extra .trip-row-heading{display:inline-flex;flex-direction:column;vertical-align:middle;gap:3px}.extra .trip-row-heading span,.extra .trip-row-counts{font-size:12px;color:#475569}.extra .trip-row-counts{display:block;margin:4px 0 0 14px}.extra .trip-cover{position:absolute;right:10px;top:9px;width:70px;height:62px;object-fit:cover;border-radius:8px}.extra .trip-detail{padding:10px 12px;border-top:1px solid #dee6ed}.extra .trip-photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.extra .trip-photos figure{margin:0}.extra .trip-photos img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px}.extra .trip-photos button{margin-top:4px}.extra .trip-notes{overflow-wrap:anywhere;white-space:pre-wrap}
.extra .catch-hint{color:#475569;margin:0 0 12px}
.extra .dropdown{position:relative;width:min(100%,15rem);margin:8px 0}
.extra form .dropdown{width:100%}
.extra .dropdown>label{display:block;margin:0 0 4px}
.extra .dropdown-toggle,.extra .dropdown-options button,.extra #fish-id-recent>ul>li>button{display:flex;align-items:center;justify-content:space-between;gap:8px}
.extra .dropdown-toggle{width:100%;min-height:42px;margin:0;background:white;font-size:13px;text-align:left}
.extra .dropdown-toggle[aria-invalid="true"]{border-color:#b45309}
.extra .expand-chevron{flex:none}.extra [aria-expanded="true"]>.expand-chevron{transform:rotate(180deg)}
.extra .dropdown-options{position:absolute;z-index:1;top:calc(100% + 5px);inset-inline:0}
.extra .dropdown-options button[aria-pressed="false"] svg{visibility:hidden}
.extra .catch-actions{display:flex;gap:6px;align-items:center}
.extra #salmon-fields{border:0;margin:0;padding:0;min-width:0}
.extra .catch-row{background:white;border:1px solid #dee6ed;border-radius:12px;margin:7px 0}
.extra .catch-row summary{cursor:pointer;padding:10px 12px}
.extra .catch-summary{display:inline-flex;vertical-align:middle;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;width:calc(100% - 18px)}
.extra .catch-summary>span,.extra .catch-detail p{color:#475569}
.extra .catch-detail{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px 8px;border-top:1px solid #e2e8f0}
.extra .catch-detail p{margin:2px 0;overflow-wrap:anywhere}
.extra .catch-detail button{margin-left:auto}
.extra .license-sign-in{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:10px;background:#087872;color:white;font-weight:700;text-decoration:none}
.extra .license-sign-in:hover{text-decoration:underline}
.extra .license-sign-in:focus-visible{outline:2px solid #087872;outline-offset:3px}
.extra button.delete-catches{margin-left:0;border-color:#f2bac6;background:white;color:#9f1239}
.extra #catch-message:empty,.extra #settings-message:empty,.extra #unit-message:empty{margin:0;padding:0}
</style><div class="extra"><div class="wrap">${({'Fish ID':identify,Catch:catches,License:license,Settings:settings}[name]||settings)()}</div></div>`
}
})();
