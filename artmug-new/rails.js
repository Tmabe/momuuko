function mountRails(){
 const root=byId('railZone'), viewer=byId('viewer'), rows=[];
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let active=null,modal=null,index=0,previous=0,frame=0;
 const choose=(ko,en)=>lang==='ko'?ko:en;
 const name=w=>lang==='en'&&w.title_en?w.title_en:w.title||w.cap;
 const cats=betaArt.groups(imgs);
 for(const cat of cats)for(const w of cat[5])if(w.localId&&!imgs.some(old=>old.view===w.view))imgs.push(w);
 function draw(o){
  if(!o.width)return;
  o.x=(o.x%o.width+o.width)%o.width;
  o.track.style.transform='translate3d('+(-o.x)+'px,0,0)';
 }
 function size(o){
  const n=o.track.children;
  o.width=n[o.unit].offsetLeft-n[0].offsetLeft;draw(o);
 }
 function tick(t){
  const o=active;frame=0;
  if(!o||viewer.open||o.pause||!o.visible)return;
  if(!o.drag&&t>o.wait){o.x+=Math.min(t-previous,40)*.065*o.dir;draw(o)}
  previous=t;frame=requestAnimationFrame(tick);
 }
 function resume(){if(!frame)frame=requestAnimationFrame(tick)}
 function closeRow(o){
  if(!o)return;
  o.el.classList.remove('open');o.btn.inert=false;o.btn.setAttribute('aria-expanded','false');o.drawer.inert=true;o.drag=false;active=null;
 }
 function openRow(o,keyboard=false){
  if(active===o||viewer.open)return;
  closeRow(active);active=o;o.el.classList.add('open');o.btn.setAttribute('aria-expanded','true');o.btn.inert=true;o.drawer.inert=false;
  size(o);resume();if(keyboard)o.stop.focus({preventScroll:true});
 }
 function move(delta){
  index=(index+delta+modal.items.length)%modal.items.length;
  const w=modal.items[index];lbIdx=imgs.indexOf(w);
  const img=byId('portImg');img.dataset.original=w.src;img.src=w.view;img.alt=name(w);
  byId('portNm').textContent=name(w);byId('portFull').href=w.src;
  for(const btn of viewer.querySelectorAll('[data-step]'))btn.hidden=modal.items.length===1;
 }
 viewer.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>move(Number(btn.dataset.step)));
 viewer.querySelector('.shut').onclick=()=>viewer.close();
 viewer.querySelector('.refbtn').onclick=()=>{viewer.close();addReference()};
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
 viewer.onclose=resume;
 let sx,sy;
 viewer.ontouchstart=e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY};
 viewer.ontouchend=e=>{const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>Math.max(50,Math.abs(e.changedTouches[0].clientY-sy)))move(d<0?1:-1)};
 document.addEventListener('keydown',e=>{
  if(viewer.open){if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
  else if(e.key==='Escape'&&active){const o=active;closeRow(o);o.btn.focus({preventScroll:true})}
 });
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   const o=rows.find(r=>r.el===e.target);o.visible=e.isIntersecting;
   if(o.visible){o.el.classList.remove('waiting');o.el.classList.add('arriving');if(o===active)resume()}
  }
 });
 for(const [ko,en,sub,detail,style,items,first] of cats){
  if(!items.length)continue;
  const i=rows.length,el=document.createElement('div');
  el.className='beltRow waiting'+(i%2?' even':'');
  el.innerHTML='<button class="entry" aria-expanded="false"><span class="cover"><img alt=""></span><span class="caption"><strong></strong><span></span><i></i></span></button><div class="drawer" inert><div class="bar"><b></b><div><button class="stop"></button><button class="shut"></button></div></div><div class="lane"><div class="track"></div></div></div>';
  root.querySelector('#belts').append(el);
  const q=s=>el.querySelector(s),lane=q('.lane'),seq=items.length===1?[...items,...items,...items]:items;
  const o={el,items,btn:q('.entry'),drawer:q('.drawer'),stop:q('.stop'),track:q('.track'),unit:seq.length,x:0,wait:0,dir:i%2?1:-1,pause:reduced,visible:false};
  rows.push(o);
  const cover=items.find(w=>w.cap.includes(first))||items[0];
  q('.cover').classList.add(style);
  q('.cover img').dataset.original=cover.src;q('.cover img').src=cover.view;
  const label=()=>o.stop.textContent=o.pause?choose('재생','Play'):choose('일시정지','Pause');
  o.translate=()=>{
   label();q('.caption strong').textContent=q('.bar b').textContent=choose(ko,en);
   q('.caption span').textContent=choose(sub,detail);q('.caption i').textContent=choose('작품 '+items.length+'점 보기','View '+items.length+(items.length===1?' work':' works'));
   q('.shut').textContent=choose('접기 ×','Close ×');
  };
  for(let j=0;j<seq.length*(seq.length<4?5:3);j++){
   const n=j%seq.length,w=seq[n],btn=document.createElement('button');
   const type=style;
   btn.className='tile '+type;btn.tabIndex=j<items.length?0:-1;
   const img=new Image();img.loading="lazy";img.draggable=false;img.dataset.original=w.src;img.src=w.unified?w.thumb:w.view;img.alt=name(w);btn.append(img);
   if(style==='paint'&&items.length===1&&n){img.style.transform=n===1?'scale(1.7)':'scale(1.35)';img.style.transformOrigin=n===1?'50% 18%':'60% 85%'}
   btn.onclick=()=>{if(o.moved)return;modal=o;index=n%items.length;move(0);viewer.showModal()};
   btn.onfocus=()=>{if(btn.matches(':focus-visible')){o.x=btn.offsetLeft-o.track.children[0].offsetLeft;draw(o);lane.scrollLeft=0;o.wait=performance.now()+2000}};
   o.track.append(btn);
  }
  o.stop.onclick=()=>{o.pause=!o.pause;label();resume()};
  let timer,closedHere=false;
  q('.shut').onclick=()=>{clearTimeout(timer);timer=0;closedHere=true;closeRow(o);o.btn.focus({preventScroll:true})};
  el.onpointermove=e=>{if(!closedHere&&active!==o&&!timer&&!viewer.open&&e.pointerType==='mouse'&&matchMedia('(hover:hover)').matches)timer=setTimeout(()=>{timer=0;if(el.matches(':hover'))openRow(o)},160)};
  el.onpointerleave=()=>{closedHere=false;clearTimeout(timer);timer=0};
  o.btn.onclick=e=>openRow(o,e.detail===0);
  lane.onpointerdown=e=>{if(e.button!==0)return;o.start=e.clientX;o.last=o.x;o.drag=true;o.moved=false};
  lane.onpointermove=e=>{if(!o.drag)return;const d=o.start-e.clientX;if(Math.abs(d)>6){o.moved=true;lane.setPointerCapture(e.pointerId)}o.x=o.last+d;draw(o)};
  lane.onpointerup=lane.onpointercancel=lane.onlostpointercapture=()=>{o.drag=false;if(o.moved)o.wait=performance.now()+550;setTimeout(()=>o.moved=false,160)};
  lane.onpointerleave=e=>{if(!lane.hasPointerCapture(e.pointerId))o.drag=false};
  lane.onwheel=e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();o.x+=e.deltaX;o.wait=performance.now()+500;draw(o)}};
  observer.observe(el);
 }
 window.translateRails=()=>{
  rows.forEach(o=>o.translate());byId('railHint').textContent=choose('마우스를 올리거나 눌러서 펼쳐 보세요. 옆으로 밀고, 마음에 드는 작품을 눌러 견적을 시작하세요.','Hover or tap to unfold. Drag to browse and select a reference.');
  viewer.querySelector('.shut').textContent=choose('닫기','Close');byId('portFull').textContent=choose('원본 ↗','Original ↗');
 };
 translateRails();
 addEventListener('resize',()=>{if(active)size(active)});
}
