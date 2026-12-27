// Crop only the thumbnail. Full-size references and uploads keep their original pixels.
window.cladeFrames=(()=>{
 const prefix='mm.clade.crop.v1.', mobile=matchMedia('(max-width:680px)');
 const device=()=>mobile.matches?'mobile':'pc';
 const storageKey=(id,d=device())=>prefix+d+'.'+id;
 function read(id,d){
  try{return JSON.parse(localStorage.getItem(storageKey(id,d))||'null')}catch{return null}
 }
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function fit(el,value){
  const style=el.style;
  if(!value){
   style.objectPosition=el.dataset.startPos||'';
   style.removeProperty('transform');style.removeProperty('transform-origin');
   return;
  }
  const x=clamp(value.x,0,100),y=clamp(value.y,0,100),z=clamp(value.z,1,4);
  const pos=x+'% '+y+'%';
  style.objectPosition=pos;style.transformOrigin=pos;style.transform='scale('+z+')';
 }
 function bind(el,id){
  el.dataset.frameId=id;el.dataset.startPos=el.style.objectPosition;
  fit(el,read(id));
 }
 function all(){return document.querySelectorAll('[data-frame-id]')}
 function refresh(){for(const el of all())fit(el,read(el.dataset.frameId))}
 mobile.addEventListener('change',refresh);
 addEventListener('storage',e=>{if(e.key?.startsWith(prefix))refresh()});
 function sample(item,key){
  if(item.classList.contains('curatedArt')){
   const media=[...item.children];
   media.forEach((el,i)=>{
    if(media.length>1){
     const wrap=document.createElement('span');
     wrap.style.cssText='display:block;flex:1;min-width:0;height:100%;overflow:hidden';
     el.replaceWith(wrap);wrap.append(el);
     el.style.cssText='display:block;width:100%;height:100%;object-fit:cover;object-position:center 15%';
    }
    bind(el,'sample:'+key+':'+i);
   });
  }else bind(item,'sample:'+key+':0');
 }
 return {bind,sample,fit,read,storageKey,refresh};
})();
if(location.search==='?framing'){
 window.previewFrame=id=>{
  if(!id.startsWith('sample:'))return;
  const key=window.frameOption=id.slice(7,id.lastIndexOf(':'));
  const [sec,item]=JSON.parse(key);
  kind=['newfit','debut'].includes(sec)?sec:'base';
  sel=kind==='base'?{base:'b2'}:{[kind]:{[kind==='newfit'?'nf1':'d1']:1}};
  const page={base:'base',newfit:['nf1','nf2','nf3'].includes(item)?'base':'newfit',debut:'base',expr:'expression',rig:'expression'}[sec]||sec;
  stage=pagePlan().indexOf(page);
  renderForm();rebuild();sampleLibrary.attach(key);
 };
}
