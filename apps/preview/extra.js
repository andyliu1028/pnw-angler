(()=>{
const fish=['Chinook','Coho','Pink']
const traits=['Dark gums • Spots on both tail lobes • Thick tail base','Pale gum line • Spots on upper tail lobe','Large oval spots • Small scales']
const names=['Chinook Salmon (King)','Coho Salmon (Silver)','Pink Salmon (Humpy)']
const kinds=[...fish,'Crab','Chum','Spot Shrimp']
let log=[],filter='Recent',id=0,metric=false,added=false,photo='',current,area,species,areas
const button=(title,action,active=false)=>`<button type="button" onclick="ang.${action}" class="${active?'on':''}">${title}</button>`
const heading=(sub,title,action='')=>`<small>${sub}</small><div class="line"><h2>${title}</h2>${action}</div>`
const length=x=>metric?Math.round(x*25.4)/10+' cm':Math.round(x*10)/10+' in'
const choices=(arr,val)=>arr.map(v=>`<option ${v===val?'selected':''}>${v}</option>`).join('')
window.ang={
 pick(i){id=i;refresh()},
 upload(file){if(!file||!/^image\/[a-zA-Z0-9+.-]+$/.test(file.type))return;const reader=new FileReader();reader.onload=()=>{photo=reader.result;refresh()};reader.readAsDataURL(file)},
 go(n){added=n==='Catch';filter='Recent';navigate(n,area,current==='Fish ID'?fish[id]:species)},
 set(v){filter=v;added=false;refresh()},
 toggle(){added=!added;refresh()},
 remove(i){log.splice(i,1);refresh()},
 save(form){const d=new FormData(form);log.unshift([d.get('kind'),d.get('zone'),Number(d.get('len'))/(metric?2.54:1),d.get('result')==='Kept']);this.set('Recent')},
 units(v){metric=v;refresh()},
 reset(){if(confirm('Clear catch notes, photo and preferences for this session?')){log=[];id=0;photo='';metric=added=false;this.set('Recent')}}
}
function identify(){
return heading('Salmon field guide','Fish ID','<b>Marine Area '+area+'</b>')+
`<p>Compare your photo with the traits below. Your photo stays on this device.</p>
<label class="upload">${photo?'Change photo':'Choose photo'}<input type="file" accept="image/*" onchange="ang.upload(this.files[0])"></label>
${photo?`<div class="box"><img alt="Your fish" src="${photo}"></div>`:''}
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
if(name==='Fish ID'&&(current!==name||changed)){id=fish.indexOf(s);photo=''}
if(name!=='Catch')added=false
current=name
return `<style>
.extra{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:#f6f9fc;color:#101c31;padding:20px 4% 60px;font:13px/1.5 system-ui;text-align:left}
.extra .wrap{max-width:690px;margin:auto}.extra small{color:#087871;text-transform:uppercase;letter-spacing:.08em;font-weight:800}.extra h2{font:bold 21px system-ui;margin:5px 0 14px;flex:1}.extra h3{font:bold 15px system-ui;margin:8px 0}.extra .line{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.extra button,.extra .upload{border:1px solid #dde4ea;border-radius:10px;background:#edf2f7;color:#152238;padding:9px 11px;margin:2px;cursor:pointer;font:bold 12px system-ui}.extra .on,.extra .upload{background:#087872;color:white}.extra .upload{display:block;position:relative;text-align:center;padding:13px}.extra .upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.extra .upload:focus-within{outline:2px solid blue}.extra .box{background:white;border:1px solid #dee6ed;border-radius:16px;padding:14px;margin:12px 0}.extra .sea{background:linear-gradient(125deg,#0e192e,#115754);color:white;padding:20px}.extra b{color:#096d62;background:#d1f7ed;padding:4px 7px;border-radius:8px;font-size:11px}.extra .warn{padding:12px;background:#fff6d9;color:#784411;border-radius:10px}.extra .stats div{flex:1;text-align:center;padding:10px 0}.extra .stats strong{display:block;font-size:22px}.extra img{max-width:100%;max-height:210px}.extra progress{width:100%;accent-color:#087872;display:block;margin:8px 0}.extra hr{opacity:.23;margin:16px 0}.extra form label{display:block;margin:8px 0}.extra form input,.extra form select{box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}
</style><div class="extra"><div class="wrap">${({'Fish ID':identify,Catch:catches,License:license,Settings:settings}[name]||settings)()}</div></div>`
}
})();
