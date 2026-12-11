/* IndexedDB wrapper: stores hold personal data only (curated content lives in /data JSON). */
const DB=(()=>{let db;const ST=['resources','notes','roadmaps','kv'];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const open=()=>db?Promise.resolve(db):new Promise((ok,no)=>{const r=indexedDB.open('lwa',1);
 r.onupgradeneeded=()=>ST.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));
 r.onsuccess=()=>ok(db=r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));
 t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})};
return{all:s=>tx(s,'readonly',o=>o.getAll()),get:(s,id)=>tx(s,'readonly',o=>o.get(id)),
 put:async(s,x)=>{x.id=x.id||uid();await tx(s,'readwrite',o=>o.put(x));return x},
 del:(s,id)=>tx(s,'readwrite',o=>o.delete(id)),
 async export(){const o={app:'learn-with-anshu',v:1,at:new Date().toISOString()};for(const s of ST)o[s]=await this.all(s);return o},
 async import(o){if(o.app!=='learn-with-anshu')throw new Error('Not a Learn with Anshu backup');for(const s of ST)for(const x of o[s]||[])await this.put(s,x)},
 async clear(){for(const s of ST)await tx(s,'readwrite',o=>o.clear())}}})();
