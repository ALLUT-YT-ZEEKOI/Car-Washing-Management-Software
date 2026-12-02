'use strict';

const services = [
  {name:'Express wash', price:450, minutes:20, icon:'waves', description:'Exterior rinse, foam wash and a hand-dried finish.'},
  {name:'Premium wash', price:950, minutes:40, icon:'droplets', description:'A thorough exterior wash with wheel cleaning and protective wax.'},
  {name:'Interior detail', price:1800, minutes:60, icon:'armchair', description:'Cabin vacuum, upholstery cleaning and dashboard conditioning.'},
  {name:'Full detail', price:3200, minutes:120, icon:'sparkles', description:'An inside-and-out detail with paint polish and cabin care.'},
  {name:'Ceramic finish', price:4500, minutes:150, icon:'shield-check', description:'Surface preparation and a protective ceramic finish.'},
  {name:'Wheel detail', price:600, minutes:25, icon:'gauge', description:'Deep clean for alloy wheels, tyres and wheel arches.'}
];
const pages = {overview:['Overview','layout-dashboard'],bookings:['Bookings','calendar-days'],queue:['Wash queue','list-ordered'],customers:['Customers','users'],services:['Services','droplets']};
const states = {scheduled:'Scheduled',waiting:'In queue',active:'In progress',complete:'Completed',cancelled:'Cancelled'};
const people = ['Arjun Nair','Maya Thomas','Ryan Mathew','Sneha Menon','Daniel Joseph','Anika Shah','Rohan Varma','Priya Nair','Leah George','Adil Khan','Neha Babu','Kevin Roy','Helen Paul','Ishan Rao','Dev Patel','Nora James','Ashwin Kumar','Anna Jacob','Nikhil Das','Sara Ali','Tara Roy','Rehan Noor','Anand S.','Diya John'];
const models = ['Volkswagen Polo','Hyundai Creta','Tata Nexon','Honda City','Toyota Fortuner','BMW 3 Series','Kia Seltos','Maruti Swift','Audi A4','Skoda Slavia','Hyundai i20','Toyota Glanza','Honda Amaze','Mahindra Thar','Volvo XC90','Porsche 911','BMW X1','Tata Harrier','Honda Jazz','Toyota Innova'];
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
const safe = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const money = value => '₹'+value.toLocaleString('en-IN');
const dateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const today = () => dateKey(new Date());
const prettyDate = value => new Date(value+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const clock = value => {const [h,m]=value.split(':');return (Number(h)%12||12)+':'+m+(Number(h)<12?' AM':' PM')};
const initials = name => safe(name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
const status = key => '<span class="status s-'+key+'"><i></i>'+states[key]+'</span>';
const byTime = (a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.id-b.id;
const listed = () => [...bookings].sort((a,b)=>b.id-a.id);
const apiKey='bayline.studio.bookings.v1';
function seed() {
  const data=[];
  for(let d=6;d>=0;d--){
    const date=new Date();date.setDate(date.getDate()-d);
    const count=d===0?24:[13,18,15,19,14,16][d-1];
    for(let i=0;i<count;i++){
      const person=(i+d*3)%people.length;
      const state=d?'complete':i<14?'complete':i<16?'active':i<19?'waiting':'scheduled';
      const mins=8*60+i*20;
      data.push({id:1001+data.length,customer:people[person],vehicle:models[person%models.length],plate:'KL 05 '+['AX','BC','DG','AS'][person%4]+' '+(2401+person*217),service:i===14?2:i===15?1:i%services.length,date:dateKey(date),time:String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0'),state,bay:state==='active'?(i===15?1:2):null,type:person===14||[1,2,4,6,13,16,17,19].includes(person%models.length)?'suv':'coupe'});
    }
  }
  return data;
}
let storageWarning=false;
function readBookings(){try{const data=JSON.parse(localStorage.getItem(apiKey));if(Array.isArray(data))return data;const initial=seed();localStorage.setItem(apiKey,JSON.stringify(initial));return initial}catch{storageWarning=true;return seed()}}
let bookings=readBookings();
let route='overview',term='',stateFilter='all',dateFilter='all',timer,opener;
const main=document.querySelector('#main'),nav=document.querySelector('#nav'),dialog=document.querySelector('#dialog');
const notify=msg=>{const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),3200)};
function save(){try{localStorage.setItem(apiKey,JSON.stringify(bookings));return true}catch{storageWarning=true;return false}}
function setMenu(open){nav.classList.toggle('open',open);const menu=document.querySelector('#menu');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');menu.innerHTML=icon(open?'x':'menu')}
function go(){route=location.hash.slice(1);if(!pages[route])route='overview';term='';stateFilter='all';dateFilter='all';setMenu(false);if(dialog.open)dialog.close();draw();scrollTo(0,0)}
function bookingBtn(){return '<button class="primary" data-act="new">'+icon('plus')+'New booking</button>'}
function heading(title,desc,action=''){return '<div class="pagehead"><div><h1>'+title+'</h1><p>'+desc+'</p></div><div class="actions">'+action+'</div></div>'}
function stats(){
  const day=bookings.filter(b=>b.date===today()),completed=bookings.filter(b=>b.state==='complete'&&(b.completedDate||b.date)===today()),waiting=bookings.filter(b=>b.state==='waiting');
  const cards=[
    ['Bookings today',day.filter(b=>b.state!=='cancelled').length,'Total reservations','calendar-days','#396d45','#e8f3e3',b=>b.state!=='cancelled'],
    ['Revenue today',money(completed.reduce((s,b)=>s+services[b.service].price,0)),'From completed washes','indian-rupee','#347c78','#e1f3ef',b=>b.state==='complete'?services[b.service].price:0],
    ['In queue',waiting.length,'Waiting for a bay','timer','#a66c21','#fff0dc',b=>b.state==='waiting'],
    ['Completed',completed.length,'Washes finished today','circle-check','#7862a5','#efeaf8',b=>b.state==='complete']
  ];
  return '<div class="stats">'+cards.map(([label,value,sub,symbol,color,tint,measure],idx)=>{
    const points=idx===2?Array.from({length:8},(_,n)=>day.filter(b=>b.state==='waiting'&&Number(b.time.slice(0,2))<=8+n).length):Array.from({length:7},(_,n)=>{const dt=new Date();dt.setDate(dt.getDate()-6+n);return bookings.filter(b=>(idx===1||idx===3?(b.completedDate||b.date):b.date)===dateKey(dt)).reduce((s,b)=>s+Number(measure(b)),0)});
    const min=Math.min(...points),max=Math.max(...points);const path=points.map((v,i)=>(i?'L':'M')+(i*88/(points.length-1)).toFixed(1)+' '+(36-(v-min)/(max-min||1)*26).toFixed(1)).join(' ');
    return '<div class="stat" style="--accent:'+color+';--tint:'+tint+'"><div class="statlabel"><span class="mark">'+icon(symbol)+'</span>'+label+'</div><strong>'+value+'</strong><small>'+sub+'</small><svg class="spark" viewBox="0 0 90 46" aria-hidden="true"><path d="'+path+' L88 45 H0 Z" fill="'+tint+'"/><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg></div>'
  }).join('')+'</div>';
}
function floor(){
  const active=bookings.filter(b=>b.state==='active');
  return '<section class="floor"><div class="floorhead"><div class="titlegroup"><div class="flooricon">'+icon('activity')+'</div><div><h2>Live wash floor</h2><p>'+active.length+' of 3 bays occupied</p></div></div><span class="live"><i></i>Live</span></div><div class="bays">'+[1,2,3].map(n=>{
    const job=active.find(b=>b.bay===n),detail=job&&[2,3,4,5].includes(job.service);
    return '<button class="bay '+(!job?'vacant':'')+'" data-act="'+(job?'view':'allocate')+'" data-id="'+(job?job.id:n)+'"><span class="baytop"><span class="bayid">BAY 0'+n+'</span><span class="stage '+(job?(detail?'detail':''):'free')+'"><i></i>'+(job?(detail?'Detailing':'Washing'):'Available')+'</span></span><span class="track">'+(job?'<img src="assets/'+(job.type==='suv'?'suv':'coupe')+'.webp" alt="">':'<svg class="emptybay" viewBox="0 0 100 52" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="96" height="46" rx="12" stroke-dasharray="5 5"/><path d="M50 18v16m-8-8h16"/></svg>')+'</span><span class="baybottom"><span><b>'+(job?safe(job.vehicle):'Open bay')+'</b><small>'+(job?services[job.service].name+' · '+services[job.service].minutes+' min':'Assign a vehicle')+'</small></span>'+icon(job?'chevron-right':'circle-plus')+'</span></button>'
  }).join('')+'</div></section>';
}
function table(rows){
  if(!rows.length)return '<div class="empty">No bookings match this view.</div>';
  return '<div class="tablewrap"><table><thead><tr>'+['Customer','Vehicle','Service','Time','Status','<span class="sr">Booking details</span>'].map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(b=>'<tr><td data-cell="customer"><div class="person"><span class="initials color'+(b.id%4)+'">'+initials(b.customer)+'</span><span><b>'+safe(b.customer)+'</b><small>#BL-'+b.id+'</small></span></div></td><td data-cell="vehicle"><span class="cellmain">'+safe(b.vehicle)+'</span><small class="cellmeta">'+safe(b.plate)+'</small></td><td data-cell="service">'+services[b.service].name+'</td><td data-cell="time">'+clock(b.time)+(route==='bookings'?'<small class="cellmeta">'+prettyDate(b.date)+'</small>':'')+'</td><td data-cell="status">'+status(b.state)+'</td><td data-cell="action"><button class="rowbtn" data-act="view" data-id="'+b.id+'" aria-label="Open booking BL-'+b.id+'">'+icon('ellipsis')+'</button></td></tr>').join('')+'</tbody></table></div>';
}
function overview(){
  const date='<span class="date">'+icon('calendar-days')+new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'</span>';
  return heading('Studio overview','Your wash floor, bookings, and daily performance at a glance.',date+bookingBtn())+stats()+floor()+'<section class="panel"><div class="sectionhead"><h2>Recent bookings</h2><a href="#bookings" class="textbutton">View all bookings</a></div>'+table(listed().filter(b=>b.date===today()).slice(0,5))+'</section>';
}
function searchBox(label){return '<label class="searchbox">'+icon('search')+'<span class="sr">'+label+'</span><input type="search" id="search" placeholder="'+label+'"></label>'}
function matching(b){return [b.customer,b.vehicle,b.plate,'BL-'+b.id,services[b.service].name].some(s=>s.toLowerCase().includes(term))}
function bookingRows(){return listed().filter(b=>matching(b)&&(stateFilter==='all'||b.state===stateFilter)&&(dateFilter==='all'||b.date===today()))}
function listPage(){return heading('Bookings','Manage appointments and follow each wash from arrival to completion.',bookingBtn())+'<div class="toolbar">'+searchBox('Search bookings')+'<select id="statusfilter" aria-label="Filter by status"><option value="all">All statuses</option>'+Object.entries(states).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><select id="datefilter" aria-label="Filter by date"><option value="all">All dates</option><option value="today">Today</option></select></div><section class="panel" id="results">'+table(bookingRows())+'</section>'}
function queue(){const rows=bookings.filter(b=>b.state==='waiting').sort(byTime);return heading('Wash queue','Assign waiting vehicles and manage washes on the floor.',bookingBtn())+floor()+'<section class="panel"><div class="sectionhead"><h2>Waiting vehicles <span class="metricdetail">('+rows.length+')</span></h2></div>'+ (rows.map(b=>'<div class="queueitem"><div><b>'+safe(b.vehicle)+'</b><small>'+safe(b.customer)+' · '+safe(b.plate)+'</small></div><div><b>'+services[b.service].name+'</b><small>'+prettyDate(b.date)+' · '+clock(b.time)+'</small></div><button class="secondary" data-act="view" data-id="'+b.id+'">Manage wash</button></div>').join('')||'<div class="empty">The waiting queue is clear.</div>')+'</section>'}
function customerGrid(){
  const customers=new Map();listed().forEach(b=>{const key=b.customer.toLowerCase();if(!customers.has(key))customers.set(key,[]);customers.get(key).push(b)});
  const groups=[...customers.values()].filter(list=>list.some(matching));
  return groups.length?groups.map(list=>{const b=list[0];return '<article class="tile"><div class="rowbetween"><span class="avatar color'+b.id%4+'">'+initials(b.customer)+'</span><small class="subline">'+list.length+' booking'+(list.length===1?'':'s')+'</small></div><h2>'+safe(b.customer)+'</h2><p>'+safe(b.vehicle)+' · '+safe(b.plate)+'</p><div class="split"><span class="metricdetail">Last booked<br>'+prettyDate(b.date)+'</span><button class="secondary" data-act="history" data-id="'+b.id+'">View history</button></div></article>'}).join(''):'<p class="empty">No customers match your search.</p>';
}
function customers(){return heading('Customers','View customer vehicles and booking history.')+'<div class="toolbar">'+searchBox('Search customers or vehicles')+'</div><section id="results" class="contentgrid">'+customerGrid()+'</section>'}
function servicePage(){return heading('Services','Wash packages, service times, and studio pricing.')+'<section class="contentgrid">'+services.map((s,i)=>'<article class="tile"><div class="rowbetween"><span class="serviceicon">'+icon(s.icon)+'</span><span class="date" style="display:inline-flex">'+icon('clock')+s.minutes+' min</span></div><h2>'+s.name+'</h2><p>'+s.description+'</p><div class="split"><b class="price">'+money(s.price)+'</b><button class="secondary" data-act="new" data-service="'+i+'">Book service</button></div></article>').join('')+'</section>'}
function draw(animate=true){
  nav.innerHTML=Object.entries(pages).map(([k,[label,symbol]])=>'<a href="#'+k+'" '+(k===route?'class="active" aria-current="page"':'')+'>'+icon(symbol)+label+'</a>').join('');
  document.title='Bayline | '+pages[route][0];main.innerHTML=({overview,bookings:listPage,queue,customers,services:servicePage})[route]();if(animate){main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter')}
  if(route==='bookings'){document.querySelector('#statusfilter').value=stateFilter;document.querySelector('#datefilter').value=dateFilter}
  const input=document.querySelector('#search');if(input)input.value=term;
}
function openModal(title,subtitle,body){
  if(!dialog.open)opener=document.activeElement;
  document.querySelector('#dialog-content').innerHTML='<div class="modalhead"><div><h2 id="modal-title">'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div><button class="closebtn" data-act="close" aria-label="Close dialog">'+icon('x')+'</button></div>'+body;
  if(!dialog.open)dialog.showModal();
}
function newBooking(service=0){
  const now=new Date(),time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  openModal('New booking','Add a vehicle to the studio schedule.','<form id="bookingform"><label class="field wide">Customer name<input name="customer" required maxlength="70" autocomplete="name" placeholder="Full name"></label><label class="field">Vehicle model<input name="vehicle" required maxlength="60" placeholder="e.g. Honda City"></label><label class="field">Registration number<input name="plate" required maxlength="20" placeholder="KL 05 AB 1234"></label><label class="field">Vehicle type<select name="type"><option value="coupe">Car / sedan</option><option value="suv">SUV / crossover</option></select></label><label class="field">Service<select name="service">'+services.map((s,i)=>'<option value="'+i+'" '+(service===i?'selected':'')+'>'+s.name+' · '+money(s.price)+'</option>').join('')+'</select></label><label class="field">Date<input type="date" name="date" required min="'+today()+'" value="'+today()+'"></label><label class="field">Time<input type="time" name="time" required value="'+time+'"></label><div class="formfoot wide"><button type="button" class="secondary" data-act="close">Cancel</button><button class="primary" type="submit">Create booking</button></div></form>');
}
function detail(label,value){return '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>'}
function freeBays(){return [1,2,3].filter(n=>!bookings.some(b=>b.state==='active'&&b.bay===n))}
function viewBooking(b){
  let controls='';
  if(b.state==='scheduled'&&b.date<=today())controls='<button class="primary" data-act="arrive" data-id="'+b.id+'">Check in vehicle</button>';
  if(b.state==='waiting'){const free=freeBays();controls=free.length?'<select class="assignselect" id="bayselect" aria-label="Available bay">'+free.map(n=>'<option value="'+n+'">Bay 0'+n+'</option>').join('')+'</select><button class="primary" data-act="start" data-id="'+b.id+'">Start wash</button>':'<span class="muted">All bays are occupied.</span>'}
  if(b.state==='active')controls='<button class="primary" data-act="finish" data-id="'+b.id+'">'+icon('circle-check')+'Complete wash</button>';
  if(b.state==='scheduled'||b.state==='waiting')controls='<button class="secondary danger" data-act="cancel-confirm" data-id="'+b.id+'">Cancel booking</button>'+controls;
  const s=services[b.service];openModal('Booking #BL-'+b.id,safe(b.customer),status(b.state)+'<dl class="detailgrid">'+detail('Vehicle',safe(b.vehicle))+detail('Registration',safe(b.plate))+detail('Service',s.name)+detail('Price',money(s.price))+detail('Appointment',prettyDate(b.date))+detail('Time',clock(b.time))+detail('Duration',s.minutes+' min')+(b.bay?detail('Wash bay','Bay 0'+b.bay):'')+'</dl>'+(controls?'<div class="modalactions">'+controls+'</div>':''));
}
function allocate(n){
  const rows=bookings.filter(b=>b.state==='waiting').sort(byTime);
  openModal('Assign to Bay 0'+n,'Choose a checked-in vehicle.',rows.map(b=>'<div class="historyrow"><div><b>'+safe(b.vehicle)+'</b><small>'+safe(b.customer)+' · '+services[b.service].name+'</small></div><button class="secondary" data-act="start" data-id="'+b.id+'" data-bay="'+n+'">Start wash</button></div>').join('')||'<p class="empty">No vehicles are waiting.</p>');
}
function history(b){
  const rows=listed().filter(row=>row.customer.toLowerCase()===b.customer.toLowerCase());
  openModal(safe(b.customer),'Booking history',rows.map(row=>'<div class="historyrow"><div><b>'+services[row.service].name+'</b><small>'+prettyDate(row.date)+' · '+safe(row.vehicle)+'</small></div><button class="secondary" data-act="view" data-id="'+row.id+'">Details</button></div>').join(''));
}
function changed(msg){const persisted=save();dialog.close();draw(false);notify(persisted?msg:msg+' · Saved for this session only.')}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]');
  if(!btn)return;
  const action=btn.dataset.act,id=Number(btn.dataset.id),b=bookings.find(row=>row.id===id);
  if(action==='close'){dialog.close();return}
  if(action==='new'){newBooking(Number(btn.dataset.service||0));return}
  if(action==='allocate'){allocate(id);return}
  if(!b)return;
  if(action==='view'){viewBooking(b);return}
  if(action==='history'){history(b);return}
  if(action==='cancel-confirm'){openModal('Cancel booking #BL-'+id+'?','This will remove the appointment from the schedule.','<div class="modalactions"><button class="secondary" data-act="view" data-id="'+id+'">Keep booking</button><button class="secondary danger" data-act="cancel" data-id="'+id+'">Confirm cancellation</button></div>');return}
  if(action==='cancel'&&['scheduled','waiting'].includes(b.state)){b.state='cancelled';changed('Booking cancelled.')}
  if(action==='arrive'&&b.state==='scheduled'&&b.date<=today()){b.state='waiting';changed('Vehicle checked in and added to the queue.')}
  if(action==='start'&&b.state==='waiting'){
    const n=Number(btn.dataset.bay||document.querySelector('#bayselect')?.value);
    if(!freeBays().includes(n)){viewBooking(b);return}
    b.bay=n;b.state='active';changed('Wash started in Bay 0'+n+'.');
  }
  if(action==='finish'&&b.state==='active'){b.state='complete';b.bay=null;b.completedDate=today();changed('Wash completed. The bay is available.')}
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='bookingform')return;e.preventDefault();const form=e.target,data=new FormData(form);
  const values=Object.fromEntries(data.entries());for(const name of ['customer','vehicle','plate']){values[name]=values[name].trim();if(!values[name]){form.elements[name].setCustomValidity('Please enter a value.');form.elements[name].reportValidity();return}}
  const id=Math.max(1000,...bookings.map(b=>b.id))+1;
  bookings.push({...values,id,service:Number(values.service),plate:values.plate.toUpperCase(),state:'scheduled',bay:null});
  changed('Booking #BL-'+id+' created.');
});
function filter(){const area=document.querySelector('#results');if(area)area.innerHTML=route==='customers'?customerGrid():table(bookingRows())}
document.addEventListener('input',e=>{if(e.target.id==='search'){term=e.target.value.trim().toLowerCase();filter()}if(e.target.form?.id==='bookingform')e.target.setCustomValidity('')});
document.addEventListener('change',e=>{if(e.target.id==='statusfilter'){stateFilter=e.target.value;filter()}if(e.target.id==='datefilter'){dateFilter=e.target.value;filter()}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus()});
document.querySelector('#menu').onclick=()=>setMenu(!nav.classList.contains('open'));
nav.addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);document.querySelector('#menu').focus()}});
window.addEventListener('hashchange',go);
window.addEventListener('storage',e=>{if(e.key===apiKey){bookings=readBookings();if(dialog.open)dialog.close();draw(false)}});
go();if(storageWarning)notify('Browser storage is unavailable. Changes last for this session.');
