import { FishIdentificationError, fishIdentificationAvailability, identifyFish } from '../../packages/api-client/index'

(()=>{
const fish=['Chinook','Coho','Pink']
const traits=['Dark gums • Spots on both tail lobes • Thick tail base','Pale gum line • Spots on upper tail lobe','Large oval spots • Small scales']
const names=['Chinook Salmon (King)','Coho Salmon (Silver)','Pink Salmon (Humpy)']
const kinds=[...fish,'Crab','Chum','Spot Shrimp']
let log=[],filter='Recent',id=0,metric=false,added=false,current,area,species,areas
let photoRecognitionEnabled=__FISH_ID_DEV__
let availabilityCheck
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
    if(availabilityCheck!==controller||!availability.enabled||!availability.accessCodeRequired)return
    photoRecognitionEnabled=true
    refresh()
  }catch{
    // The local comparison guide works without hosted recognition.
  }
}

function updateRecognition(focusId){
  const status=document.getElementById('fish-id-status')
  if(!status)return
  status.textContent=photoMessage
  document.getElementById('fish-id-results').innerHTML=photoResults()
  const submit=document.getElementById('fish-id-submit')
  if(submit)submit.disabled=Boolean(recognition)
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
  const accessCode=__FISH_ID_DEV__?undefined:document.getElementById('fish-id-invite')?.value.trim()
  if(!__FISH_ID_DEV__&&!/^[A-Za-z0-9_-]{43}$/.test(accessCode??'')){
    photoMessage='Enter your Fish ID invite code.'
    updateRecognition('fish-id-invite')
    return
  }
  const controller=new AbortController()
  recognition=controller
  matches=null
  photoMessage='Identifying fish…'
  let focusId
  updateRecognition('fish-id-status')
  try{
    const {fish}=await identifyFish(photo,AbortSignal.any([controller.signal,AbortSignal.timeout(30_000)]),accessCode)
    if(recognition!==controller)return
    matches=fish
    photoMessage=matches.length
      ? `${matches.length} fish detected.`
      : 'No fish detected. Try a clearer photo with the whole fish visible.'
  }catch(error){
    if(recognition!==controller)return
    const status=error instanceof FishIdentificationError?error.status:0
    if(status===403){
      photoMessage='That Fish ID invite code was not accepted.'
      focusId='fish-id-invite'
    }
    else if(status===413)photoMessage='Choose a photo that is 20 MB or smaller.'
    else if(status===415)photoMessage='Choose a readable JPEG, PNG, or WebP photo.'
    else if(status===422)photoMessage='Choose a larger, clear photo of the fish.'
    else if(status===429)photoMessage='Fish identification is busy or Preview has reached its usage limit. Use the salmon guide below or try again later.'
    else photoMessage='Fish identification is unavailable. Try again or use the salmon guide below.'
  }finally{
    if(recognition===controller){
      recognition=null
      updateRecognition(focusId)
    }
  }
}

window.ang={
 pick(i){id=i;refresh()},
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
${photo?`<div class="photo-preview"><img alt="Selected fish photo" src="${photoUrl}"></div>`:''}
${photo&&photoRecognitionEnabled?`
${__FISH_ID_DEV__?'':'<label class="fish-invite">Fish ID invite code<input id="fish-id-invite" type="password" maxlength="43" autocomplete="off" autocapitalize="none" spellcheck="false"></label>'}
<p id="fish-id-disclosure">Identify fish sends the original photo and any embedded metadata, such as location, to Fishial.AI.</p>
<button id="fish-id-submit" class="on identify" type="button" aria-describedby="fish-id-disclosure" onclick="ang.identifyPhoto()" ${recognition?'disabled':''}>Identify fish</button>`:''}`
}

function photoResults(){
  return matches?.length?`<h3>Possible matches</h3>
<p>Compare the markings and confirm the species before using it to check fishing rules.</p>
${matches.map((fish,i)=>`<div class="box fish-match"><h4>Fish ${i+1}</h4>
<ol>${fish.matches.map(match=>`<li><strong>${escapeText(match.commonName)}</strong>
<span>${Math.round(match.confidence*100)}% confidence</span><em>${escapeText(match.scientificName)}</em></li>`).join('')}</ol></div>`).join('')}`:''
}

function identify(){
return heading(photoRecognitionEnabled?'':'Salmon field guide','Fish ID','<b>Marine Area '+area+'</b>')+
`${photoRecognitionEnabled?'<h3>Identify from a photo</h3>':'<p>Compare your photo with the traits below. Your photo stays on this device.</p>'}
<div id="fish-id-controls">${photoControls()}</div>
<div id="fish-id-status" tabindex="-1" role="status">${photoMessage}</div>
<div id="fish-id-results">${photoResults()}</div>
${photoRecognitionEnabled?'<hr><h3>Salmon field guide</h3>':''}
${fish.map((v,i)=>button(v,'pick('+i+')',id===i)).join('')}
${id<0?'<p>Select a salmon species to compare its markings.</p>':`
<div class="box sea"><h3>${names[id]}</h3>${traits[id]}</div>
${button('View area rules',"go('Map')",true)+button('Log catch',"go('Catch')")}`}`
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
if(name==='Fish ID'&&current!==name)void checkHostedRecognition()
if(name!=='Catch')added=false
current=name
return `<style>
.extra{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:#f6f9fc;color:#101c31;padding:20px 4% 60px;font:13px/1.5 system-ui;text-align:left}
.extra .wrap{max-width:690px;margin:auto}.extra small{color:#087871;text-transform:uppercase;letter-spacing:.08em;font-weight:800}.extra h2{font:bold 21px system-ui;margin:5px 0 14px;flex:1}.extra h3{font:bold 15px system-ui;margin:8px 0}.extra .line{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.extra button,.extra .upload{border:1px solid #dde4ea;border-radius:10px;background:#edf2f7;color:#152238;padding:9px 11px;margin:2px;cursor:pointer;font:bold 12px system-ui}.extra .on,.extra .upload{background:#087872;color:white}.extra .upload{display:block;position:relative;text-align:center;padding:13px}.extra .upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.extra .upload:focus-within{outline:2px solid blue}.extra .box{background:white;border:1px solid #dee6ed;border-radius:16px;padding:14px;margin:12px 0}.extra .sea{background:linear-gradient(125deg,#0e192e,#115754);color:white;padding:20px}.extra b{color:#096d62;background:#d1f7ed;padding:4px 7px;border-radius:8px;font-size:11px}.extra .warn{padding:12px;background:#fff6d9;color:#784411;border-radius:10px}.extra .stats div{flex:1;text-align:center;padding:10px 0}.extra .stats strong{display:block;font-size:22px}.extra img{max-width:100%;max-height:210px}.extra progress{width:100%;accent-color:#087872;display:block;margin:8px 0}.extra hr{opacity:.23;margin:16px 0}.extra form label{display:block;margin:8px 0}.extra form input,.extra form select{box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}
.extra .identify{min-height:44px;width:100%;margin:0}.extra .identify:disabled{cursor:wait;opacity:.7}.extra .fish-invite{display:block;margin-top:12px}.extra .fish-invite input{box-sizing:border-box;display:block;width:100%;margin-top:4px;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}.extra .photo-preview{display:grid;place-items:center;background:white;border:1px solid #dee6ed;border-radius:12px;margin-top:12px;padding:8px}.extra .photo-preview img{display:block;height:auto;object-fit:contain}.extra #fish-id-status:not(:empty){margin:10px 0}.extra .fish-match h4{margin:0}.extra .fish-match ol{margin:5px 0 0;padding-left:20px}.extra .fish-match li{padding:5px 0;overflow-wrap:anywhere}.extra .fish-match li+li{border-top:1px solid #e2e8f0}.extra .fish-match span{margin-left:6px;color:#475569}.extra .fish-match em{display:block}
</style><div class="extra"><div class="wrap">${({'Fish ID':identify,Catch:catches,License:license,Settings:settings}[name]||settings)()}</div></div>`
}
})();
