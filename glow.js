// A small field of champagne-gold points and curved filaments, drawn once.
(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 1440 660');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('filaments');
  let seed = 143;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = x => x.toFixed(1);
  let art = `<defs>
    <radialGradient id="glint">
      <stop stop-color="#fff8d9"/><stop offset=".08" stop-color="#ffe6aa"/>
      <stop offset=".23" stop-color="#f5ae49" stop-opacity=".52"/>
      <stop offset="1" stop-color="#bb640b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="filament">
      <stop stop-color="#925419" stop-opacity=".07"/>
      <stop offset=".2" stop-color="#e0ad55" stop-opacity=".48"/>
      <stop offset=".43" stop-color="#fff3b6"/><stop offset=".5" stop-color="#ffc55e" stop-opacity=".68"/>
      <stop offset=".83" stop-color="#b57622" stop-opacity=".2"/><stop offset="1" stop-color="#bb6d0d" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="comet"><stop stop-color="#fff8dc"/><stop offset=".12" stop-color="#ffcc70" stop-opacity=".83"/><stop offset="1" stop-color="#ba7929" stop-opacity="0"/></linearGradient>
    <filter id="soft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
    <g id="spark">
      <circle r="11" fill="url(#glint)"/>
      <path d="M-14 0Q-.5 -.45 0 -8Q.5 -.45 14 0Q.5 .45 0 8Q-.5 .45 -14 0" fill="#fff2c5"/>
    </g>
  </defs>`;
  for (let i=0; i<185; i++) {
    const x=random()*1000, y=random()*650;
    if (y>105 && y<528 && x>100 && x<570) continue;
    const r=.42+Math.pow(random(),4)*1.35;
    art += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ffda89" opacity="${f(.12+random()*.63)}"/>`;
  }
  const curve = x => 626 - .20*x + .0005*x*x - .00000051*x*x*x;
  for(let n=0;n<14;n++) {
    const d=(random()-.5)*60;
    let line='M';
    for(let x=-40;x<=890;x+=10) {
      line+=f(x)+' '+f(curve(x)+d*(.55+.52*Math.cos(x/107+n*.25)))+' ';
    }
    art+=`<path d="${line}" fill="none" stroke="url(#filament)" stroke-width="${n===0?1.3:.5}" opacity="${n===0?.88:.13+random()*.29}"/>`;
    if(n===0)art+=`<path d="${line}" fill="none" stroke="url(#filament)" stroke-width="7" opacity=".45" filter="url(#soft)"/>`;
  }
  for(let i=0;i<720;i++){
    const x=random()*825;
    const y=curve(x)+(random()-.5)*(random()*125+10);
    const a=(1-Math.abs(x-347)/510);
    art+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.28+random()**4*1.25)}" opacity="${f(Math.max(0,a*random()))}" fill="#ffcd72"/>`;
  }
  art+=`<use href="#spark" x="308" y="598"/><use href="#spark" x="625" y="133" class="pulse"/>
  <use href="#spark" x="55" y="316" opacity=".56"/>
  <g transform="translate(540 94) rotate(-18)">
    <g class="comet"><path d="M0 0L256 -0.3L0 1Z" fill="url(#comet)"/><use href="#spark"/></g>
  </g>
  <g transform="translate(735 290) rotate(-26) scale(.72)">
    <g class="comet late"><path d="M0 0L227 -.2L0 1.1Z" fill="url(#comet)"/><use href="#spark"/></g>
  </g>`;
  svg.innerHTML=art;
  document.querySelector('.hero').prepend(svg);
})();
