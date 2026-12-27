const sampleLibrary=(()=>{
 const defaults=new Map();
 const lookup=new Set(),channel=typeof BroadcastChannel==='function'?new BroadcastChannel('mm-beta-samples'):null;
 let dbPromise,rows=[],timer,owner,token=0,hover,dialog,mediaURL,libraryError=false;
 const keyOf=(group,id)=>JSON.stringify([group,id]);
 const node=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e};
 function openDB(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const request=indexedDB.open('momukko-beta-examples',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('samples');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  });
  return dbPromise;
 }
 async function store(action,key,file){
  const db=await openDB();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('samples',['put','delete'].includes(action)?'readwrite':'readonly');
   const objs=tx.objectStore('samples');
   const req=action==='put'?objs.put(file,key):action==='getAllKeys'?objs.getAllKeys():objs[action](key);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error);
  });
 }
 function release(){
  if(mediaURL?.startsWith('blob:'))URL.revokeObjectURL(mediaURL);
  mediaURL=null;
 }
 function hide(){
  token++;clearTimeout(timer);owner=null;
  if(hover){hover.remove();hover=null}
  if(dialog?.open)dialog.close();
  if(dialog)dialog.replaceChildren();
  release();
 }
 function media(blob,src){
  const video=blob?.type.startsWith('video/');
  const item=node(video?'video':'img','sampleMedia');
  if(video){item.muted=true;item.autoplay=true;item.loop=true;item.playsInline=true}
  item.src=src;return item;
 }
 async function show(key,title,anchor,pin){
  hide();owner=pin?null:anchor;
  const id=token;
  let blob;
  try{blob=await store('get',key)}catch{return}
  if(id!==token||!anchor.isConnected||blob===false)return;
  const spec=!blob&&defaults.get(key);
  if(!blob&&!spec)return;
  if(blob)mediaURL=URL.createObjectURL(blob);
  const item=spec?betaArt.render(spec):media(blob,mediaURL);
  if(spec)title+=' · '+spec.label;
  if(pin){
   if(!dialog){
    dialog=node('dialog','sampleDialog');document.body.append(dialog);
    dialog.onclick=e=>{if(e.target===dialog)hide()};
    dialog.oncancel=e=>{e.preventDefault();hide()};
   }
   const shut=node('button','sampleClose','×');shut.setAttribute('aria-label','닫기');shut.onclick=hide;
   const head=node('div','sampleTitle',title);head.append(shut);item.controls=true;
   dialog.append(head,item);dialog.showModal();
  }else{
   const box=hover=node('div','sampleFloat');
   box.append(item,node('div','sampleCaption',title));document.body.append(box);
   const rect=anchor.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
   let x=rect.right+12;
   if(x+w>innerWidth-10)x=rect.left-w-12;
   box.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';
   box.style.top=Math.max(8,Math.min(innerHeight-h-8,rect.top+(rect.height-h)/2))+'px';
  }
 }
 async function validate(file){
  if(!['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'].includes(file.type)||file.size>20*1024*1024)throw Error('지원 형식과 20MB 제한을 확인해 주세요.');
  const url=URL.createObjectURL(file);
  try{
   if(file.type.startsWith('video/')){
    const v=document.createElement('video');v.preload='metadata';
    await new Promise((resolve,reject)=>{v.onloadedmetadata=()=>v.videoWidth?resolve():reject();v.onerror=reject;v.src=url});
   }else{const img=new Image();img.src=url;await img.decode()}
  }catch{throw Error('파일을 열 수 없어요. 기존 예시는 유지됩니다.')}
  finally{URL.revokeObjectURL(url)}
 }
 const modePrefix='mm.beta.sampleMode.';
 function modeFor(key){
  const value=localStorage.getItem(modePrefix+key);
  if(['off','thumb','button'].includes(value))return value;
  return ['add','newfit','etc','expr'].includes(JSON.parse(key)[0])?'thumb':'button';
 }
 async function thumbnail(btn,key){
  const blob=await store('get',key).catch(()=>false);
  if(!btn.isConnected||blob===false||(!blob&&!defaults.has(key)))return;
  let item;
  if(!blob)item=betaArt.render(defaults.get(key),true);
  else{
  const url=URL.createObjectURL(blob);
  item=node(blob?.type.startsWith('video/')?'video':'img','miniSample');
  if(item.tagName==='VIDEO'){item.muted=true;item.playsInline=true;item.preload='auto'}
  else item.alt='';
  const release=()=>{if(blob)URL.revokeObjectURL(url)};
  item.onload=item.onloadeddata=release;
  item.onerror=()=>{release();btn.classList.remove('hasMedia');btn.parentElement?.classList.remove('withThumb');item.remove()};
  item.src=url;
  }
  if(btn.parentElement.querySelector('.pill')){
   item.classList.add('expressionArt');btn.before(item);
  }else btn.prepend(item);
  btn.classList.add('hasMedia');btn.parentElement.classList.add('withThumb');
 }
 function refreshRows(){
  for(const r of rows){
   const has=lookup.has(r.key);
   r.pick.textContent=has?'예시 교체':'＋ 예시 등록';r.view.hidden=r.remove.hidden=!has;
   r.mode.hidden=!has;r.mode.value=modeFor(r.key);
   r.pick.disabled=libraryError;
   if(libraryError)r.msg.textContent='브라우저 저장소를 사용할 수 없어요.';
  }
 }
 function editor(sections){
  rows=[];let n=0;
  const fields=document.querySelectorAll('#priceBox .item-row');
  for(const sec of sections)for(const it of sec.items||[]){
   const field=fields[n++];if(!field)continue;
   const key=keyOf(sec.id,it.id),bar=node('div','sampleEditor');
   const input=node('input','sampleFile');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm';input.hidden=true;
   const pick=node('button','samplePick'),view=node('button','sampleView','미리보기'),remove=node('button','sampleRemove','제거'),msg=node('small','sampleStatus');
   msg.setAttribute('role','status');bar.dataset.option=it.id;
   const mode=node('select','sampleMode');mode.setAttribute('aria-label',it.ko+' 예시 표시 방식');
   for(const [id,label] of [['thumb','카드에 썸네일 표시'],['button','예시 보기 버튼만 표시'],['off','예시 숨기기']])mode.add(new Option(label,id));
   mode.onchange=()=>{
    try{localStorage.setItem(modePrefix+key,mode.value);msg.textContent='표시 설정 저장됨'}
    catch{mode.value=modeFor(key);msg.textContent='설정을 저장하지 못했어요.'}
   };
   bar.append(input,pick,view,mode,remove,msg);field.after(bar);
   rows.push({key,pick,view,mode,remove,msg});
   pick.onclick=()=>input.click();view.onclick=()=>show(key,it.ko,view,true);
   async function save(file){
    pick.disabled=remove.disabled=true;msg.textContent='저장 중…';
    try{
     if(file)await validate(file);
     await store(file||defaults.has(key)?'put':'delete',key,file||false);
     if(file)lookup.add(key);else lookup.delete(key);
     msg.textContent=file?'저장됨 · '+file.name:'제거했어요.';
     channel?.postMessage({key,has:!!file});refreshRows();
    }catch(e){msg.textContent=e.name==='QuotaExceededError'?'공간이 부족해요. 이전 예시는 유지됩니다.':e.message||'저장에 실패했어요.'}
    finally{input.value='';pick.disabled=remove.disabled=false}
   }
   input.onchange=()=>{if(input.files[0])save(input.files[0])};
   remove.onclick=()=>{if(confirm(it.ko+' 예시만 제거할까요?'))save(null)};
  }
  refreshRows();
 }
 function attach(changedKey){
  if(!document.getElementById('fiveChoices')||typeof DATA==='undefined')return;
  const index=new Map();
  for(const sec of DATA.sections)for(const it of sec.items||[])index.set(it.id,[keyOf(sec.id,it.id),it[lang]||it.ko]);
  for(const el of document.querySelectorAll('#fiveChoices [data-choice],#formGroups :is(.opt-card,.qty-item,.pill)')){
   const id=el.dataset.choice||el.id.slice(3);
   const [key,title]=index.get(id)||[];
   const parent=el.parentElement;
   const mode=key&&modeFor(key);
   if(!key||!lookup.has(key)||mode==='off'){
    if(parent.classList.contains('exampleCell'))parent.replaceWith(el);
    continue;
   }
   if(parent.classList.contains('exampleCell')){
    if(key!==changedKey&&parent.dataset.mode===mode){parent.hidden=el.hidden;continue}
    parent.replaceWith(el);
   }
   const cell=node('div','exampleCell');cell.dataset.mode=mode;cell.hidden=el.hidden;el.replaceWith(cell);cell.append(el);
   const btn=node('button','seeExample',lang==='ko'?'▧ 예시 보기':'▧ Example');btn.type='button';btn.setAttribute('aria-label',title+' '+btn.textContent);cell.append(btn);
   if(mode==="thumb")thumbnail(btn,key);
   btn.onclick=e=>{e.stopPropagation();show(key,title,cell,true)};
   cell.onpointermove=cell.onpointerenter=e=>{
    if(owner===cell||e.pointerType!=='mouse'||dialog?.open)return;
    hide();owner=cell;
    timer=setTimeout(()=>{if(cell.matches(':hover'))show(key,title,cell,false)},700);
   };
   cell.onpointerleave=()=>{if(!dialog?.open&&owner===cell)hide()};
   cell.onpointerdown=()=>{if(!dialog?.open)hide()};
  }
 }
 async function refresh(){
  try{
   const works=await betaCatalog.load().catch(()=>[]);
   const keys=await store('getAllKeys');
   lookup.clear();defaults.clear();keys.forEach(k=>lookup.add(k));
   for(const [key,spec] of betaArt.samples(works)){
    defaults.set(key,spec);
    const val=lookup.has(key)?await store('get',key):undefined;
    if(val===false)lookup.delete(key);else lookup.add(key);
   }
   refreshRows();attach()
  }
  catch{libraryError=true;refreshRows()}
 }
 if(channel)channel.onmessage=e=>{
  hide();if(e.data.has)lookup.add(e.data.key);else lookup.delete(e.data.key);
  refreshRows();attach(e.data.key);
 };
 addEventListener('scroll',()=>{if(owner&&!dialog?.open)hide()},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&owner)hide()});
 addEventListener('blur',()=>{if(!dialog?.open)hide()});
 addEventListener('DOMContentLoaded',refresh);
 addEventListener('storage',e=>{if(e.key==='beta.draft.portfolio/data.json')refresh();if(e.key?.startsWith(modePrefix)){hide();refreshRows();attach()}});
 return {editor,attach};
})();
