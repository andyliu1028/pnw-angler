import { FishIdentificationError, fetchFishIdGuide, fishIdentificationAvailability, identifyFish } from '../../packages/api-client/index'
import { fishIdInviteToken, forgetFishIdAccess } from './fish-id-access.js'
import { dialog } from './dialog.js'

(()=>{
const fish=['Chinook','Coho','Pink']
const traits=['Dark gums • Spots on both tail lobes • Thick tail base','Pale gum line • Spots on upper tail lobe','Large oval spots • Small scales']
const names=['Chinook Salmon (King)','Coho Salmon (Silver)','Pink Salmon (Humpy)']
const kinds=[...fish,'Crab','Chum','Spot Shrimp']
let log=[],filter='Recent',id=0,metric=false,added=false,current,area,species,areas
let photoRecognitionEnabled=__FISH_ID_DEV__
let availabilityCheck,guideCheck,catalog,guideError,selectedGuide=-1
const wdfwIndex='https://wdfw.wa.gov/species-habitats/species'
const salmonIdCard='https://wdfw.wa.gov/sites/default/files/2024-08/pacific-salmon-id-card-2024-4.pdf'
const rockfishIdCard='https://wdfw.wa.gov/sites/default/files/2025-03/rockfish-id-chart-2025.pdf'
const wdfwReproductionNotice='This is a reproduction of a Washington Department of Fish and Wildlife document and is not the official document or regulations of the Washington Department of Fish and Wildlife. The accuracy of the reproduction cannot be guaranteed by WDFW.'
const guideGroups=[
  {label:'Salmon',name:/\bsalmon\b/i},
  {label:'Rockfish',name:/\brockfish\b/i},
]
const imageTypes=['image/jpeg','image/png','image/webp']
const maxPhotoBytes=20_000_000
let photo=null,photoUrl='',recognition=null,matches=null,photoMessage=''
const escapeText=value=>{
  const element=document.createElement('span')
  element.textContent=value
  return element.innerHTML
}
const button=(title,action,active=false)=>`<button type="button" onclick="ang.${action}" class="${active?'on':''}">${title}</button>`
const heading=(sub,title,action='')=>`${sub?`<small>${sub}</small>`:''}<div class="line"><h2>${title}</h2>${action}</div>`
const length=x=>metric?Math.round(x*25.4)/10+' cm':Math.round(x*10)/10+' in'
const choices=(arr,val)=>arr.map(v=>`<option ${v===val?'selected':''}>${v}</option>`).join('')

function clearPhoto(){
  recognition?.abort()
  if(photoUrl)URL.revokeObjectURL(photoUrl)
  photo=null
  photoUrl=''
  recognition=null
  matches=null
  photoMessage=''
}

async function checkHostedRecognition(){
  if(__STABLE__||__FISH_ID_DEV__)return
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
      if(photoRecognitionEnabled){
        document.getElementById('fish-id-input').accept=imageTypes.join(',')
        if(photo)photoMessage=recognitionPhotoError(photo)
      }
      document.getElementById('fish-id-actions').innerHTML=photoActions()
      updateRecognition()
    }
  }
}

function photoStatus(){
  if(__STABLE__||photoRecognitionEnabled)return photoMessage
  if(availabilityCheck)return 'Checking whether photo identification is available…'
  return 'Photo identification is unavailable. Use the WDFW species guide or reopen Fish ID to try again.'
}

function submitDisabled(){
  return !photoRecognitionEnabled||!photo||Boolean(recognition||recognitionPhotoError(photo))
}

function updateRecognition(focusId){
  const status=document.getElementById('fish-id-status')
  if(!status)return
  status.textContent=photoStatus()
  document.getElementById('fish-id-results').innerHTML=photoResults()
  const topGuide=document.getElementById('fish-id-top-guide')
  if(topGuide)topGuide.innerHTML=topMatchGuide()
  const submit=document.getElementById('fish-id-submit')
  if(submit)submit.disabled=submitDisabled()
  if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})
}

function recognitionPhotoError(file){
  if(!imageTypes.includes(file.type)||!file.size)return 'Choose a readable JPEG, PNG, or WebP photo.'
  if(file.size>maxPhotoBytes)return 'Choose a photo that is 20 MB or smaller.'
  return ''
}

async function identifyPhoto(){
  if(!photoRecognitionEnabled||!photo||recognition)return
  const invalidPhoto=recognitionPhotoError(photo)
  if(invalidPhoto){
    photoMessage=invalidPhoto
    updateRecognition('fish-id-input')
    return
  }
  const inviteToken=fishIdInviteToken()
  const controller=new AbortController()
  recognition=controller
  matches=null
  photoMessage='Identifying fish…'
  updateRecognition('fish-id-status')
  try{
    const {fish}=await identifyFish(photo,AbortSignal.any([controller.signal,AbortSignal.timeout(30_000)]),{inviteToken})
    if(recognition!==controller)return
    matches=fish
    photoMessage=matches.length
      ? `${matches.length} fish detected.`
      : 'No fish detected. Try a clearer photo with the whole fish visible.'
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
    else if(status===429)photoMessage='Fish identification is busy or Preview has reached its usage limit. Use the WDFW species guide below or try again later.'
    else photoMessage='Fish identification is unavailable. Try again or use the WDFW species guide below.'
  }finally{
    if(recognition===controller){
      recognition=null
      updateRecognition()
    }
  }
}

window.ang={
 pick(i){id=i;refresh()},
 showGuideSpecies(groupIndex){
   if(!catalog?.length)return
   const group=guideGroups[groupIndex]
   const rows=catalog.map((entry,index)=>{
     if(group&&!group.name.test(entry.commonName))return ''
     return `<button class="item" type="button" ${index===selectedGuide?'aria-current="true"':''} onclick="ang.selectGuide(${index})">${escapeText(entry.commonName)}</button>`
   })
   dialog(group?group.label:'Select species',rows.join(''))
 },
 selectGuide(index){
   selectedGuide=index
   document.getElementById('fish-id-manual-entry').innerHTML=guideProfile(catalog[selectedGuide])
   document.getElementById('pop').close()
 },
 upload(file){
   if(!file)return
   if(!photoRecognitionEnabled&&!/^image\/[a-zA-Z0-9+.-]+$/.test(file.type))return
   clearPhoto()
   if(photoRecognitionEnabled)photoMessage=recognitionPhotoError(file)
   if(!photoMessage){
     photo=file
     photoUrl=URL.createObjectURL(file)
   }
   document.getElementById('fish-id-controls').innerHTML=photoControls()
   const focus=photo?photoRecognitionEnabled?'fish-id-submit':'fish-id-input':'fish-id-status'
   updateRecognition(focus)
 },
 identifyPhoto,
 leaveFishId(){
   if(current!=='Fish ID')return
   clearPhoto()
   availabilityCheck?.abort()
   availabilityCheck=undefined
   guideCheck?.abort()
   guideCheck=undefined
   catalog=undefined
   guideError=false
   selectedGuide=-1
   photoRecognitionEnabled=__FISH_ID_DEV__
   current=undefined
 },
 go(n){added=n==='Catch';filter='Recent';navigate(n,area,current==='Fish ID'?fish[id]:species)},
 set(v){filter=v;added=false;refresh()},
 toggle(){added=!added;refresh()},
 remove(i){log.splice(i,1);refresh()},
 save(form){const d=new FormData(form);log.unshift([d.get('kind'),d.get('zone'),Number(d.get('len'))/(metric?2.54:1),d.get('result')==='Kept']);this.set('Recent')},
 units(v){metric=v;refresh()},
 reset(){if(confirm('Clear catch notes, photo and preferences for this session?')){log=[];id=0;clearPhoto();metric=added=false;this.set('Recent')}}
}

function photoControls(){
  return `<label class="upload">${photo?'Change photo':'Choose photo'}<input id="fish-id-input" type="file" accept="${photoRecognitionEnabled?imageTypes.join(','):'image/*'}" onchange="ang.upload(this.files[0])"></label>
${photo?`<div class="photo-preview"><img alt="Selected fish photo" src="${photoUrl}"></div>`:''}`
}

function photoActions(){
  return `<form onsubmit="event.preventDefault();ang.identifyPhoto()">
${photoRecognitionEnabled?'<p id="fish-id-disclosure">Identify fish sends the original photo and any embedded metadata, such as location, to Fishial.AI.</p>':''}
<button id="fish-id-submit" class="on identify" type="submit" aria-describedby="${photoRecognitionEnabled?'fish-id-disclosure':'fish-id-status'}" ${submitDisabled()?'disabled':''}>Identify fish</button>
</form>`
}

function photoResults(){
  return matches?.length?`<h3>Possible matches</h3>
<p>Compare the markings and confirm the species before using it to check fishing rules.</p>
${matches.map((fish,i)=>`<div class="box fish-match"><h4>Fish ${i+1}</h4>
<ol>${fish.matches.map(match=>`<li><strong>${escapeText(match.commonName)}</strong>
<span>${Math.round(match.confidence*100)}% confidence</span><em>${escapeText(match.scientificName)}</em></li>`).join('')}</ol></div>`).join('')}`:''
}

function reopenInvite(){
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
      document.getElementById('fish-id-guide-options').innerHTML=manualGuide()
      document.getElementById('fish-id-top-guide').innerHTML=topMatchGuide()
    }
  }
}

const escapeAttribute=value=>escapeText(value).replace(/"/g,'&quot;')
const guideLink=(url,label)=>`<a href="${escapeAttribute(url)}" target="_blank" rel="noopener">${label}</a>`

function cardPhoto(path,alt){
  return `<img src="${escapeAttribute(import.meta.env.BASE_URL+'guide/'+path+'.jpg')}" alt="${escapeAttribute(alt)}" loading="lazy" decoding="async">`
}

function salmonCardProfile(entry){
  const card=entry.salmonCard
  const views=[['body','Full body'],['jaw','Jaw'],['tail','Tail']]
  return `<p class="guide-phase">Marine phase</p>
<div class="guide-photos">
${views.map(([part,label])=>`<figure class="guide-image">
${cardPhoto('salmon/'+card.assetId+'-'+part,entry.commonName+' '+label.toLowerCase())}
<figcaption><strong>${label}</strong><p>${escapeText(card[part])}</p></figcaption></figure>`).join('')}
</div>
<p>Photos by WDFW. ${guideLink(salmonIdCard+'#page=1','Full-body ID card')} · ${guideLink(salmonIdCard+'#page=2','Jaw and tail ID card')}</p>
<p class="guide-notice">${wdfwReproductionNotice}</p>`
}

function rockfishCardProfile(entry){
  const profile=entry.rockfishProfile
  const page=['copper','quillback'].includes(profile.assetId)?2:1
  return `${profile.assetId?`<figure class="guide-image">
${cardPhoto('rockfish/'+profile.assetId,entry.commonName)}
<figcaption>Photo by WDFW</figcaption></figure>`:''}
<p>${escapeText(profile.description)}</p>
<p>${guideLink(rockfishIdCard+'#page='+page,'WDFW Rockfish ID card')} · ${guideLink(entry.sourceUrl,'WDFW species profile')}</p>
${profile.assetId?`<p class="guide-notice">${wdfwReproductionNotice}</p>`:''}`
}

function guideProfile(entry){
  if(!entry)return ''
  const image=entry.image
  const genericProfile=`${image?`<figure class="guide-image">
<img src="${escapeAttribute(image.url)}" alt="${escapeAttribute(entry.commonName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
<figcaption>${guideLink(image.sourceUrl,escapeText(image.credit))}</figcaption></figure>`:''}
<p>${escapeText(entry.traits)}</p>
${guideLink(entry.sourceUrl,'WDFW identification reference')}`
  return `<div class="box"><h3>${escapeText(entry.commonName)}</h3>
<em>${escapeText(entry.scientificName)}</em>
${entry.salmonCard?salmonCardProfile(entry):entry.rockfishProfile?rockfishCardProfile(entry):genericProfile}</div>`
}

function topMatchGuide(){
  let top
  for(const fish of matches||[]){
    for(const match of fish.matches){
      if(!top||match.confidence>top.confidence)top=match
    }
  }
  if(!top)return ''
  const entry=catalog?.find(entry=>entry.scientificName.trim().toLowerCase()===top.scientificName.trim().toLowerCase())
  const fallback=guideError?'The species guide is unavailable.':catalog?'No WDFW guide entry is available for this match.':'Loading species guide…'
  return `<h3>Guide for top match</h3>${entry?guideProfile(entry):`<p>${fallback} ${guideLink(wdfwIndex,'Browse WDFW species')}</p>`}`
}

function manualGuide(){
  if(!catalog?.length){
    const message=guideError?'The species guide is unavailable.':catalog?'No guide entries are available.':'Loading species guide…'
    return `<p>${message} ${guideLink(wdfwIndex,'Browse WDFW species')}</p>`
  }
  const shortcuts=guideGroups.map((group,index)=>catalog.some(entry=>group.name.test(entry.commonName))
    ? `<button type="button" aria-haspopup="dialog" onclick="ang.showGuideSpecies(${index})">${group.label}</button>` : '').join('')
  const lingcod=catalog.findIndex(entry=>entry.scientificName.trim().toLowerCase()==='ophiodon elongatus')
  return `<div class="guide-shortcuts">${shortcuts}
${lingcod<0?'':`<button type="button" onclick="ang.selectGuide(${lingcod})">Lingcod</button>`}
<button class="dark" type="button" aria-haspopup="dialog" onclick="ang.showGuideSpecies()">More Species…</button></div>
<div id="fish-id-manual-entry">${guideProfile(catalog[selectedGuide])}</div>`
}

function salmonGuide(){
return `${fish.map((v,i)=>button(v,'pick('+i+')',id===i)).join('')}
${id<0?'<p>Select a salmon species to compare its markings.</p>':`
<div class="box sea"><h3>${names[id]}</h3>${traits[id]}</div>
${button('View area rules',"go('Map')",true)+button('Log catch',"go('Catch')")}`}`
}

function identify(){
const guideOpen=document.getElementById('fish-id-guide')?.open
return heading(__STABLE__?'Salmon field guide':'','Fish ID','<b>Marine Area '+area+'</b>')+
`${__STABLE__?'<p>Compare your photo with the traits below. Your photo stays on this device.</p>':'<h3>Identify from a photo</h3>'}
<div id="fish-id-controls">${photoControls()}</div>
${__STABLE__?'':`<div id="fish-id-actions">${photoActions()}</div>`}
<div id="fish-id-status" tabindex="-1" role="status">${photoStatus()}</div>
<div id="fish-id-results">${photoResults()}</div>
${__STABLE__?salmonGuide():`<section id="fish-id-top-guide" aria-live="polite">${topMatchGuide()}</section>
<details class="box fish-guide" id="fish-id-guide"${guideOpen?' open':''}>
<summary>WDFW species guide</summary><div id="fish-id-guide-options">${manualGuide()}</div>
</details>`}`
}
function catches(){
return heading('Personal log','Catch Record',button('Fish ID',"go('Fish ID')")+button(added?'Cancel':'+ Add','toggle()',true))+
(added?`<form class="box" onsubmit="event.preventDefault();ang.save(this)"><label>Species<select name="kind">${choices(kinds,species)}</select></label><label>Area<select name="zone">${choices(areas,area)}</select></label><label>Length (${metric?'cm':'in'})<input type="number" step="any" min=".1" name="len" required></label><label>Disposition<select name="result"><option>Released</option><option>Kept</option></select></label><button class="on" type="submit">Save note</button></form>`:'')+
`<div class="line stats">${[log.length,log.filter(r=>r[3]).length,new Set(log.map(r=>r[1])).size].map((v,i)=>`<div class="box"><strong>${v}</strong>${['Logged','Kept Notes','Areas'][i]}</div>`).join('')}</div>
${['Recent',...areas.map(a=>'Area '+a),...kinds].map(v=>button(v,`set('${v}')`,filter===v)).join('')}
<p>Notes clear on reload. Nothing is submitted to WDFW.</p>
${log.map(([s,a,l,k],i)=>filter==='Recent'||filter===s||filter==='Area '+a?`<div class="box"><div class="line"><strong>${s}${fish.includes(s)?' Salmon':''}</strong>Area ${a}${button('Delete','remove('+i+')')}</div>${length(l)} • ${k?'Kept':'Released'}</div>`:'').join('')||(log.length?'<p>No entries for this filter.</p>':'<p>No catches yet. Use + Add to start your log.</p>')}`
}
function license(){return heading('Washington','License & Catch Card')+`
<div class="box"><h3>No license connected</h3><p>Manage your fishing license and catch record card through WDFW.</p>
<a href="https://wdfw.wa.gov/licenses/fishing" target="_blank" rel="noopener">Open WDFW licensing ↗</a></div>`}
function settings(){return heading('App Preferences','Settings')+`
<div class="box"><h3>Measurement Units</h3>${button('Imperial (in, lb)','units(false)',!metric)+button('Metric (cm, kg)','units(true)',metric)}</div>
<div class="box"><h3>Session data</h3><p>Clear your catch notes, photo and measurement preferences.</p>${button('Reset session','reset()')}</div>`}
window.other=(name,a,s,availableAreas)=>{
areas=availableAreas
const changed=species!==s||area!==a;area=a;species=s
if(name!=='Fish ID')window.ang.leaveFishId()
if(name==='Fish ID'&&(current!==name||changed)){id=fish.indexOf(s);clearPhoto()}
if(name==='Fish ID'&&current!==name&&!__STABLE__){
  void checkHostedRecognition()
  void loadSpeciesGuide()
}
if(name!=='Catch')added=false
current=name
return `<style>
.extra{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:#f6f9fc;color:#101c31;padding:20px 4% 60px;font:13px/1.5 system-ui;text-align:left}
.extra .wrap{max-width:690px;margin:auto}.extra small{color:#087871;text-transform:uppercase;letter-spacing:.08em;font-weight:800}.extra h2{font:bold 21px system-ui;margin:5px 0 14px;flex:1}.extra h3{font:bold 15px system-ui;margin:8px 0}.extra .line{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.extra button,.extra .upload{border:1px solid #dde4ea;border-radius:10px;background:#edf2f7;color:#152238;padding:9px 11px;margin:2px;cursor:pointer;font:bold 12px system-ui}.extra .on,.extra .upload{background:#087872;color:white}.extra .upload{display:block;position:relative;text-align:center;padding:13px}.extra .upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.extra .upload:focus-within{outline:2px solid blue}.extra .box{background:white;border:1px solid #dee6ed;border-radius:16px;padding:14px;margin:12px 0}.extra .sea{background:linear-gradient(125deg,#0e192e,#115754);color:white;padding:20px}.extra b{color:#096d62;background:#d1f7ed;padding:4px 7px;border-radius:8px;font-size:11px}.extra .warn{padding:12px;background:#fff6d9;color:#784411;border-radius:10px}.extra .stats div{flex:1;text-align:center;padding:10px 0}.extra .stats strong{display:block;font-size:22px}.extra img{max-width:100%;max-height:210px}.extra progress{width:100%;accent-color:#087872;display:block;margin:8px 0}.extra hr{opacity:.23;margin:16px 0}.extra form label{display:block;margin:8px 0}.extra form input,.extra form select{box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}
.extra .identify{min-height:44px;width:100%;margin:8px 0 0}.extra .identify:disabled{cursor:default;opacity:.65}.extra .photo-preview{display:grid;place-items:center;background:white;border:1px solid #dee6ed;border-radius:12px;margin-top:12px;padding:8px}.extra .photo-preview img{display:block;height:auto;object-fit:contain}.extra #fish-id-status:not(:empty){margin:10px 0}.extra .guide-phase{font-weight:700}.extra .guide-photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.extra .guide-photos .guide-image{margin:0}.extra .guide-photos .guide-image:first-child{grid-column:1/-1}.extra .guide-image{margin:12px 0}.extra .guide-photos figcaption p{margin:2px 0 0}.extra .guide-notice{font-size:11px;color:#475569}.extra .guide-image img{display:block;width:100%;height:auto;max-height:240px;object-fit:contain;object-position:center;border-radius:10px;background:#f6f9fc}.extra .guide-image figcaption{font-size:11px;margin-top:5px;overflow-wrap:anywhere}.extra .guide-photos figcaption{font-size:inherit}.extra .guide-shortcuts{display:flex;flex-wrap:wrap;gap:6px}.extra .guide-shortcuts button{border-radius:30px;min-height:44px;margin:0}.extra .guide-shortcuts button.dark{background:#172034;color:white}.extra .fish-guide summary{cursor:pointer;font-weight:700}.extra .fish-guide[open] summary{margin-bottom:10px}.extra .fish-match h4{margin:0}.extra .fish-match ol{margin:5px 0 0;padding-left:20px}.extra .fish-match li{padding:5px 0;overflow-wrap:anywhere}.extra .fish-match li+li{border-top:1px solid #e2e8f0}.extra .fish-match span{margin-left:6px;color:#475569}.extra .fish-match em{display:block}
</style><div class="extra"><div class="wrap">${({'Fish ID':identify,Catch:catches,License:license,Settings:settings}[name]||settings)()}</div></div>`
}
})();
