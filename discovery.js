'use strict';
(() => {
  const further={
    'bronze-steppe':'tamgaly-landscape','saka-issyk':'tamgaly-landscape','first-khaganate':'orkhon-witness',
    'zhetysu-khaganates':'orkhon-witness','silk-road':'otrar-water','mongol-ulus':'otrar-water','ak-orda':'dulati-chronicle',
    khanate:'dulati-chronicle','steppe-cities':'dulati-chronicle','imperial-charters':'karkaraly-petition',
    'alash-autonomy':'karkaraly-petition','famine-repression':'akmol-archive','wartime-homefront':'akmol-archive',
    'virgin-lands':'aral-from-space',independence:'baikonur-orbits','semey-closure':'aral-from-space'
  };
  function soundPanel({ic,img}){
    return `<section class="listen-promo"><img src="${img('music')}" alt="" loading="lazy"><div><div class="eyebrow">${ic('music')} Тыңдау ойындары</div>
      <h2>Дала әуендері</h2><p>Аспапты тембрінен, күйді әуенінен таны.</p><div class="listen-links"><a class="btn" href="#sound/instruments">Аспапты таны</a><a class="outline-btn" href="#sound/kui">Күйді тап</a></div></div></section>`;
  }
  function historyPanel({ic}){
    return `<section class="source-route"><div><div class="eyebrow">${ic('book')} Дерекпен жұмыс</div><h2>Тарихшы нені зерттейді?</h2><p>Жартастағы суреттен спутниктік кадрға дейінгі сегіз сабақ.</p></div>
      <div class="source-route-links"><a href="#section/history/reading-monuments">Тас пен жазбадағы тарих</a><a href="#section/history/reading-archives">Құжаттар мен ғарыш суреттері</a></div></section>`;
  }
  function continuation(id,{ic,esc}){
    const key=further[id];
    if(!key)return '';
    const lesson=window.TARIH_CATEGORIES.find(c=>c.id==='history').lessons.find(l=>l.id===key);
    return `<p class="further-reading">${ic('book')} Тереңірек оқы <a href="#lesson/${key}">${esc(lesson.title)}</a></p>`;
  }
  function aralFigures({img}){
    return `<section class="aral-compare"><h2>Аралдың екі көрінісі</h2><p>Оңтүстік Аралдың шығыс бөлігін екі суреттен тауып, су жиегінің қайда жылжығанын салыстыр. Сары сызық 1960 жылғы жағалауды көрсетеді.</p>
      <div class="aral-controls" role="group" aria-label="Суреттерді көру тәсілі"><button type="button" data-aral="both" aria-pressed="true">Қатар салыстыру</button><button type="button" data-aral="0" aria-pressed="false">2000 жыл</button><button type="button" data-aral="1" aria-pressed="false">2014 жыл</button></div><div class="aral-frames">
      <figure><img src="${img('aral-2000')}" alt="2000 жылғы тамызда Оңтүстік Аралдың шығыс бөлігінде су айдыны кең көрінеді."><figcaption>2000 жылғы тамыз</figcaption></figure>
      <figure><img src="${img('aral-2014')}" alt="2014 жылғы тамызда шығыс бөлігінің ашық түсті құрғаған табаны көрінеді."><figcaption>2014 жылғы тамыз</figcaption></figure></div>
      <a class="source" target="_blank" rel="noopener noreferrer" href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/">NASA Earth Observatory · Terra серігінің MODIS түсірілімдері</a></section>`;
  }
  function mountAral(){
    const panel=document.querySelector('.aral-compare');
    const buttons=panel.querySelectorAll('[data-aral]'),frames=panel.querySelector('.aral-frames');
    buttons.forEach(button=>button.onclick=()=>{
      const mode=button.dataset.aral;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      frames.classList.toggle('aral-single',mode!=='both');
      [...frames.children].forEach((figure,i)=>figure.hidden=mode!=='both'&&String(i)!==mode);
    });
  }
  window.TARIH_DISCOVERY={soundPanel,historyPanel,continuation,aralFigures,mountAral};
})();
