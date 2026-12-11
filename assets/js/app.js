/* Learn with Anshu — router, pages, UI helpers. Curated data: /data/*.json; personal data: IndexedDB. */
const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={domains:[],resources:[],roadmaps:[]},view=$('#view');
const kv=async(k,d)=>(await DB.get('kv',k))?.v??d,kvSet=(k,v)=>DB.put('kv',{id:k,v});
const TYPES=['YouTube video','YouTube playlist','Website','Article','Research paper','Documentation','Podcast','Online tool','External course'];
const STAT=['To learn','Learning','Completed'];
const CATS=['Concepts','Important Information','Insights','Questions','Problems','Solutions','Research','Ideas','Personal Discoveries'];
const opts=(a,v)=>a.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`).join('');
const pref=()=>JSON.parse(localStorage.lwa||'{}');
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2000)};
function applyPrefs(){const p=pref(),dark=p.theme=='dark'||(p.theme!='light'&&matchMedia('(prefers-color-scheme:dark)').matches);
 document.documentElement.dataset.theme=dark?'dark':'light';if(p.accent)document.documentElement.style.setProperty('--ac',p.accent)}
/* Strip scripts/handlers from note HTML (protects against malicious imported backups). */
function clean(h){const d=new DOMParser().parseFromString(h||'','text/html');
 d.querySelectorAll('script,iframe,object,embed,style,link').forEach(e=>e.remove());
 d.body.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))e.removeAttribute(a.name)}));return d.body.innerHTML}
const text=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent;

/* Generic modal form: fields = [name,label,type,options] */
function form(title,fields,init,save){const d=$('#dlg');
 d.innerHTML=`<form method="dialog"><h3>${title}</h3>${fields.map(([n,l,t,o],i)=>`<label>${l}${t=='select'?`<select name="${n}">${opts(o,init[n])}</select>`:t=='area'?`<textarea name="${n}" rows="6">${esc(init[n])}</textarea>`:`<input name="${n}" type="${t||'text'}" value="${esc(init[n])}" ${i==0||t=='url'?'required':''}>`}</label>`).join('')}
 <div class="row"><button value="x" class="ghost" formnovalidate>Cancel</button><button value="ok" class="btn">Save</button></div></form>`;
 d.showModal();d.querySelector('form').onsubmit=async e=>{if(e.submitter.value!='ok')return;
  const o={...init};new FormData(e.target).forEach((v,k)=>o[k]=v);await save(o);toast('Saved');route()}}
const resForm=(init={})=>form(init.id?'Edit resource':'Add resource',[['title','Title'],['url','URL','url'],['description','Description','area'],['type','Type','select',TYPES],['domain','Domain','select',S.domains.map(d=>d.name)],['tags','Tags (comma separated)'],['difficulty','Difficulty','select',['Beginner','Intermediate','Advanced']]],
 {type:TYPES[0],domain:S.domains[0]?.name,difficulty:'Beginner',...init},o=>DB.put('resources',{...o,added:o.added||new Date().toISOString().slice(0,10)}));
const rmForm=()=>form('Custom roadmap',[['title','Roadmap title'],['steps','Steps (one per line)','area']],{},o=>{
 const steps=o.steps.split('\n').map(t=>t.trim()).filter(Boolean).map(t=>({t}));if(!steps.length)return toast('Add at least one step');return DB.put('roadmaps',{title:o.title,steps})});
const newNote=async()=>{const n=await DB.put('notes',{title:'Untitled',cat:CATS[0],tags:'',body:'',updated:Date.now()});location.hash='#/notes/'+n.id};

/* ---------- Pages ---------- */
async function home(){const p=pref(),h=new Date().getHours(),g=h<12?'morning':h<17?'afternoon':'evening';
 const [mine,notes,rms,pr,focus]=await Promise.all([DB.all('resources'),DB.all('notes'),DB.all('roadmaps'),kv('progress',{}),kv('focus','')]);
 const allR=[...mine,...S.resources].sort((a,b)=>(b.added||'').localeCompare(a.added||'')),allM=[...rms,...S.roadmaps];
 const done=allM.reduce((n,r)=>n+Object.values(pr[r.id]||{}).filter(Boolean).length,0),steps=allM.reduce((n,r)=>n+r.steps.length,0);
 const cont=allM.filter(r=>{const n=Object.values(pr[r.id]||{}).filter(Boolean).length;return n>0&&n<r.steps.length});
 view.innerHTML=`<h1 class="hand">Good ${g}, ${esc(p.name||'Anshu')}.</h1><p class="mut">${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}. This is my corner for everything worth learning.</p>
 ${S.err?'<p class="empty">Curated data could not load. Open the site through a local server or GitHub Pages (see README).</p>':''}
 <div class="card sticky"><label class="hand">Right now I'm learning…</label><input id="focus" value="${esc(focus)}" placeholder="What are you learning right now?" style="width:100%;font:inherit;background:none;border:0;border-bottom:1px solid var(--bd);padding:6px 0;color:inherit"></div>
 <div class="stats"><div class="card"><b>${allR.length}</b>resources</div><div class="card"><b>${notes.length}</b>notes</div><div class="card"><b>${steps?Math.round(done/steps*100):0}%</b>roadmap progress</div></div>
 <h2>Browse by category</h2><div id="chips" class="chips"></div><div id="lv" class="chips"></div><div id="sr" class="chips"></div><div id="cat" class="list"></div><p><a id="more" href="#/resources">See all in Resources →</a></p><h2>Continue learning</h2>${cont.map(r=>`<a class="item" href="#/roadmaps">${esc(r.title)}</a>`).join('')||'<p class="empty">Tick off a roadmap step and it will show up here.</p>'}
 
 <h2>Recent notes</h2>${notes.sort((a,b)=>b.updated-a.updated).slice(0,4).map(n=>`<a class="item" href="#/notes/${n.id}">${esc(n.title)}</a>`).join('')||'<p class="empty">Nothing written yet. Jot down the first thing you learned today.</p>'}`;
 $('#focus').onchange=e=>kvSet('focus',e.target.value);
 const F={d:'',l:'',s:''},FD={d:'domain',l:'difficulty',s:'org'};
 const ok=(r,skip)=>Object.keys(F).every(k=>k==skip||!F[k]||r[FD[k]]==F[k]);
 const cnt=(k,v)=>allR.filter(r=>ok(r,k)&&(!v||r[FD[k]]==v)).length;
 const top=Object.entries(allR.reduce((a,r)=>(r.org&&(a[r.org]=(a[r.org]||0)+1),a),{})).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0]);
 const row=(id,lab,k,vals)=>$(id).innerHTML=`<span class="lab">${lab}</span>`+['',...vals].map(v=>`<button class="chip ${F[k]==v?'on':''}" data-k="${k}" data-v="${esc(v)}">${esc(v||'All')} <small>${cnt(k,v)}</small></button>`).join('');
 const draw=()=>{row('#chips','Category','d',S.domains.map(x=>x.name));row('#lv','Level','l',['Beginner','Intermediate','Advanced']);row('#sr','Source','s',top);
  const l=allR.filter(r=>ok(r));$('#cat').innerHTML=l.slice(0,12).map(r=>`<details class="rc"><summary><span class="t">${esc(r.title)}</span><span class="badge org">${esc(r.org||r.type)}</span><span class="badge lv">${esc(r.difficulty||'')}</span></summary><div class="more"><p>${esc(r.description)}</p><div class="row"><a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">Open ↗</a></div></div></details>`).join('')||'<p class="empty">Nothing matches. Try another filter, or add something with the + button.</p>';
  $('#more').textContent=`See all ${l.length} in Resources →`;$('#more').href='#/resources/'+encodeURIComponent(new URLSearchParams(F))};
 view.onclick=e=>{const b=e.target.closest('.chip');if(b){F[b.dataset.k]=b.dataset.v;draw()}};draw()}

async function hub(id){const d=S.domains.find(x=>x.id==id);
 if(!d)return view.innerHTML=`<h1>Learning Hub</h1><div class="grid">${S.domains.map(x=>`<a class="card" href="#/hub/${x.id}" style="text-decoration:none"><h3>${esc(x.name)}</h3><p class="mut">${esc(x.desc)}</p></a>`).join('')}</div>`;
 const rs=[...await DB.all('resources'),...S.resources].filter(r=>r.domain==d.name),ms=[...await DB.all('roadmaps'),...S.roadmaps].filter(r=>r.domain==d.name);
 view.innerHTML=`<p><a href="#/hub">← All domains</a></p><h1>${esc(d.name)}</h1><p>${esc(d.desc)}</p><h2>Resources</h2>
 ${rs.map(r=>`<div class="card"><span class="badge">${esc(r.type)}</span> <a href="${esc(r.url)}" target="_blank" rel="noopener"><b>${esc(r.title)}</b></a><p>${esc(r.description)}</p></div>`).join('')||'<p class="empty">Nothing here yet. Add a resource and pick this domain.</p>'}
 ${ms.length?'<h2>Roadmaps</h2><a class="item" href="#/roadmaps">'+ms.map(m=>esc(m.title)).join(', ')+'</a>':''}`}

async function resources(arg){const mine=(await DB.all('resources')).map(r=>({...r,mine:1})),rs=await kv('rstate',{}),all=[...mine,...S.resources],P=new URLSearchParams(arg||'');
 const F={q:(P.get('q')||'').toLowerCase(),type:'',domain:P.get('d')||'',difficulty:P.get('l')||'',org:P.get('s')||'',st:'',bm:false,so:'new'};
 const uniq=k=>[...new Set(all.map(r=>r[k]).filter(Boolean))].sort();
 const sel=(k,lab,vals)=>`<select id="f-${k}" aria-label="${lab}"><option value="">${lab}: all</option>${opts(vals,F[k])}</select>`;
 view.innerHTML=`<div class="head"><h1>Resource Library</h1><button class="btn" id="add">+ Add resource</button></div>
 <div class="bar"><input id="q" placeholder="Search title, tag, university…" value="${esc(P.get('q')||'')}"><select id="so"><option value="new">Newest first</option><option value="az">A–Z</option></select></div>
 <div class="bar">${sel('domain','Category',S.domains.map(d=>d.name))}${sel('type','Type',TYPES)}${sel('difficulty','Level',['Beginner','Intermediate','Advanced'])}${sel('org','Source',uniq('org'))}${sel('st','Status',STAT)}<label><input type="checkbox" id="bm"> ★ Saved</label><button class="ghost" id="rst">Reset</button></div>
 <p class="mut" id="cnt"></p><div id="list"></div>`;
 const card=r=>`<details class="rc"><summary><span class="t">${esc(r.title)}</span><span class="badge org">${esc(r.org||r.type)}</span><span class="badge lv">${esc(r.difficulty||'')}</span></summary><div class="more"><p>${esc(r.description)}</p><small>${esc(r.type)}${r.tags?' · '+esc(r.tags):''}</small>
  <div class="row"><a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">Open ↗</a><select data-st="${r.id}" aria-label="Status">${opts(STAT,rs[r.id]?.st||STAT[0])}</select><button class="ghost" data-bm="${r.id}" aria-label="Bookmark">${rs[r.id]?.bm?'★':'☆'}</button>${r.mine?`<button class="ghost" data-ed="${r.id}">Edit</button><button class="ghost" data-rm="${r.id}">Delete</button>`:''}</div></div></details>`;
 const draw=()=>{const l=all.filter(r=>(!F.type||r.type==F.type)&&(!F.domain||r.domain==F.domain)&&(!F.difficulty||r.difficulty==F.difficulty)&&(!F.org||r.org==F.org)&&(!F.st||(rs[r.id]?.st||STAT[0])==F.st)&&(!F.bm||rs[r.id]?.bm)&&[r.title,r.description,r.tags,r.domain,r.org].join(' ').toLowerCase().includes(F.q));
  l.sort(F.so=='az'?(a,b)=>a.title.localeCompare(b.title):(a,b)=>(b.added||'').localeCompare(a.added||''));
  $('#cnt').textContent=`Showing ${l.length} of ${all.length}`;const g={};l.forEach(r=>(g[r.domain||'Other']=g[r.domain||'Other']||[]).push(r));
  $('#list').innerHTML=Object.keys(g).sort().map(k=>`<details open class="grp"><summary><h2>${esc(k)} <small>${g[k].length}</small></h2></summary><div class="list">${g[k].map(card).join('')}</div></details>`).join('')||'<p class="empty">No resources match these filters. Try Reset.</p>'};
 draw();$('#add').onclick=()=>resForm();
 $('#q').oninput=e=>{F.q=e.target.value.toLowerCase();draw()};$('#so').onchange=e=>{F.so=e.target.value;draw()};$('#bm').onchange=e=>{F.bm=e.target.checked;draw()};
 view.querySelectorAll('select[id^=f-]').forEach(x=>x.onchange=()=>{F[x.id.slice(2)]=x.value;draw()});
 $('#rst').onclick=()=>location.hash=='#/resources'?route():location.hash='#/resources';
 $('#list').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.bm){rs[D.bm]={...rs[D.bm],bm:!rs[D.bm]?.bm};await kvSet('rstate',rs);b.textContent=rs[D.bm].bm?'★':'☆';if(F.bm)draw()}
  if(D.ed)resForm(mine.find(r=>r.id==D.ed));
  if(D.rm&&confirm('Delete this resource?')){await DB.del('resources',D.rm);route()}};
 $('#list').onchange=async e=>{const id=e.target.dataset.st;if(id){rs[id]={...rs[id],st:e.target.value};await kvSet('rstate',rs)}}}
async function notes(id){const ns=(await DB.all('notes')).sort((a,b)=>b.updated-a.updated),cur=ns.find(n=>n.id==id);
 view.innerHTML=`<div class="head"><h1>My Notes</h1><button class="btn" id="nn">+ New note</button></div><div class="split"><div><input id="nq" placeholder="Search notes…"><div id="nl"></div></div>
 <div class="ed">${cur?`<input id="nt" value="${esc(cur.title)}" aria-label="Title"><div class="row"><select id="nc">${opts(CATS,cur.cat)}</select><input id="ng" value="${esc(cur.tags)}" placeholder="tags, comma separated" style="flex:1"></div>
 <div class="tb"><button class="ghost" data-c="bold"><b>B</b></button><button class="ghost" data-c="italic"><i>I</i></button><button class="ghost" data-c="formatBlock" data-v="h2">H</button><button class="ghost" data-c="hiliteColor" data-v="#d6e3d1">Mark</button><button class="ghost" data-c="insertUnorderedList">List</button></div>
 <div id="body" contenteditable="true">${clean(cur.body)}</div><div class="row"><small id="ss">Autosaves as you type</small><button class="ghost" id="nd">Delete note</button></div>`:'<p class="empty">Select a note or create a new one.</p>'}</div></div>`;
 const list=(q='')=>$('#nl').innerHTML=ns.filter(n=>(n.title+n.tags+n.cat+text(n.body)).toLowerCase().includes(q)).map(n=>`<a class="item ${n.id==id?'on':''}" href="#/notes/${n.id}"><b>${esc(n.title)}</b><br><small>${esc(n.cat)}</small></a>`).join('')||'<p class="empty">No notes found.</p>';
 list();$('#nq').oninput=e=>list(e.target.value.toLowerCase());$('#nn').onclick=newNote;
 if(!cur)return;let t;const save=()=>{clearTimeout(t);t=setTimeout(async()=>{Object.assign(cur,{title:$('#nt').value||'Untitled',cat:$('#nc').value,tags:$('#ng').value,body:$('#body').innerHTML,updated:Date.now()});await DB.put('notes',cur);$('#ss').textContent='Saved'},400)};
 $('.ed').oninput=save;$('.ed').onchange=save;
 $('.tb').onmousedown=e=>{const b=e.target.closest('button');if(b){e.preventDefault();document.execCommand(b.dataset.c,false,b.dataset.v);save()}};
 $('#nd').onclick=async()=>{if(confirm('Delete this note?')){await DB.del('notes',cur.id);location.hash='#/notes'}}}

async function roadmaps(){const mine=(await DB.all('roadmaps')).map(r=>({...r,mine:1})),pr=await kv('progress',{}),all=[...mine,...S.roadmaps];
 view.innerHTML=`<div class="head"><h1>Roadmaps</h1><button class="btn" id="ar">+ Custom roadmap</button></div>`+all.map(r=>{const d=pr[r.id]||{},n=r.steps.filter((_,i)=>d[i]).length;
 return `<section class="card"><h2>${esc(r.title)}</h2><div class="bar2"><i style="width:${n/(r.steps.length||1)*100}%"></i></div><small>${n} of ${r.steps.length} complete</small>
 <ol class="steps">${r.steps.map((s,i)=>`<li><label><input type="checkbox" data-r="${r.id}" data-i="${i}" ${d[i]?'checked':''}> <b>${esc(s.t)}</b></label>${s.d?`<p>${esc(s.d)}</p>`:''}</li>`).join('')}</ol>${r.mine?`<button class="ghost" data-rm="${r.id}">Delete roadmap</button>`:''}</section>`}).join('');
 $('#ar').onclick=rmForm;
 view.onchange=async e=>{const c=e.target.dataset;if(c.r){pr[c.r]={...pr[c.r],[c.i]:e.target.checked};await kvSet('progress',pr);route()}};
 view.onclick=async e=>{const id=e.target.dataset.rm;if(id&&confirm('Delete this roadmap?')){await DB.del('roadmaps',id);route()}}}

async function search(q=''){const s=q.toLowerCase(),has=x=>x.toLowerCase().includes(s);
 const r=[...await DB.all('resources'),...S.resources].filter(x=>has([x.title,x.description,x.tags,x.domain,x.org].join(' '))),
 n=(await DB.all('notes')).filter(x=>has(x.title+x.tags+text(x.body))),m=[...await DB.all('roadmaps'),...S.roadmaps].filter(x=>has(x.title+x.steps.map(t=>t.t).join(' ')));
 view.innerHTML=`<h1>Results for “${esc(q)}”</h1>`+(r.length+n.length+m.length?'':'<p class="empty">Nothing found. Try a shorter or different word.</p>')+
 (r.length?'<h2>Resources</h2>'+r.map(x=>`<a class="item" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)} <small>${esc(x.type)}</small></a>`).join(''):'')+
 (n.length?'<h2>Notes</h2>'+n.map(x=>`<a class="item" href="#/notes/${x.id}">${esc(x.title)}</a>`).join(''):'')+
 (m.length?'<h2>Roadmaps</h2>'+m.map(x=>`<a class="item" href="#/roadmaps">${esc(x.title)}</a>`).join(''):'')}

function settings(){const p=pref();
 view.innerHTML=`<h1>Settings</h1><div class="card"><label>Your name<input id="sn" value="${esc(p.name||'Anshu')}"></label><label>Theme<select id="st">${opts(['system','light','dark'],p.theme||'system')}</select></label><label>Accent color<input id="sa" type="color" value="${p.accent||'#738a77'}"></label></div>
 <div class="card"><h3>Backup</h3><p class="mut">Notes, personal resources, roadmaps and progress live only in this browser. Export regularly.</p><div class="row"><button class="btn" id="ex">Export backup</button><button class="ghost" id="im">Import backup</button><button class="ghost" id="cl">Clear local data</button></div><input type="file" id="fi" accept=".json" hidden></div>
 <p class="mut">GitHub Pages is public hosting: don't put private information in the data/ files.</p>`;
 const sv=()=>{localStorage.lwa=JSON.stringify({name:$('#sn').value,theme:$('#st').value,accent:$('#sa').value});applyPrefs()};
 ['#sn','#st','#sa'].forEach(i=>$(i).onchange=sv);
 $('#ex').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await DB.export(),null,2)],{type:'application/json'}));a.download=`learn-with-anshu-${new Date().toISOString().slice(0,10)}.json`;a.click()};
 $('#im').onclick=()=>$('#fi').click();
 $('#fi').onchange=async e=>{try{await DB.import(JSON.parse(await e.target.files[0].text()));toast('Backup restored')}catch(x){toast('Import failed: '+x.message)}};
 $('#cl').onclick=async()=>{if(confirm('Delete ALL personal data in this browser? Export first if unsure.')){await DB.clear();toast('Local data cleared');route()}}}

/* ---------- Router & boot ---------- */
async function route(){const [p='home',a]=location.hash.replace(/^#\/?/,'').split('/');
 const f=({home,hub,resources,notes,roadmaps,settings,search})[p]||home;
 document.querySelectorAll('[data-nav]').forEach(l=>l.classList.toggle('on',l.dataset.nav==(p=='search'?'':p)));
 view.onclick=view.onchange=null;
 try{await f(a&&decodeURIComponent(a))}catch(e){view.innerHTML=`<p class="empty">Something went wrong: ${esc(e.message)}</p>`}
 if(window.lucide)lucide.createIcons()}
$('#gs').onsubmit=e=>{e.preventDefault();const q=e.target.q.value.trim();if(q)location.hash='#/search/'+encodeURIComponent(q)};
$('#fab').onclick=()=>{const d=$('#dlg');d.innerHTML=`<form method="dialog"><h3>Quick add</h3><div class="row"><button value="r" class="btn">Resource</button><button value="n" class="btn">Note</button><button value="m" class="btn">Roadmap</button></div><div class="row"><button value="x" class="ghost">Close</button></div></form>`;
 d.showModal();d.querySelector('form').onsubmit=e=>{const v=e.submitter.value;setTimeout(()=>({r:resForm,n:newNote,m:rmForm})[v]?.(),0)}};
window.onhashchange=route;
(async()=>{applyPrefs();
 try{[S.domains,S.resources,S.roadmaps]=await Promise.all(['domains','resources','roadmaps'].map(n=>fetch(`data/${n}.json`).then(r=>{if(!r.ok)throw 0;return r.json()})))}catch{S.err=1}
 route()})();

/* PWA: offline shell. Bump CACHE in sw.js on each deploy. */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));