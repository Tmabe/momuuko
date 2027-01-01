# 브라우저 기록 백업 코드

2027-01-01, Claude. 가짜 기록과 이미지로 백업 → 빈 저장소 복원을 시험해 원본과 같은 것을 확인했다. 의뢰인의 실제 기록으로는 시험하지 않았다.

- 백업할 주소를 브라우저에서 열고 F12 → Console에 붙여넣는다. 주소마다 한 번씩 한다.
- 글자 기록과 이미지 저장소(IndexedDB)를 파일 하나로 저장한다. 이름에 `token`, `key`, `secret`이 든 항목은 뺀다.
- 읽기만 하고 기존 기록은 바꾸지 않는다.
- **결과 파일에는 고객 기록이 있다. 저장소나 채팅에 올리지 않는다.**

```js
(async()=>{const bad=/token|key|secret/i,o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!bad.test(k))o[k]=localStorage.getItem(k)}
const P=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const B=b=>new Promise((y,n)=>{const f=new FileReader();f.onload=()=>y(f.result);f.onerror=()=>n(f.error);f.readAsDataURL(b)});
const E=async v=>v instanceof Blob?{$blob:await B(v),type:v.type,name:v.name||null}:v instanceof Date?{$date:v.getTime()}:(v instanceof ArrayBuffer||ArrayBuffer.isView(v))?{$bin:await B(new Blob([v])),kind:v.constructor.name}:Array.isArray(v)?Promise.all(v.map(E)):v&&typeof v==='object'?Object.fromEntries(await Promise.all(Object.entries(v).map(async([a,b])=>[a,await E(b)]))):v;
const dbs=[];let n=0;for(const {name,version} of await indexedDB.databases()){const d=await P(indexedDB.open(name)),S=[];for(const s of d.objectStoreNames){const t=d.transaction(s).objectStore(s),[k,v]=await Promise.all([P(t.getAllKeys()),P(t.getAll())]);n+=k.length;const r=[];for(let i=0;i<k.length;i++)r.push([k[i],await E(v[i])]);S.push({name:s,keyPath:t.keyPath,auto:t.autoIncrement,rows:r})}d.close();dbs.push({name,version,stores:S})}
const parts=['{"from":'+JSON.stringify(location.origin)+',"at":"'+new Date().toISOString()+'","data":'+JSON.stringify(o)+',"images":['];dbs.forEach((d,i)=>{parts.push((i?',':'')+'{"name":'+JSON.stringify(d.name)+',"version":'+d.version+',"stores":[');d.stores.forEach((s,j)=>{parts.push((j?',':'')+'{"name":'+JSON.stringify(s.name)+',"keyPath":'+JSON.stringify(s.keyPath)+',"auto":'+s.auto+',"rows":[');s.rows.forEach((r,q)=>parts.push((q?',':'')+JSON.stringify(r)));parts.push(']}')});parts.push(']}')});parts.push(']}');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts));a.download='momuuko-backup-'+location.hostname+'-'+(location.port||'web')+'.json';a.click();alert('저장 완료: 기록 '+Object.keys(o).length+'개, 이미지 저장소 항목 '+n+'개')})().catch(e=>alert('백업 실패: '+e.message))
```
