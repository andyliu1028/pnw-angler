(()=>{
// Approximate demo footprints from packages/shared/src/mockMarineData.ts.
// Area 8-2 uses a separate illustration adjacent to the MA9 fixture.
const footprints=[
 [[48.14,-122.36],[48.24,-122.34],[48.22,-122.21],[48.04,-122.12],[47.96,-122.18]],
 [[48.18,-122.82],[48.14,-122.36],[47.96,-122.18],[47.78,-122.24],[47.78,-122.64],[47.88,-122.82]],
 [[47.78,-122.64],[47.78,-122.24],[47.66,-122.19],[47.49,-122.28],[47.49,-122.58],[47.58,-122.70]],
 [[47.49,-122.58],[47.49,-122.28],[47.34,-122.24],[47.2,-122.33],[47.18,-122.58],[47.34,-122.7]]
]
const centers=[[48.12,-122.24],[47.96,-122.56],[47.62,-122.45],[47.34,-122.47]]
const merc=(lat,lng)=>[(lng+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
let center=merc(47.71,-122.45),zoom,observer,previous,timer,frame
const cache=new Map()
window.renderGeo=({areas,a,s,states,table,visible})=>{
 observer?.disconnect();clearTimeout(timer);cancelAnimationFrame(frame)
 if(!visible)return
 const el=document.getElementById('geo'), actions=document.getElementById('actions'),warn=document.getElementById('failed')
 el.innerHTML='<svg aria-hidden="true"></svg><div id="tiles"></div><svg aria-hidden="true"></svg>'
 const [coast,tiles,overlay]=el.children
 let w,h,cx,cy
 const scale=()=>256*2**zoom
 const project=(lat,lng)=>merc(lat,lng).map((v,i)=>(v-center[i])*scale()+(i?cy:cx))
 const reset=()=>{center=merc(47.71,-122.45);zoom=clamp(Math.log2(Math.max(1,h-172)/1.15*360*.672/256),7.45,9.7);draw()}
 const position=([img,x,y,z])=>{
   const side=scale()/2**z
   img.style.cssText='width:'+Math.ceil(side+0.1)+'px;height:'+Math.ceil(side+0.1)+'px;left:'+Math.round(cx+x*side-center[0]*scale())+'px;top:'+Math.round(cy+y*side-center[1]*scale())+'px'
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
       cache.set(key,[img,x,y,z])
     }
     const item=cache.get(key)
     position(item);tiles.append(item[0])
   }
   for(const [key,[img]] of cache)if(!used.has(key)){img.remove();if(cache.size>45)cache.delete(key)}
   warn.textContent=tiles.querySelector('[hidden]')?'Tiles unavailable · ':''
 }
 function draw(){
   const low=merc(48.7,-123.6),high=merc(46.8,-121.4)
   center=center.map((v,i)=>clamp(v,low[i],high[i]))
   coast.innerHTML=window.drawCoast?.(project,w,h)||''
   for(const item of cache.values())if(item[0].parentNode===tiles)position(item)
   clearTimeout(timer);timer=setTimeout(loadTiles,100)
   const colors=['#089b77','#e99513','#495e79','#9653ce','#2563eb']
   const indices=[0,1,2,3].sort((i,j)=>Number(i===a)-Number(j===a))
   overlay.innerHTML=indices.map(i=>{
     const points=footprints[i].map(p=>project(...p).join(',')).join(' ')
     const color=colors[table[i][s]]
     return '<polygon data-zone="'+i+'" points="'+points+'" fill="'+color+'" fill-opacity="'+(i===a?.37:.22)+'" stroke="'+(i===a?'#102d42':color)+'" stroke-width="'+(i===a?2.7:1.6)+'"/>'
   }).join('')+indices.map(i=>{
     const [x,y]=project(...centers[i]),k=table[i][s],active=i===a
     const dx=(i===0?1:i===1?-1:0)*Math.max(0,35-.16*scale()/360)
     return `<g data-zone="${i}" transform="translate(${x+dx} ${y})">
      <rect x="-33" y="-16" width="66" height="32" rx="10" fill="${active?'#0f2237':'#ffffff'}" stroke="${active?'#fff':colors[k]}" stroke-width="1.5"/>
      <text text-anchor="middle" fill="${active?'white':'#122639'}" font-size="11" font-weight="700" y="-2">Area ${areas[i]}</text>
      <text text-anchor="middle" fill="${(active?['#72ebcc','#ffd278','#dee9f8','#e5c9ff','#bfdbfe']:['#04634e','#8a5003','#344960','#783db0','#1d4ed8'])[k]}" font-size="${k===4?7:8.5}" font-weight="700" y="10">${states[k].toUpperCase()}</text></g>`
   }).join('')
 }
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 function change(x,y,toX,toY,dz){
   const before=scale();zoom=clamp(zoom+dz,7.45,15)
   center[0]+=(x-cx)/before-(toX-cx)/scale()
   center[1]+=(y-cy)/before-(toY-cy)/scale()
   schedule()
 }
 function size(){
   w=el.clientWidth;h=el.clientHeight;cx=w/2;cy=(h+100)/2
   actions.hidden=h<228
   if(!zoom)return reset()
   if(previous!==a)center=merc(...centers[a])
   draw()
 }
 size();previous=a
 observer=new ResizeObserver(size);observer.observe(el)
 const buttons=actions.querySelectorAll('button')
 buttons[0].onclick=()=>change(cx,cy,cx,cy,1)
 buttons[1].onclick=()=>change(cx,cy,cx,cy,-1)
 buttons[2].onclick=reset
 const local=e=>{const b=el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 el.onwheel=e=>{e.preventDefault();const p=local(e);change(...p,...p,clamp(-e.deltaY*(e.deltaMode?.04:.003),-1,1))}
 el.onkeydown=e=>{
   const delta={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]}[e.key]
   if(delta)change(cx,cy,cx+delta[0],cy+delta[1],0)
   else if(['+','=','-','Home'].includes(e.key))buttons[e.key==='Home'?2:e.key==='-'?1:0].click()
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
   el.setPointerCapture(e.pointerId)
   start=local(e);touches.set(e.pointerId,start)
   zone=touches.size===1?e.target.closest('[data-zone]')?.dataset.zone:undefined
   document.getElementById('results').innerHTML=''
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
}
})()
