// 아트머그 안에서는 iframe 전체 높이가 화면 높이로 잡힌다. 실제로 보이는 구역을 잰다.
function seen(){
 return new Promise(done=>{
  const io=new IntersectionObserver(list=>{
   io.disconnect();const r=list[0].intersectionRect;
   done(r.height>0?{top:r.top,height:r.height}:{top:0,height:innerHeight});
  });
  io.observe(document.documentElement);
 });
}
async function openDialog(d){
 if(d.open)return;
 const v=await seen();
 if(window!==parent){v.top+=12;v.height-=innerWidth<681?86:48}
 const h=Math.max(260,v.height);
 if(d.open||!d.isConnected)return;
 d.style.setProperty('--seen',h+'px');
 Object.assign(d.style,{position:'fixed',margin:'0 auto',bottom:'auto',top:(v.top+12)+'px'});
 d.showModal();
 d.style.top=(v.top+Math.max(12,(v.height-d.offsetHeight)/2))+'px';
}
// 다른 사이트 안의 iframe에서는 브라우저 기본 확인창이 막히므로 직접 만든다.
function ask(msg,yes){
 return new Promise(done=>{
  const d=document.createElement('dialog');d.className='askBox';
  const p=document.createElement('p');p.textContent=msg;
  const no=document.createElement('button'),ok=document.createElement('button');
  no.type=ok.type='button';no.textContent=lang==='ko'?'취소':'Cancel';ok.textContent=yes;ok.className='yes';
  let answer=false;no.onclick=()=>d.close();ok.onclick=()=>{answer=true;d.close()};
  d.onclose=()=>{d.remove();done(answer)};
  d.append(p,no,ok);document.body.append(d);openDialog(d);
 });
}
let kind='base',chosenWork='';
const sectionsFor={base:['base','expr','rig','add','etc'],newfit:['newfit','etc'],debut:['debut','etc'],all:null};
function modeButtons(){
 const box=document.getElementById('kindBar');
 const labels=lang==='ko'?['새 모델','신의상 · 헤어','데뷔 축전','전체 옵션']:['New model','Outfit · Hair','Debut','All options'];
 box.innerHTML=Object.keys(sectionsFor).map((id,i)=>'<button type="button" aria-pressed="'+(id===kind)+'" onclick="changeKind(\''+id+'\')">'+labels[i]+'</button>').join('');
 const groups=document.querySelectorAll('#formGroups>.fgroup')
 DATA.sections.forEach((s,i)=>{
  const g=groups[i];if(!g)return;
  g.hidden=!!sectionsFor[kind]&&!sectionsFor[kind].includes(s.id);
  if(s.id==='rig')g.hidden=!['b1','b2'].includes(sel.base);
 })
}
function changeKind(id,sure){
 if(kind===id||id==='all')return;
 if(id!=='all'&&countSel()&&!sure&&!confirm(lang==='ko'?'선택 옵션을 초기화할까요? 작성한 문장은 유지합니다.':'Clear selected options and keep your notes?'))return;
 if(id!=='all')sel={};
 stage=0;
 kind=id;renderForm();rebuild()
}
function askPrice(id){return ['a3','a4','a6'].includes(id)}
function billing(){
 const r=sel.rig?findItem('rig',sel.rig):null;
 const pending=Object.keys(sel.add||{}).filter(askPrice).map(id=>findItem('add',id)[lang]);
 const price=r?r.p:0;
 const host=document.getElementById('betaBill');
 const ko=lang==='ko';
 const a=[(ko?'일러스트·옵션 ':'Illustration ')+won(betaTotal()-price)+'원'];
 if(r)a.push((ko?'리깅 별도 신청 ':'Rigging separately ')+won(price)+'원');
 if(pending.length)a.push((ko?'상담 후 확정 · 합계 제외 ':'Quoted separately ')+pending.join(', '));
 if(sel.base==='b1'&&!r)a.push(ko?'협업용 전신입니다. 리깅 작가와 일정을 확인해 주세요.':'Confirm availability with your rigger.');
 host.textContent=a.join('　/　')
}
function betaTotal(){return buildFormText().total}
async function betaCopy(){
 const r=buildFormText();
 if(!validChoice()){toast(lang==='ko'?'원하는 작업과 옵션을 선택해 주세요.':'Choose a service first.');return}
 try{await navigator.clipboard.writeText(r.text);toast(UI[lang].copyDone);byId("handoff").textContent=lang==="ko"?"복사했어요. 아트머그 ‘작가에게 문의’에 붙여넣고 이미지를 첨부해 주세요.":"Copied. Paste into Artmug chat and attach your images."}
 catch{
  const area=document.createElement('textarea');area.value=r.text;area.readOnly=true;
  const d=document.createElement('dialog');d.style.cssText='width:min(92vw,560px);margin:auto;padding:18px;border-radius:12px';
  area.style.cssText='display:block;width:100%;height:clamp(110px,calc(var(--seen, 500px) - 210px),320px);font-size:16px;margin:12px 0';
  d.append(lang==='ko'?'선택한 내용을 직접 복사해 주세요.':'Please copy the selected text.',area);
  const b=document.createElement('button');b.textContent=lang==='ko'?'닫기':'Close';b.onclick=()=>d.close();d.append(b);document.body.append(d);d.onclose=()=>d.remove();openDialog(d).then(()=>{area.focus({preventScroll:true});area.select()})
 }
}
const byId=id=>document.getElementById(id);
const draftKey='mm.quote.cladeBeta:'+location.search;
let readyFlow=false,removedRef=false;
function sessionDismissed(){return removedRef}
function inView(id){
 const r=byId(id).getBoundingClientRect();
 return r.top<innerHeight&&r.bottom>0;
}
function jumpTo(id){
 if(location.search==='?framing')return;
 if(window!==parent && window.frameElement){
  const target=id==='stepHead'?byId('stepHead').parentElement:byId(id);
  window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+scrollY-16),behavior:'instant'});return
 }
 const e=id==='stepHead'?byId('stepHead').parentElement:byId(id);
 if(window!==parent){parent.postMessage({src:'momuuko-artmug',scrollToY:Math.max(0,e.getBoundingClientRect().top+scrollY)},'*');return}
 window.scrollTo({top:Math.max(0,e.getBoundingClientRect().top+scrollY-16),behavior:'instant'});
}
function includedInPackage(id){
 return sel.base==='b4'&&id==='e1';
}
function normalizePackage(){
 if(includedInPackage('e1')&&sel.etc?.e1){
  delete sel.etc.e1;
  if(readyFlow)toast(lang==='ko'?'풀옵션에 포함된 저작권 추가 비용을 뺐어요.':'Copyright already included. Extra fee removed.');
 }
}
function appendOrderContext(lines){
 if(sel.base&&!sel.rig)lines.push('리깅 미포함');
 if(chosenWork)lines.push('참고 작품 · '+chosenWork);
}
function removeWork(){
 chosenWork='';removedRef=true;rebuild();
}
function addReference(){
 const item=imgs[lbIdx];if(!item)return;
 removedRef=false;chosenWork=item.title||item.cap;
 stage=0;rebuild();jumpTo('price');
}
function validChoice(){
 return Boolean(sel.base||Object.keys(sel.newfit||{}).some(k=>k!=='nf5')||Object.keys(sel.debut||{}).length);
}
function fields(){
 return ['formMsg','fixedRef',...DATA.apply.map((_,i)=>'aq_'+i)];
}
let questionIndex=0,confirmed=new Set();
function questionIds(){return [...DATA.apply.map((_,i)=>'aq_'+i),'fixedRef','formMsg']}
function writing(){return pagePlan()[stage]==='write'}
function moveQuestion(i){
 questionIndex=i;
 rebuild();
 byId('stepBody').scrollTop=0;
 const field=byId(questionIds()[i]);
 if(field)field.focus({preventScroll:true});
}
function acceptAnswer(){
 if(!writing())return;
 const ids=questionIds();
 confirmed.add(ids[questionIndex]);
 const next=ids.findIndex(id=>!confirmed.has(id));
 if(next<0){goStage(stage+1);return}
 moveQuestion(next);
}
const questionLabels=new Map(Object.entries({
 "방송 및 유튜브의 주소 혹은 닉네임 (미정이시라면 공란가능)": "방송 채널 주소나 활동 닉네임이 있나요?",
 "캐릭터의 자세한 설정 (이미지가 있을 시 아트머그 문의에 첨부 부탁드립니다. :) )": "어떤 캐릭터를 생각하고 계신가요?",
 "원하시는 마감일 (빠른마감 여부 등)": "언제까지 작업물을 받고 싶으세요?",
 "요청사항 및 디테일": "꼭 살리고 싶은 디테일이나 요청사항이 있나요?",
 "공개여부 (데뷔전 비공개 요청 가능. 데뷔 후 비공개는 포트폴리오 사용 불가 옵션 구매 부탁드립니다.)": "작업물을 언제부터 공개해도 될까요?"
}));
function updateQuestions(t){
 const ids=questionIds(),active=ids[questionIndex],nav=byId('answerProgress');
 const title=t('질문 ','Question ')+(questionIndex+1)+' / '+ids.length;
 const stamp=[lang,questionIndex,ids.length,...confirmed].join(',');
 if(nav.dataset.key!==stamp){
  nav.dataset.key=stamp;nav.replaceChildren();
  ids.forEach((id,i)=>{
   const b=document.createElement('button');b.type='button';
   const done=confirmed.has(id);
   const blank=done&&!byId(id).value.trim();
   b.classList.toggle('done',done);b.classList.toggle('blank',blank);
   b.disabled=!done&&i!==questionIndex&&i!==ids.findIndex(k=>!confirmed.has(k));
   b.setAttribute('aria-label',t('질문 ','Question ')+(i+1)+(blank?t(' 비워 둠',' left blank'):done?t(' 확인됨',' confirmed'):''));
   if(i===questionIndex)b.setAttribute('aria-current','step');
   b.onclick=()=>moveQuestion(i);nav.append(b);
  });
  byId('questionCount').textContent=title;
 }
 const memo=active==='formMsg';
 byId('memoWork').hidden=!chosenWork;
 byId('memoWork').textContent=t('선택한 참고 작품 · ','Reference · ')+chosenWork;
 if(lang==='ko'){
  if(active.startsWith('aq_')){
   const q=DATA.apply[questionIndex],label=questionLabels.get(q.ko);
   if(label){
    const input=byId(active);
    const heading=input.closest('.aq-fill').querySelector('.aq-fill-lbl');
    if(heading.textContent!==label)heading.textContent=label;
   }
  }
  byId('l-ref').textContent='참고할 수 있는 자료 링크가 있나요?';
  byId('l-msg').textContent='참고할 부분이나 더 전하고 싶은 말이 있나요?';
  byId('h-msg').textContent='참고 이미지는 신청서를 보낼 때 아트머그 문의창에 첨부해 주세요.';
 }

 byId('formMsg').closest('.subcard').hidden=!memo;
 byId('aqFill').closest('.subcard').hidden=memo;
 for(const id of ids){
  const el=byId(id);
  if(id!=='formMsg')el.closest('.aq-fill').hidden=id!==active;
 }
 byId('fixedEmail').closest('.aq-fill').hidden=true;
 byId('questionPrev').disabled=questionIndex===0;
 byId('questionPrev').textContent=t('이전 질문','Previous');
 byId('confirmAnswer').textContent=ids.every(id=>id===active||confirmed.has(id))?t('확인하고 견적 보기','Confirm and review'):t('확인','Confirm');
}
function saveDraft(){
 if(location.search==='?framing')return true;
 const values=Object.fromEntries(fields().map(k=>[k,byId(k)?.value||'']));
 try{
  if(!stage&&!countSel()&&!Object.values(values).some(Boolean)&&!chosenWork&&!removedRef)sessionStorage.removeItem(draftKey);
  else sessionStorage.setItem(draftKey,JSON.stringify({cards:true,five:true,separateWork:true,questionIndex,confirmed:[...confirmed],guidedMode,stage,kind,sel,chosenWork,removedRef,values,questions:DATA.apply.map(q=>q.ko)}));
  return true;
 }catch{return false}
}
function startFlow(){
 setupFive();
 let d;
 try{d=JSON.parse(sessionStorage.getItem(draftKey)||'null')}catch{}
 if(d){

  kind=Object.hasOwn(sectionsFor,d.kind)?d.kind:'base';
  if(kind==='all')kind=d.sel?.base?'base':Object.keys(d.sel?.newfit||{}).length?'newfit':Object.keys(d.sel?.debut||{}).length?'debut':'base';
  stage=guidedMode&&d.five&&Number.isInteger(d.stage)?Math.max(0,Math.min(d.stage,6)):0;
  if(JSON.stringify(d.questions)===JSON.stringify(DATA.apply.map(q=>q.ko))){
   const ids=questionIds();
   questionIndex=Number.isInteger(d.questionIndex)&&ids[d.questionIndex]?d.questionIndex:0;
   confirmed=new Set(ids.filter(id=>d.confirmed?.includes(id)));
  }
  chosenWork=d.chosenWork||'';removedRef=!!d.removedRef;
  for(const sec of DATA.sections){
   const val=d.sel[sec.id];if(!val)continue;
   if(sec.type==='radio'){if(sec.items.some(i=>i.id===val))sel[sec.id]=val}
   else sel[sec.id]=Object.fromEntries(Object.entries(val).filter(([id,n])=>sec.items.some(i=>i.id===id)&&Number(n)>0));
  }
  if(sel.base!=='b1')sel.rig=null;
  if((!d.five||!d.guidedMode)&&validChoice())stage=1;
  for(const key of fields()){
   const old=key.startsWith('aq_')?'aq_'+d.questions.indexOf(DATA.apply[+key.slice(3)].ko):key;
   byId(key).value=d.values[old]||'';
   if(key==='formMsg'&&chosenWork&&!d.separateWork){
    byId(key).value=byId(key).value.split('\n').filter(line=>!['참고 작품 · ','Reference · '].some(prefix=>line===prefix+chosenWork)).join('\n');
   }
  }
  renderForm();
 }
 if(d&&guidedMode&&d.five&&!d.cards&&stage>=3)stage+=pagePlan().length-5;
 stage=Math.min(stage,pagePlan().length-1);
 if(stage>1&&!validChoice())stage=1;
 readyFlow=true;
 byId('advance').onclick=()=>writing()?acceptAnswer():goStage(stage+1);
 byId('backStage').onclick=()=>goStage(stage-1);
 byId('editEstimate').onclick=()=>{if(guidedMode)goStage(1);else jumpTo('price')};
 for(const [id,target] of [['ctaPrice','price'],['ctaPort','port']]){
  byId(id).addEventListener('click',e=>{e.preventDefault();jumpTo(target)});
 }
 byId('portImg').addEventListener('load',()=>{if(chosenWork)updateFlow()});
 byId('nextStep').onclick=()=>{
  if(!validChoice()){jumpTo('price');toast(lang==='ko'?'작업 종류와 기본 구성을 먼저 골라 주세요.':'Choose a service first.');return}
  jumpTo('summaryLine');
 };
 byId('btnReset').onclick=async()=>{
  if(!await ask(lang==='ko'?'선택한 옵션과 작성한 내용을 모두 지울까요?':'Clear the options and draft?',lang==='ko'?'모두 지우기':'Clear'))return;
  questionIndex=0;confirmed.clear();removedRef=!!location.search;resetForm();jumpTo('price');
 };
 document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.opt-card,.pill')){e.preventDefault();e.target.click()}
 });
 addEventListener('scroll',showEstimate,{passive:true});addEventListener('resize',showEstimate);
 rebuild();
 if(d&&countSel())toast(lang==='ko'?'이 탭의 견적을 복원했어요.':'Draft restored.');
}
function showEstimate(){
 const show=!guidedMode&&countSel()>0&&byId('price').getBoundingClientRect().top<innerHeight*.75&&(validChoice()?byId('summaryLine'):byId('application')).getBoundingClientRect().top>innerHeight*.55;
 byId('estimate').hidden=!show;
}
function updateFlow(){
 if(!readyFlow)return;
 const ko=lang==='ko',r=buildFormText(),rig=sel.rig?findItem('rig',sel.rig).p:0;
 const text=(id,t)=>{if(byId(id).textContent!==t)byId(id).textContent=t};
 text('routeHint',ko?'작품을 고르고 예상 견적을 확인하세요. 신청서를 복사해 아트머그에서 문의한 뒤 견적이 확정되면 결제해 주세요.':'Choose a reference, estimate your budget and send the copied form via Artmug before payment.');
 text('sumLabel',ko?'예상 합계':'Estimate');
 text('runningTotal',won(r.total)+(ko?'원':' KRW'));
 const pending=Object.keys(sel.add||{}).some(askPrice);
 text('split',[(rig?(ko?'그림 ':'Art ')+won(r.total-rig)+(ko?' · 리깅 별도 ':' · Rig ')+won(rig):''),pending?(ko?'상담 항목 제외':'Extras excluded'):''].filter(Boolean).join(' / '));
 text('nextStep',validChoice()?(ko?'신청서 작성 ↓':'Details ↓'):(ko?'구성 선택':'Options'));
 text('l-email',ko?'파일 수령 이메일은 결제 후 전달해 주세요.':'Provide your delivery email after payment.');
 text('l-msg',ko?'참고 작품 · 추가 메모 (선택)':'Reference and notes (optional)');
 text('h-msg',ko?'캐릭터 설정과 요청사항은 아래에 한 번만 적어 주세요.':'Add character details below.');
 byId('formMsg').placeholder=ko?'참고하고 싶은 부분이 있다면 적어 주세요.':'What do you like about the reference?';
 text('handoff',ko?'복사 후 아트머그 ‘작가에게 문의’에 붙여넣고 이미지를 첨부해 주세요.':'Paste into Artmug chat and attach images.');
 text('draftHint',saveDraft()?(ko?'이 탭에 임시 저장됩니다. 초기화하면 지워져요.':'Saved for this tab. Reset to clear.'):(ko?'임시 저장이 꺼져 있어요. 닫기 전에 복사해 주세요.':'Copy before leaving.'));
 if(!countSel())text('betaBill',kind==='base'?(ko?'리깅이 필요하면 전신을 선택하세요. 협업 작가를 고르면 전신 가격이 자동으로 할인돼요.':'Select full body and choose a rigger for the collaboration rate.'):'');
 const box=byId('pickedWork');
 if(box.dataset.title!==chosenWork+lang+imgs.length){
  box.dataset.title=chosenWork+lang+imgs.length;box.replaceChildren();box.hidden=!chosenWork;
  if(chosenWork){
   const b=document.createElement('button');b.type='button';b.textContent=ko?'빼기 ×':'Remove ×';b.onclick=removeWork;
   const work=imgs.find(x=>(x.title||x.cap)===chosenWork);
   if(work){const img=new Image();img.alt='';img.src=work.thumb;box.append(img)}
   box.append((ko?'참고 작품　':'Reference　')+chosenWork,b);
  }
 }
 const ref=document.querySelector('.refbtn');ref.textContent=ko?'이 작품으로 견적 보기 →':'Use this work →';
 for(const id of ['a3','a4','a6'])if(byId('qp-'+id))text('qp-'+id,ko?'상담 후 확정 · 합계 제외':'Quoted separately');
 for(const card of document.querySelectorAll('.opt-card,.pill')){
  card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-pressed',String(card.classList.contains('sel')));
 }
 byId('btnCopy').disabled=!validChoice();
 paintSteps(r);
 explainCosts(r);
 sampleLibrary.attach();
 showEstimate();
}
const guidedMode=true;
let stage=0;
function goStage(n,keepPosition=false){
 if(n>1&&!validChoice())return;
 byId('toast').classList.remove('show');
 stage=Math.max(0,Math.min(n,pagePlan().length-1));rebuild();if(!keepPosition)jumpTo('stepHead');
}
function paintSteps(result){
 const ko=lang==='ko',t=(a,b)=>ko?a:b;
 const set=(id,s)=>{const e=byId(id);if(e.textContent!==s)e.textContent=s};
 paintFive(result,t,set);
 const chosen=[];
 for(const sec of DATA.sections){
  const value=sel[sec.id];if(!value||sec.type==='expr')continue;
  for(const it of sec.items){
   if(sec.type==='radio'?it.id!==value:!value[it.id])continue;
   const n=sec.type==='radio'?1:value[it.id];
   chosen.push((it[lang]||it.ko).split('[')[0]+(n>1?' × '+n:''));
  }
 }
 set('summaryTitle',t('예상 합계　','Estimate　')+won(result.total)+t('원',' KRW'));
 set('summaryItems',[chosen.join(' · '),byId('split').textContent].filter(Boolean).join('\n'));
 const warnings=[];
 if(sel.newfit?.nf3&&(sel.newfit.nf1||sel.newfit.nf2))warnings.push(t('세트와 단품을 함께 선택했어요. 한 벌만 원하시면 단품을 빼주세요.','Check set and individual quantities.'));
 if(sel.base==='b4'&&sel.etc?.e1)warnings.push(t('풀옵션에 저작권이 포함돼 있어요. 저작권 추가 구매를 확인해 주세요.','Copyright is in the package. Check the extra.'));
 set('summaryAlert',warnings.join(' '));
 set('editEstimate',t('구성 수정','Edit'));
 const hints=ko?['미정이면 비워 두세요.','성격, 머리색, 의상 분위기 등. 이미지는 아트머그 문의에 첨부해 주세요.','예정일 또는 일정 협의','꼭 살리고 싶은 특징이나 소품','예시) 데뷔 전까지 비공개. 데뷔 후에도 비공개라면 작품 비공개 옵션을 선택해 주세요.']:[];
 for(const [i,q] of DATA.apply.entries()){
  const input=byId('aq_'+i);input.setAttribute('aria-label',ko?questionLabels.get(q.ko)||q.ko:q.en||q.ko);
  input.placeholder=ko&&questionLabels.has(q.ko)?hints[i]||'':'';
 }
 for(const btn of document.querySelectorAll('.qc-btn')){
  const row=btn.closest('.qty-item');const n=row.querySelector('.qc-num').textContent;
  btn.setAttribute('aria-label',row.querySelector('.qty-i-n').textContent+' '+(btn.classList.contains('minus')?t('빼기','less'):t('추가','more')));
  if(btn.classList.contains('minus'))btn.disabled=n==='0';
 }
}

function explainCosts(result){
 const ko=lang==='ko',t=(a,b)=>ko?a:b;
 function put(el,msg){
  if(typeof el==='string')el=byId(el);
  if(el&&el.textContent!==msg)el.textContent=msg;
 }
 const cash=n=>ko?(n%100===0?(n/10000).toLocaleString('ko-KR',{maximumFractionDigits:2})+'만 원':won(n)+'원'):won(n)+' KRW';
 const base=DATA.sections.find(s=>s.id==='base')?.items||[];
 const riggers=DATA.sections.find(s=>s.id==='rig')?.items||[];
 const collab=base.find(b=>b.id==='b1')?.p;
 const minimum=collab+Math.min(...riggers.map(r=>r.p));
 const model=kind==='base'||!!sel.base;
 const pending=Object.keys(sel.add||{}).some(askPrice);
 function note(parent,msg,cls='costNote'){
  if(!parent)return;
  let el=parent.querySelector('.'+cls);
  if(!el){el=document.createElement('p');el.className=cls;parent.append(el)}
  put(el,msg);
 }
 note(byId('oc-b1'),t('협업 작가와 진행할 때의 그림값 · 리깅 별도','Partner rate, art only'));
 note(byId('oc-b2'),t('그림만 신청하거나 리깅 작가를 따로 구할 때','Art only or your own rigger'));
 note(byId('oc-b4'),t('리깅 미포함 · 기본 표정과 저작권 포함','Includes expressions and rights, not rigging'));
 for(const r of riggers){
  const amount=collab+r.p;
  if(!Number.isFinite(amount))continue;
  note(byId('oc-'+r.id),t('전신 그림 포함 ','Art + rigging ')+cash(amount)+t(' · 추가 옵션 제외',' before extras'));
 }
 const notices={
  e1:t('굿즈 제작이나 모델 양도 시 먼저 문의해 주세요.','Ask before producing goods or transferring a model.'),
  e2:t('그림 작업 일정을 먼저 확인하세요. 리깅 완료일은 별도 협의가 필요해요.','Confirm the artwork date. Rigging has its own schedule.'),
  e3:t('데뷔 전까지만 비공개라면 신청서에 공개일을 적으세요. 이후에도 비공개를 원할 때 선택하세요.','For a debut embargo, note the reveal date. Select for continued privacy.')
 };
 for(const [id,msg] of Object.entries(notices))note(byId('qi-'+id)?.firstElementChild,msg);
 const notes=[];
 if(sel.base&&!sel.rig)notes.push(t('리깅 미포함 · 그림과 파츠 분리만 신청해요. 움직이는 모델은 리깅이 따로 필요해요.','Art and separated layers only. Rigging is separate.'));
 if(sel.base==='b1'&&!sel.rig)notes.push(t('협업 가격이므로 리깅 작가와 진행 여부를 확인하세요.','Check eligibility for the partner rate.'));
 if(sel.rig)notes.push(t('리깅은 협업 작가에게 따로 신청하고 일정을 확인하세요.','Book rigging separately with the partner.'));
 if(pending)notes.push(t(Object.keys(sel.add||{}).filter(askPrice).map(id=>findItem('add',id).ko).join(', ')+' 금액은 상담 후 정해져요. 예산을 넘을 수 있어요.','Unpriced extras may increase the total.'));
 if(sel.base==='b4')notes.push(t('풀옵션에는 기본 표정 전체와 저작권이 포함돼요.','All standard expressions and rights included.'));
 else if(Object.keys(sel.expr||{}).length)notes.push(t('선택한 표정 · ','Expressions · ')+Object.keys(sel.expr).map(id=>findItem('expr',id)[lang]).join(', '));
 for(const [key,msg] of Object.entries(notices))if(sel.etc?.[key])notes.push(msg);
 put('costNotes',notes.join('\n'));
 if(pending){
  put('summaryTitle',t('현재 소계　','Subtotal　')+won(result.total)+t('원',' KRW'));
  put('summaryItems',byId('summaryItems').textContent.replace(/ ?\/ ?상담 항목 제외|상담 항목 제외/g,'').trim());
 }

 if(model&&sel.base==='b1'&&!sel.rig&&Number.isFinite(minimum)){
  put('costNotes',byId('costNotes').textContent+'\n'+t('협업 리깅까지 포함하면 최소 ','Minimum with partner rigging: ')+cash(minimum+result.total-collab)+t('이에요.','.'));
 }
}

function setupFive(){
 const head=byId('stepHead'),card=head.parentNode;
 card.prepend(head);
 const nav=document.createElement('nav');nav.id='fiveChoices';
 const app=byId('application');
 const controls=byId('stepBar');head.prepend(controls);
 controls.insertBefore(byId('progressDots'),byId('advance'));
 const subtotal=byId('stepSum').parentElement;
 subtotal.id='guidedSubtotal';
 byId('chooseMode').after(byId('pickedWork'));
 byId('pickedWork').after(nav,subtotal);
 const notes=document.createElement('div');notes.id='costNotes';notes.className='budgetInfo';
 byId('summaryItems').after(notes);
 const edit=document.createElement('button');edit.type='button';edit.id='editAnswers';edit.onclick=()=>{questionIndex=0;goStage(pagePlan().length-2)};
 byId('handoff').before(edit);
 byId('chooseMode').remove();
 const body=document.createElement('div');body.id='stepBody';
 body.tabIndex=0;body.setAttribute('role','region');body.setAttribute('aria-labelledby','stepTitle');
 body.append(byId('stepTitle'),byId('stepHelp'));
 while(head.nextElementSibling)body.append(head.nextElementSibling);
 body.append(byId('summaryLine'),app);
 card.append(body);
 for(const [id,arrow] of [['backStage','←'],['advance','→']]){
  const btn=document.createElement('button');btn.type='button';btn.id='quick-'+id;btn.className='quickNav';btn.textContent=arrow;
  btn.onclick=()=>byId(id).click();
  if(id==='advance')controls.append(btn);else controls.prepend(btn);
 }
 const foot=document.createElement('div');foot.id='nextBar';
 foot.append(byId('backStage'),subtotal,byId('advance'));card.append(foot);
 const questions=app.firstElementChild;
 questions.insertAdjacentHTML('afterbegin','<div id="answerProgress" role="group"></div><div id="questionCount" aria-live="polite"></div>');
 questions.insertAdjacentHTML('beforeend','<div class="answerActions"><button type="button" id="questionPrev"></button><button type="button" id="confirmAnswer"></button></div>');
 byId('questionPrev').onclick=()=>moveQuestion(Math.max(0,questionIndex-1));
 byId('confirmAnswer').onclick=acceptAnswer;
 questions.addEventListener('input',e=>{
  if(confirmed.delete(e.target.id)){saveDraft();updateQuestions((a,b)=>lang==='ko'?a:b)}
 });
 byId('fixedRef').setAttribute('aria-labelledby','l-ref');
 byId('formMsg').setAttribute('aria-labelledby','l-msg');
 byId('formMsg').before(Object.assign(document.createElement('div'),{id:'memoWork'}));
 questions.append(byId('draftHint'));
 const rights=document.createElement('aside');rights.id='usageGuide';byId('formGroups').after(rights);
 const tools=document.createElement('div');tools.id='reviewTools';
 byId('handoff').before(tools);tools.append(byId('editEstimate'),edit);
 byId('summaryLine').after(byId('summaryAlert'));
 byId('handoff').before(Object.assign(document.createElement('div'),{id:'stepBreakdown'}));

}
let categoryWorks;
function addCategoryArt(btn,id){
 const names={base:'달자기',newfit:'엠쓔',debut:'해잉피_일러스트_업로드'};
 categoryWorks??=betaCatalog.load().catch(()=>[]);
 categoryWorks.then(works=>{
  const work=works.find(w=>w.cap===names[id]);
  if(!work||!btn.isConnected)return;
  const img=document.createElement('img');
  img.alt='';img.draggable=false;
  const wrap=document.createElement('div');wrap.className='categoryArt';wrap.style.overflow='hidden';
  img.style.cssText='width:100%;height:100%;display:block;object-fit:cover;object-position:inherit';
  cladeFrames.bind(img,'type:'+id);wrap.append(img);
  img.onerror=()=>wrap.remove();img.src=work.view;btn.prepend(wrap);
 });
}
// Expand a decorative copy so the choice grid keeps its layout until the handoff.
function openCategory(btn,id,sure){
 const body=byId('stepBody'),frame=body.parentNode;
 if(frame.querySelector('.categoryFlight'))return;
 const rect=btn.getBoundingClientRect(),area=body.getBoundingClientRect();
 const art=btn.querySelector('.categoryArt img');
 if(kind!==id&&countSel()&&!sure){
  ask(lang==='ko'?'작업 종류를 바꾸면 고른 옵션이 초기화돼요. 작성한 글은 그대로 남아요.':'Changing the service clears your options. Your notes stay.',lang==='ko'?'바꾸기':'Change').then(ok=>{if(ok)openCategory(btn,id,true)});
  return;
 }
 if(kind!==id)changeKind(id,true);
 if(kind!==id)return;
 const visible=frame.getBoundingClientRect().top>=0&&frame.getBoundingClientRect().top<innerHeight*.25;
 if(!art||!art.naturalWidth||matchMedia('(prefers-reduced-motion:reduce)').matches){
  goStage(1,visible);return;
 }
 // Reveal a stationary image through an expanding frame without scaling the artwork.
 const layer=document.createElement('div'),image=art.cloneNode(false);
 layer.className='categoryFlight';layer.setAttribute('aria-hidden','true');
 image.removeAttribute('class');layer.append(image);frame.append(layer);
 const inset=5,expand=360,dissolve=340;
 Object.assign(layer.style,{top:(body.offsetTop+inset)+'px',bottom:inset+'px',left:inset+'px',right:inset+'px'});
 const end=layer.getBoundingClientRect();
 const edges=[rect.top-end.top,end.right-rect.right,end.bottom-rect.bottom,rect.left-end.left];
 const clip='inset('+edges.map(v=>Math.max(0,v)+'px').join(' ')+' round 13px)';
 layer.animate([{clipPath:clip},{clipPath:'inset(0px 0px 0px 0px round 13px)'}],
  {duration:expand,easing:'cubic-bezier(.3,.04,.15,1)',fill:'both'});
 const fade=layer.animate([{opacity:0},{opacity:1,offset:0.12},{opacity:1,offset:expand/(expand+dissolve)},{opacity:0}],
  {duration:expand+dissolve,fill:'both'});
 body.inert=true;
 const handoff=body.animate([{opacity:1},{opacity:0,offset:.52},{opacity:0}],
  {duration:expand+dissolve/2,fill:'forwards'});
 handoff.onfinish=()=>{
  handoff.cancel();body.inert=false;
  if(stage===0&&kind===id){
   goStage(1,visible);
   body.animate([{opacity:0},{opacity:1}],{duration:165,easing:'ease-out'});
  }
 };
 fade.onfinish=()=>layer.remove();
}
function drawChoices(t){
 const box=byId('fiveChoices');
 const active=guidedMode&&stage<2;box.hidden=!active;
 if(!active)return;
 const list=[];
 if(stage===0){
  list.push(['base',t('새 모델','New model'),t('처음부터 캐릭터와 파츠를 만들어요.','Create a new character and layers.')],
    ['newfit',t('신의상 · 헤어','Outfit & hair'),t('기존 모델에 옷이나 머리를 바꿔요.','A new look for your existing model.')],
    ['debut',t('데뷔 축전','Debut artwork'),t('데뷔를 기념하는 일러스트 한 장이에요.','A standalone illustration.')]);
 }else{
  const names={b2:t('전신','Full body'),b3:t('반신','Half body'),b4:t('풀옵션','Full package'),nf1:t('의상만','Outfit'),nf2:t('헤어만','Hair'),nf3:t('의상 + 헤어 세트','Outfit + hair')};
  const notes={b2:t('다음 단계에서 리깅을 추가하거나 그림만 신청할 수 있어요.','Optional rigging in the next step.'),b3:t('상반신 그림과 파츠 분리 · 리깅 미포함','Upper body · no rigging'),b4:t('디자인, 전신, 기본 표정 전체, 게임기, 나체 파츠, 저작권 포함 · 리깅 미포함','Full illustration, expressions, extras and rights. No rigging.'),nf1:t('현재 헤어를 유지해요.','Keep current hair.'),nf2:t('현재 의상을 유지해요.','Keep current outfit.'),nf3:t('의상과 헤어를 함께 바꿔요.','Change both together.')};
  const items=DATA.sections.find(s=>s.id===kind)?.items||[];
  const ids=kind==='base'?['b2','b3','b4',...items.map(x=>x.id).filter(id=>!['b1','b2','b3','b4'].includes(id))]:kind==='newfit'?['nf1','nf2','nf3']:items.map(i=>i.id);
  for(const id of ids){
   const item=items.find(i=>i.id===id);if(!item)continue;
   const collab=id==='b2'&&sel.base==='b1';
   const price=collab?items.find(i=>i.id==='b1').p:item.p;
   list.push([id,names[id]||item[lang]||item.ko,collab?t('협업용 그림 가격 적용 · 리깅 별도','Collaboration price · rigging separate'):notes[id]||'',won(price)+t('원',' KRW')]);
  }
 }
 const key=JSON.stringify([lang,stage,kind,list,sel.base,sel.newfit,sel.debut]);
 if(box.dataset.key===key)return;
 box.dataset.key=key;box.replaceChildren();
 for(const [id,title,detail,cost] of list){
  const btn=document.createElement('button');btn.type='button';btn.dataset.choice=id;
  const selected=stage===0?kind===id&&validChoice():kind==='base'?(id===sel.base||id==='b2'&&sel.base==='b1'):!!sel[kind]?.[id];
  btn.setAttribute('aria-pressed',String(selected));
  if(stage===0)addCategoryArt(btn,id);
  const titleEl=document.createElement('b');titleEl.textContent=title;
  const sub=document.createElement('small');sub.textContent=detail;
  const desc=document.createElement('span');desc.append(titleEl,sub);
  const right=document.createElement('span');right.textContent=cost||'→';btn.append(desc,right);
  btn.onclick=()=>{
   if(stage===0){
    openCategory(btn,id);
    return;
   }
   if(kind==='base'){
    if(!selected)pickRadio('base',id);
   }else{
    const keep=kind==='newfit'?Object.fromEntries(Object.entries(sel.newfit||{}).filter(([k])=>!['nf1','nf2','nf3'].includes(k))):{};
    sel[kind]={...keep,[id]:1};renderForm();rebuild();
   }
  };
  box.append(btn);
 }
}
function pagePlan(){
 const extras=kind==='base'?['expression','add','etc']:kind==='newfit'?['newfit','etc']:['etc'];
 return ['type','base',...extras,'write','review'];
}
let lastPage=-1, entryObserver, entryFrame;
function showPage(label){
 const previous=lastPage;
 lastPage=guidedMode?stage:-1;
 const changed=previous!==lastPage;
 if(changed){byId('stepBody').scrollTop=0;entryObserver?.disconnect();cancelAnimationFrame(entryFrame)}
 if(!guidedMode)return;
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const slot=byId('progressDots');
 const title=(lang==='ko'?(stage+1)+'단계':'Step '+(stage+1))+' · '+label;
 const old=slot.lastElementChild;
 if(!old||old.textContent!==title){
  const next=document.createElement('strong');
  next.textContent=title;
  slot.setAttribute('aria-live','polite');
  slot.replaceChildren(next);
  if(motion&&changed&&previous>=0&&old){
   const x=stage>previous?1:-1;
   const shift=d=>'translateX('+d*38+'px) rotateY('+d*35+'deg)';
   old.setAttribute('aria-hidden','true');slot.prepend(old);
   const out=old.animate([{opacity:1,transform:'none'},{opacity:0,transform:shift(-x)}],{duration:145,fill:'forwards'});
   out.onfinish=()=>old.remove();
   next.animate([{opacity:0,transform:shift(x)},{opacity:1,transform:'none'}],{delay:85,duration:240,easing:'ease-out',fill:'backwards'});
  }
 }
 if(!motion||!changed)return;
 entryFrame=requestAnimationFrame(animatePageCards);
}
function animatePageCards(){
 const cards=[...byId('price').querySelectorAll('#fiveChoices>*,#formGroups :is(.pill,.opt-card,.qty-item),#application .subcard,#summaryLine,.preview-card')]
  .filter(el=>el.getClientRects().length);
 if(!cards.length)return;
 const gap=Math.min(52,340/cards.length);
 function reveal(){
  cards.forEach((el,i)=>{
   const box=el.closest('.exampleCell')||el;
   box.animate([{opacity:0,transform:'translateY(12px) scale(.975)'},{opacity:1,transform:'none'}],
    {duration:235,delay:i*gap,easing:'cubic-bezier(.18,.85,.32,1)',fill:'backwards'});
  });
 }
 const rect=cards[0].getBoundingClientRect();
 if(rect.bottom>0&&rect.top<innerHeight)return reveal();
 const observer=entryObserver=new IntersectionObserver(entries=>{
  if(observer!==entryObserver||!entries.some(e=>e.isIntersecting))return;
  observer.disconnect();reveal();
 },{rootMargin:'0px 0px 40px'});
 observer.observe(cards[0]);
}
function paintFive(result,t,set){
 const plan=pagePlan(),page=plan[stage],last=plan.length-1;
 const step=!guidedMode?-1:stage<2?stage:stage===last?4:stage===last-1?3:2;
 const labels=plan.map(id=>({
  type:t('종류','Type'),base:t('구성','Base'),expression:t(['b1','b2'].includes(sel.base)?'표정·리깅':'표정','Face'),
  add:t('파츠','Parts'),etc:t('조건','Terms'),newfit:t('추가','Extras'),write:t('작성','Details'),review:t('확인','Review')
 })[id]);
 const name=kind==='base'?t('새 모델','Model'):kind==='newfit'?t('신의상 · 헤어','Outfit & hair'):t('데뷔 축전','Debut');
 const titles=[t('어떤 작업을 원하세요?','What would you like?'),name+t(' 구성을 골라 주세요',' options'),t('무엇을 더할까요?','Any extras?'),t('작업 내용을 하나씩 알려 주세요','Tell me about your request'),t('신청서를 확인해 주세요','Review your request')];
 const help=[t('작업 종류를 누르면 다음으로 넘어가요.','Select a service to continue.'),kind==='base'?t('아래는 그림 가격이에요. 방송에서 얼굴과 몸이 움직이려면 리깅이 필요해요. 협업 리깅은 전신에서만 선택할 수 있어요.','Choose the artwork first. Rigging is available for full body.'):t('원하는 구성 하나를 선택하세요.','Choose one option.'),t('필요한 항목만 고르세요. 추가할 게 없으면 다음으로 넘어가세요.','Everything here is optional.'),t('미정인 내용은 비워 두고 확인을 눌러도 돼요. 지나온 칸을 누르면 답변을 고칠 수 있어요.','You can confirm a blank answer. Select a filled square to edit it.'),t('복사한 양식을 아트머그 문의창에 붙여넣어야 작가에게 전달돼요.','Copy the form into an Artmug inquiry to send it.')];
 byId('price').classList.toggle('guided',guidedMode);
 byId('price').dataset.stage=step;
 byId('price').dataset.page=page;
 byId('stepHead').hidden=!guidedMode;byId('kindBar').hidden=guidedMode;
 const dots=byId('progressDots');
 const key=stage+lang+kind+labels.join();

 const stageText={
  expression:[t(['b1','b2'].includes(sel.base)?'표정과 리깅을 골라 주세요':'표정을 확인해 주세요','Expressions and rigging'),sel.base==='b4'?t('풀옵션에는 모든 기본 표정이 포함돼요.','All standard expressions included.'):t('표정 그림은 5개까지 무료예요. 리깅 비용과 일정은 협업 작가에게 따로 확인해 주세요.','Pick up to five expressions. Rigging is booked separately.')],
  add:[t('어떤 파츠를 더할까요?','Extra parts'),t('필요한 것만 고르세요. 수량은 −와 ＋로 바꿀 수 있어요.','Adjust quantities with − and +.')],
  etc:[t('사용 범위와 일정을 확인해 주세요','Usage and timing'),t('필요한 조건이 없다면 바로 상세 작성으로 넘어가세요.','Skip if no extra terms apply.')],
  newfit:[t('기존 모델에 필요한 옵션이 있나요?','Existing model extras'),t('기존 파일과 제작 작가를 확인하고 해당하는 항목만 골라 주세요.','Check the existing artwork and creator.')]
 };
 if(guidedMode&&dots.dataset.progress!==key){
  dots.dataset.progress=key;
  set('stepTitle',stageText[page]?.[0]||titles[step]);set('stepHelp',stageText[page]?.[1]||help[step]);
 }
 drawChoices(t);
 const groups=document.querySelectorAll('#formGroups>.fgroup');
 DATA.sections.forEach((sec,i)=>{
  const g=groups[i];if(!g)return;
  const available=(!sectionsFor[kind]||sectionsFor[kind].includes(sec.id))&&(sec.id!=='rig'||['b1','b2'].includes(sel.base));
  g.hidden=!available||guidedMode&&(step!==2||!(page==='expression'?['expr','rig'].includes(sec.id):sec.id===page));
  if(sec.id==='newfit'){
   for(const id of ['nf1','nf2','nf3'])if(byId('qi-'+id))byId('qi-'+id).hidden=guidedMode;
   g.querySelector('.fgroup-title').textContent=guidedMode?t('기존 모델 관련 옵션','Existing model extras'):sec[lang];
  }
  if(sec.id==='expr'){
   g.querySelector('.fgroup-tag')?.replaceChildren(sel.base==='b4'?t('전체 포함','Included'):Object.keys(sel.expr||{}).length+' / '+(sec.maxFree||5));
   g.querySelector('.pills').hidden=false;
  }
 });
 byId('formGroups').hidden=guidedMode&&step!==2;
 byId('pickedWork').style.display=step>0?'none':'';
 byId('application').hidden=guidedMode&&step<3;
 byId('application').firstElementChild.hidden=step===4;
 byId('application').querySelector('.preview-card').hidden=step===3;
 byId('summaryLine').hidden=true;
 byId('summaryAlert').hidden=step!==4;
 if(step===3)updateQuestions(t);
 const rights=byId('usageGuide');
 rights.hidden=page!=='etc';
 if(!rights.hidden){
  const header=t('저작권을 따로 구매해야 하나요?','Do I need to purchase copyright?');
  const info=sel.base==='b4'?t('풀옵션에는 저작권이 포함돼요. 추가로 선택하지 않아도 됩니다.','Copyright is already included in the full package.'):
   t('유튜브에 영상을 올리거나 실시간 방송에 모델을 쓰는 경우에는 저작권을 따로 구매하지 않아도 돼요.','You can stream with your model and upload videos to YouTube without an extra copyright purchase.');
  const extra=t('굿즈를 제작하거나 모델을 다른 사람에게 양도할 계획이라면 신청서에 사용 목적을 적어 주세요. 필요한 범위와 비용을 함께 확인해 드릴게요.','For merchandise or a model transfer, describe your plans in the request so we can confirm terms and pricing.');
  rights.replaceChildren(...[header,info,extra].map((txt,i)=>Object.assign(document.createElement(i?'p':'strong'),{textContent:txt})));
 }
 const copyrightRow=byId('qi-e1');
 if(copyrightRow){
  copyrightRow.hidden=includedInPackage('e1');
  copyrightRow.closest('.exampleCell')?.toggleAttribute('hidden',copyrightRow.hidden);
 }
 if(step===4){
  const pending=Object.keys(sel.add||{}).some(askPrice);
  set('l-total',pending?t('상담 항목 제외 소계','Subtotal before unpriced items'):t('예상 합계','Estimated total'));
  const details=[];
  if(sel.rig){
   const artist=findItem('rig',sel.rig),price=artist.p;
   const who=artist.ko.split(' 리깅')[0];
   details.push(t('그림·옵션 '+won(result.total-price)+'원 + 리깅 '+won(price)+'원','Artwork '+won(result.total-price)+' KRW + rigging '+won(price)+' KRW'));
   details.push(t('리깅 비용은 위 금액에 포함돼요. '+who+'께 별도로 신청해 주세요.','Rigging is included in the estimate. Contact the rigger separately.'));
  }else if(sel.base){
   details.push(sel.base==='b4'?t('풀옵션은 저작권과 기본 표정을 포함해요. 리깅은 별도로 준비해 주세요.','Copyright and standard expressions are included. Rigging is separate.'):t('리깅 미포함 · 방송에서 움직이는 모델을 쓰려면 리깅을 따로 신청해 주세요.','Rigging is not included. Arrange it separately for a moving model.'));
  }
  if(pending){
   const extra=Object.keys(sel.add).filter(askPrice).map(id=>findItem('add',id)[lang]).join(', ');
   details.push(t('상담 후 추가되는 비용 · ','Not yet priced · ')+extra);
  }
  if(chosenWork)details.push(t('참고 작품 · ','Reference · ')+chosenWork);
  set('stepBreakdown',details.join('\n'));
  set('stepTitle',t('견적을 확인하고 신청서를 전달해 주세요','Review your estimate and send your request'));
 }
 byId('stepBar').hidden=false;
 byId('stepBar').style.setProperty('--done',((stage+1)*100/plan.length)+'%');
 byId('backStage').hidden=step<1;byId('advance').hidden=step<1||step>2;byId('nextBar').hidden=step<1;
 byId('guidedSubtotal').hidden=!validChoice()||step<1||step>3;
 byId('editAnswers').hidden=step!==4;
 set('editAnswers',t('내용 수정','Edit answers'));
 for(const [id,label,path] of [
  ['backStage',t('이전','Back'),'M21 12H3m8-8-8 8 8 8'],
  ['advance',t('다음','Next'),'M3 12H21m-8-8 8 8-8 8']
 ]){
  const btn=byId(id);
  btn.setAttribute('aria-label',label);
  if(btn.dataset.label!==stage+label+lang+validChoice()){
   btn.dataset.label=stage+label+lang+validChoice();
   btn.textContent=id==='backStage'?'← '+label:validChoice()?label+' · '+labels[stage+1]+' →':t('구성을 골라 주세요','Choose an option');
   btn.setAttribute('aria-label',btn.textContent);
  }
 }
 byId('advance').disabled=!validChoice();
 for(const id of ['backStage','advance']){
  const btn=byId('quick-'+id),source=byId(id);
  btn.hidden=source.hidden;btn.disabled=source.disabled;
  btn.setAttribute('aria-label',source.textContent);
 }
 if(page==='expression'){
  const group=byId('formGroups').querySelector('.pills');
  if(group)group.querySelectorAll('.pill').forEach(pill=>{
   pill.inert=sel.base==='b4';pill.classList.toggle('included',pill.inert);
  });
 }
 set('stepSum',won(result.total)+t('원',' KRW'));
 showPage(labels[stage]);
 set('stepSplit',byId('split').textContent||t('예상 합계','Estimate'));
}
