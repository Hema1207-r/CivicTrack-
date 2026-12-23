const KEY='civictrack', $=s=>document.querySelector(s), day=864e5;
const seed=[
 {id:'CT-101',cat:'Pothole',desc:'Deep pothole near school gate',lat:12.9716,lng:77.5946,reports:14,made:Date.now()-20*day,safety:.9,reach:.8,status:'Received'},
 {id:'CT-102',cat:'Garbage',desc:'Overflowing bin at bus stop',lat:12.975,lng:77.601,reports:5,made:Date.now()-6*day,safety:.4,reach:.6,status:'Assigned'},
 {id:'CT-103',cat:'Streetlight',desc:'Light out on 3rd Cross',lat:12.967,lng:77.59,reports:2,made:Date.now()-3*day,safety:.6,reach:.3,status:'Awaiting confirmation',proof:'At site'}];
let cases;try{cases=JSON.parse(localStorage.getItem(KEY))||seed}catch{cases=seed}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cases))}catch{alert('Browser storage is full. This change will be lost on reload.')}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function score(c){const r=Math.min(c.reports/20,1),a=Math.min((Date.now()-c.made)/day/30,1);
 const n=Math.round(35*c.safety+25*c.reach+20*r+20*a);
 return {n,band:n>=80?'Critical':n>=60?'High':n>=40?'Medium':'Low',why:`Safety ${(35*c.safety).toFixed(1)}, reach ${(25*c.reach).toFixed(1)}, repeats ${(20*r).toFixed(1)}, age ${(20*a).toFixed(1)}`}}
function card(c,official){const s=score(c),btn=(a,t)=>`<button data-a="${a}" data-id="${c.id}">${t}</button>`;
 let b='';
 if(official){
  if(['Received','Reopened'].includes(c.status))b=btn('assign','Verify and assign');
  if(c.status==='Assigned')b=btn('start','Start work');
  if(c.status==='In progress')b=btn('proof','Upload fix photo taken at site')+btn('far','Simulate photo from elsewhere');
 }else{
  if(c.status==='Awaiting confirmation')b=btn('yes','Yes, it is fixed')+btn('no','No, reopen');
  else if(c.status!=='Closed')b=btn('support','I see this too');
 }
 return `<article><b>${c.id} ${esc(c.cat)}</b>: ${esc(c.desc)}<br>Status: <b>${c.status}</b>. Priority: <b>${s.n} (${s.band})</b>. Reports: ${c.reports}<br><small>${s.why}</small>
 ${c.old?`<br>Repeat failure: same spot as closed case ${c.old}`:''}${c.proof?`<br>Fix photo location: ${c.proof}`:''}${c.img?`<img src="${c.img}" alt="Reported issue">`:''}<div>${b}</div></article>`}
let marks,pin,spot;
const mk=id=>{const m=L.map(id).setView([12.9716,77.5946],14);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(m);return m};
let pick,all;
if(window.L){pick=mk('pick');all=mk('all');marks=L.layerGroup().addTo(all);
 pick.on('click',e=>{spot=e.latlng;pin?pin.setLatLng(spot):pin=L.marker(spot).addTo(pick)})}
function render(){
 const sorted=[...cases].sort((a,b)=>score(b).n-score(a).n);
 $('#list').innerHTML=sorted.map(c=>card(c)).join('');$('#desk').innerHTML=sorted.filter(c=>c.status!=='Closed').map(c=>card(c,true)).join('')||'No open cases.';
 const done=cases.filter(c=>c.status==='Closed').length;$('#stats').textContent=`${cases.length} cases, ${cases.length-done} open, ${done} closed after confirmation.`;
 if(marks){marks.clearLayers();cases.forEach(c=>L.circleMarker([c.lat,c.lng],{color:c.status==='Closed'?'green':'#c0392b'}).bindPopup(`${c.id} ${esc(c.cat)}: ${c.status}`).addTo(marks))}}
function show(v){document.querySelectorAll('section,nav button').forEach(e=>e.classList.toggle('on',e.id===v||e.dataset.v===v));pick&&pick.invalidateSize();all&&all.invalidateSize()}
const shrink=f=>new Promise(ok=>{if(!f)return ok('');const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,400/i.width);c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.6))};i.onerror=()=>ok('');i.src=URL.createObjectURL(f)});
$('#form').onsubmit=async e=>{e.preventDefault();if(!spot)return alert('Tap the map to set the location.');
 const cat=$('#cat').value,near=cases.filter(c=>c.cat===cat&&Math.hypot(c.lat-spot.lat,c.lng-spot.lng)<.001),open=near.find(c=>c.status!=='Closed');
 if(open&&confirm(`${open.id} is already open here. Add your report to it?`))open.reports++;
 else cases.push({id:'CT-'+(101+cases.length),cat,desc:$('#desc').value,lat:spot.lat,lng:spot.lng,reports:1,made:Date.now(),safety:cat==='Pothole'?.7:.4,reach:.3,status:'Received',old:near.find(c=>c.status==='Closed')?.id,img:await shrink($('#photo').files[0])});
 save();e.target.reset();render();show('cases')};
document.onclick=e=>{const d=e.target.dataset;if(d.v)return show(d.v);if(!d.a)return;const c=cases.find(x=>x.id===d.id);
 if(d.a==='support')c.reports++;
 else c.status={assign:'Assigned',start:'In progress',proof:'Awaiting confirmation',far:'In progress',yes:'Closed',no:'Reopened'}[d.a];
 if(d.a==='proof')c.proof='At site';if(d.a==='far'){c.proof='Mismatch, not accepted';alert('Location does not match. Sent back for a new photo.')}
 save();render()};
render();show('report');
