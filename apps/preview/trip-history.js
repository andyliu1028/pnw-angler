import { snapshotSpecies } from '../../packages/regulations/src/snapshot-species'
import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas'
import { pacificDate } from './map-data'
import { deleteTrip, maxTripPhotos, readTrips, saveTrip, validTripPhoto } from './trip-storage'

const speciesNames=new Map(snapshotSpecies.map(({id,name})=>[id,name]))
const areaNames=new Map(washingtonMarineAreas.map(({id,name})=>[id,name]))
let draft=null,message=''
const escapeText=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
const option=(value,label,selected)=>`<option value="${escapeText(value)}"${selected?' selected':''}>${escapeText(label)}</option>`
const dateFormat=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'})
const displayDate=date=>dateFormat.format(new Date(date))
const photoGrid=(photos,editable=false)=>photos.length?`<div class="trip-photos">${photos.map((src,i)=>`<figure><img alt="Trip photo ${i+1}" src="${src}">${editable?`<button type="button" data-remove-photo="${i}" aria-label="Remove photo ${i+1}">Remove</button>`:''}</figure>`).join('')}</div>`:''

export function startTrip(area,species){
  draft={areaId:areaNames.has(area)?area:'9',speciesId:speciesNames.has(species)?species:'Chinook',date:pacificDate(),kept:0,released:0,notes:'',photos:[]}
  message=''
}
export function leaveTrips(){draft=null;message=''}

function formHtml(){
  if(!draft)return ''
  return `<form id="trip-form" class="box trip-form">
    <h3>New fishing trip</h3>
    <label>Trip date<input type="date" name="date" required value="${escapeText(draft.date)}"></label>
    <label>Marine area<select name="areaId">${[...areaNames].map(([id,name])=>option(id,`Area ${id} · ${name}`,id===draft.areaId)).join('')}</select></label>
    <label>Target species<select name="speciesId">${[...speciesNames].map(([id,name])=>option(id,name,id===draft.speciesId)).join('')}</select></label>
    <div class="trip-counts"><label>Kept<input name="kept" type="number" min="0" max="999" step="1" value="${escapeText(draft.kept)}" required></label><label>Released<input name="released" type="number" min="0" max="999" step="1" value="${escapeText(draft.released)}" required></label></div>
    <label>Trip photos<input id="trip-photo-input" type="file" accept="image/*" multiple></label><span class="trip-help">Up to ${maxTripPhotos} photos, resized and stored only in this browser.</span>
    <div id="trip-draft-photos">${photoGrid(draft.photos,true)}</div>
    <label>Notes (optional)<textarea name="notes" rows="3" maxlength="1000" placeholder="Bait, depth, weather, fishing conditions…">${escapeText(draft.notes)}</textarea></label>
    <div class="trip-actions"><button class="on" type="submit">Save trip</button><button type="button" data-trip-action="cancel">Cancel</button></div>
  </form>`
}

function renderRows(){
  let trips
  try{trips=readTrips()}catch{return '<p role="status">Fishing history is unavailable in this browser.</p>'}
  if(!trips.length)return '<p>No trips yet.</p>'
  return trips.map(trip=>`<details class="trip-row">
    <summary><span class="trip-row-heading"><strong>${escapeText(speciesNames.get(trip.speciesId))}</strong><span>${displayDate(trip.date)} · Area ${escapeText(trip.areaId)}</span></span><span class="trip-row-counts">${trip.kept} kept · ${trip.released} released${trip.photos.length?` · ${trip.photos.length} photo${trip.photos.length===1?'':'s'}`:''}</span>${trip.photos.length?`<img class="trip-cover" src="${trip.photos[0]}" alt="Trip photo thumbnail">`:''}</summary>
    <div class="trip-detail">${photoGrid(trip.photos)}${trip.notes?`<p class="trip-notes">${escapeText(trip.notes)}</p>`:''}<button type="button" data-delete-trip="${trip.id}">Delete trip</button></div>
  </details>`).join('')
}

export function tripHistory(area,species){
  queueMicrotask(()=>wireTripHistory(area,species))
  return `<section id="trip-history"><div class="line"><h2>Fishing history</h2>${draft?'':'<button class="on" type="button" data-trip-action="start">New trip</button>'}</div>
  <p class="catch-hint">Private journal saved in this browser. Clearing browser data removes it. Not an official catch card.</p>
  ${formHtml()}<p id="trip-message" role="status" class="warn"${message?'':' hidden'}>${escapeText(message)}</p>
  <div id="trip-list">${renderRows()}</div></section><hr>`
}

function setMessage(text){
  message=text
  const target=document.getElementById('trip-message')
  if(target){target.hidden=!text;target.textContent=text}
}

async function resizePhoto(file){
  if(!file.type.startsWith('image/')||file.size>20_000_000)throw new Error('Unsupported image')
  const url=URL.createObjectURL(file)
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>60_000_000)throw Error('Image too large')
    const canvas=document.createElement('canvas')
    const context=canvas.getContext('2d')
    if(!context)throw Error('Image unavailable')
    for(const size of [960,640,400]){
      const ratio=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight))
      canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio))
      context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height)
      context.drawImage(image,0,0,canvas.width,canvas.height)
      const result=canvas.toDataURL('image/jpeg',.72)
      if(validTripPhoto(result))return result
    }
    throw Error('Image cannot fit')
  }finally{URL.revokeObjectURL(url)}
}

function wireTripHistory(area,species){
  const section=document.getElementById('trip-history')
  if(!section)return
  section.onclick=event=>{
    const action=event.target.closest('[data-trip-action]')?.dataset.tripAction
    if(action==='start'){startTrip(area,species);refresh();return}
    if(action==='cancel'){leaveTrips();refresh();return}
    const remove=event.target.closest('[data-remove-photo]')?.dataset.removePhoto
    if(draft&&remove!==undefined){draft.photos.splice(Number(remove),1);document.getElementById('trip-draft-photos').innerHTML=photoGrid(draft.photos,true);return}
    const id=event.target.closest('[data-delete-trip]')?.dataset.deleteTrip
    if(id&&confirm('Delete this fishing trip and its photos?')){
      try{deleteTrip(id);document.getElementById('trip-list').innerHTML=renderRows();setMessage('Trip deleted.')}
      catch{setMessage('Could not delete the trip. Try again when browser storage is available.')}
    }
  }
  const form=document.getElementById('trip-form')
  if(!form||!draft)return
  const current=draft
  const fileInput=document.getElementById('trip-photo-input'),saveButton=form.querySelector('[type=submit]')
  form.oninput=()=>{
    const fields=new FormData(form)
    Object.assign(current,{date:fields.get('date'),areaId:fields.get('areaId'),speciesId:fields.get('speciesId'),kept:Number(fields.get('kept')),released:Number(fields.get('released')),notes:fields.get('notes')})
  }
  fileInput.onchange=async()=>{
    const files=Array.from(fileInput.files),capacity=maxTripPhotos-current.photos.length
    if(!files.length)return
    saveButton.disabled=true;fileInput.disabled=true;setMessage('Preparing photos…')
    let failures=0
    for(const file of files.slice(0,Math.max(0,capacity))){
      try{const photo=await resizePhoto(file);if(draft!==current||!form.isConnected)return;current.photos.push(photo)}catch{failures++}
    }
    if(draft!==current||!form.isConnected)return
    document.getElementById('trip-draft-photos').innerHTML=photoGrid(current.photos,true)
    fileInput.value='';fileInput.disabled=false;saveButton.disabled=false
    setMessage(failures?'Some photos could not be opened. Try another image.':files.length>capacity?`Only ${maxTripPhotos} photos can be saved per trip.`:'')
  }
  form.onsubmit=event=>{
    event.preventDefault()
    if(saveButton.disabled)return
    form.oninput()
    try{saveTrip(current)}catch{setMessage('Could not save trip. Browser storage may be full or unavailable. Remove a photo or try again.');return}
    draft=null;message='Trip saved.';refresh()
  }
}
