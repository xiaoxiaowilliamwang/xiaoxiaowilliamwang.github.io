(() => {
  'use strict';
  const reader = document.querySelector('#reader');
  const scroll = reader.querySelector('.scroll');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = number => String(number).padStart(2, '0');
  const icons = {
    prev: 'M21 12H3m7-7-7 7 7 7',
    next: 'M3 12h18m-7-7 7 7-7 7',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    close: 'M4 4l16 16M4 20 20 4',
    launch: 'M5 19 19 5M6 5h13v13'
  };
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function button(name, action, symbol) {
    const node = document.createElement('button');
    node.type = 'button';
    node.setAttribute('aria-label', name);
    if (symbol) node.innerHTML = icon(symbol);
    node.onclick = action;
    return node;
  }
  function thumbnail(item, action) {
    const node = button(item.alt, action);
    const img = new Image();
    img.alt = '';
    img.src = item.src;
    img.draggable = false;
    node.append(img);
    node.title = item.alt;
    return node;
  }
  function animate(img, dir) {
    if (!reduce.matches && img.animate && dir) img.animate([
      {opacity: .65, transform: 'translateX('+Math.sign(dir)*16+'px)'}, {opacity:1,transform:'none'}
    ], {duration:210,easing:'ease-out'});
  }
  function navigation(container, move, keyboard = container) {
    let start, swiped = false;
    container.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('button,.detail')) { start = null; return; }
      swiped = false;
      start = e;
      container.setPointerCapture(e.pointerId);
    });
    container.addEventListener('pointercancel', () => start = null);
    container.addEventListener('pointerup', e => {
      if (!start || e.pointerId !== start.pointerId) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(36, Math.abs(dy)*1.25)) {
        swiped = true;
        move(dx < 0 ? 1 : -1);
      }
    });
    container.addEventListener('click', e => {
      if (swiped && e.detail) {e.preventDefault();e.stopImmediatePropagation();}
      swiped = false;
    }, true);
    keyboard.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
  }

  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.innerHTML = '<header><span class="viewer-count"></span><strong lang="en">The William Post</strong></header>'+
    '<div class="viewer-stage"><img draggable="false" alt=""></div>'+
    '<div class="viewer-info"><div aria-live="polite"></div><div class="viewer-strip"></div></div>';
  document.body.append(viewer);
  const stage = viewer.querySelector('.viewer-stage');
  const full = stage.querySelector('img');
  const strip = viewer.querySelector('.viewer-strip');
  const count = viewer.querySelector('.viewer-count');
  const label = viewer.querySelector('[aria-live]');
  const close = button('', () => viewer.close(), 'close');
  const prev = button('', () => move(-1), 'prev');
  const next = button('', () => move(1), 'next');
  viewer.querySelector('header').append(close);
  stage.prepend(prev);
  stage.append(next);
  const detail = document.createElement('div');
  detail.className = 'detail';
  const enlarged = new Image();
  enlarged.draggable = false;
  detail.append(enlarged);
  stage.append(detail);
  const magnify = button('', () => setZoom(detail.hidden));
  magnify.className = 'magnify';
  viewer.querySelector('.viewer-info').insertBefore(magnify,strip);
  function setZoom(on) {
    const en = document.documentElement.lang === 'en';
    detail.hidden = !on;
    stage.classList.toggle('magnified',on);
    magnify.textContent = on ? (en?'− Fit photo':'− 适应屏幕') : (en?'+ Zoom in':'+ 放大细节');
    magnify.setAttribute('aria-pressed',String(on));
    if (on) {
      enlarged.src = full.src;
      enlarged.alt = full.alt;
      const ratio = full.naturalWidth / full.naturalHeight || 1;
      const fit = Math.min(detail.clientWidth, detail.clientHeight*ratio);
      enlarged.style.width = Math.max(detail.clientWidth,fit*2)+'px';
      detail.scrollTop = 0;
      detail.scrollLeft = (detail.scrollWidth-detail.clientWidth)/2;
    }
  }
  detail.onclick=()=>setZoom(false);
  stage.addEventListener('click',e=>{if(e.target===stage && !e.defaultPrevented && detail.hidden)setZoom(true)});
  let photos = [], current = 0;
  function move(step) { display(current + step, step); }
  function display(index, dir) {
    setZoom(false);
    current = (index + photos.length) % photos.length;
    const item = photos[current];
    full.src = item.src;
    full.alt = item.alt;
    label.textContent = item.alt;
    count.textContent = pad(current+1)+' / '+pad(photos.length);
    [...strip.children].forEach((node, i) => node.setAttribute('aria-current', i === current));
    const thumb = strip.children[current];
    strip.scrollLeft = thumb.offsetLeft - strip.offsetLeft + (thumb.offsetWidth - strip.clientWidth)/2;
    animate(full, dir);
  }
  function open(items, index, say) {
    photos = items;
    viewer.setAttribute('aria-label', say('照片预览','Photo preview'));
    close.setAttribute('aria-label', say('关闭预览','Close preview'));
    prev.setAttribute('aria-label', say('上一张','Previous photo'));
    next.setAttribute('aria-label', say('下一张','Next photo'));
    prev.hidden = next.hidden = strip.hidden = items.length === 1;
    strip.replaceChildren(...items.map((item,i) => thumbnail(item, () => display(i,i-current))));
    viewer.showModal();
    display(index,0);
    close.focus({preventScroll:true});
  }
  navigation(stage, move, viewer);
  // The site has its own Escape handler for the underlying section.
  viewer.addEventListener('keydown', e => {
    if (e.key === 'Escape') {e.stopPropagation();e.preventDefault();if(detail.hidden)viewer.close();else setZoom(false);}
  });
  window.addEventListener('popstate', () => { if (viewer.open) viewer.close(); });
  document.querySelectorAll('.copy').forEach(copy => {
    const figures = [...copy.querySelectorAll('figure.album')];
    if (!figures.length) return;
    const say = (zh,en) => copy.lang === 'en' ? en : zh;
    const all = [];
    const albums = figures.map(figure => {
      const links = [...figure.querySelectorAll('a')];
      const items = links.map(a => ({src:a.href, alt:a.querySelector('img').alt}));
      const article = figure.closest('article');
      const caption = document.createElement('figcaption');
      caption.innerHTML = '<span class="caption" aria-live="polite"></span>';
      const counter = document.createElement('span');
      counter.className = 'count';
      let at = 0;
      function select(index, dir) {
        at = (index + items.length) % items.length;
        links.forEach((link,i) => link.hidden = i !== at);
        caption.firstChild.textContent = items[at].alt;
        counter.innerHTML = '<b>'+pad(at+1)+'</b> / '+pad(items.length);
        animate(links[at].querySelector('img'),dir);
        mark();
      }
      const step = dir => select(at+dir,dir);
      caption.addEventListener('keydown', e => {
        if (!e.altKey && ['ArrowLeft','ArrowRight'].includes(e.key)) {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
        }
      });
      if (links.length > 1) {
        const controls = document.createElement('span');
        controls.className = 'arrows';
        controls.append(button(say('上一张','Previous photo'),()=>step(-1),'prev'),
                        button(say('下一张','Next photo'),()=>step(1),'next'));
        caption.append(counter,controls);
      }
      links.forEach((link,i) => {
        const img = link.querySelector('img');
        img.draggable = link.draggable = false;
        link.setAttribute('aria-label',say('放大查看','Enlarge')+' · '+items[i].alt);
        link.setAttribute('aria-haspopup','dialog');
        link.insertAdjacentHTML('beforeend','<span class="expand">'+icon('expand')+'</span>');
        link.addEventListener('click',e=>{
          if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !viewer.showModal) return;
          e.preventDefault();
          open(items,i,say);
        });
        if (items.length > 1) navigation(link, dir => {
          const focused = document.activeElement === link;
          step(dir);
          if (focused) links[at].focus({preventScroll:true});
        });
        all.push({...items[i], jump() {
          select(i,0);
          article.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
          links[i].focus({preventScroll:true});
        }});
      });
      figure.append(caption);
      const offset = all.length - items.length;
      return {article, select, active:()=>offset+at};
    });
    let grid;
    function mark() {
      if (!grid || copy.hidden || copy.closest('.archive').hidden || !reader.open) return;
      const line = scroll.getBoundingClientRect().top + scroll.clientHeight*.38;
      let active = albums[0];
      for (const album of albums) {
        if (album.article.getBoundingClientRect().top <= line) active = album;
      }
      [...grid.children].forEach((b,i) => b.setAttribute('aria-current',i === active.active()));
    }
    if (copy.closest('#competitions')) {
      const sheet = document.createElement('div');
      sheet.className = 'sheet';
      sheet.lang = copy.lang;
      sheet.innerHTML = '<div class="sheet-heading"><strong>'+say('影像索引','Photo Index')+'</strong><span>'+say('PHOTO INDEX',all.length+' PHOTOS')+'</span></div><div class="sheet-grid"></div>';
      grid = sheet.lastChild;
      grid.append(...all.map(item => thumbnail(item,item.jump)));
      const see = say('查看全部 '+all.length+' 张','View all '+all.length);
      const launch = button(see,()=>open(all,0,say),'launch');
      launch.prepend(see);
      launch.className = 'see-all';
      grid.append(launch);
      reader.querySelector('.folio').append(sheet);
      const mobile = button(see,()=>open(all,0,say));
      mobile.className = 'mobile-index';
      mobile.lang = copy.lang;
      mobile.textContent = say('全部照片','All photos')+' ('+all.length+') ↗';
      reader.querySelector('.slug').append(mobile);
      grid.firstChild.setAttribute('aria-current','true');
      scroll.addEventListener('scroll', mark, {passive:true});
      window.addEventListener('resize',mark);
      new MutationObserver(mark).observe(reader,{attributes:true,attributeFilter:['open']});
    }
    albums.forEach(album=>album.select(0,0));
  });
})();
