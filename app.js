'use strict';

/* =========================================================
   Catalogue & studio setup
   ========================================================= */
const services = [
  {name:'Express wash', price:450, minutes:20, icon:'waves', description:'Exterior rinse, foam wash and a hand-dried finish.'},
  {name:'Premium wash', price:950, minutes:40, icon:'droplets', description:'A thorough exterior wash with wheel cleaning and protective wax.'},
  {name:'Interior detail', price:1800, minutes:60, icon:'armchair', description:'Cabin vacuum, upholstery cleaning and dashboard conditioning.'},
  {name:'Full detail', price:3200, minutes:120, icon:'sparkles', description:'An inside-and-out detail with paint polish and cabin care.'},
  {name:'Ceramic finish', price:4500, minutes:150, icon:'shield-check', description:'Surface preparation and a protective ceramic finish.'},
  {name:'Wheel detail', price:600, minutes:25, icon:'gauge', description:'Deep clean for alloy wheels, tyres and wheel arches.'}
];
const addons = [
  {name:'Tyre shine', price:150},
  {name:'Engine bay clean', price:400},
  {name:'Odour removal', price:350},
  {name:'Glass treatment', price:300},
  {name:'Air freshener', price:100}
];
const SUV_SURCHARGE = 200;
const BAYS = [1,2,3];
const staff = ['Rahul K.','Vishnu P.','Faisal M.','Joseph T.'];
const payMethods = {upi:['UPI','smartphone'], cash:['Cash','banknote'], card:['Card','credit-card']};
const washStages = ['Prep','Foam wash','Rinse','Drying','Final check'];
const detailStages = ['Prep','Interior','Exterior','Finishing','Final check'];
const pages = {
  overview:['Overview','layout-dashboard'],
  bookings:['Bookings','calendar-days'],
  queue:['Wash queue','list-ordered'],
  customers:['Customers','users'],
  services:['Services','droplets'],
  reports:['Reports','chart-column']
};
const moreRoutes = {customers:'Contacts, vehicles and visit history', services:'Packages, add-ons and pricing', reports:'Revenue, payments and staff output'};
const states = {scheduled:'Scheduled', waiting:'In queue', active:'In progress', complete:'Completed', cancelled:'Cancelled'};
const statusFilters = [['all','All'],['scheduled','Scheduled'],['waiting','In queue'],['active','In progress'],['complete','Completed'],['unpaid','Payment due'],['cancelled','Cancelled']];
const people = ['Arjun Nair','Maya Thomas','Ryan Mathew','Sneha Menon','Daniel Joseph','Anika Shah','Rohan Varma','Priya Nair','Leah George','Adil Khan','Neha Babu','Kevin Roy','Helen Paul','Ishan Rao','Dev Patel','Nora James','Ashwin Kumar','Anna Jacob','Nikhil Das','Sara Ali','Tara Roy','Rehan Noor','Anand S.','Diya John'];
const models = ['Volkswagen Polo','Hyundai Creta','Tata Nexon','Honda City','Toyota Fortuner','BMW 3 Series','Kia Seltos','Maruti Swift','Audi A4','Skoda Slavia','Hyundai i20','Toyota Glanza','Honda Amaze','Mahindra Thar','Volvo XC90','Porsche 911','BMW X1','Tata Harrier','Honda Jazz','Toyota Innova'];

/* =========================================================
   Helpers
   ========================================================= */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
const safe = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const money = value => '₹'+Math.round(value).toLocaleString('en-IN');
const compact = value => value>=1000 ? '₹'+(value/1000).toFixed(value>=10000?0:1).replace(/\.0$/,'')+'k' : money(value);
const pad = n => String(n).padStart(2,'0');
const dateKey = date => date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate());
const today = () => dateKey(new Date());
const prettyDate = value => new Date(value+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const clock = value => {const [h,m]=value.split(':');return (Number(h)%12||12)+':'+m+(Number(h)<12?' AM':' PM')};
const initials = name => safe(name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
const minsSince = t => Math.max(0,Math.round((Date.now()-t)/60000));
const digits = phone => String(phone||'').replace(/\D/g,'').slice(-10);
const telHref = phone => 'tel:+91'+digits(phone);
const waHref = (phone,text) => 'https://wa.me/91'+digits(phone)+(text?'?text='+encodeURIComponent(text):'');
const customerKey = b => digits(b.phone) || b.customer.trim().toLowerCase();
const isDetail = b => [2,3,4,5].includes(b.service);
const total = b => services[b.service].price + (b.type==='suv'?SUV_SURCHARGE:0) + b.addons.reduce((sum,i)=>sum+addons[i].price,0);
const isDue = b => b.state==='complete' && !b.paid;
const byTime = (a,b) => (a.date+a.time).localeCompare(b.date+b.time) || a.id-b.id;
const listed = () => [...bookings].sort((a,b)=>b.id-a.id);
const status = key => '<span class="status s-'+key+'"><i></i>'+states[key]+'</span>';
const payBadge = b => b.state!=='complete' ? '' : b.paid
  ? '<span class="status s-paid">'+icon('check')+'Paid · '+payMethods[b.payMethod][0]+'</span>'
  : '<span class="status s-unpaid"><i></i>Payment due</span>';
const lastDays = n => Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(n-1)+i);return d});

/* =========================================================
   Data (localStorage)
   ========================================================= */
const storeKey = 'bayline.studio.bookings.v2';
const phoneFor = n => {const s=String(9847000000+n*1048573);return s.slice(0,5)+' '+s.slice(5)};
function seed(){
  const data=[], now=Date.now();
  for(let d=6;d>=0;d--){
    const date=new Date();date.setDate(date.getDate()-d);
    const count=d===0?24:[13,18,15,19,14,16][d-1];
    let queued=0;
    for(let i=0;i<count;i++){
      const p=(i+d*3)%people.length;
      const state=d?'complete':i<14?'complete':i<16?'active':i<19?'waiting':'scheduled';
      const mins=8*60+i*20;
      const b={
        id:1001+data.length, customer:people[p], phone:phoneFor(p), vehicle:models[p%models.length],
        plate:'KL 05 '+['AX','BC','DG','AS'][p%4]+' '+(2401+p*217),
        type:p===14||[1,2,4,6,13,16,17,19].includes(p%models.length)?'suv':'coupe',
        service:i===14?2:i===15?1:i%services.length, addons:i%5===0?[0]:i%7===3?[1,4]:[],
        date:dateKey(date), time:pad(Math.floor(mins/60))+':'+pad(mins%60),
        state, bay:null, staff:null, notes:'', paid:false, payMethod:null
      };
      if(state==='complete'){
        b.staff=staff[(i+d)%staff.length];b.completedDate=b.date;
        b.paid=!(d===0&&i>=11);if(b.paid)b.payMethod=['upi','cash','upi','card'][(i+d)%4];
      }
      if(state==='active'){b.bay=i===15?1:2;b.staff=staff[i%staff.length];b.startedAt=now-(i===14?34:11)*60000}
      if(state==='waiting')b.checkedInAt=now-(18-queued++*6)*60000;
      if(d===0&&i===16)b.notes='Pet hair in the rear seats. Extra vacuum needed.';
      data.push(b);
    }
  }
  return data;
}
const normalize = b => ({addons:[],notes:'',phone:'',staff:null,paid:false,payMethod:null,type:'coupe',...b});
let storageWarning=false;
function readBookings(){
  try{
    const data=JSON.parse(localStorage.getItem(storeKey));
    if(Array.isArray(data))return data.map(normalize);
    const initial=seed();localStorage.setItem(storeKey,JSON.stringify(initial));return initial;
  }catch{storageWarning=true;return seed()}
}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(bookings));return true}catch{storageWarning=true;return false}}

let bookings=readBookings();
let route='overview', term='', stateFilter='all', dateFilter='all', toastTimer, enterTimer, opener, justStarted=null;
const main=document.querySelector('#main'), nav=document.querySelector('#nav'), tabbar=document.querySelector('#tabbar');
const dialog=document.querySelector('#dialog'), dialogContent=document.querySelector('#dialog-content');

/* =========================================================
   Feedback: toast, modal, motion
   ========================================================= */
function notify(msg){
  const el=document.querySelector('#toast');
  el.innerHTML=icon('circle-check')+'<span>'+safe(msg)+'</span>';
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3400);
}
function openModal(title,subtitle,body,mode=''){
  if(!dialog.open)opener=document.activeElement;
  dialog.className=mode;
  dialogContent.innerHTML='<div class="modalhead"><div><h2 id="modal-title">'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div><button class="closebtn" data-act="close" aria-label="Close dialog">'+icon('x')+'</button></div>'+body;
  if(dialog.open){dialogContent.classList.remove('swap');void dialogContent.offsetWidth;dialogContent.classList.add('swap');dialogContent.scrollTop=0}
  else dialog.showModal();
  updateProgress();
}
function closeModal(){
  if(!dialog.open||dialog.classList.contains('closing'))return;
  if(reduceMotion.matches){dialog.close();return}
  dialog.classList.add('closing');
  const finish=()=>{clearTimeout(fallback);dialog.removeEventListener('animationend',onEnd);if(dialog.classList.contains('closing')){dialog.classList.remove('closing');dialog.close()}};
  const onEnd=e=>{if(e.target===dialog)finish()};
  const fallback=setTimeout(finish,320);
  dialog.addEventListener('animationend',onEnd);
}
function hardClose(){dialog.classList.remove('closing');if(dialog.open)dialog.close()}
function countUp(root){
  root.querySelectorAll('[data-count]').forEach(el=>{
    const end=Number(el.dataset.count), fmt=el.dataset.format==='money'?money:v=>Math.round(v).toLocaleString('en-IN');
    if(!end)return;
    const start=performance.now(), duration=900;
    const step=now=>{const k=Math.min(1,(now-start)/duration);el.textContent=fmt(end*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)};
    el.textContent=fmt(0);requestAnimationFrame(step);
  });
}
function animateIn(){
  main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter');
  main.querySelectorAll('.stagger').forEach(group=>[...group.children].forEach((child,i)=>child.style.setProperty('--i',Math.min(i,12))));
  if(!reduceMotion.matches)countUp(main);
  clearTimeout(enterTimer);enterTimer=setTimeout(()=>main.classList.remove('enter'),1500);
}

/* Live wash progress: elements with [data-progress] are refreshed every 15 seconds. */
function updateProgress(){
  document.querySelectorAll('[data-progress]').forEach(el=>{
    const dur=Number(el.dataset.dur)*60000, elapsed=Date.now()-Number(el.dataset.start||Date.now());
    const pct=Math.max(0,Math.min(1,elapsed/dur)), left=Math.ceil((dur-elapsed)/60000);
    const list=el.dataset.detail==='1'?detailStages:washStages;
    el.style.setProperty('--p',pct.toFixed(3));
    el.classList.toggle('done',left<=0);
    const set=(sel,text)=>{(el.closest('.bay')||el).querySelectorAll(sel).forEach(n=>n.textContent=text)};
    set('[data-left]',left>0?left+' min left':'Ready to finish');
    set('[data-pct]',Math.round(pct*100)+'%');
    set('[data-stage]',list[Math.min(list.length-1,Math.floor(pct*list.length))]);
  });
}
setInterval(updateProgress,15000);

/* =========================================================
   Shared view pieces
   ========================================================= */
function heading(title,desc,action=''){return '<div class="pagehead"><div><h1>'+title+'</h1><p>'+desc+'</p></div><div class="actions">'+action+'</div></div>'}
const bookingBtn = () => '<button class="primary hide-mobile" data-act="new">'+icon('plus')+'New booking</button>';
function searchBox(label){return '<label class="searchbox">'+icon('search')+'<span class="sr">'+label+'</span><input type="search" id="search" placeholder="'+label+'" autocomplete="off"></label>'}
function freeBays(){return BAYS.filter(n=>!bookings.some(b=>b.state==='active'&&b.bay===n))}
function waitingList(){return bookings.filter(b=>b.state==='waiting').sort((a,b)=>(a.checkedInAt||0)-(b.checkedInAt||0)||byTime(a,b))}
function billLines(b){
  const lines=[[services[b.service].name,services[b.service].price]];
  if(b.type==='suv')lines.push(['SUV / large vehicle',SUV_SURCHARGE]);
  b.addons.forEach(i=>lines.push([addons[i].name,addons[i].price]));
  return lines;
}
function billHTML(b){return '<div class="bill">'+billLines(b).map(([n,p])=>'<div><span>'+n+'</span><span>'+money(p)+'</span></div>').join('')+'<div class="billtotal"><span>Total</span><span>'+money(total(b))+'</span></div></div>'}
function contactRow(b){
  if(!b.phone)return '';
  return '<div class="contact"><a class="secondary" href="'+telHref(b.phone)+'">'+icon('phone')+'Call</a><a class="secondary" href="'+waHref(b.phone,'Hi '+b.customer.split(' ')[0]+', this is Bayline car wash.')+'" target="_blank" rel="noopener">'+icon('message-circle')+'WhatsApp</a></div>';
}
function staffSelect(){
  const busy=new Set(bookings.filter(b=>b.state==='active').map(b=>b.staff));
  const ordered=[...staff.filter(s=>!busy.has(s)),...staff.filter(s=>busy.has(s))];
  return '<label class="field">Washer<select id="staffselect">'+ordered.map(s=>'<option value="'+s+'">'+s+(busy.has(s)?' (on a wash)':'')+'</option>').join('')+'</select></label>';
}
function progressBlock(b,compact){
  const s=services[b.service];
  const attrs='data-progress data-start="'+b.startedAt+'" data-dur="'+s.minutes+'" data-detail="'+(isDetail(b)?1:0)+'"';
  if(compact)return '<span class="progress" '+attrs+'><span class="meter"><span></span></span><span class="progressmeta"><span data-left></span><span data-pct></span></span></span>';
  return '<div class="progress big" '+attrs+'><div class="progresshead"><span><small>Current stage</small><b data-stage></b></span><span class="pill" data-left></span></div><span class="meter"><span></span></span><span class="progressmeta"><span>Bay 0'+b.bay+' · '+safe(b.staff||'Unassigned')+'</span><span data-pct></span></span></div>';
}

/* =========================================================
   Navigation
   ========================================================= */
function renderNav(){
  const waiting=bookings.filter(b=>b.state==='waiting').length;
  const link=(k,label,sym,badge='')=>'<a href="#'+k+'"'+(k===route?' class="active" aria-current="page"':'')+'>'+icon(sym)+'<span>'+label+'</span>'+badge+'</a>';
  nav.innerHTML=Object.entries(pages).map(([k,[label,sym]])=>link(k,label,sym)).join('');
  const moreActive=route in moreRoutes;
  tabbar.innerHTML=link('overview','Home','house')+link('bookings','Bookings','calendar-days')
    +'<button class="fab" data-act="new" aria-label="New booking">'+icon('plus')+'</button>'
    +link('queue','Queue','list-ordered',waiting?'<em class="badge" aria-label="'+waiting+' waiting">'+waiting+'</em>':'')
    +'<button data-act="more"'+(moreActive?' class="active"':'')+' aria-haspopup="dialog">'+icon('layout-grid')+'<span>More</span></button>';
}
function moreSheet(){
  openModal('More','Studio tools','<div class="morelist">'+Object.entries(moreRoutes).map(([k,desc])=>'<a href="#'+k+'"><span class="serviceicon">'+icon(pages[k][1])+'</span><span><b>'+pages[k][0]+'</b><small>'+desc+'</small></span>'+icon('chevron-right')+'</a>').join('')+'</div>');
}

/* =========================================================
   Overview
   ========================================================= */
function sparkline(points,color,tint){
  const min=Math.min(...points),max=Math.max(...points);
  const path=points.map((v,i)=>(i?'L':'M')+(i*88/(points.length-1)).toFixed(1)+' '+(36-(v-min)/(max-min||1)*26).toFixed(1)).join(' ');
  return '<svg class="spark" viewBox="0 0 90 46" aria-hidden="true"><path d="'+path+' L88 45 H0 Z" fill="'+tint+'"/><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function statCard({label,value,format,sub,sym,color,tint,series}){
  const shown=format==='money'?money(value):value.toLocaleString('en-IN');
  return '<div class="stat" style="--accent:'+color+';--tint:'+tint+'"><div class="statlabel"><span class="mark">'+icon(sym)+'</span>'+label+'</div><strong data-count="'+value+'"'+(format?' data-format="'+format+'"':'')+'>'+shown+'</strong><small>'+sub+'</small>'+(series?sparkline(series,color,tint):'')+'</div>';
}
function stats(){
  const t=today(), week=lastDays(7).map(dateKey);
  const day=bookings.filter(b=>b.date===t&&b.state!=='cancelled');
  const doneOn=k=>bookings.filter(b=>b.state==='complete'&&(b.completedDate||b.date)===k);
  const done=doneOn(t), waiting=waitingList();
  const longest=waiting.length?minsSince(waiting[0].checkedInAt||Date.now()):0;
  return '<div class="stats stagger">'+[
    {label:'Bookings today',value:day.length,sub:'Total reservations',sym:'calendar-days',color:'#396d45',tint:'#e8f3e3',series:week.map(k=>bookings.filter(b=>b.date===k&&b.state!=='cancelled').length)},
    {label:'Revenue today',value:done.reduce((s,b)=>s+total(b),0),format:'money',sub:'From completed washes',sym:'indian-rupee',color:'#347c78',tint:'#e1f3ef',series:week.map(k=>doneOn(k).reduce((s,b)=>s+total(b),0))},
    {label:'In queue',value:waiting.length,sub:waiting.length?'Longest wait '+longest+' min':'Nobody waiting',sym:'timer',color:'#a66c21',tint:'#fff0dc'},
    {label:'Completed',value:done.length,sub:'Washes finished today',sym:'circle-check',color:'#7862a5',tint:'#efeaf8',series:week.map(k=>doneOn(k).length)}
  ].map(statCard).join('')+'</div>';
}
function dueAlert(){
  const due=bookings.filter(isDue);
  if(!due.length)return '';
  return '<a class="alert" href="#bookings/unpaid">'+icon('triangle-alert')+'<span><b>'+due.length+' payment'+(due.length>1?'s':'')+' to collect</b><small>'+money(due.reduce((s,b)=>s+total(b),0))+' from completed washes</small></span>'+icon('chevron-right')+'</a>';
}
function bayCard(n,job){
  if(!job){
    const waiting=bookings.some(b=>b.state==='waiting');
    return '<button class="bay vacant" data-act="allocate" data-id="'+n+'"><span class="baytop"><span class="bayid">BAY 0'+n+'</span><span class="stage free"><i></i>Available</span></span><span class="track"><svg class="emptybay" viewBox="0 0 100 52" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="96" height="46" rx="12" stroke-dasharray="5 5"/><path d="M50 18v16m-8-8h16"/></svg></span><span class="baybottom"><span><b>Open bay</b><small>'+(waiting?'Assign the next vehicle':'Add a walk-in')+'</small></span>'+icon('circle-plus')+'</span></button>';
  }
  const s=services[job.service], detail=isDetail(job);
  return '<button class="bay busy'+(detail?' detail':'')+'" data-act="view" data-id="'+job.id+'">'
    +'<span class="baytop"><span class="bayid">BAY 0'+n+'</span><span class="stage'+(detail?' detail':'')+'"><i></i><span data-stage>'+(detail?'Detailing':'Washing')+'</span></span></span>'
    +'<span class="track"><img'+(justStarted===n?' class="drivein"':'')+' src="assets/'+(job.type==='suv'?'suv':'coupe')+'.webp" alt=""><span class="foam" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>'
    +'<span class="baybottom"><span><b>'+safe(job.vehicle)+'</b><small>'+s.name+(job.staff?' · '+safe(job.staff):'')+'</small></span>'+icon('chevron-right')+'</span>'
    +progressBlock(job,true)+'</button>';
}
function floor(){
  const active=bookings.filter(b=>b.state==='active');
  return '<section class="floor"><div class="floorhead"><div class="titlegroup"><div class="flooricon">'+icon('activity')+'</div><div><h2>Live wash floor</h2><p>'+active.length+' of '+BAYS.length+' bays occupied</p></div></div><span class="live"><i></i>Live</span></div><div class="bays stagger">'+BAYS.map(n=>bayCard(n,active.find(b=>b.bay===n))).join('')+'</div></section>';
}
function table(rows){
  if(!rows.length)return '<div class="empty">'+icon('search')+'<p>No bookings match this view.</p></div>';
  return '<div class="tablewrap"><table><thead><tr>'+['Customer','Vehicle','Service','Time','Status','<span class="sr">Booking details</span>'].map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody class="stagger">'+rows.map(b=>
    '<tr data-act="view" data-id="'+b.id+'"><td data-cell="customer"><div class="person"><span class="initials color'+(b.id%4)+'">'+initials(b.customer)+'</span><span><b>'+safe(b.customer)+'</b><small>#BL-'+b.id+'</small></span></div></td>'
    +'<td data-cell="vehicle"><span class="cellmain">'+safe(b.vehicle)+'</span><small class="cellmeta">'+safe(b.plate)+'</small></td>'
    +'<td data-cell="service"><span class="cellmain">'+services[b.service].name+'</span><small class="cellmeta">'+money(total(b))+'</small></td>'
    +'<td data-cell="time"><span class="cellmain">'+clock(b.time)+'</span>'+(route!=='overview'?'<small class="cellmeta">'+prettyDate(b.date)+'</small>':'')+'</td>'
    +'<td data-cell="status">'+status(b.state)+(isDue(b)?'<small class="due">Payment due</small>':'')+'</td>'
    +'<td data-cell="action"><button class="rowbtn" data-act="view" data-id="'+b.id+'" aria-label="Open booking BL-'+b.id+'">'+icon('chevron-right')+'</button></td></tr>'
  ).join('')+'</tbody></table></div>';
}
function overview(){
  const date='<span class="date">'+icon('calendar-days')+new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'</span>';
  return heading('Studio overview','Your wash floor, bookings and daily performance at a glance.',date+bookingBtn())
    +stats()+dueAlert()+floor()
    +'<section class="panel"><div class="sectionhead"><h2>Recent bookings</h2><a href="#bookings" class="textbutton">View all'+icon('chevron-right')+'</a></div>'+table(listed().filter(b=>b.date===today()).slice(0,6))+'</section>';
}

/* =========================================================
   Bookings
   ========================================================= */
function matching(b){return [b.customer,b.vehicle,b.plate,b.phone,'BL-'+b.id,services[b.service].name].some(s=>String(s).toLowerCase().includes(term))}
function stateMatch(b,key){return key==='all'||(key==='unpaid'?isDue(b):b.state===key)}
function bookingRows(){
  const t=today();
  return listed().filter(b=>matching(b)&&stateMatch(b,stateFilter)&&(dateFilter==='all'||(dateFilter==='today'?b.date===t:b.date>t)));
}
function listPage(){
  const chips='<div class="chiprow" role="group" aria-label="Filter by status">'+statusFilters.map(([k,label])=>'<button class="chip" data-act="filter" data-filter="'+k+'" aria-pressed="'+(stateFilter===k)+'">'+label+'<span>'+bookings.filter(b=>stateMatch(b,k)).length+'</span></button>').join('')+'</div>';
  return heading('Bookings','Manage appointments and follow each wash from arrival to payment.',bookingBtn())
    +'<div class="toolbar">'+searchBox('Search name, phone, plate…')+'<select id="datefilter" aria-label="Filter by date"><option value="all">All dates</option><option value="today">Today</option><option value="upcoming">Upcoming</option></select></div>'
    +chips+'<section class="panel" id="results">'+table(bookingRows())+'</section>';
}

/* =========================================================
   Queue
   ========================================================= */
function queue(){
  const waiting=waitingList(), arrivals=bookings.filter(b=>b.state==='scheduled'&&b.date===today()).sort(byTime);
  const waitRows=waiting.map((b,i)=>'<div class="queueitem"><span class="pos">'+(i+1)+'</span><div class="grow"><b>'+safe(b.vehicle)+'</b><small>'+safe(b.customer)+' · '+safe(b.plate)+'</small></div><div class="qmeta"><b>'+services[b.service].name+'</b><small>Waiting '+minsSince(b.checkedInAt||Date.now())+' min</small></div><button class="primary small" data-act="view" data-id="'+b.id+'">Assign bay</button></div>').join('');
  const arriveRows=arrivals.map(b=>'<div class="queueitem"><span class="timechip">'+clock(b.time)+'</span><div class="grow"><b>'+safe(b.vehicle)+'</b><small>'+safe(b.customer)+' · '+services[b.service].name+'</small></div><button class="secondary small" data-act="arrive" data-id="'+b.id+'">'+icon('log-in')+'Check in</button></div>').join('');
  return heading('Wash queue','Check vehicles in, assign bays and track every wash live.',bookingBtn())+floor()
    +'<div class="twocol"><section class="panel"><div class="sectionhead"><div><h2>Waiting for a bay</h2><p>First come, first served</p></div><span class="pill">'+waiting.length+'</span></div><div class="stagger">'+(waitRows||'<div class="empty">'+icon('circle-check')+'<p>The waiting queue is clear.</p></div>')+'</div></section>'
    +'<section class="panel"><div class="sectionhead"><div><h2>Arriving today</h2><p>Scheduled bookings not yet checked in</p></div><span class="pill">'+arrivals.length+'</span></div><div class="stagger">'+(arriveRows||'<div class="empty">'+icon('calendar-check')+'<p>No more arrivals today.</p></div>')+'</div></section></div>';
}

/* =========================================================
   Customers
   ========================================================= */
function customerGroups(){
  const groups=new Map();
  listed().forEach(b=>{const k=customerKey(b);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b)});
  return [...groups.values()];
}
function customerGrid(){
  const groups=customerGroups().filter(list=>list.some(matching));
  if(!groups.length)return '<div class="empty wide">'+icon('users')+'<p>No customers match your search.</p></div>';
  return groups.map(list=>{
    const b=list[0], visits=list.filter(x=>x.state==='complete'), spend=visits.reduce((s,x)=>s+total(x),0);
    return '<article class="tile"><div class="rowbetween"><span class="avatar color'+b.id%4+'">'+initials(b.customer)+'</span>'+(visits.length>=4?'<span class="pill lime">'+icon('sparkles')+'Regular</span>':'<span class="pill">'+list.length+' booking'+(list.length===1?'':'s')+'</span>')+'</div>'
      +'<h2>'+safe(b.customer)+'</h2><p>'+safe(b.vehicle)+' · '+safe(b.plate)+(b.phone?'<br>'+safe(b.phone):'')+'</p>'
      +'<div class="split"><span class="metricdetail">Lifetime spend<b>'+money(spend)+'</b></span><span class="tileactions">'+(b.phone?'<a class="iconbtn" href="'+telHref(b.phone)+'" aria-label="Call '+safe(b.customer)+'">'+icon('phone')+'</a>':'')+'<button class="secondary small" data-act="history" data-id="'+b.id+'">History</button></span></div></article>';
  }).join('');
}
function customers(){return heading('Customers','Customer contacts, vehicles and visit history.',bookingBtn())+'<div class="toolbar">'+searchBox('Search customers, phone or plate')+'</div><section id="results" class="contentgrid stagger">'+customerGrid()+'</section>'}

/* =========================================================
   Services
   ========================================================= */
function servicePage(){
  return heading('Services','Wash packages, add-ons and studio pricing.')
    +'<section class="contentgrid stagger">'+services.map((s,i)=>'<article class="tile"><div class="rowbetween"><span class="serviceicon">'+icon(s.icon)+'</span><span class="pill">'+icon('clock')+s.minutes+' min</span></div><h2>'+s.name+'</h2><p>'+s.description+'</p><div class="split"><span><b class="price">'+money(s.price)+'</b><small class="subline">SUV +'+money(SUV_SURCHARGE)+'</small></span><button class="secondary small" data-act="new" data-service="'+i+'">Book</button></div></article>').join('')+'</section>'
    +'<section class="panel addons"><div class="sectionhead"><div><h2>Add-ons</h2><p>Optional extras that can be added to any booking</p></div></div><ul class="addonlist">'+addons.map(a=>'<li><span>'+icon('circle-plus')+a.name+'</span><b>'+money(a.price)+'</b></li>').join('')+'</ul></section>';
}

/* =========================================================
   Reports
   ========================================================= */
function niceMax(v){if(!v)return 1000;const p=Math.pow(10,Math.floor(Math.log10(v)));return Math.ceil(v/p*2)/2*p}
function hbars(rows,max){
  return '<ul class="hbars stagger">'+rows.map(r=>'<li><div class="hbtop"><span>'+(r.sym?icon(r.sym):'')+r.label+'</span><span>'+r.value+'</span></div><span class="hb"><span style="--w:'+(max?r.n/max:0).toFixed(3)+'"></span></span></li>').join('')+'</ul>';
}
function reports(){
  const days=lastDays(7).map(d=>({key:dateKey(d),short:d.toLocaleDateString('en-IN',{weekday:'short'}),full:d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})}));
  const keys=new Set(days.map(d=>d.key));
  const done=bookings.filter(b=>b.state==='complete'&&keys.has(b.completedDate||b.date));
  days.forEach(d=>{const list=done.filter(b=>(b.completedDate||b.date)===d.key);d.count=list.length;d.revenue=list.reduce((s,b)=>s+total(b),0)});
  const revenue=done.reduce((s,b)=>s+total(b),0), due=bookings.filter(isDue);
  const top=niceMax(Math.max(...days.map(d=>d.revenue)));
  const kpis='<div class="stats stagger">'+[
    {label:'Revenue',value:revenue,format:'money',sub:'Last 7 days',sym:'indian-rupee',color:'#347c78',tint:'#e1f3ef'},
    {label:'Washes',value:done.length,sub:'Completed in 7 days',sym:'car-front',color:'#396d45',tint:'#e8f3e3'},
    {label:'Average ticket',value:done.length?Math.round(revenue/done.length):0,format:'money',sub:'Per completed wash',sym:'receipt',color:'#7862a5',tint:'#efeaf8'},
    {label:'To collect',value:due.reduce((s,b)=>s+total(b),0),format:'money',sub:due.length+' unpaid wash'+(due.length===1?'':'es'),sym:'triangle-alert',color:'#a66c21',tint:'#fff0dc'}
  ].map(statCard).join('')+'</div>';
  const chart='<section class="panel chartpanel"><div class="sectionhead"><div><h2>Daily revenue</h2><p>Completed washes, last 7 days · hover or tap a bar for details</p></div></div>'
    +'<div class="chart"><div class="yaxis" aria-hidden="true"><span>'+compact(top)+'</span><span>'+compact(top/2)+'</span><span>₹0</span></div><div class="plotwrap"><div class="plot" role="list">'
    +days.map((d,i)=>'<div class="col'+(i<2?' edge-l':i>4?' edge-r':'')+'" role="listitem" tabindex="0" style="--h:'+(d.revenue/top).toFixed(3)+';--i:'+i+'" aria-label="'+d.full+': '+money(d.revenue)+' from '+d.count+' washes"><span class="tip" aria-hidden="true"><b>'+money(d.revenue)+'</b>'+d.count+' washes · '+d.full+'</span><span class="vbar'+(i===6?' today':'')+'"></span>'+(i===6?'<span class="vlabel" aria-hidden="true">'+compact(d.revenue)+'</span>':'')+'</div>').join('')
    +'</div><div class="xaxis" aria-hidden="true">'+days.map((d,i)=>'<span'+(i===6?' class="now"':'')+'>'+(i===6?'Today':d.short)+'</span>').join('')+'</div></div></div></section>';
  const mix=services.map((s,i)=>{const list=done.filter(b=>b.service===i);return {label:s.name,n:list.length,value:'<b>'+list.length+'</b> · '+money(list.reduce((t,b)=>t+total(b),0))}}).sort((a,b)=>b.n-a.n);
  const pays=Object.entries(payMethods).map(([k,[label,sym]])=>{const amt=done.filter(b=>b.paid&&b.payMethod===k).reduce((t,b)=>t+total(b),0);return {label,sym,n:amt,value:'<b>'+money(amt)+'</b>'}});
  const crew=staff.map(name=>{const n=done.filter(b=>b.staff===name).length,busy=bookings.find(b=>b.state==='active'&&b.staff===name);return {label:safe(name)+(busy?'<em class="onbay">Bay 0'+busy.bay+'</em>':''),n,value:'<b>'+n+'</b> washes'}}).sort((a,b)=>b.n-a.n);
  const block=(title,desc,body)=>'<section class="panel"><div class="sectionhead"><div><h2>'+title+'</h2><p>'+desc+'</p></div></div>'+body+'</section>';
  return heading('Reports','Studio performance over the last 7 days.')+kpis+chart
    +'<div class="reportgrid">'+block('Popular services','Washes and revenue by package',hbars(mix,Math.max(...mix.map(r=>r.n))))
    +block('Payment methods','Collected revenue by method',hbars(pays,Math.max(...pays.map(r=>r.n))))
    +block('Team output','Washes completed per washer',hbars(crew,Math.max(...crew.map(r=>r.n))))+'</div>';
}

/* =========================================================
   Render
   ========================================================= */
const views={overview,bookings:listPage,queue,customers,services:servicePage,reports};
function draw(animate=true){
  renderNav();
  document.title='Bayline | '+pages[route][0];
  main.innerHTML=views[route]();
  if(animate)animateIn();
  const df=document.querySelector('#datefilter');if(df)df.value=dateFilter;
  const input=document.querySelector('#search');if(input)input.value=term;
  updateProgress();
  justStarted=null;
}
function filter(){
  const area=document.querySelector('#results');
  if(area)area.innerHTML=route==='customers'?customerGrid():table(bookingRows());
  document.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.filter===stateFilter)));
}
function go(){
  const [r,f]=location.hash.slice(1).split('/');
  route=pages[r]?r:'overview';
  term='';dateFilter='all';
  stateFilter=route==='bookings'&&(f in states||f==='unpaid')?f:'all';
  hardClose();draw();scrollTo({top:0});
}

/* =========================================================
   Modals: booking form, details, payment, receipt
   ========================================================= */
function bookingForm(b=null,service=0,walkin=false){
  const now=new Date(), mins=Math.ceil((now.getHours()*60+now.getMinutes())/15)*15;
  const v=b||{customer:'',phone:'',vehicle:'',plate:'',type:'coupe',service,addons:[],date:today(),time:pad(Math.floor(mins/60)%24)+':'+pad(mins%60),notes:''};
  const known=customerGroups().map(list=>list[0]);
  const body='<form id="bookingform"'+(b?' data-id="'+b.id+'"':'')+'>'
    +'<label class="field wide">Customer name<input name="customer" required maxlength="70" autocomplete="off" list="knowncustomers" placeholder="Full name" value="'+safe(v.customer)+'"></label>'
    +'<datalist id="knowncustomers">'+known.map(k=>'<option value="'+safe(k.customer)+'">').join('')+'</datalist>'
    +'<label class="field">Phone<input name="phone" type="tel" inputmode="tel" required pattern="[0-9+ \\-]{10,16}" title="Enter a 10-digit mobile number" autocomplete="tel" placeholder="98470 12345" value="'+safe(v.phone)+'"></label>'
    +'<label class="field">Vehicle model<input name="vehicle" required maxlength="60" placeholder="e.g. Honda City" value="'+safe(v.vehicle)+'"></label>'
    +'<label class="field">Registration<input name="plate" required maxlength="20" placeholder="KL 05 AB 1234" autocapitalize="characters" value="'+safe(v.plate)+'"></label>'
    +'<fieldset class="field"><legend>Vehicle type</legend><div class="segment">'+[['coupe','Car / sedan',''],['suv','SUV','+'+money(SUV_SURCHARGE)]].map(([k,l,x])=>'<label><input type="radio" name="type" value="'+k+'"'+(v.type===k?' checked':'')+'><span>'+l+(x?' <small>'+x+'</small>':'')+'</span></label>').join('')+'</div></fieldset>'
    +'<label class="field wide">Service<select name="service">'+services.map((s,i)=>'<option value="'+i+'"'+(v.service===i?' selected':'')+'>'+s.name+' · '+money(s.price)+' · '+s.minutes+' min</option>').join('')+'</select></label>'
    +'<fieldset class="field wide"><legend>Add-ons <small>optional</small></legend><div class="chips">'+addons.map((a,i)=>'<label><input type="checkbox" name="addon" value="'+i+'"'+(v.addons.includes(i)?' checked':'')+'><span>'+icon('check')+a.name+' <small>+'+money(a.price)+'</small></span></label>').join('')+'</div></fieldset>'
    +'<label class="field">Date<input type="date" name="date" required'+(b?'':' min="'+today()+'"')+' value="'+v.date+'"></label>'
    +'<label class="field">Time<input type="time" name="time" required value="'+v.time+'"></label>'
    +'<label class="field wide">Notes <span class="optional">optional</span><textarea name="notes" rows="2" maxlength="200" placeholder="Special requests, existing scratches…">'+safe(v.notes)+'</textarea></label>'
    +(b?'':'<label class="check wide"><input type="checkbox" name="walkin"'+(walkin?' checked':'')+'><span><b>Walk-in</b> · customer is here now, add straight to the queue</span></label>')
    +'<div class="summary wide"><span><small>Estimated total</small><b data-total></b></span><span><small>Duration</small><b data-duration></b></span></div>'
    +'<div class="formfoot wide"><button type="button" class="secondary" data-act="close">Cancel</button><button class="primary" type="submit">'+(b?'Save changes':'Create booking')+'</button></div></form>';
  openModal(b?'Edit booking #BL-'+b.id:'New booking',b?safe(b.customer):'Add a vehicle to the studio schedule.',body);
  updateSummary(dialog.querySelector('#bookingform'),false);
}
function updateSummary(form,bump=true){
  const d=new FormData(form), s=Number(d.get('service'));
  const sum=services[s].price+(d.get('type')==='suv'?SUV_SURCHARGE:0)+d.getAll('addon').reduce((t,i)=>t+addons[i].price,0);
  const el=form.querySelector('[data-total]');
  if(el.textContent===money(sum))return;
  el.textContent=money(sum);
  form.querySelector('[data-duration]').textContent=services[s].minutes+' min';
  if(bump){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
}
function detail(label,value,wide){return '<div'+(wide?' class="wide"':'')+'><dt>'+label+'</dt><dd>'+value+'</dd></div>'}
function viewBooking(b){
  const s=services[b.service];
  let assign='', controls='';
  const edit='<button class="secondary" data-act="edit" data-id="'+b.id+'">'+icon('pencil')+'Edit</button>';
  const cancel='<button class="secondary danger" data-act="cancel-confirm" data-id="'+b.id+'">Cancel booking</button>';
  if(b.state==='scheduled')controls=cancel+edit+(b.date<=today()?'<button class="primary" data-act="arrive" data-id="'+b.id+'">'+icon('log-in')+'Check in</button>':'');
  if(b.state==='waiting'){
    const free=freeBays();
    assign=free.length?'<div class="assign"><label class="field">Bay<select id="bayselect">'+free.map(n=>'<option value="'+n+'">Bay 0'+n+'</option>').join('')+'</select></label>'+staffSelect()+'</div>':'<p class="notice">'+icon('timer')+'All bays are busy. Start this wash when a bay frees up.</p>';
    controls=cancel+edit+(free.length?'<button class="primary" data-act="start" data-id="'+b.id+'">'+icon('droplets')+'Start wash</button>':'');
  }
  if(b.state==='active')controls='<button class="primary" data-act="finish" data-id="'+b.id+'">'+icon('circle-check')+'Complete wash</button>';
  if(isDue(b))controls='<button class="primary" data-act="collect" data-id="'+b.id+'">'+icon('indian-rupee')+'Collect payment</button>';
  if(b.state==='complete'&&b.paid)controls='<button class="secondary" data-act="receipt" data-id="'+b.id+'">'+icon('receipt')+'View receipt</button>';
  openModal('Booking #BL-'+b.id,safe(b.customer),
    '<div class="badges">'+status(b.state)+payBadge(b)+'</div>'+contactRow(b)
    +(b.state==='active'?progressBlock(b,false):'')
    +'<dl class="detailgrid">'+detail('Vehicle',safe(b.vehicle)+' <small>'+(b.type==='suv'?'SUV':'Car')+'</small>')+detail('Registration',safe(b.plate))
    +detail('Appointment',prettyDate(b.date)+' · '+clock(b.time))+detail('Duration',s.minutes+' min')
    +(b.staff?detail('Washer',safe(b.staff)):'')+(b.phone?detail('Phone',safe(b.phone)):'')
    +(b.notes?detail('Notes',safe(b.notes),true):'')+'</dl>'+billHTML(b)+assign
    +(controls?'<div class="modalactions">'+controls+'</div>':''));
}
function allocate(n){
  const rows=waitingList();
  openModal('Assign Bay 0'+n,rows.length?'Pick the next checked-in vehicle.':'No vehicles are waiting.',
    rows.length?staffSelect()+'<div class="pick">'+rows.map(b=>'<div class="historyrow"><div><b>'+safe(b.vehicle)+'</b><small>'+safe(b.customer)+' · '+services[b.service].name+' · waiting '+minsSince(b.checkedInAt||Date.now())+' min</small></div><button class="primary small" data-act="start" data-id="'+b.id+'" data-bay="'+n+'">Start</button></div>').join('')+'</div>'
      :'<div class="empty">'+icon('car-front')+'<p>Check in a scheduled booking or add a walk-in customer.</p><button class="primary" data-act="new" data-walkin="1">'+icon('plus')+'Add walk-in</button></div>');
}
function history(b){
  const key=customerKey(b), rows=listed().filter(r=>customerKey(r)===key);
  const spend=rows.filter(r=>r.state==='complete').reduce((s,r)=>s+total(r),0);
  openModal(safe(b.customer),rows.length+' booking'+(rows.length===1?'':'s')+' · '+money(spend)+' lifetime spend',contactRow(b)
    +'<div class="pick">'+rows.map(r=>'<div class="historyrow"><div><b>'+services[r.service].name+'</b><small>'+prettyDate(r.date)+' · '+safe(r.vehicle)+' · '+money(total(r))+'</small></div>'+status(r.state)+'<button class="rowbtn" data-act="view" data-id="'+r.id+'" aria-label="Open booking BL-'+r.id+'">'+icon('chevron-right')+'</button></div>').join('')+'</div>'
    +'<div class="modalactions"><button class="primary" data-act="rebook" data-id="'+b.id+'">'+icon('plus')+'Book again</button></div>');
}
function openPayment(b){
  openModal('Collect payment','#BL-'+b.id+' · '+safe(b.customer)+' · '+safe(b.vehicle),billHTML(b)
    +'<fieldset class="paychoices"><legend>Payment method</legend><div>'+Object.entries(payMethods).map(([k,[label,sym]],i)=>'<label><input type="radio" name="pay" value="'+k+'"'+(i===0?' checked':'')+'><span>'+icon(sym)+label+'</span></label>').join('')+'</div></fieldset>'
    +'<div class="modalactions"><button class="secondary" data-act="paylater" data-id="'+b.id+'">Collect later</button><button class="primary" data-act="pay" data-id="'+b.id+'">'+icon('check')+'Mark paid · '+money(total(b))+'</button></div>');
}
function receipt(b){
  const method=payMethods[b.payMethod]?.[0]||'—';
  const text='Bayline receipt #BL-'+b.id+'\n'+billLines(b).map(([n,p])=>n+': '+money(p)).join('\n')+'\nTotal: '+money(total(b))+' (paid via '+method+')\nThank you for choosing Bayline!';
  openModal('Receipt','#BL-'+b.id+' · '+prettyDate(b.completedDate||b.date),
    '<div class="receipt"><div class="rhead"><span class="rbrand">Bayline</span><span class="paidstamp">'+icon('circle-check')+'Paid · '+method+'</span></div>'
    +'<dl class="detailgrid">'+detail('Customer',safe(b.customer))+detail('Vehicle',safe(b.vehicle)+' · '+safe(b.plate))+detail('Date',prettyDate(b.completedDate||b.date))+detail('Washer',safe(b.staff||'—'))+'</dl>'
    +billHTML(b)+'<p class="thanks">Thank you for choosing Bayline.</p></div>'
    +'<div class="modalactions">'+(b.phone?'<a class="secondary" href="'+waHref(b.phone,text)+'" target="_blank" rel="noopener">'+icon('message-circle')+'Send on WhatsApp</a>':'')+'<button class="primary" data-act="print">'+icon('printer')+'Print</button></div>','receiptmode');
}

/* =========================================================
   Events
   ========================================================= */
function persist(msg){const ok=save();draw(false);notify(ok?msg:msg+' Saved for this session only.')}
function changed(msg){closeModal();persist(msg)}

document.addEventListener('click',e=>{
  const link=e.target.closest('#dialog a[href^="#"]');
  if(link&&link.getAttribute('href')==='#'+location.hash.slice(1)){closeModal();return}
  const btn=e.target.closest('[data-act]');
  if(!btn)return;
  const act=btn.dataset.act, id=Number(btn.dataset.id), b=bookings.find(row=>row.id===id);
  if(act==='close')return closeModal();
  if(act==='more')return moreSheet();
  if(act==='print')return window.print();
  if(act==='new')return bookingForm(null,Number(btn.dataset.service||0),btn.dataset.walkin==='1');
  if(act==='allocate')return allocate(id);
  if(act==='filter'){stateFilter=btn.dataset.filter;return filter()}
  if(!b)return;
  if(act==='view')return viewBooking(b);
  if(act==='edit')return bookingForm(b);
  if(act==='history')return history(b);
  if(act==='collect')return openPayment(b);
  if(act==='receipt')return receipt(b);
  if(act==='rebook'){bookingForm(null,b.service);const f=dialog.querySelector('#bookingform');['customer','phone','vehicle','plate'].forEach(n=>f.elements[n].value=b[n]);f.elements.type.value=b.type;return updateSummary(f,false)}
  if(act==='cancel-confirm')return openModal('Cancel booking #BL-'+id+'?','This removes the appointment from the schedule.','<div class="modalactions"><button class="secondary" data-act="view" data-id="'+id+'">Keep booking</button><button class="primary dangerfill" data-act="cancel" data-id="'+id+'">Yes, cancel it</button></div>');
  if(act==='cancel'&&['scheduled','waiting'].includes(b.state)){b.state='cancelled';b.bay=null;return changed('Booking #BL-'+id+' cancelled.')}
  if(act==='arrive'&&b.state==='scheduled'){b.state='waiting';b.checkedInAt=Date.now();return changed(b.vehicle+' checked in and added to the queue.')}
  if(act==='start'&&b.state==='waiting'){
    const n=Number(btn.dataset.bay||document.querySelector('#bayselect')?.value);
    if(!freeBays().includes(n))return viewBooking(b);
    b.state='active';b.bay=n;b.staff=document.querySelector('#staffselect')?.value||staff[0];b.startedAt=Date.now();justStarted=n;
    return changed('Wash started in Bay 0'+n+' with '+b.staff+'.');
  }
  if(act==='finish'&&b.state==='active'){
    const n=b.bay;b.state='complete';b.bay=null;b.completedDate=today();b.completedAt=Date.now();
    persist('Wash complete. Bay 0'+n+' is free.');return openPayment(b);
  }
  if(act==='pay'&&isDue(b)){
    b.paid=true;b.payMethod=dialog.querySelector('input[name="pay"]:checked')?.value||'cash';b.paidAt=Date.now();
    persist('Received '+money(total(b))+' via '+payMethods[b.payMethod][0]+'.');return receipt(b);
  }
  if(act==='paylater')return changed('Payment marked as due for #BL-'+id+'.');
});

document.addEventListener('submit',e=>{
  if(e.target.id!=='bookingform')return;
  e.preventDefault();
  const form=e.target, d=new FormData(form);
  const v={customer:d.get('customer').trim(),phone:d.get('phone').trim(),vehicle:d.get('vehicle').trim(),plate:d.get('plate').trim().toUpperCase(),type:d.get('type')||'coupe',service:Number(d.get('service')),addons:d.getAll('addon').map(Number),date:d.get('date'),time:d.get('time'),notes:d.get('notes').trim()};
  for(const name of ['customer','phone','vehicle','plate'])if(!v[name]){form.elements[name].setCustomValidity('Please enter a value.');form.elements[name].reportValidity();return}
  if(form.dataset.id){
    const b=bookings.find(x=>x.id===Number(form.dataset.id));
    if(b){Object.assign(b,v);changed('Booking #BL-'+b.id+' updated.')}
    return;
  }
  const id=Math.max(1000,...bookings.map(b=>b.id))+1, walkin=d.get('walkin')==='on';
  if(walkin)v.date=today();
  bookings.push({...v,id,state:walkin?'waiting':'scheduled',checkedInAt:walkin?Date.now():undefined,bay:null,staff:null,paid:false,payMethod:null});
  changed(walkin?'Walk-in #BL-'+id+' added to the queue.':'Booking #BL-'+id+' created.');
});

document.addEventListener('input',e=>{
  if(e.target.id==='search'){term=e.target.value.trim().toLowerCase();filter()}
  const form=e.target.form;
  if(form?.id==='bookingform'){e.target.setCustomValidity('');updateSummary(form)}
});
document.addEventListener('change',e=>{
  if(e.target.id==='datefilter'){dateFilter=e.target.value;filter()}
  const form=e.target.form;
  if(form?.id==='bookingform'&&e.target.name==='customer'&&!form.dataset.id){
    const match=listed().find(b=>b.customer.toLowerCase()===e.target.value.trim().toLowerCase());
    if(match&&!form.elements.phone.value){['phone','vehicle','plate'].forEach(n=>form.elements[n].value=match[n]);form.elements.type.value=match.type;updateSummary(form)}
  }
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true})});
window.addEventListener('hashchange',go);
window.addEventListener('storage',e=>{if(e.key===storeKey){bookings=readBookings();hardClose();draw(false)}});

go();
if(storageWarning)notify('Browser storage is unavailable. Changes last for this session.');
