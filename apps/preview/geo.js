import { getBaseMapLayer } from '../../packages/shared/src/mapProjection'
import { getMarineAreaMarkers } from './marine-area-markers.js'

(()=>{
// Label anchors are approximate. The filled shapes use the simplified WDFW layer.
const labelAnchors={
 '1':[46.47,-124.78],
 '2':[47.03,-124.9],
 '2-1':[46.656,-124.004],
 '2-2':[46.93,-124.075],
 '3':[47.82,-124.9],
 '4':[48.36,-124.89],
 '5':[48.28,-124.12],
 '6':[48.23,-123.29],
 '7':[48.60,-123.087],
 '8-1':[48.30,-122.485],
 '8-2':[48.09,-122.367],
 '9':[47.96,-122.65],
 '10':[47.66,-122.40],
 '11':[47.37,-122.49],
 '12':[47.65,-122.895],
 '13':[47.195,-122.83],
}
// Area fills distinguish the geography independently of fishing status.
const areaFillColors={
 '1':'#8ab7de',
 '2':'#9dd2bd',
 '2-1':'#81caca',
 '2-2':'#c8b4db',
 '3':'#a9addc',
 '4':'#80bde8',
 '5':'#c3d6a2',
 '6':'#b2d4cc',
 '7':'#8bd4ab',
 '8-1':'#8fdae6',
 '8-2':'#a6b9d4',
 '9':'#5cc3ac',
 '10':'#66c6ef',
 '11':'#b4d5a5',
 '12':'#a7b6e7',
 '13':'#c3a9cc',
}
const merc=(lat,lng)=>[(lng+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
let currentBoundaries,mapBounds,minCenter,maxCenter,worldRings,worldBounds
function useBoundaries(boundaries) {
 if(currentBoundaries===boundaries)return
 currentBoundaries=boundaries
 const [west,south,east,north]=boundaries.bounds
 mapBounds={west:west-.6,south:south-.6,east:east+.6,north:north+.6}
 minCenter=merc(mapBounds.north,mapBounds.west)
 maxCenter=merc(mapBounds.south,mapBounds.east)
 worldRings=Object.fromEntries(Object.entries(boundaries.areas).map(([id,polygons])=>[
  id,polygons.flatMap(polygon=>polygon.map(ring=>ring.map(([lng,lat])=>merc(lat,lng)))),
 ]))
 worldBounds=Object.fromEntries(Object.entries(worldRings).map(([id,rings])=>{
  const bounds=[Infinity,Infinity,-Infinity,-Infinity]
  for(const ring of rings)for(const [x,y] of ring){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y)
    bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)
  }
  return [id,bounds]
 }))
}
const labelGap=4
const minZoom=5,maxZoom=15
const initialLocationZoom=11
const maxLocationAccuracy=10000 // Meters at the city-scale default zoom.
let center,zoom,observer,timer,frame,fitBounds=true
let locationRequested=false,allowInitialCenter=true,userLocation,redrawVisibleMap,previousArea
let locationRequestId=0,locationStatus='',cameraRevision=0
const cache=new Map()
const seaMarkTileUrl=getBaseMapLayer('nautical').urlForTile

function cancelPendingCenter() {
 allowInitialCenter=false
 cameraRevision++
}

// Pair shoreline crossings using the same even-odd rule as the SVG fill.
function waterCrossings(y,rings){
 const crossings=[]
 for(const ring of rings){
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const [xi,yi]=ring[i],[xj,yj]=ring[j]
     if((yi>y)!==(yj>y))crossings.push(xi+(y-yi)*(xj-xi)/(yj-yi))
   }
 }
 return crossings.sort((a,b)=>a-b)
}

function applyInitialLocation(width,height) {
 if(!allowInitialCenter||!userLocation||width<=0||height<=0)return
 cancelPendingCenter()
 fitBounds=false
 center=userLocation
 zoom=initialLocationZoom
}

function showLocationStatus(message) {
 locationStatus=message
 const status=document.getElementById('location-status')
 if(status)status.textContent=message
}

function requestLocation(recenter=false) {
 if(locationRequested&&!recenter)return
 locationRequested=true
 const requestId=++locationRequestId
 const requestedAt=cameraRevision
 const fail=(message)=>{
   if(requestId!==locationRequestId)return
   cancelPendingCenter()
   if(recenter)showLocationStatus(message)
 }
 if(recenter)showLocationStatus('Finding your location…')
 if(!navigator.geolocation){
   fail('Location is unavailable in this browser.')
   return
 }
 try {
   navigator.geolocation.getCurrentPosition(({coords})=>{
     if(requestId!==locationRequestId)return
     const {latitude,longitude,accuracy}=coords
     if(!Number.isFinite(accuracy)||accuracy<0||accuracy>maxLocationAccuracy){
       fail('Your location is too imprecise to center the map.')
       return
     }
     if(!(latitude>=mapBounds.south&&latitude<=mapBounds.north&&
       longitude>=mapBounds.west&&longitude<=mapBounds.east)){
       fail('Your location is outside this map’s coverage.')
       return
     }
     userLocation=merc(latitude,longitude)
     if(recenter&&cameraRevision===requestedAt){
       cancelPendingCenter()
       fitBounds=false
       center=userLocation
       zoom=Math.max(zoom,initialLocationZoom)
     }
     if(recenter)showLocationStatus('')
     redrawVisibleMap?.()
   },error=>fail(error.code===1?'Allow location access in your browser, then try again.':'Could not find your location. Try again.'),{timeout:15000})
 } catch {
   fail('Could not find your location. Try again.')
 }
}

window.renderGeo=({areas,a,s,states,table,visible,marineBoundaries,boundariesUnavailable})=>{
 observer?.disconnect();clearTimeout(timer);cancelAnimationFrame(frame)
 redrawVisibleMap=undefined
 if(previousArea!==undefined&&a!==previousArea)cancelPendingCenter()
 previousArea=a
 if(!visible)return
 const el=document.getElementById('geo'), actions=document.getElementById('actions'),warn=document.getElementById('failed')
 document.getElementById('location-status').textContent=locationStatus
 if(!marineBoundaries){
   actions.hidden=true
   warn.textContent=boundariesUnavailable?'Map boundaries unavailable · ':'Loading map boundaries… · '
   return
 }
 useBoundaries(marineBoundaries)
 const controls=[document.getElementById('mapBtns'),document.getElementById('mapCredit')]
 el.innerHTML='<svg aria-hidden="true"></svg><div id="tiles"></div><div id="sea-marks" aria-hidden="true"></div><svg aria-label="Marine areas"></svg>'
 const [coast,tiles,seaMarks,overlay]=el.children
 const markers=getMarineAreaMarkers(areas[a])
 let w,h,cx,cy
 const scale=()=>256*2**zoom
 const projectWorld=([x,y])=>[(x-center[0])*scale()+cx,(y-center[1])*scale()+cy]
 const project=(lat,lng)=>projectWorld(merc(lat,lng))
 function reset() {
   fitBounds=true
   const topPadding=Math.min(108,h*.30),bottomPadding=Math.min(30,h*.12)
   const width=Math.max(1,w-82)
   const height=Math.max(1,h-topPadding-bottomPadding)
   const bounds=areas.map(id=>worldBounds[id])
   const left=Math.min(...bounds.map(box=>box[0])),top=Math.min(...bounds.map(box=>box[1]))
   const right=Math.max(...bounds.map(box=>box[2])),bottom=Math.max(...bounds.map(box=>box[3]))
   const fitScale=Math.min(width/(right-left),height/(bottom-top))
   zoom=clamp(Math.log2(fitScale/256),minZoom,maxZoom)
   center=[(left+right)/2,(top+bottom)/2-(topPadding-bottomPadding)/2/scale()]
   draw()
 }
 const position=([img,x,y,z,seaMark])=>{
   const side=scale()/2**z
   const style='width:'+Math.ceil(side+0.1)+'px;height:'+Math.ceil(side+0.1)+'px;left:'+Math.round(cx+x*side-center[0]*scale())+'px;top:'+Math.round(cy+y*side-center[1]*scale())+'px'
   img.style.cssText=style
   seaMark.style.cssText=style
 }
 function loadTiles(){
   const z=Math.round(zoom),n=2**z,side=scale()/n
   const x0=Math.floor(center[0]*n-cx/side),y0=Math.floor(center[1]*n-cy/side)
   const used=new Set()
   for(let x=x0;x<=Math.floor(center[0]*n+(w-cx)/side);x++)
   for(let y=y0;y<=Math.floor(center[1]*n+(h-cy)/side);y++){
     const key=z+'/'+x+'/'+y
     used.add(key)
     if(!cache.has(key)){
       const img=new Image();img.alt='';img.draggable=false
       img.onerror=()=>{img.hidden=true;if(img.isConnected)document.getElementById('failed').textContent='Tiles unavailable · ' }
       img.src='https://tile.openstreetmap.org/'+key+'.png'
       const seaMark=new Image()
       seaMark.alt=''
       seaMark.draggable=false
       seaMark.onerror=()=>{seaMark.hidden=true}
       seaMark.src=seaMarkTileUrl(z,x,y)
       cache.set(key,[img,x,y,z,seaMark])
     }
     const item=cache.get(key)
     position(item);tiles.append(item[0])
     seaMarks.append(item[4])
   }
   for(const [key,[img,,,,seaMark]] of cache)if(!used.has(key)){
     img.remove()
     seaMark.remove()
     if(cache.size>45)cache.delete(key)
   }
   warn.textContent=tiles.querySelector('[hidden]')?'Tiles unavailable · ':''
 }
 function positionLabels(halfWidth,halfHeight,compact,focusedZone) {
   const mapBox=el.getBoundingClientRect()
   const toolBox=document.getElementById('tools').getBoundingClientRect()
   const reserve=controls.map(control=>control.getBoundingClientRect()).filter(box=>box.width&&box.height)
     .map(box=>({left:box.left-mapBox.left,right:box.right-mapBox.left,top:box.top-mapBox.top,bottom:box.bottom-mapBox.top}))
   const inset=halfWidth+labelGap,yInset=halfHeight+labelGap
   const labelSpacing=halfWidth*2+labelGap,labelRowSpacing=halfHeight*2+labelGap
   const maxY=h-yInset
   const minY=clamp(toolBox.bottom-mapBox.top+yInset,yInset,maxY)
   const tight=compact&&h<260
   const columns=tight?Array.from({length:Math.max(1,Math.floor((w-2*inset)/labelSpacing)+1)},(_,i)=>inset+i*labelSpacing):[]
   const fixedRows=tight?Array.from({length:Math.floor((maxY-minY)/labelRowSpacing)+1},(_,i)=>minY+i*labelRowSpacing):[]
   const placed=[]
   if(!fitBounds){
     const positions=Array(areas.length).fill(null)
     const order=new Set([...(focusedZone===undefined?[]:[Number(focusedZone)]),a,...areas.keys()])
     for(const index of order){
       const id=areas[index],rings=worldRings[id]
       const [anchorX,anchorY]=project(...labelAnchors[id])
       const [left,top,right,bottom]=worldBounds[id]
       const [screenLeft,screenTop]=projectWorld([left,top])
       const [screenRight,screenBottom]=projectWorld([right,bottom])
       const firstY=Math.max(minY,screenTop+0.5),lastY=Math.min(maxY,screenBottom-0.5)
       if(firstY>lastY||screenRight<inset||screenLeft>w-inset)continue
       const minDx=(anchorX-clamp(anchorX,Math.max(inset,screenLeft),Math.min(w-inset,screenRight)))**2
       const rows=[clamp(anchorY,firstY,lastY),(firstY+lastY)/2,firstY,lastY]
       for(let y=firstY+8;y<lastY;y+=8)rows.push(y)
       rows.sort((y1,y2)=>Math.abs(y1-anchorY)-Math.abs(y2-anchorY))
       let best=null,bestDistance=Infinity
       for(const y of rows){
         const dy=(y-anchorY)**2
         if(minDx+dy>=bestDistance)break
         const neighbors=placed.filter(label=>Math.abs(y-label.y)<labelRowSpacing)
         const blockers=reserve.filter(box=>y+yInset>box.top&&y-yInset<box.bottom)
         const crossings=waterCrossings(center[1]+(y-cy)/scale(),rings)
         const candidates=[anchorX,...neighbors.flatMap(label=>[label.x-labelSpacing,label.x+labelSpacing]),
           ...blockers.flatMap(box=>[box.left-inset,box.right+inset])]
         for(let i=0;i+1<crossings.length;i+=2){
           const lo=Math.max(inset,projectWorld([crossings[i],0])[0]+0.5)
           const hi=Math.min(w-inset,projectWorld([crossings[i+1],0])[0]-0.5)
           if(lo>hi)continue
           for(const candidate of candidates){
             const x=clamp(candidate,lo,hi),distance=(x-anchorX)**2+dy
             if(distance<bestDistance&&neighbors.every(label=>Math.abs(x-label.x)>=labelSpacing)&&
                blockers.every(box=>x+inset<=box.left||x-inset>=box.right)){
               best={x,y,anchorX:x,anchorY:y}
               bestDistance=distance
             }
           }
         }
       }
       if(best){
         positions[index]=best
         placed.push(best)
       }
     }
     return positions
   }
   return areas.map(id=>{
     const [anchorX,anchorY]=project(...labelAnchors[id])
     if(anchorX<0||anchorX>w||anchorY<0||anchorY>h)return {x:anchorX,y:anchorY,anchorX,anchorY}
     function availableX(y) {
       const neighbors=placed.filter(label=>Math.abs(y-label.y)<labelRowSpacing)
       const blockers=reserve.filter(box=>y+yInset>box.top&&y-yInset<box.bottom)
       const candidates=(tight?columns:[anchorX,...neighbors.flatMap(label=>[label.x-labelSpacing,label.x+labelSpacing]),
         ...blockers.flatMap(box=>[box.left-inset,box.right+inset])])
         .map(candidate=>clamp(candidate,inset,w-inset))
         .sort((a,b)=>Math.abs(a-anchorX)-Math.abs(b-anchorX))
       return candidates.find(candidate=>neighbors.every(label=>Math.abs(candidate-label.x)>=labelSpacing)&&
         blockers.every(box=>candidate+inset<=box.left||candidate-inset>=box.right))
     }

     const rows=(tight?fixedRows:[clamp(anchorY,minY,maxY),minY,maxY,
       ...placed.flatMap(label=>[label.y-labelRowSpacing,label.y+labelRowSpacing]),
       ...reserve.flatMap(box=>[box.top-yInset,box.bottom+yInset])])
       .filter(y=>y>=minY&&y<=maxY)
       .sort((a,b)=>Math.abs(a-anchorY)-Math.abs(b-anchorY))
     let x,y=anchorY
     for(const row of rows){
       x=availableX(row)
       if(x!==undefined){y=row;break}
     }
     const position={x:x??anchorX,y,anchorX,anchorY}
     placed.push(position)
     return position
   })
 }
 function draw(){
   center=center.map((v,i)=>clamp(v,minCenter[i],maxCenter[i]))
   coast.innerHTML=window.drawCoast?.(project,w,h)||''
   for(const item of cache.values())if(item[0].parentNode===tiles)position(item)
   clearTimeout(timer);timer=setTimeout(loadTiles,100)
   const colors=['#089b77','#e99513','#495e79','#94a3b8','#2563eb']
   const focusedZone=overlay.contains(document.activeElement) ? document.activeElement.dataset.zone : undefined
   const indices=areas.map((_,index)=>index).sort((i,j)=>Number(i===a)-Number(j===a))
   const compact=areas.length>8&&w<600&&zoom<9
   const halfWidth=compact?17:33,halfHeight=compact?12:16
   const labels=positionLabels(halfWidth,halfHeight,compact,focusedZone)
   overlay.innerHTML=indices.map(i=>{
     const area=areas[i]
     const selected=i===a
     const path=worldRings[area].map(ring=>
       'M'+ring.map(point=>projectWorld(point).map(value=>value.toFixed(1)).join(',')).join('L')+'Z'
     ).join('')
     const fill=areaFillColors[area]??'#55bedb'
     return `<path data-zone="${i}" ${selected?'data-selected':''} d="${path}" fill="${fill}" fill-rule="evenodd" fill-opacity="${selected?.82:.72}" stroke="none"/>`
   }).join('')+(markers.length?'<g class="wdfw-map-markers" aria-hidden="true"></g>':'')+indices.map(i=>{
     if(!labels[i])return ''
     const {x,y,anchorX,anchorY}=labels[i]
     return Math.abs(x-anchorX)>halfWidth||Math.abs(y-anchorY)>halfHeight
       ? `<path d="M${anchorX},${anchorY}L${x},${y}" stroke="${colors[table[i][s]]}" stroke-width="1.5" pointer-events="none"/>`
       : ''
   }).join('')+indices.map(i=>{
     if(!labels[i])return ''
     const {x,y}=labels[i],k=table[i][s],active=i===a
     const status=states[k]
     const statusText=!compact&&status
     const statusDot=compact&&status
     const statusColor=(active?['#72ebcc','#ffd278','#dee9f8','#e5c9ff','#bfdbfe']:['#04634e','#8a5003','#344960','#783db0','#1d4ed8'])[k]
     return `<g role="button" aria-label="Marine Area ${areas[i]}" ${status?`aria-description="${status}"`:''} aria-pressed="${active}" tabindex="0" data-zone="${i}" transform="translate(${x} ${y})">
      <rect x="-${halfWidth}" y="-${halfHeight}" width="${halfWidth*2}" height="${halfHeight*2}" rx="10" fill="${active?'#0f2237':'#ffffff'}" stroke="${active?'#fff':colors[k]}" stroke-width="1.5"/>
      ${statusDot?`<circle class="area-status-dot" cx="-11" cy="0" r="3" fill="${statusColor}"/>`:''}
      <text text-anchor="middle" fill="${active?'white':'#122639'}" font-size="11" font-weight="700" x="${statusDot?4:0}" y="${statusText?-2:4}">${compact?'':'Area '}${areas[i]}</text>
      ${statusText?`<text text-anchor="middle" fill="${statusColor}" font-size="${k===4?7:8.5}" font-weight="700" y="10">${statusText.toUpperCase()}</text>`:''}</g>`
   }).join('')
   if(markers.length){
     const group=overlay.querySelector('.wdfw-map-markers')
     const candidates=[]
     const occupied=labels.filter(Boolean).map(({x,y})=>[x-halfWidth,y-halfHeight,x+halfWidth,y+halfHeight])
     for(const {name,latitude,longitude} of markers){
       const [x,y]=project(latitude,longitude)
       const pin=document.createElementNS(overlay.namespaceURI,'circle')
       pin.setAttribute('cx',x)
       pin.setAttribute('cy',y)
       pin.setAttribute('r',4)
       group.append(pin)
       occupied.push([x-5,y-5,x+5,y+5])
       if(zoom>=9&&x>=0&&x<w&&y>=0&&y<h){
         const label=document.createElementNS(overlay.namespaceURI,'text')
         label.setAttribute('x',x+8)
         label.setAttribute('y',y+4)
         label.textContent=name
         group.append(label)
         candidates.push(label)
       }
     }
     const boxes=candidates.map(label=>label.getBBox())
     candidates.forEach((label,index)=>{
       const {x,y,width,height}=boxes[index]
       const box=[x-2,y-2,x+width+2,y+height+2]
       const [left,top,right,bottom]=box
       if(left<0||top<0||right>w||bottom>h||
         occupied.some(([l,t,r,b])=>left<r&&right>l&&top<b&&bottom>t))label.remove()
       else occupied.push(box)
     })
   }
   if(userLocation){
     const [x,y]=projectWorld(userLocation)
     const dot=document.createElementNS(overlay.namespaceURI,'circle')
     dot.setAttribute('role','img')
     dot.setAttribute('aria-label','Your location')
     dot.setAttribute('class','user-location')
     dot.setAttribute('cx',x)
     dot.setAttribute('cy',y)
     dot.setAttribute('r',7)
     overlay.append(dot)
   }
   if(focusedZone!==undefined)(overlay.querySelector(`g[data-zone="${focusedZone}"]`)||el).focus({preventScroll:true})
 }
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 function change(x,y,toX,toY,dz){
   cancelPendingCenter()
   fitBounds=false
   const before=scale();zoom=clamp(zoom+dz,minZoom,maxZoom)
   center[0]+=(x-cx)/before-(toX-cx)/scale()
   center[1]+=(y-cy)/before-(toY-cy)/scale()
   schedule()
 }
 function size(){
   w=el.clientWidth;h=el.clientHeight;cx=w/2;cy=h/2
   actions.hidden=h<228
   applyInitialLocation(w,h)
   if(fitBounds)return reset()
   draw()
 }
 size()
 observer=new ResizeObserver(size);observer.observe(el)
 const buttons=actions.querySelectorAll('button')
 buttons[0].onclick=()=>change(cx,cy,cx,cy,1)
 buttons[1].onclick=()=>change(cx,cy,cx,cy,-1)
 buttons[2].onclick=()=>requestLocation(true)
 const local=e=>{const b=el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 el.onwheel=e=>{e.preventDefault();const p=local(e);change(...p,...p,clamp(-e.deltaY*(e.deltaMode?.04:.003),-1,1))}
 el.onkeydown=e=>{
   const target=e.target.closest('g[data-zone]')
   if(target && ['Enter',' '].includes(e.key)){
     e.preventDefault()
     cancelPendingCenter()
     window.choose(Number(target.dataset.zone),s)
     document.querySelector(`#geo g[data-zone="${target.dataset.zone}"]`)?.focus()
     return
   }
   const delta={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]}[e.key]
   if(delta)change(cx,cy,cx+delta[0],cy+delta[1],0)
   else if(e.key==='Home'){cancelPendingCenter();reset()}
   else if(['+','=','-'].includes(e.key))buttons[e.key==='-'?1:0].click()
   else return
   e.preventDefault()
 }
 const touches=new Map()
 let start,zone
 function gesture(){
   const [x,y]=touches.values(),b=y||x
   return [(x[0]+b[0])/2,(x[1]+b[1])/2,Math.max(1,Math.hypot(x[0]-b[0],x[1]-b[1]))]
 }
 el.onpointerdown=e=>{
   if(e.button!==0)return
   cancelPendingCenter()
   el.setPointerCapture(e.pointerId)
   start=local(e);touches.set(e.pointerId,start)
   zone=touches.size===1?e.target.closest('[data-zone]')?.dataset.zone:undefined
 }
 el.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   const [x,y,d]=gesture(),p=local(e)
   if(touches.size===1&&zone!==undefined&&Math.hypot(p[0]-start[0],p[1]-start[1])<5)return
   zone=undefined;touches.set(e.pointerId,p)
   const [nx,ny,nd]=gesture()
   change(x,y,nx,ny,Math.log2(nd/d))
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
   if(!touches.delete(e.pointerId))return
   if(e.type==='pointerup'&&zone!==undefined)window.choose(Number(zone),s)
   zone=undefined
 }
 redrawVisibleMap=()=>{if(el.isConnected)size()}
 requestLocation()
}
})()
