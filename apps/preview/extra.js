(()=>{
const fish=['Chinook','Coho','Pink'], areas=['9','10','11','8-2']
const traits=['Dark gums • Spots on both tail lobes • Thick tail base','Pale gum line • Spots on upper tail lobe','Large oval spots • Small scales']
const names=['Chinook Salmon (King)','Coho Salmon (Silver)','Pink Salmon (Humpy)']
const sample=()=>[['Chinook','9',26,true],['Coho','10',22,true],['Pink','9',18,true]]
let log=sample(),filter='Recent',id=0,metric=false,added=false,photo='',current,area,species
const button=(title,action,active=false)=>`<button type="button" onclick="ang.${action}" class="${active?'on':''}">${title}</button>`
const heading=(sub,title,action='')=>`<small>${sub}</small><div class="line"><h2>${title}</h2>${action}</div>`
const length=x=>metric?Math.round(x*25.4)/10+' cm':Math.round(x*10)/10+' in'
const choices=(arr,val)=>arr.map(v=>`<option ${v===val?'selected':''}>${v}</option>`).join('')
const notice='Unofficial prototype with approximate Puget Sound boundaries and sample data. Always verify current WDFW rules and emergency orders before fishing.'
window.ang={
 pick(i){photo='';id=i;refresh()},
 upload(file){if(!file||!/^image\/[a-zA-Z0-9+.-]+$/.test(file.type))return;const reader=new FileReader();reader.onload=()=>{photo=reader.result;refresh()};reader.readAsDataURL(file)},
 go(n){added=n==='Catch';filter='Recent';navigate(n,area,fish[id])},
 set(v){filter=v;added=false;refresh()},
 toggle(){added=!added;refresh()},
 remove(i){log.splice(i,1);refresh()},
 save(form){const d=new FormData(form);log.unshift([d.get('kind'),d.get('zone'),Number(d.get('len'))/(metric?2.54:1),d.get('result')==='Kept']);this.set('Recent')},
 units(v){metric=v;refresh()},
 notice(){window.notice()},
 reset(){if(confirm('Reset all sample records and preferences?')){log=sample();id=0;photo='';metric=added=false;this.set('Recent')}}
}
function identify(){
return heading('AI Fish Recognition • Unofficial aid','AI Fish ID','<b>Marine Area '+area+'</b>')+
`<label class="upload">↑ &nbsp; Upload Photo<input type="file" accept="image/*" onchange="ang.upload(this.files[0])"></label>
<p>Sample Specimens</p>${fish.map((v,i)=>button(v,'pick('+i+')',id===i&&!photo)).join('')}
<div class="box sea"><div class="line">Sample Specimen Preview <b>${photo?'Preview only':'92% Confidence'}</b></div>
${photo?`<img alt="Local preview" src="${photo}"><p>No image analysis is performed. Choose a sample above to see a simulated result.</p>`:`
<svg viewBox="0 0 320 110" role="img" aria-label="Illustrative salmon" style="display:block;width:100%;height:130px"><defs><linearGradient id="scaleFish" x2="0" y2="1"><stop stop-color="#244854"/><stop offset=".52" stop-color="${['#89adac','#a7c9dd','#dfafaa'][id]}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path fill="url(#scaleFish)" d="M20 58Q44 33 119 27L150 7 161 30Q215 36 246 50L297 20Q276 56 298 88L247 64Q217 70 191 75L210 91 177 80Q134 88 98 80L68 99 77 77Q30 72 20 58"/><circle cx="48" cy="50" r="4" fill="#0e1729"/><path stroke="#183e49" fill="none" d="M68 35Q85 51 67 75M21 59L46 63M89 56L127 68 97 69Z"/>${Array.from({length:34},(_,i)=>`<circle cx="${83+(i*47)%122}" cy="${35+(i*9)%13}" r="${id===2?2:1}" fill="#203b44"/>`).join('')}</svg>
<h3>${names[id]}</h3>${traits[id]}<p>Quick sample for testing • Mock AI Aid</p>`}</div>
${photo?'':`<h3>Candidate Matches & Confidence</h3>${[id,(id+1)%3,(id+2)%3].map((i,j)=>`<div class="box"><div class="line"><strong>${fish[i]} Salmon</strong><b>${[92,6,2][j]}%</b></div><progress value="${[92,6,2][j]}" max="100"></progress>${traits[i]}</div>`).join('')}<p class="warn">Simulated matches only. Confirm identification manually before relying on any rule.</p>${button('View area rules',"go('Map')",true)+button('Log catch',"go('Catch')")}`}`
}
function catches(){
return heading('Personal Log • Mock Data','Catch Record',button('AI Fish ID',"go('Fish ID')")+button(added?'Cancel':'+ Add','toggle()',true))+
(added?`<form class="box" onsubmit="event.preventDefault();ang.save(this)"><label>Species<select name="kind">${choices([...new Set([...fish,species])],species)}</select></label><label>Area<select name="zone">${choices(areas,area)}</select></label><label>Length (${metric?'cm':'in'})<input type="number" step="any" min=".1" name="len" required></label><label>Disposition<select name="result"><option>Released</option><option>Kept</option></select></label><button class="on" type="submit">Save note</button></form>`:'')+
`<div class="line stats">${[log.length,log.filter(r=>r[3]).length,new Set(log.map(r=>r[1])).size].map((v,i)=>`<div class="box"><strong>${v}</strong>${['Logged','Kept Notes','Areas'][i]}</div>`).join('')}</div>
${['Recent',...areas.map(a=>'Area '+a),...fish].map(v=>button(v,`set('${v}')`,filter===v)).join('')}
<p class="warn"><strong>Personal Notes Only</strong> • This demo log does not submit an official WDFW Catch Record Card. Changes last until reload.</p>
${log.map(([s,a,l,k],i)=>filter==='Recent'||filter===s||filter==='Area '+a?`<div class="box"><div class="line"><strong>${s}${fish.includes(s)?' Salmon':''}</strong>Area ${a}${button('Delete','remove('+i+')')}</div>${length(l)} • ${k?'Kept':'Released'} • Sample note</div>`:'').join('')||'<p>No entries for this filter.</p>'}`
}
function license(){return heading('Personal Reference • Mock Data','WA License & Catch Card')+`
<p class="warn"><strong>Non-Official Reference Note</strong> • Always carry your official WDFW license and catch record card. This sample is invalid for fishing.</p>
<div class="box sea">Washington Recreational License (Mock)<h2>Jordan Taylor</h2>WILD ID: WA-MOCK-4920-77<br>Catch Card #: CRC-PS-2026-0194<p><b>Active • 2026–27 • Demo</b></p><hr>Valid Window<p>Apr 1, 2026 – Mar 31, 2027</p>Residency<p>WA Resident (Mock)</p></div>
<h3>Listed Endorsements & Cards</h3><div class="box">Salmon catch record card • Sample<hr>Puget Sound crab endorsement • Sample</div>`}
function settings(){return heading('App Preferences','Settings')+`
<div class="box"><h3>Measurement Units</h3>${button('Imperial (in, lb)','units(false)',!metric)+button('Metric (cm, kg)','units(true)',metric)}</div>
<div class="box"><h3>Prototype Disclaimer & Data</h3><p>${notice}</p>${button('Open Notice','notice()')+button('Reset Mock Data','reset()')}</div>`}
window.other=(name,a,s)=>{
const changed=species!==s||area!==a;area=a;species=s
if(name==='Fish ID'&&(current!==name||changed)){id=Math.max(0,fish.indexOf(s));photo=''}
if(name!=='Catch')added=false
current=name
return `<style>
.extra{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:#f6f9fc;color:#101c31;padding:20px 4% 60px;font:13px/1.5 system-ui;text-align:left}
.extra .wrap{max-width:690px;margin:auto}.extra small{color:#087871;text-transform:uppercase;letter-spacing:.08em;font-weight:800}.extra h2{font:bold 21px system-ui;margin:5px 0 14px;flex:1}.extra h3{font:bold 15px system-ui;margin:8px 0}.extra .line{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.extra button,.extra .upload{border:1px solid #dde4ea;border-radius:10px;background:#edf2f7;color:#152238;padding:9px 11px;margin:2px;cursor:pointer;font:bold 12px system-ui}.extra .on,.extra .upload{background:#087872;color:white}.extra .upload{display:block;position:relative;text-align:center;padding:13px}.extra .upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.extra .upload:focus-within{outline:2px solid blue}.extra .box{background:white;border:1px solid #dee6ed;border-radius:16px;padding:14px;margin:12px 0}.extra .sea{background:linear-gradient(125deg,#0e192e,#115754);color:white;padding:20px}.extra b{color:#096d62;background:#d1f7ed;padding:4px 7px;border-radius:8px;font-size:11px}.extra .warn{padding:12px;background:#fff6d9;color:#784411;border-radius:10px}.extra .stats div{flex:1;text-align:center;padding:10px 0}.extra .stats strong{display:block;font-size:22px}.extra img{max-width:100%;max-height:210px}.extra progress{width:100%;accent-color:#087872;display:block;margin:8px 0}.extra hr{opacity:.23;margin:16px 0}.extra form label{display:block;margin:8px 0}.extra form input,.extra form select{box-sizing:border-box;display:block;width:100%;padding:9px;border:1px solid #abbacc;background:white;color:#101c31;border-radius:7px;font-size:16px}
</style><div class="extra"><div class="wrap">${({'Fish ID':identify,Catch:catches,License:license,Settings:settings}[name]||settings)()}</div></div>`
}
})();
