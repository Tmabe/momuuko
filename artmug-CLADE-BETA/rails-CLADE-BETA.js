// CLADE-BETA 포트폴리오: 표지 없이 큰 그림 두 장이 딱 맞게 보이고, 몇 초마다 한 장씩 넘어간다.
function mountRails(){
 const root=byId('railZone'),viewer=byId('viewer'),rows=[];
 const reduced=location.search==='?framing'||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const choose=(ko,en)=>lang==='ko'?ko:en;
 const name=w=>lang==='en'&&w.title_en?w.title_en:w.title||w.cap;
 let modal=null,index=0;const titles=[];
 const cats=betaArt.groups(imgs);
 for(const cat of cats)for(const w of cat[5])if(w.localId&&!imgs.some(old=>old.view===w.view))imgs.push(w);
 function draw(o){
  if(!o.width)return;
  o.x=(o.x%o.width+o.width)%o.width;
  o.track.style.transform='translate3d('+(-o.x)+'px,0,0)';
 }
 function size(o){
  const n=o.track.children;
  o.step=n[o.lines].offsetLeft-n[0].offsetLeft;
  o.width=n[o.unit].offsetLeft-n[0].offsetLeft;
  o.run++;o.x=Math.round(o.x/o.step)*o.step;draw(o);
 }
 const REST=3200;
 // 항상 그림 경계에 맞춰 멈춘다. 이동 중에 다시 누르면 새 이동이 이어받는다.
 function glide(o,target,time){
  const from=o.x,run=++o.run,start=performance.now();
  o.wait=start+time+REST;
  if(reduced){o.x=target;draw(o);return}
  const go=t=>{
   if(o.drag||run!==o.run)return;
   const k=Math.min(1,Math.max(0,(t-start)/time)),ease=k<.5?4*k**3:1-(2-2*k)**3/2;
   o.x=from+(target-from)*ease;draw(o);
   if(k<1)requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
 }
 function slide(o,dir,time=420){glide(o,(Math.round(o.x/o.step)+dir)*o.step,time)}
 setInterval(()=>{
  const now=performance.now();
  if(viewer.open||document.hidden)return;
  for(const o of rows)if(o.visible&&!o.pause&&!o.drag&&now>o.wait)slide(o,o.dir,900);
 },200);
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
 viewer.onclose=()=>rows.forEach(o=>o.wait=performance.now()+REST);
 let sx,sy;
 viewer.ontouchstart=e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY};
 viewer.ontouchend=e=>{const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>Math.max(50,Math.abs(e.changedTouches[0].clientY-sy)))move(d<0?1:-1)};
 document.addEventListener('keydown',e=>{
  if(viewer.open){if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
 });
 // 가로 그림은 얼굴이 보이는 쪽으로 맞춘다.
 const focus={'차몽차':'24% 50%','문서희_월페이퍼':'78% 50%'};
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   const o=rows.find(r=>r.el===e.target);
   if(e.isIntersecting&&!o.visible)o.wait=performance.now()+REST;
   o.visible=e.isIntersecting;
  }
 });
 for(const [ko,en,sub,detail,style,items] of cats){
  if(!items.length)continue;
  const el=document.createElement('section');el.className='show '+style;
  el.innerHTML='<div class="showBar"><b></b><span></span><div><button type="button" class="prev">←</button><button type="button" class="stop"></button><button type="button" class="next">→</button></div></div><div class="lane"><div class="track"></div></div>';
  root.querySelector('#belts').append(el);
  const q=s=>el.querySelector(s),lane=q('.lane');
  // 화면에 다 들어오는 수만큼만 있으면 반복하지 않고 고정해서 크게 보여 준다.
  if(items.length<(style==='design'?3:2)){
   el.classList.add('still');q('.showBar div').remove();
   const o={items};
   items.forEach((w,i)=>{
    const btn=document.createElement('button'),img=new Image();
    btn.type='button';btn.className='tile';img.loading='lazy';img.dataset.original=w.src;img.src=w.view;img.alt=name(w);
    cladeFrames.bind(img,'rail:'+style+':'+w.cap);btn.append(img);btn.onclick=()=>{modal=o;index=i;move(0);openDialog(viewer)};q('.track').append(btn);
   });
   titles.push(()=>{q('.showBar b').textContent=choose(ko,en);q('.showBar span').textContent=choose(sub+' · '+items.length+'점',detail+' · '+items.length)});
   continue;
  }
  let seq=[...items];
  while(seq.length<4)seq=[...seq,...items];
  if(style==='design'&&seq.length%2)seq=[...seq,...seq]; // 두 줄 배치는 짝수여야 이음매가 맞는다
  const o={el,items,stop:q('.stop'),track:q('.track'),unit:seq.length,lines:style==='design'?2:1,step:1,run:0,x:0,wait:0,dir:rows.length%2?-1:1,pause:reduced,visible:false,hover:false};
  rows.push(o);
  const label=()=>{o.stop.textContent=o.pause?choose('재생','Play'):choose('멈춤','Pause')};
  o.translate=()=>{
   label();q('.showBar b').textContent=choose(ko,en);
   q('.showBar span').textContent=choose(sub+' · '+items.length+'점',detail+' · '+items.length);
   q('.prev').setAttribute('aria-label',choose('이전 작품','Previous'));q('.next').setAttribute('aria-label',choose('다음 작품','Next'));
  };
  for(let j=0;j<seq.length*3;j++){
   const w=seq[j%seq.length],btn=document.createElement('button');
   btn.type='button';btn.className='tile';btn.tabIndex=j<items.length?0:-1;
   const img=new Image();img.loading='lazy';img.draggable=false;img.dataset.original=w.src;img.alt=name(w);
   if(focus[w.localId])img.style.objectPosition=focus[w.localId];
   img.src=w.thumb||w.view;cladeFrames.bind(img,'rail:'+style+':'+w.cap);btn.append(img);
   btn.onclick=()=>{if(o.moved)return;modal=o;index=items.indexOf(w);move(0);openDialog(viewer)};
   btn.onfocus=()=>{if(btn.matches(':focus-visible')){lane.scrollLeft=0;glide(o,Math.floor(j/o.lines)*o.step,1)}};
   o.track.append(btn);
  }
  o.stop.onclick=()=>{o.pause=!o.pause;label();o.wait=0};
  q('.prev').onclick=()=>slide(o,-1);q('.next').onclick=()=>slide(o,1);
  lane.onpointerenter=e=>{if(e.pointerType==='mouse')o.hover=true};
  lane.onpointerdown=e=>{if(e.button!==0)return;o.run++;o.start=e.clientX;o.last=o.x;o.drag=true;o.moved=false};
  lane.onpointermove=e=>{if(!o.drag)return;const d=o.start-e.clientX;if(Math.abs(d)>6){o.moved=true;lane.setPointerCapture(e.pointerId)}if(o.moved){o.x=o.last+d;draw(o)}};
  lane.onpointerup=lane.onpointercancel=lane.onlostpointercapture=()=>{const was=o.drag&&o.moved;o.drag=false;if(was){const d=o.x-o.last;glide(o,(Math.round(o.last/o.step)+(Math.abs(d)<40?0:Math.sign(d)*Math.max(1,Math.round(Math.abs(d)/o.step))))*o.step,300)}setTimeout(()=>o.moved=false,160)};
  lane.onpointerleave=e=>{o.hover=false;if(!lane.hasPointerCapture(e.pointerId)&&o.drag){o.drag=false;slide(o,0,200)}};
  lane.onwheel=e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();if(performance.now()>(o.wheel||0)){o.wheel=performance.now()+450;slide(o,Math.sign(e.deltaX))}}};
  size(o);observer.observe(el);
 }
 window.translateRails=()=>{
  rows.forEach(o=>o.translate());titles.forEach(f=>f());byId('railHint').textContent=choose('작품을 누르면 크게 볼 수 있어요. 옆으로 밀어서 넘겨 보세요.','Tap a work to enlarge it. Drag sideways to browse.');
  viewer.querySelector('.shut').textContent=choose('닫기','Close');byId('portFull').textContent=choose('크게 보기 ↗','Full view ↗');
 };
 translateRails();
 addEventListener('resize',()=>rows.forEach(size));
}
