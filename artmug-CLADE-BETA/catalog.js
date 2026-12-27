'use strict';
const betaCatalog=(()=>{
 const prefix='beta.draft.';
 const allowed=['portfolio/data.json','data/commission.json'];
 const base=new URL('./',location.href);
 const nativeFetch=window.fetch.bind(window);
 window.fetch=function(input,options){
  const u=new URL(input instanceof Request?input.url:input,location.href);
  const key=allowed.find(k=>new URL(k,base).href===u.origin+u.pathname);
  if(key&&(!options?.method||options.method==='GET')){
   let data;try{data=localStorage.getItem(prefix+key)}catch{}
   if(data)return Promise.resolve(new Response(data,{headers:{'Content-Type':'application/json'}}))
  }
  return nativeFetch(input,options);
 };
 async function load(){
  const r=await fetch('../portfolio/data.json');if(!r.ok)throw Error('작품 목록 확인 필요');
  const data=await r.json(),seen=new Set(),out=[];
  for(const cat of data.categories)for(const file of data[cat.id]||[]){
   if(!["감라빛.png", "난지.png", "달자기.png", "백곰형.png", "새콤달곰.png", "엠쓔.png", "유피.png", "해잉피_sheet.png", "해잉피_일러스트_업로드.png", "character sheet 엠쓔 삼면도.png", "character sheet 오르렛 삼면도.png"].includes(file.file))continue;const k=cat.id+'/'+file.file;if(seen.has(k))continue;seen.add(k);
   const folder='../portfolio/'+encodeURIComponent(cat.id)+'/';
   const stem=file.file.replace(/\.[^.]+$/,'');
   const path=encodeURIComponent(stem)+'.webp';
   out.push({...file,name:file.file,folder:cat.id,cap:stem,src:folder+encodeURIComponent(file.file),thumb:folder+'thumb/'+path,view:folder+'view/'+path})
  }
  return out;
 }
 function save(key,data){
  try{localStorage.setItem(prefix+key,JSON.stringify(data));return true}
  catch{alert('브라우저 저장 공간을 확인하세요. 변경을 저장하지 못했습니다.');return false}
 }
 return {load,save}
})();
document.addEventListener('error',e=>{
 const img=e.target;if(img.tagName==='IMG'&&img.dataset.original&&img.src!==new URL(img.dataset.original,location.href).href)img.src=img.dataset.original
},true)
