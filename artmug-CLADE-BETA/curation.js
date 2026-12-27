const betaArt=(()=>{
 const key='mm.beta.railExclusions.v1';
 function excluded(){
  try{return new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{return new Set()}
 }
 const names={};
 function work(id,folder){
  const original=localArt[id],path=localArt[id+'-preview']||original;
  const title=names[id]||id+(folder==='design'?' 삼면도':'');
  return {folder,file:original.split('/').pop(),title,cap:title,src:original,view:path,thumb:path,localId:id};
 }
 function groups(works,review=false){
  const hidden=excluded();
  const existing=works.filter(w=>!w.localId);
  const added=(folder,ids)=>ids.map(id=>work(id,folder));
  const aliases={};
  const models=[],seen=new Set();
  function addSheet(name,old){
   if(seen.has(name))return;
   seen.add(name);
   const sheet=unifiedSheets[name];
   if(!sheet){if(old)models.push(old);return}
   models.push({...sheet,folder:'live2d',file:name+'.png',title:name,cap:name,localId:'sheet/'+name,
    reviewKey:old?.view||sheet.view,unified:true,isNew:!old});
  }
  for(const old of [...existing.filter(w=>w.folder==='live2d')])
   addSheet(aliases[old.cap]||old.cap,old);
  for(const name of Object.keys(unifiedSheets))addSheet(name);
  const all=[
   ['sheet','Live2D 모델','Live2D models','캐릭터 시트 · 전신과 표정','Character sheets · Expressions',models,'달자기'],
   ['design','삼면도','Turnarounds','정면 · 측면 · 뒷면','Front · Side · Back',[...existing.filter(w=>w.folder==='design')],'엠쓔'],
   ['paint','일러스트','Illustrations','축전 · 개인작','Debut art · Personal work',[...existing.filter(w=>w.folder==='character')],'해잉피']
  ];
  for(const folder of new Set(existing.map(w=>w.folder)))if(!['live2d','design','character'].includes(folder))all.push(['paint',folder,folder,'작품 모음','Works',existing.filter(w=>w.folder===folder),'']);
  return all.map(([type,ko,en,sub,detail,list,first])=>[ko,en,sub,detail,type,review?list:list.filter(w=>w.cap!=='유피'),first]);
 }
 function samples(works){
  const result=new Map();
  const src=id=>localArt[id]||works.find(w=>w.cap===id)?.view;
  function use(sec,id,label,ids,face){
   const urls=ids.map(src);
   if(urls.every(Boolean))result.set(JSON.stringify([sec,id]),{urls,label,face});
  }
  use('base','b2','난지 · 전신',['난지']);
  for(const [id,name,row] of [['x2','백곰형',1],['x3','엠쓔',1],['x4','난지',1],['x6','새콤달곰',2],['x7','달자기',2],['x8','백곰형',2],['x10','유피',2]]){
   use('expr',id,name+' · 표정 시트',[name],{row});
  }
  use('add','a2','난지 · 표정 차이',['난지']);
  use('add','a10','엠쓔 · 삼면도',['character sheet 엠쓔 삼면도']);
  use('debut','d1','해잉피 · 데뷔 축전',['해잉피_일러스트_업로드']);
  return result;
 }
 function render(spec,mini=false){
  const el=document.createElement('span');
  el.className=(mini?'miniSample':'sampleMedia')+' curatedArt';
  if(spec.face){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),img=document.createElementNS(ns,'image');
   svg.setAttribute('viewBox','12 '+[597,761,925][spec.face.row]+' 146 146');
   svg.setAttribute('preserveAspectRatio',mini?'xMidYMid slice':'xMidYMid meet');
   img.setAttribute('width','765');img.setAttribute('height','1084');img.setAttribute('href',spec.urls[0]);
   svg.append(img);el.append(svg);
  }else for(const url of spec.urls){
   const img=new Image();img.src=url;img.alt='';el.append(img);
  }
  return el;
 }
 return {groups,samples,render,excluded,key};
})();
