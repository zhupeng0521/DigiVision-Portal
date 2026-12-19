(() => {
  const q = s => document.querySelector(s);
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = q('header');
  const destinations = [...document.querySelectorAll('nav a:not(.cta)[href^="#"]')]
    .map(link => ({link, anchor:document.getElementById(link.hash.slice(1))}))
    .filter(item => item.anchor);
  let pending = false;
  function updateNav() {
    pending = false;
    const offset = header.offsetHeight + 120;
    const current = destinations.filter(item => item.anchor.getBoundingClientRect().top <= offset).pop();
    for (const item of destinations) {
      if (item === current) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    header.style.setProperty('--progress', String(max > 0 ? Math.min(1,Math.max(0,scrollY/max)) : 0));
  }
  const queueUpdate = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updateNav);
    }
  };
  addEventListener('scroll',queueUpdate,{passive:true});
  addEventListener('resize',queueUpdate);
  new ResizeObserver(queueUpdate).observe(document.body);
  updateNav();

  const cards = [...document.querySelectorAll('#solutions article')];
  const examples = [
    ['固定螺钉','逐一检查四角的固定孔，找出缺少螺钉的位置。',35.3,81.2],
    ['印刷批号','放大批号区域，核对数字 0 和字母 O 等易混字符。',55.5,42],
    ['放板步骤','检查电路板是否放入底壳，再进入固定步骤。',65,56]
  ];
  function hideNotes(except) {
    for (const toggle of document.querySelectorAll('.pin[aria-expanded="true"]')) {
      if(toggle!==except) toggle.setAttribute('aria-expanded','false');
    }
  }
  cards.forEach((card,i)=>{
    const [label,detail,x,y] = examples[i];
    const img = card.querySelector('img');
    const view = document.createElement('div');
    view.className='detail-view';
    view.style.setProperty('--x',x+'%');
    view.style.setProperty('--y',y+'%');
    view.innerHTML = `<button type="button" class="pin" aria-expanded="false" aria-label="放大查看${label}" aria-controls="note${i}"><span aria-hidden="true"></span></button>
    <div class="detail-note" id="note${i}"><strong>${label}</strong>${detail}</div>`;
    img.replaceWith(view);
    view.prepend(img);
    const toggle = view.querySelector('button');
    toggle.onclick = () => {
      const next=toggle.getAttribute('aria-expanded')!=='true';
      hideNotes(toggle);
      toggle.setAttribute('aria-expanded',String(next));
    };
    view.onkeydown=e=>{if(e.key==='Escape')hideNotes()};
  });
  document.addEventListener('click', e=>{if(!e.target.closest('.pin'))hideNotes()});
  if(!prefersReduced.matches && 'IntersectionObserver' in window){
    const enter = new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if (!entry.isIntersecting) return;
        const node=entry.target;
        node.classList.add('in-view');
        enter.unobserve(node);
      });
    },{threshold:0.09});
    for(const el of document.querySelectorAll('.grid article,section h2,.showcase,#panel')) enter.observe(el);
  }

  const compare=q('#comparison'), slider=q('#wipe');
  const setSplit = value => {
    slider.value = value;
    q('.comparison-photo').style.setProperty('--split',value+'%');
    slider.setAttribute('aria-valuetext','合格样本占 '+value+'%，异常样本占 '+(100-value)+'%');
    for (const button of compare.querySelectorAll('[data-split]')) {
      button.setAttribute('aria-pressed',String(Number(value)===Number(button.dataset.split)));
    }
  };
  slider.oninput=()=>setSplit(slider.value);
  for(const button of compare.querySelectorAll('[data-split]')) {
    button.onclick=()=>setSplit(button.dataset.split);
  }
  q('#try').onclick=()=>{
    setSplit(49);
    compare.showModal();
    if(!prefersReduced.matches) {
      q('.comparison-photo').animate([{opacity:.3,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:320,easing:'ease-out'});
    }
  };
  if (location.hash === '#demo') q('#try').click();
  window.addEventListener('hashchange',()=>{
    if (location.hash === '#demo' && !compare.open) q('#try').click();
  });
  compare.addEventListener('close',()=>{
    if (location.hash === '#demo') history.replaceState(null,'',location.pathname + location.search);
  });
  compare.onclick=e=>{if(e.target===compare||e.target.closest('.dismiss'))compare.close()};
  q('#watch').onclick=()=>{
    compare.close();
    document.querySelector('[data-product="inspection"]').click();
    document.querySelector('.steps button').click();
    const video=q('.media-view video');
    video.scrollIntoView({block:'center',behavior:'instant'});
    video.focus({preventScroll:true});
    video.play().catch(()=>{});
  };
})();
