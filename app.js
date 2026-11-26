/* SAKA — plain JS front end. Talks to /api/*.php (MySQL); falls back to sample data if the API is offline. */
const LOGO = 'https://base44.app/api/apps/6aecc662fecda051360d8665/files/mp/public/6aecc662fecda051360d8665/f98acc1a3_saka-logo.jpeg';
const TAGLINE = 'Duol sa uma, duol sa imo.', CITY = 'Baybay City, Leyte';
const CATEGORIES = [
  {value:'fruits',label:'Fruits',icon:'🍎'},{value:'vegetables',label:'Vegetables',icon:'🥕'},
  {value:'rice_grains',label:'Rice & Grains',icon:'🌾'},{value:'root_crops',label:'Root Crops',icon:'🌱'},
  {value:'livestock_poultry',label:'Livestock & Poultry',icon:'🐔'},{value:'other',label:'Other Farm Products',icon:'🌼'}];
const CAT = Object.fromEntries(CATEGORIES.map(c=>[c.value,c]));
const BARANGAYS = ['Poblacion','Pangasugan','Gabas','Kilim','Patag','Bunga','Guadalupe','Hibunawan','Marcelo','Punta','San Agustin','Sto. Rosario','Maghubas','Maybog','Caridad','Other'];
const UNITS = ['per kilogram','per gram','per piece','per bundle','per sack (50kg)','per tray','per liter','per dozen'];

const $ = (s,r=document)=>r.querySelector(s), $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso = n => '₱'+Number(n||0).toLocaleString('en-PH',{maximumFractionDigits:2});
const qs = k => new URLSearchParams(location.search).get(k) || '';

/* ---------- sample data (used only when the PHP API is unreachable) ---------- */
const SAMPLE_FARMERS = [
 {id:1,user_id:1,full_name:'Roberto Dela Cruz',farm_name:'Dela Cruz Family Farm',barangay:'Gabas',introduction:'Third-generation vegetable grower. Tomatoes, eggplant and pechay picked the morning you order.'},
 {id:2,user_id:2,full_name:'Luz Villamor',farm_name:'Nanay Luz Garden',barangay:'Pangasugan',introduction:'Backyard greens, camote tops and native chicken eggs from the hills of Pangasugan.'},
 {id:3,user_id:3,full_name:'Rodolfo Abella',farm_name:'Abella Rice & Root Crops',barangay:'Kilim',introduction:'Milled native rice, camote and gabi, sold by the kilo or by the sack.'}];
const SAMPLE_PRODUCTS = [
 {id:1,farmer_id:1,name:'Native Tomatoes',category:'vegetables',price:60,unit:'per kilogram',quantity:'40 kg',availability:'available',barangay:'Gabas',description:'Vine-ripened tomatoes, picked the same morning.'},
 {id:2,farmer_id:1,name:'Eggplant (Talong)',category:'vegetables',price:50,unit:'per kilogram',quantity:'30 kg',availability:'available',barangay:'Gabas',description:'Long purple eggplant, firm and glossy.'},
 {id:3,farmer_id:2,name:'Camote Tops',category:'vegetables',price:20,unit:'per bundle',quantity:'50 bundles',availability:'available',barangay:'Pangasugan',description:'Fresh camote tops for sinigang and ginataan.'},
 {id:4,farmer_id:2,name:'Native Chicken Eggs',category:'livestock_poultry',price:12,unit:'per piece',quantity:'4 trays',availability:'limited',barangay:'Pangasugan',description:'Free-range eggs from backyard chickens.'},
 {id:5,farmer_id:3,name:'Native Rice',category:'rice_grains',price:2800,unit:'per sack (50kg)',quantity:'12 sacks',availability:'available',barangay:'Kilim',description:'Locally milled rice from nearby paddies.'},
 {id:6,farmer_id:3,name:'Sweet Potato (Camote)',category:'root_crops',price:40,unit:'per kilogram',quantity:'70 kg',availability:'available',barangay:'Kilim',description:'Orange-fleshed camote, freshly dug.'},
 {id:7,farmer_id:1,name:'Lakatan Bananas',category:'fruits',price:70,unit:'per kilogram',quantity:'60 kg',availability:'limited',barangay:'Gabas',description:'Sweet lakatan from backyard farms.'},
 {id:8,farmer_id:3,name:'Gabi (Taro)',category:'root_crops',price:55,unit:'per kilogram',quantity:'25 kg',availability:'unavailable',barangay:'Kilim',description:'Gabi corms, good for laing.'}];

let offline = false;
async function api(path, opts={}){
  try{
    const res = await fetch('api/'+path, {credentials:'same-origin', headers:{'Content-Type':'application/json'}, ...opts});
    const ct = res.headers.get('content-type')||'';
    if(!ct.includes('json')) throw new Error('no api');
    const data = await res.json();
    if(!res.ok) throw Object.assign(new Error(data.error||'Request failed'),{api:true});
    return data;
  }catch(e){ if(e.api) throw e; offline = true; throw new Error('offline'); }
}
async function getProducts(params={}){
  try{ return await api('products.php?'+new URLSearchParams(params)); }
  catch(e){
    if(e.api) throw e;
    let list = SAMPLE_PRODUCTS.map(p=>({...p, farmer_name:SAMPLE_FARMERS.find(f=>f.user_id===p.farmer_id).full_name, farm_name:SAMPLE_FARMERS.find(f=>f.user_id===p.farmer_id).farm_name}));
    if(params.id) return list.filter(p=>String(p.id)===String(params.id));
    if(params.category) list=list.filter(p=>p.category===params.category);
    if(params.barangay) list=list.filter(p=>p.barangay===params.barangay);
    if(params.farmer_id) list=list.filter(p=>String(p.farmer_id)===String(params.farmer_id));
    if(params.q){const q=params.q.toLowerCase();list=list.filter(p=>(p.name+p.description+p.barangay+(CAT[p.category]||{}).label).toLowerCase().includes(q));}
    if(params.sort==='price_asc') list.sort((a,b)=>a.price-b.price); if(params.sort==='price_desc') list.sort((a,b)=>b.price-a.price);
    return params.limit?list.slice(0,+params.limit):list;
  }
}
async function getFarmers(id){
  try{ return await api('farmers.php'+(id?'?id='+id:'')); }
  catch(e){ if(e.api) throw e;
    const counts={}; SAMPLE_PRODUCTS.forEach(p=>counts[p.farmer_id]=(counts[p.farmer_id]||0)+1);
    const l=SAMPLE_FARMERS.map(f=>({...f,product_count:counts[f.user_id]||0}));
    return id?l.filter(f=>String(f.id)===String(id)):l; }
}
let USER = null;
async function loadUser(){ try{ USER = (await api('auth.php?action=me')).user; }catch(e){ USER=null; } }

/* ---------- shared pieces ---------- */
const logoImg = (cls='') => `<img src="${LOGO}" alt="SAKA — ${TAGLINE}" class="${cls}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'logo-fallback',textContent:'saka'}))">`;
function productCard(p){
  const av = p.availability||'available', avl = {available:'Available',limited:'Limited stock',unavailable:'Unavailable'}[av]||'Available';
  const img = p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">` : (CAT[p.category]||{icon:'🌱'}).icon;
  return `<article class="pcard"><a href="product.html?id=${p.id}" class="pimg">${img}<span class="badge">${esc((CAT[p.category]||{}).label||'Farm product')}</span></a>
   <div class="pbody"><h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3>
   <p class="meta">👤 ${esc(p.farm_name||p.farmer_name||'')}</p><p class="meta">📍 ${esc(p.barangay?p.barangay+', Baybay':'Baybay City')}</p>
   <div class="pfoot"><div><p class="price">${peso(p.price)}<small>${esc(p.unit)}</small></p><p class="stock">${esc(p.quantity||'Ask for stock')}</p></div><span class="av ${av}">${avl}</span></div></div></article>`;
}
function farmerCard(f){
  const ini = (f.full_name||f.farm_name||'A').split(' ').map(s=>s[0]).slice(0,2).join('');
  return `<a class="fcard" href="farmer.html?id=${f.id}"><div class="fph">${f.photo_url?`<img src="${esc(f.photo_url)}" alt="">`:esc(ini)}</div>
   <div><h3>${esc(f.farm_name||f.full_name)}</h3><p class="where">📍 ${esc(f.barangay?f.barangay+', Baybay City':'Baybay City')}</p><p class="i">${esc(f.introduction||'')}</p>
   <p class="n">${f.product_count||0} ${f.product_count===1?'listing':'listings'}</p></div></a>`;
}
const empty = (t,b)=>`<div class="empty"><strong>${t}</strong>${b}</div>`;

function renderHeader(){
  const page = document.body.dataset.page, links=[['index.html','Home','home'],['marketplace.html','Marketplace','marketplace'],['farmers.html','Farmers','farmers'],['about.html','About','about'],['contact.html','Contact','contact']];
  const nav = links.map(l=>`<a href="${l[0]}" class="${page===l[2]?'active':''}">${l[1]}</a>`).join('');
  const initial = USER ? (USER.full_name||USER.email||'S').trim()[0].toUpperCase() : '';
  const right = USER
    ? `<a class="pill soft sm hide-m" href="dashboard.html">Dashboard</a><a class="avatar" href="dashboard.html" aria-label="Your account">${esc(initial)}</a><button class="linkbtn hide-m" id="logout">Sign out</button>`
    : `<a class="linkbtn hide-m" href="login.html">Log in</a><a class="pill solid sm hide-m" href="register.html">Register</a>`;
  $('#site-header').innerHTML = `<div class="topbar"><div class="shell"><em>${TAGLINE}</em><a href="register.html">Selling from your farm? Ibaligya ang imong ani →</a></div></div>
  <header class="site"><div class="shell bar"><a class="logo" href="index.html" aria-label="SAKA home">${logoImg()}</a><nav class="main">${nav}</nav>
  <form class="hsearch" action="marketplace.html"><input name="q" placeholder="Search produce…" aria-label="Search produce"></form>
  <div class="hright">${right}<button class="burger" aria-label="Toggle menu" aria-expanded="false">☰</button></div></div>
  <div class="drawer"><form action="marketplace.html" style="margin-bottom:12px"><input class="in" name="q" placeholder="Search produce…"></form>${links.map(l=>`<a href="${l[0]}">${l[1]}</a>`).join('')}
  ${USER?'<a href="dashboard.html">Dashboard</a><a href="#" id="logout2">Sign out</a>':'<a href="login.html">Log in</a><a href="register.html">Register</a>'}</div></header>`;
  const b=$('.burger'); b.onclick=()=>{const o=$('.drawer').classList.toggle('open');b.setAttribute('aria-expanded',o);b.textContent=o?'✕':'☰'};
  [$('#logout'),$('#logout2')].forEach(el=>el&&(el.onclick=async e=>{e.preventDefault();await api('auth.php?action=logout',{method:'POST'}).catch(()=>{});location.href='index.html';}));
}
function renderFooter(){
  $('#site-footer').innerHTML = `<footer class="site"><div class="shell fgrid"><div><span class="flogo">${logoImg()}</span>
  <p class="about">SAKA is a local agricultural marketplace connecting the farmers of ${CITY} with the households, restaurants and stores who cook with what they grow.</p><p class="tag">${TAGLINE}</p></div>
  <div><h4>Explore</h4><ul><li><a href="marketplace.html">Marketplace</a></li><li><a href="farmers.html">Our Farmers</a></li><li><a href="about.html">About SAKA</a></li><li><a href="contact.html">Contact</a></li></ul></div>
  <div><h4>For Farmers</h4><ul><li><a href="register.html">Create a farmer account</a></li><li><a href="dashboard.html">Post a product</a></li><li><a href="dashboard.html">Farmer dashboard</a></li></ul></div>
  <div><h4>Reach us</h4><ul><li>📍 ${CITY}, Philippines</li><li>✉️ <a href="contact.html">Contact the SAKA team</a></li><li>💬 Buyers and farmers coordinate directly through SAKA</li></ul></div></div>
  <div class="fbottom"><div class="shell" style="display:flex;flex-direction:column;gap:8px"><p>© ${new Date().getFullYear()} SAKA. Built for local farmers.</p><p>SAKA connects buyers and farmers. Payment, pricing and pickup are arranged directly between both parties.</p></div></div></footer>`;
}
const notice = ()=> offline ? `<p class="muted" style="font-size:.8rem;margin:0 0 12px">Showing sample data — the PHP/MySQL API isn't reachable.</p>` : '';

/* ---------- pages ---------- */
const pages = {
async home(){
  $('#cats').innerHTML = CATEGORIES.map(c=>`<a href="marketplace.html?category=${c.value}"><span class="ic">${c.icon}</span><span class="l">${c.label==='Other Farm Products'?'More':c.label.replace(' & ',' ')}</span></a>`).join('');
  $('#hero-search').onsubmit=e=>{e.preventDefault();const q=$('#hero-q').value.trim();location.href='marketplace.html'+(q?'?q='+encodeURIComponent(q):'')};
  const [prods,farmers] = await Promise.all([getProducts({limit:8,sort:'new'}),getFarmers()]);
  $('#fresh').innerHTML = prods.length ? prods.slice(0,8).map(productCard).join('') : empty('No products available yet','As soon as local farmers post their harvest it will appear here.');
  const top = [...farmers].sort((a,b)=>b.product_count-a.product_count).slice(0,3);
  $('#featured-farmers').innerHTML = top.length ? top.map(farmerCard).join('') : empty('','Farmer profiles will appear here as local growers join SAKA.');
},
async marketplace(){
  const st = {q:qs('q'),category:qs('category'),barangay:'',sort:'new'};
  $('#f-q').value=st.q; $('#f-b').innerHTML='<option value="">All barangays</option>'+BARANGAYS.map(b=>`<option>${b}</option>`).join('');
  $('#pills').innerHTML = [{value:'',label:'All'},...CATEGORIES].map(c=>`<button data-c="${c.value}" class="${c.value===st.category?'on':''}">${c.label}</button>`).join('');
  async function run(){
    $('#results').innerHTML='<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    const params = Object.fromEntries(Object.entries(st).filter(([,v])=>v));
    const list = await getProducts(params);
    $('#count').textContent = list.length+(list.length===1?' product':' products');
    $('#results').innerHTML = list.length ? list.map(productCard).join('') : empty('No products match your search','Try a different word, another category or all barangays.');
    $('#notice').innerHTML = notice();
  }
  $('#f-q').oninput=e=>{st.q=e.target.value.trim();clearTimeout(run.t);run.t=setTimeout(run,250)};
  $('#f-b').onchange=e=>{st.barangay=e.target.value;run()}; $('#f-s').onchange=e=>{st.sort=e.target.value;run()};
  $('#pills').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.category=b.dataset.c;$$('#pills button').forEach(x=>x.classList.toggle('on',x===b));run()};
  run();
},
async product(){
  const [p] = await getProducts({id:qs('id')});
  if(!p){ $('#detail').innerHTML = empty('Product not found','<a href="marketplace.html" class="pill solid sm" style="margin-top:12px">Back to marketplace</a>'); return; }
  document.title = p.name+' — SAKA';
  const img = p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:(CAT[p.category]||{icon:'🌱'}).icon;
  $('#detail').innerHTML = `<div><div class="pimg">${img}</div></div><div>
   <p class="eyebrow">${esc((CAT[p.category]||{}).label||'Farm product')}</p><h1 style="font-size:2rem;margin:6px 0">${esc(p.name)}</h1>
   <p class="price" style="font-size:1.6rem">${peso(p.price)}<small style="font-size:.8rem">${esc(p.unit)}</small></p>
   <p class="muted" style="margin-top:12px">${esc(p.description||'')}</p>
   <dl class="kv"><dt>Available</dt><dd>${esc(p.quantity||'Ask the farmer')}</dd><dt>Pickup</dt><dd>${esc(p.barangay||'Baybay City')}, Baybay City</dd>
   <dt>Farmer</dt><dd><a href="farmer.html?id=${p.farmer_profile_id||p.farmer_id}" style="color:var(--primary);font-weight:600">${esc(p.farm_name||p.farmer_name||'View farmer')}</a></dd></dl>
   <div class="panel"><h2>Send a purchase request</h2>
   <form id="inq"><label class="f" for="iq">Quantity you need</label><input class="in" id="iq" placeholder="e.g. 5 kg" required>
   <label class="f" for="in">Note to the farmer (optional)</label><textarea class="in" id="in" rows="3"></textarea>
   <button class="pill solid" style="margin-top:14px">Send request</button><p class="msg" id="im" role="status"></p></form></div></div>`;
  $('#inq').onsubmit=async e=>{e.preventDefault();const m=$('#im');m.className='msg';
    if(!USER){m.className='msg err';m.innerHTML='Please <a href="login.html" style="text-decoration:underline">log in</a> or <a href="register.html" style="text-decoration:underline">register</a> to send a request.';return;}
    try{await api('inquiries.php',{method:'POST',body:JSON.stringify({product_id:p.id,quantity:$('#iq').value,note:$('#in').value})});m.className='msg ok';m.textContent='Request sent. The farmer will respond through your dashboard.';e.target.reset();}
    catch(err){m.className='msg err';m.textContent=err.message==='offline'?'The server is offline, so the request could not be sent.':err.message;}};
},
async farmers(){
  const all = await getFarmers(); const draw=q=>{const t=q.toLowerCase();const l=all.filter(f=>!t||(f.farm_name+f.full_name+f.barangay).toLowerCase().includes(t));
    $('#flist').innerHTML=l.length?l.map(farmerCard).join(''):empty('No farmers found','Try another name or barangay.');};
  draw(''); $('#fq').oninput=e=>draw(e.target.value.trim());
},
async farmer(){
  const [f] = await getFarmers(qs('id'));
  if(!f){ $('#fhead').innerHTML = empty('Farmer not found','<a href="farmers.html" class="pill solid sm" style="margin-top:12px">All farmers</a>'); return; }
  document.title = (f.farm_name||f.full_name)+' — SAKA';
  $('#fhead').innerHTML = `<p class="eyebrow">Farmer profile</p><h1>${esc(f.farm_name||f.full_name)}</h1><p class="s">${esc(f.full_name)} · 📍 ${esc(f.barangay||'Baybay City')}, Baybay City</p><p class="s">${esc(f.introduction||'')}</p>`;
  const list = await getProducts({farmer_id:f.user_id});
  $('#fprods').innerHTML = list.length?list.map(productCard).join(''):empty('No listings yet','This farmer has no products posted right now.');
},
async login(){
  $('#form').onsubmit=async e=>{e.preventDefault();const m=$('#m');m.className='msg';
    try{await api('auth.php?action=login',{method:'POST',body:JSON.stringify({email:$('#email').value,password:$('#pw').value})});location.href='dashboard.html';}
    catch(err){m.className='msg err';m.textContent=err.message==='offline'?'The server is offline. Run the site with PHP and MySQL to log in.':err.message;}};
},
async register(){
  $('#brgy').innerHTML=BARANGAYS.map(b=>`<option>${b}</option>`).join('');
  $('#form').onsubmit=async e=>{e.preventDefault();const m=$('#m');m.className='msg';
    const body={full_name:$('#name').value,email:$('#email').value,password:$('#pw').value,role:$('input[name=role]:checked').value,barangay:$('#brgy').value,farm_name:$('#farm').value};
    try{await api('auth.php?action=register',{method:'POST',body:JSON.stringify(body)});location.href='dashboard.html';}
    catch(err){m.className='msg err';m.textContent=err.message==='offline'?'The server is offline. Run the site with PHP and MySQL to register.':err.message;}};
},
async dashboard(){
  if(!USER){ $('#dash').innerHTML = empty('Please log in','<a href="login.html" class="pill solid sm" style="margin-top:12px">Log in</a>'); return; }
  const farmer = USER.role==='farmer';
  $('#dash').innerHTML = `<p class="eyebrow">${farmer?'Farmer dashboard':'Your account'}</p><h1 style="font-size:2rem;margin:6px 0 20px">Kumusta, ${esc(USER.full_name||'')}</h1>
  <div class="cols2">${farmer?`<div class="panel"><h2>Post a product</h2><form id="pf">
   <label class="f">Product name</label><input class="in" name="name" required>
   <label class="f">Category</label><select class="in" name="category">${CATEGORIES.map(c=>`<option value="${c.value}">${c.label}</option>`).join('')}</select>
   <label class="f">Price (₱)</label><input class="in" name="price" type="number" min="0" step="0.01" required>
   <label class="f">Unit</label><select class="in" name="unit">${UNITS.map(u=>`<option>${u}</option>`).join('')}</select>
   <label class="f">Quantity on hand</label><input class="in" name="quantity" placeholder="e.g. 40 kg">
   <label class="f">Pickup barangay</label><select class="in" name="barangay">${BARANGAYS.map(b=>`<option>${b}</option>`).join('')}</select>
   <label class="f">Availability</label><select class="in" name="availability"><option value="available">Available</option><option value="limited">Limited stock</option><option value="unavailable">Unavailable</option></select>
   <label class="f">Description</label><textarea class="in" name="description" rows="3"></textarea>
   <label class="f">Photo URL (optional)</label><input class="in" name="image_url" type="url">
   <button class="pill solid" style="margin-top:14px">Post product</button><p class="msg" id="pm"></p></form></div>`:''}
   <div><div class="panel"><h2>${farmer?'Requests from buyers':'Your purchase requests'}</h2><div id="inqs">Loading…</div></div>
   ${farmer?'<div class="panel" style="margin-top:16px"><h2>Your listings</h2><div id="mine">Loading…</div></div>':''}</div></div>`;
  const loadInq=async()=>{try{const l=(await api('inquiries.php')).inquiries;$('#inqs').innerHTML=l.length?`<table class="table"><tr><th>Product</th><th>${farmer?'Buyer':'Farmer'}</th><th>Qty</th><th>Status</th></tr>${l.map(i=>`<tr><td>${esc(i.product_name)}</td><td>${esc(farmer?i.buyer_name:i.farmer_name)}</td><td>${esc(i.quantity)}</td><td><span class="status">${esc(i.status)}</span></td></tr>`).join('')}</table>`:'<p class="muted">Nothing yet.</p>';}catch(e){$('#inqs').textContent='Could not load requests.';}};
  loadInq();
  if(farmer){
    const loadMine=async()=>{const l=await getProducts({farmer_id:USER.id});$('#mine').innerHTML=l.length?l.map(p=>`<p style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border)"><span>${esc(p.name)} · ${peso(p.price)} ${esc(p.unit)}</span><button class="linkbtn" data-del="${p.id}">Delete</button></p>`).join(''):'<p class="muted">No listings yet.</p>';};
    loadMine();
    $('#mine').onclick=async e=>{const id=e.target.dataset.del;if(!id||!confirm('Delete this listing?'))return;await api('products.php?id='+id,{method:'DELETE'});loadMine();};
    $('#pf').onsubmit=async e=>{e.preventDefault();const m=$('#pm');m.className='msg';
      try{await api('products.php',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});m.className='msg ok';m.textContent='Product posted.';e.target.reset();loadMine();}
      catch(err){m.className='msg err';m.textContent=err.message;}};
  }
}};

document.addEventListener('DOMContentLoaded', async()=>{
  await loadUser(); renderHeader(); renderFooter();
  const fn = pages[document.body.dataset.page]; if(fn) await fn();
});
