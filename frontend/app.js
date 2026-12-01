'use strict';
const $ = id => document.getElementById(id);
let token='', movies=[], currentId=null, detailsId=null;
const safe = value => String(value??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const palettes=[
 {bg:'linear-gradient(155deg,#62403d,#21182c 57%,#090f18)',glow:'#ef8c64',glyph:'♛'},
 {bg:'linear-gradient(145deg,#214151,#102335 57%,#0c101e)',glow:'#5dd1de',glyph:'✧'},
 {bg:'linear-gradient(150deg,#4c253f,#16152b 59%,#0d101d)',glow:'#ea659c',glyph:'◆'},
 {bg:'linear-gradient(145deg,#3f4621,#1d2921 52%,#10151d)',glow:'#c7df6a',glyph:'✦'},
 {bg:'linear-gradient(145deg,#573223,#302021 55%,#111322)',glow:'#ff9861',glyph:'◈'},
 {bg:'linear-gradient(140deg,#302b57,#151d35 55%,#111221)',glow:'#9e8cef',glyph:'★'}
];
const visualFor = movie => {const name=(movie.title||'').toLowerCase(); if(name.includes('padrino'))return palettes[0];if(name.includes('interstellar'))return palettes[1];if(name.includes('caballero')||name.includes('dark knight')||name.includes('batman'))return palettes[2];const hash=[...name].reduce((a,c)=>a+c.charCodeAt(0),0);return palettes[hash%palettes.length];};
function notice(message,isError=false){const el=$('notice');el.hidden=false;el.textContent=message;el.classList.toggle('error',isError);}
async function request(path,options={}){
 const headers={'Accept':'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(token?{'Authorization':`Bearer ${token}`}:{})};
 let response;try{response=await fetch(path,{...options,headers});}catch{throw new Error('No fue posible conectar con la API. Comprueba que el servidor esté encendido.');}
 let data=null;try{data=await response.json();}catch{}
 if(!response.ok){const detail=data?.detail;const message=Array.isArray(detail)?detail.map(x=>`${(x.loc||[]).join('.')}: ${x.msg}`).join('; '):typeof detail==='string'?detail:`Error HTTP ${response.status}`;
   if(response.status===401&&path!=='/login'){token='';updateSession();}
   throw new Error(message);}
 return data;
}
function updateSession(){const logged=!!token;
 $('session-status').textContent=logged?'Autorizada':'Sin iniciar';$('session-status').classList.toggle('active',logged);
 $('session-detail').textContent=logged?'Sesión JWT activa. Ya puedes administrar tu catálogo.':'Inicia sesión para visualizar y administrar tus registros.';
 $('logout-btn').hidden=!logged;$('login-btn').hidden=logged;
 $('email').disabled=logged;$('password').disabled=logged;$('new-btn').disabled=!logged;
 if(!logged){movies=[];render();}
}
function renderGenres(){const selected=$('category').value;const cats=[...new Set(movies.map(m=>String(m.category)))].sort((a,b)=>a.localeCompare(b,'es'));
 $('category').innerHTML='<option value="">Todos los géneros</option>'+cats.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('');$('category').value=cats.includes(selected)?selected:'';
 $('genre-strip').innerHTML=['Todos',...cats].map((name,i)=>`<button type="button" class="genre-chip ${(!i&&!$('category').value)||(i&&$('category').value===name)?'selected':''}" data-category="${safe(i?name:'')}">${safe(name)}</button>`).join('');
 $('collection-categories').textContent=cats.length;
}
function renderHero(){const feature=movies[0];const el=$('hero-art');if(feature){const p=visualFor(feature);el.style.background=p.bg;$('hero-art-glyph').textContent=p.glyph;$('hero-title').textContent=feature.title;$('hero-summary').textContent=feature.overview;$('hero-meta').innerHTML=`<span>${safe(feature.year)}</span><span>•</span><span>★ ${safe(feature.rating)} / 10</span><span>•</span><span>${safe(feature.category)}</span>`;}else{el.style.background='';$('hero-art-glyph').textContent='✦';$('hero-title').textContent='El cine empieza aquí.';$('hero-summary').textContent='Explora, organiza y administra tu propia colección de películas. Un catálogo visual conectado a tu API.';$('hero-meta').innerHTML='<span>CATÁLOGO PERSONAL</span><span>•</span><span>JWT SEGURO</span><span>•</span><span>CRUD COMPLETO</span>';}}
function render(){const q=$('search').value.toLocaleLowerCase('es').trim(),cat=$('category').value;
 const filtered=movies.filter(m=>String(m.title).toLocaleLowerCase('es').includes(q)&&(!cat||m.category===cat));
 $('total-count').textContent=movies.length;$('collection-count').textContent=movies.length;
 $('avg-rating').textContent=movies.length?(movies.reduce((s,m)=>s+Number(m.rating),0)/movies.length).toFixed(1):'—';
 $('movie-grid').innerHTML=filtered.length?filtered.map(m=>{const p=visualFor(m);return `<article class="movie-card"><button type="button" class="poster" data-action="details" data-id="${safe(m.id)}" style="--poster-bg:${p.bg};--poster-glow:${p.glow}" aria-label="Ver detalles de ${safe(m.title)}"><div class="poster-top"><span class="poster-badge">DANICINE</span><span class="poster-rating">★ ${safe(m.rating)}</span></div><span class="poster-glyph" aria-hidden="true">${p.glyph}</span><div class="poster-mini"><span>PELÍCULA · ${safe(m.year)}</span><strong>${safe(m.title)}</strong><em>${safe(m.category).toUpperCase()}</em></div></button><div class="movie-info"><h3>${safe(m.title)}</h3><p>${safe(m.year)} · ${safe(m.category)}</p><div class="movie-actions"><button type="button" class="mini-btn" data-action="details" data-id="${safe(m.id)}">ⓘ Detalles</button><button type="button" class="mini-btn" data-action="edit" data-id="${safe(m.id)}">✎ Editar</button><button type="button" class="mini-btn delete" data-action="delete" data-id="${safe(m.id)}">Eliminar</button></div></div></article>`}).join(''):`<div class="empty-state"><div class="empty-icon">🎬</div><h3>${!token?'Tu cine te está esperando':movies.length?'No encontramos esa película':'Tu colección está vacía'}</h3><p>${!token?'Inicia sesión para cargar tu biblioteca.':movies.length?'Prueba con otro título o género.':'Agrega tu primera película con el botón superior.'}</p></div>`;
 renderHero();
}
async function loadMovies(){if(!token)return;try{const data=await request('/movies');movies=Array.isArray(data)?data:[];renderGenres();render();}catch(err){notice(err.message,true);}}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();const btn=$('login-btn');btn.disabled=true;try{const data=await request('/login',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),password:$('password').value})});token=data.access_token;$('password').value='';updateSession();await loadMovies();notice('¡Bienvenido! Tu colección está lista para administrar.');}catch(err){notice(err.message,true);}finally{btn.disabled=false;}});
$('logout-btn').addEventListener('click',()=>{token='';updateSession();renderGenres();notice('Has cerrado sesión.');});
$('refresh-btn').addEventListener('click',async()=>{if(!token){notice('Inicia sesión para consultar la biblioteca.',true);return;}await loadMovies();notice('Catálogo actualizado desde SQLite.');});
$('search').addEventListener('input',render);
$('category').addEventListener('change',()=>{renderGenres();render();});
$('genre-strip').addEventListener('click',e=>{const btn=e.target.closest('[data-category]');if(!btn)return;$('category').value=btn.dataset.category;renderGenres();render();});
$('hero-scroll').addEventListener('click',()=>{$('catalogo').scrollIntoView({behavior:'smooth'});});
$('hero-details').addEventListener('click',()=>{if(movies.length)openDetails(movies[0]);else {notice('Inicia sesión y agrega películas para ver su ficha.',true);$('catalogo').scrollIntoView({behavior:'smooth'});}});
function openForm(movie){if(!token)return notice('Debes iniciar sesión.',true);currentId=movie?.id??null;$('form-title').textContent=movie?'Editar película':'Agregar película';$('movie-id').value=movie?.id??'';$('movie-id').readOnly=!!movie;$('movie-title').value=movie?.title??'';$('movie-year').value=movie?.year??'';$('movie-rating').value=movie?.rating??'';$('movie-category').value=movie?.category??'';$('movie-overview').value=movie?.overview??'';$('movie-dialog').showModal();}
function openDetails(movie){detailsId=movie.id;const p=visualFor(movie);$('details-art').style.setProperty('--poster-bg',p.bg);$('details-art-glyph').textContent=p.glyph;$('details-title').textContent=movie.title;$('details-meta').innerHTML=`<span>${safe(movie.year)}</span><span>★ ${safe(movie.rating)} / 10</span><span>${safe(movie.category)}</span><span>ID #${safe(movie.id)}</span>`;$('details-overview').textContent=movie.overview;$('details-dialog').showModal();}
$('new-btn').addEventListener('click',()=>openForm(null));
$('close-dialog').addEventListener('click',()=>$('movie-dialog').close());$('cancel-dialog').addEventListener('click',()=>$('movie-dialog').close());$('close-details').addEventListener('click',()=>$('details-dialog').close());
$('details-edit').addEventListener('click',()=>{const movie=movies.find(m=>m.id===detailsId);$('details-dialog').close();if(movie)openForm(movie);});
$('details-delete').addEventListener('click',async()=>{const movie=movies.find(m=>m.id===detailsId);$('details-dialog').close();if(movie)await deleteMovie(movie);});
async function deleteMovie(movie){if(!token){notice('Debes iniciar sesión.',true);return;}if(!confirm(`¿Eliminar "${movie.title}" (ID ${movie.id}) de SQLite? Esta acción no se puede deshacer.`))return;try{await request(`/movies/${movie.id}`,{method:'DELETE'});await loadMovies();notice(`Película "${movie.title}" eliminada correctamente.`);}catch(err){notice(err.message,true);}}
$('movie-grid').addEventListener('click',async e=>{const btn=e.target.closest('[data-action]');if(!btn)return;const movie=movies.find(m=>m.id===Number(btn.dataset.id));if(!movie)return;if(btn.dataset.action==='details')openDetails(movie);if(btn.dataset.action==='edit')openForm(movie);if(btn.dataset.action==='delete')await deleteMovie(movie);});
$('movie-form').addEventListener('submit',async e=>{e.preventDefault();const movie={id:Number($('movie-id').value),title:$('movie-title').value.trim(),overview:$('movie-overview').value.trim(),year:Number($('movie-year').value),rating:Number($('movie-rating').value),category:$('movie-category').value.trim()};const editing=currentId!==null,btn=$('save-btn');btn.disabled=true;try{await request(editing?`/movies/${currentId}`:'/movies',{method:editing?'PUT':'POST',body:JSON.stringify(movie)});$('movie-dialog').close();await loadMovies();notice(editing?'Película actualizada y guardada en SQLite.':'Película creada y guardada en SQLite.');}catch(err){notice(err.message,true);}finally{btn.disabled=false;}});
async function checkHealth(){try{const res=await fetch('/health');if(!res.ok)throw Error();$('backend-status').textContent='API conectada';document.querySelector('.connection-dot').classList.add('ok');}catch{$('backend-status').textContent='API sin conexión';document.querySelector('.connection-dot').classList.add('fail');}}
updateSession();renderGenres();checkHealth();
