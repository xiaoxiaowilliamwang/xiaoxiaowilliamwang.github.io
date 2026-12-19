(function(){
'use strict';
const $=sel=>document.querySelector(sel), $$=sel=>Array.from(document.querySelectorAll(sel));
const paper=$('#front'), reader=$('#reader'),inside=$('.inside'),scroller=$('.scroll'),frame=$('#frame'),printBox=$('#print'),title=$('#title');
const savedTitle=document.title;
const languageKey='william-lang-v3';
function initialEnglish(){
 try{return localStorage.getItem(languageKey)!=='zh'}catch(e){return true}
}
const press=$$('[data-open]'), sections=$$('.archive'), keys=sections.map(el=>el.id);
const zh=sections.map(el=>el.querySelector('h2').textContent), names=['Awards','Projects','Research','Experience','Algorithm Blog','Life','About Me','Contact'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let english=false, index=-1, origin=null, pageY=0, closing=false, active=null, historyEntry=false;
const format=$('#format');
function formatLabel(){
 const expanded=document.documentElement.classList.contains('broad');
 format.textContent=english?(expanded?'Compact view':'Broadsheet view'):(expanded?'精简版面':'整版阅读');
 format.setAttribute('aria-pressed',String(expanded));
}
format.onclick=$('#compact').onclick=()=>{
 document.documentElement.classList.toggle('broad');
 formatLabel();
 window.scrollTo(0,0);
 $('#front').setAttribute('tabindex','-1');$('#front').focus({preventScroll:true});
};
const posts = (window.williamMoments || []).filter(p=>p.date>='2026-06-27');
if(Array.isArray(posts)&&posts.length){
 const element=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 $$('#life .copy').forEach(copy=>{
  const en=copy.lang==='en';
  const column=element('div','');column.className='dispatches';
  column.appendChild(element('h3',en?'From My Moments':'朋友圈选刊'));
  posts.slice().sort((a,b)=>b.date.localeCompare(a.date)).forEach((post,i)=>{
   const entry=element('article',''),body=element('div','');
   const date=element('time',new Date(post.date+'T12:00:00').toLocaleDateString(en?'en-US':'zh-CN',{year:'numeric',month:'long',day:'numeric'}));date.dateTime=post.date;
   entry.appendChild(element('small','No. '+String(posts.length-i).padStart(2,'0')));
   body.appendChild(date);
   const note=element('p',(en&&post.en)||post.text);note.lang=(en&&post.en)?'en':'zh-CN';
   if(note.textContent)body.appendChild(note);
   if(post.photos.length){
    const gallery=element('div','');gallery.className='gallery';
    post.photos.forEach((src,k)=>{
     if(!/^data:image\/(jpeg|png|webp);base64,/.test(src))return;
     const img=new Image();img.loading='lazy';img.alt=date.textContent+(en?' · Photo ':' · 照片 ')+(k+1);img.src=src;
     gallery.appendChild(img);
    });
    body.appendChild(gallery)
   }
   entry.appendChild(body);column.appendChild(entry);
  });
  copy.prepend(column);
 });
 const blurb=$('.life .lede');
 if(blurb){blurb.dataset.en='Basketball, drums and photography, plus selected posts from WeChat Moments.';blurb.textContent='篮球、架子鼓、旅行摄影，还有王籽阳的朋友圈选刊。'}
}

const translations=$$('[data-en]').map(e=>[e,e.innerHTML]);
function language(en){
 english=en;
 document.documentElement.lang=en?'en':'zh-CN';
 translations.forEach(([node,html])=>{node.innerHTML=en?node.dataset.en:html});
 $('#lang').textContent=en?'中文版':'English';
 $('#lang').lang=en?'zh-CN':'en';formatLabel();
 $('#reader-lang').lang=$('#lang').lang;
 $('#reader-lang').textContent=$('#lang').textContent;
 $('#reader-lang').setAttribute('aria-label',en?'切换至中文版':'Switch to English');
 $('#lang').setAttribute('aria-label',en?'切换至中文版':'Switch to English');
 $('.photo img').alt=en?'An ink portrait of William Wang holding a telephone receiver':'王籽阳拿起电话听筒的版画肖像';
 $('#front').setAttribute('aria-label',en?'William Wang · Front page':'王籽阳 · 个人主页');
 $('#close').setAttribute('aria-label',en?'Close and return to the front page':'关闭并返回头版');
 $$('.copy').forEach(n=>n.hidden=n.lang!==document.documentElement.lang);
}
$('#reader-lang').onclick=()=> {
 if(index<0 || closing || !showcase.hidden) return;
 const anchor=scroller.getBoundingClientRect().top+24;
 const rows=[...sections[index].querySelectorAll('.copy:not([hidden]) article')];
 const position=rows.findIndex(row=>row.getBoundingClientRect().bottom>anchor+12);
 const rect=rows[position]?.getBoundingClientRect();
 const progress=rect?Math.max(0,(anchor-rect.top)/rect.height):0;
 const atTop=scroller.scrollTop<2;
 stopFilm();
 $$('.demo').forEach(btn=>video(btn,false));
 $('#lang').click();
 renderHeading(index);
 if(!atTop&&position>=0)scrollToItem(position,progress);
 else scroller.scrollTop=0;
};
$('#lang').onclick=()=>{
 language(!english);
 try{localStorage.setItem(languageKey, english?'en':'zh')}catch(e){}
};
press.forEach(b=>{b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','reader')});
$$('.box svg').forEach(svg=>svg.setAttribute('aria-hidden','true'));
let awardRows = [];
function showAwards(container) {
 const entries = [...document.querySelectorAll('#competitions .copy:not([hidden]) article')];
 const menu = document.createElement('details');
 menu.className = 'award-menu';
 menu.open = matchMedia('(min-width:901px)').matches;
 const summary = document.createElement('summary');
 summary.textContent = english ? 'All awards' : '全部奖项';
 const nav = document.createElement('nav');
 nav.setAttribute('aria-label',summary.textContent);
 menu.append(summary,nav);
 container.append(menu);
 awardRows = [];
 for (const article of entries) {
  const result = article.querySelector('p');
  if (!result) continue;
  const heading = article.querySelector('h3');
  const date = article.querySelector('small').textContent;
  const prize = result.firstChild.textContent.trim().split(' · ')[0];
  const row = document.createElement('button');
  row.type = 'button';
  row.title = heading.textContent;
  row.setAttribute('aria-label',[date,heading.textContent,prize].join(' · '));
  for (const value of [date,heading.dataset.short || heading.textContent,prize]) {
   const cell = document.createElement('span');
   cell.textContent = value;
   row.append(cell);
  }
  row.onclick = () => {
   if (matchMedia('(max-width:900px)').matches) menu.open = false;
   heading.tabIndex = -1;
   heading.focus({preventScroll:true});
   article.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
   if (!reduced.matches) article.animate([{backgroundColor:'#9e261d12'},{backgroundColor:'transparent'}],1000);
  };
  nav.append(row);
  awardRows.push({article,row});
 }
 requestAnimationFrame(highlightAward);
}
function highlightAward() {
 if (index !== 0 || !awardRows.length) return;
 const line = scroller.getBoundingClientRect().top + 48;
 let current = awardRows[0];
 for (const item of awardRows) {
  if (item.article.getBoundingClientRect().top <= line) current = item;
 }
 if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
  const focused = awardRows.find(item=>item.article.contains(document.activeElement));
  if (focused) current = focused;
 }
 for (const item of awardRows) {
  if (item === current) item.row.setAttribute('aria-current','location');
  else item.row.removeAttribute('aria-current');
 }
}
scroller.addEventListener('scroll',highlightAward,{passive:true});
matchMedia('(min-width:901px)').addEventListener('change',event=>{
 const menu = document.querySelector('.award-menu');
 if (menu) menu.open = event.matches;
});
function art(i){
 const art=$('#art');art.textContent='';
 if(i===0){showAwards(art);return}
 if(i===6){art.appendChild($('.photo img').cloneNode(true));return}
 art.innerHTML='<svg aria-hidden="true"><use href="#'+['','bowl','pulse','case','graph','ball','','earth'][i]+'"></use></svg>';
}
function clean(){
 if(active){
  const all=active;active=null;clearTimeout(all.watchdog);
  all.forEach(a=>{a.onfinish=null;a.cancel()});
 }
 frame.style.display=printBox.style.display='none';
 printBox.textContent='';paper.style.transformOrigin='';inside.style.transformOrigin='';
}
function rectStyle(rect){
 return {left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'}
}
function transition(out,done){
 clean();
 const b=origin.getBoundingClientRect(), w=reader.clientWidth,h=reader.clientHeight;
 if(document.getElementById('routes')?.open){done();return}
 if(!b.width||!b.height||reduced.matches||!reader.animate||b.bottom<=0||b.top>=h||!w||!h||!window.CSS||!CSS.supports('clip-path','inset(2px)')){done();return}
 const start=[b.top,w-b.right,h-b.bottom,b.left];
 const inset=values=>'inset('+values.map(x=>x.toFixed(2)+'px').join(' ')+')';
 const rect=([top,right,bottom,left])=>rectStyle({left,top,width:w-left-right,height:h-top-bottom});
 const nudge=start.map((x,i)=>x+Math.min(i%2?b.width*.025:b.height*.025,6));
 const full=[0,0,0,0],cx=b.left+b.width/2,cy=b.top+b.height/2;
 const original=origin.cloneNode(true);
 original.tabIndex=-1;original.removeAttribute('data-open');original.setAttribute('aria-hidden','true');
 Object.assign(printBox.style,rectStyle(b),{display:'block'});printBox.appendChild(original);
 frame.style.display='block';
 const paperBounds=paper.getBoundingClientRect();
 paper.style.transformOrigin=(cx-paperBounds.left)+'px '+(cy-paperBounds.top)+'px';
 inside.style.transformOrigin=cx+'px '+cy+'px';
 const ease='cubic-bezier(.65,0,.13,1)',soft='cubic-bezier(.2,.7,.26,1)';
 let all=[];active=all;
 function play(target,steps){
  const a=target.animate(steps,{duration:out?315:440,fill:'both',direction:out?'reverse':'normal'});
  all.push(a);return a
 }
 try{
  const phases=[{v:start,t:0,e:soft},{v:nudge,t:.145,e:ease},{v:full,t:.92,e:'linear'},{v:full,t:1,e:'linear'}];
  const mask=play(reader,phases.map(p=>({clipPath:inset(p.v),offset:p.t,easing:p.e})));
  play(frame,phases.map((p,j)=>Object.assign(rect(p.v),{offset:p.t,easing:p.e,opacity:[.85,1,.94,0][j]})));
  play(paper,[{transform:'scale(1)',offset:0,easing:ease},{transform:'scale(1.085)',offset:.85},{transform:'scale(1.085)',offset:1}]);
  play(printBox,[
   {opacity:1,transform:'scale(1)',offset:0,easing:soft},
   {opacity:1,transform:'scale(.973)',offset:.145,easing:ease},
   {opacity:1,transform:'scale(1.09)',offset:.31,easing:'cubic-bezier(.43,0,.68,.76)'},
   {opacity:0,transform:'scale(1.46)',offset:.48},
   {opacity:0,transform:'scale(1.46)',offset:1}
  ]);
  play(inside,[{opacity:0,transform:'scale(.89)',offset:0},{opacity:0,transform:'scale(.89)',offset:.443,easing:soft},{opacity:1,transform:'scale(.977)',offset:.69,easing:soft},{opacity:1,transform:'scale(1)',offset:1}]);
  const finish=()=>{if(active===all){clean();done()}};
  mask.onfinish=finish;all.watchdog=setTimeout(finish,out?790:995);
 }catch(e){clean();done()}
}
function renderHeading(i) {
 const key=keys[i];
 title.textContent=english?names[i]:zh[i];
 $('#number').textContent='A'+([2,4,5,6,7,8,3,9][i]);
 $('#cat').textContent=english?['COMPETITIONS','PORTFOLIO','FIELD NOTES','WORK','GRAPH THEORY','OFF CAMPUS','PROFILE','LETTERS'][i]:names[i].toUpperCase();
 reader.dataset.page=key;
 document.title=title.textContent+' · The William Post';
 art(i);

 const next=$('#next-section');
 next.hidden=!!document.getElementById('routes')?.open;
 $('#reader-lang').hidden=next.hidden;
 const j=(i+1)%keys.length;
 next.textContent=(english?names[j]:zh[j])+'  →';
 next.onclick=()=>{
   if(closing)return;
   history.replaceState(historyEntry?{...history.state,wp:keys[j]}:null,'','#ch-'+keys[j]);
   restore();
 };
}
function scrollToItem(position,progress=0){
 const item=sections[index].querySelectorAll('.copy:not([hidden]) article')[position];
 if(!item)return;
 const rect=item.getBoundingClientRect();
 scroller.scrollTop+=rect.top+progress*rect.height-scroller.getBoundingClientRect().top-24;
}
function show(key,source){
 const i=keys.indexOf(key);if(i<0||index>=0)return;
 pageY=window.scrollY;origin=source||press.find(b=>b.dataset.open===key);
 index=i;closing=false;
 const fromMap=document.getElementById('routes')?.open;
 const pageBack=document.querySelector('#routes.pilot')?(english?'Back to surface':'返回星球'):fromMap?(english?'Star map':'返回星图'):(english?'Front Page':'返回头版');
 $('#back span:last-child').textContent=pageBack;
 $('#end span').textContent=fromMap?pageBack:(english?'Back to the front page':'回到头版');
 $('#close').setAttribute('aria-label',fromMap?pageBack:(english?'Close and return to the front page':'关闭并返回头版'));
 sections.forEach((s,j)=>s.hidden=j!==i);
 renderHeading(i);
 document.documentElement.classList.add('locked');
 if(reader.showModal)reader.showModal();
 else{reader.setAttribute('open','');paper.setAttribute('inert','');paper.setAttribute('aria-hidden','true')}
 scroller.scrollTop=0;
 if(source?.dataset.target && Number(source.dataset.target)>0)scrollToItem(Number(source.dataset.target));
 title.focus({preventScroll:true});
 transition(false,()=>{});
}
function hide(){
 if(!showcase.hidden)leaveDeck();
 if(index<0||closing)return;
 stopFilm();closing=true;
 const previous=origin;
 transition(true,()=>{
  if(reader.close)reader.close();else reader.removeAttribute('open');
  paper.removeAttribute('inert');paper.removeAttribute('aria-hidden');
  document.documentElement.classList.remove('locked');
  document.title=savedTitle;
  $$('.demo').forEach(btn=>video(btn,false));
  index=-1;origin=null;closing=false;historyEntry=false;
  previous.focus({preventScroll:true});window.scrollTo(0,pageY);
  if(validHash()&&keys.indexOf(location.hash.substring(4))>=0)restore()
 });
}
function validHash(){return /^#ch-/.test(location.hash)}
function restore(){
 const key=validHash()?location.hash.substring(4):'';
 if(keys.indexOf(key)<0){hide();return}
 if(index!==-1){if(keys[index]!==key)hide();return}
 historyEntry=!!(history.state&&history.state.wp===key);
 show(key)
}
function requestClose(){
 if(index<0||closing)return;
 if(historyEntry&&history.state&&history.state.wp===keys[index]){
  historyEntry=false;
  history.back();
 }else{
  if(validHash())try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){location.hash=''}
  hide()
 }
}
press.forEach(b=>b.onclick=()=>{
 if(index!==-1)return;
 const key=b.dataset.open;
 try{history.pushState({wp:key},'','#ch-'+key);historyEntry=true}catch(e){historyEntry=false}
 show(key,b)
});
$('#back').onclick=$('#close').onclick=$('#end').onclick=requestClose;
reader.addEventListener('cancel',e=>{e.preventDefault();if(!showcase.hidden)leaveDeck();else requestClose()});
document.addEventListener('keydown',e=>{
 if(index!==-1&&e.key==='Escape'){if(!showcase.hidden){e.preventDefault();leaveDeck();return;}e.preventDefault();if(!e.repeat)requestClose()}
});
window.addEventListener('popstate',restore);
window.addEventListener('hashchange',restore);
function video(btn,show){
 const existing=btn.parentNode.querySelector('iframe');
 if(existing)existing.remove();
 const en=btn.dataset.lang==='en';
 btn.textContent=show?(en?'Close demo':'关闭演示'):(en?'Play demo':'播放实机演示');
 btn.setAttribute('aria-expanded',String(show));
 if(show){
  stopFilm();
  const iframe=document.createElement('iframe');
  iframe.src='https://player.bilibili.com/player.html?bvid=BV1HEja6MEjd&autoplay=0&danmaku=0';
  iframe.title=en?'FBTI product demo':'FBTI 实机演示';
  iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
  btn.parentNode.appendChild(iframe)
 }
}
$$('.demo').forEach(btn=>btn.onclick=()=>video(btn,!btn.parentNode.querySelector('iframe')));
$$('.copy-email,.copy-wechat').forEach(btn=>{
 const wechat=btn.classList.contains('copy-wechat');
 const value=btn.dataset.copyText||'wllw07@sjtu.edu.cn';
 const orig=btn.textContent;let delay;
 btn.setAttribute('aria-live','polite');
 btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(value);btn.textContent=english?'Copied':'已复制'}
  catch(e){
   const a=btn.parentNode.querySelector(wechat?'.wechat-id':'[href^="mailto"]'),range=document.createRange();
   range.setStart(a.firstChild,0);range.setEnd(a.firstChild,value.length);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   let copied=false;try{copied=document.execCommand('copy')}catch(e){}
   btn.textContent=copied?(english?'Copied':'已复制'):(wechat?(english?'WeChat ID selected':'已选中微信号，请复制'):(english?'Email selected':'已选中邮箱，请复制'))
  }
  clearTimeout(delay);delay=setTimeout(()=>btn.textContent=orig,2000)
 }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
const showcase=$('#showcase'),picker=$('#slidePick'),host=$('#deckHost');
const slides=[
 ['交我吃','Campus dining','从一顿午餐开始，看看交我吃如何帮你选、记、约饭。','Follow one meal from picking a dish to logging it and inviting a friend.'],
 ['今天吃什么','Changing needs','你平时爱吃的东西，今天还适合吗？','Your usual order might not suit today’s rehearsal schedule.'],
 ['AI 帮你选','Meal recommendations','试试输入需求或打开盲盒，查看演示样例。','Try a request or open the surprise pack to explore sample recommendations.'],
 ['技术实现','How it works','把长期口味和即时需求分开，再用校园菜单和预算筛选。','The app weighs past preferences against current needs, then checks the menu and budget.'],
 ['记餐的难处','Logging a meal','手动输入和拍照估算各有哪些麻烦？','What makes it hard to log a meal by hand or estimate portions from a photo?'],
 ['一键记录','One-tap logging','试着选择份量，确认餐次，查看记录流程。','Confirm the portion and meal using the existing dish entry.'],
 ['健康保护','Health safeguards','了解健康知识、日常管理和风险提示。','Explore health education, daily tracking and safeguards.'],
 ['校园数据','Campus menus','这版演示包含 779 道校园菜品。','The demo uses a directory of 779 campus dishes.'],
 ['一起吃饭','Planning a meal','选餐、记录和约饭，为什么要切换工具？','Why switch apps to pick a meal, log it and invite a friend?'],
 ['约饭与点评','Dining together','选好菜，看看同学的点评，再约个饭搭子。','Choose a dish, read student reviews and invite someone to lunch.'],
 ['出发前的信息','Before you leave','到了食堂才发现窗口没开，怎么办？','Which counters are open before you walk across campus?'],
 ['食堂动态','Dining hall updates','查看开放状态、拥挤程度、价格与点评的历史示例。','See examples of opening hours, crowd levels, prices and reviews.'],
 ['未来展望','Next steps','学生试用、校内合作与跨校推广计划。','Plans for student testing, a campus pilot and expansion.']
];
let sourceButton,restoreScroll=0,currentSlide=0;
const say=(a,b)=>english?b:a;
function notePage(i){
 currentSlide=i;picker.selectedIndex=i;
 $('#older').disabled=i===0;$('#newer').disabled=i===slides.length-1;
 $('#slideCaption').textContent=slides[i][english?3:2]
}
function control(cmd){
 const frame=host.querySelector('iframe');if(frame)frame.contentWindow.postMessage({slideControl:cmd},'*')
}
function openDeck(btn){
 if(index!==1||!showcase.hidden||closing)return;
 stopFilm();
 $$('.demo').forEach(el=>video(el,false));
 sourceButton=btn;restoreScroll=scroller.scrollTop;
 picker.setAttribute("aria-label",say("跳至指定页","Jump to slide"));
 $('#toProject').textContent=say('← 返回项目','← Projects');
 $('#toHome').textContent=document.querySelector('#routes.pilot')?say('返回星球','Back to surface'):document.getElementById('routes')?.open?say('返回星图','Star map'):say('返回头版','Front page');
 $('#older').setAttribute('aria-label',say('上一页','Previous slide'));
 $('#newer').setAttribute('aria-label',say('下一页','Next slide'));
 picker.textContent='';
 slides.forEach((row,i)=>picker.add(new Option(String(i+1).padStart(2,'0')+' / 13   ·   '+row[english?1:0],i)));

 const frame=document.createElement('iframe');
 frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms');
 frame.title='FBTI 交我吃 · AI for Health';
 frame.allowFullscreen=true;
 frame.src='fbti.html';
 inside.hidden=true;showcase.hidden=false;reader.setAttribute('aria-labelledby','deckTitle');
 host.appendChild(frame);notePage(0);$('#toProject').focus({preventScroll:true})
}
function leaveDeck(){
 if(showcase.hidden)return;
 host.textContent='';showcase.hidden=true;inside.hidden=false;reader.setAttribute('aria-labelledby','title');
 scroller.scrollTop=restoreScroll;sourceButton.focus({preventScroll:true})
}
window.addEventListener('message',e=>{
 const frame=host.querySelector('iframe');
 if(!frame||e.source!==frame.contentWindow||!e.data)return;
 if(e.data.paperExit){leaveDeck();return}
 const n=e.data.paperSlide;if(Number.isInteger(n)&&n>=1&&n<=slides.length)notePage(n-1)
});
$('#showcase strong').id='deckTitle';
$('#older').onclick=()=>control('prev');$('#newer').onclick=()=>control('next');
picker.onchange=()=>control(picker.selectedIndex);
$('#toProject').onclick=leaveDeck;$('#toHome').onclick=requestClose;
$$('.pitch').forEach(btn=>btn.onclick=()=>openDeck(btn));
document.addEventListener('keydown',e=>{
 if(showcase.hidden||e.target===picker)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();control(e.key==='ArrowRight'?'next':'prev')}
});
function stopFilm(){
 $$('.screening').forEach(x=>x.textContent='');
 $$('.cinema').forEach(b=>{b.hidden=false;b.setAttribute('aria-expanded','false')})
}
$$('.cinema').forEach(btn=>btn.onclick=()=>{
 stopFilm();
 $$('.demo').forEach(el=>video(el,false));
 const frame=document.createElement('iframe'),wrap=btn.nextElementSibling;
 frame.src='https://player.bilibili.com/player.html?bvid=BV1bmCxzEEyE&autoplay=1&danmaku=0';
 frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;
 frame.title=say('你见过土星环吗？','Have You Seen Saturn’s Rings?');
 frame.referrerPolicy='strict-origin-when-cross-origin';
 const close=document.createElement('button');close.textContent=say('收起播放器','Close player');
 close.onclick=()=>{stopFilm();btn.focus({preventScroll:true})};
 btn.hidden=true;btn.setAttribute('aria-expanded','true');wrap.append(frame,close);close.focus({preventScroll:true});
 frame.scrollIntoView({block:'nearest'})
});

// Keep links shared from the earlier portfolio pointing at the right section.
const legacy=location.hash.slice(1);
if(keys.includes(legacy)){
 try{history.replaceState(null,'','#ch-'+legacy)}catch(e){}
}
language(initialEnglish());restore()
}());

