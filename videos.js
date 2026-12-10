'use strict';

/* «Бейнелер» — short SANA History videos about historical events, each linked to its atlas lesson.
   Add a video: put the MP4 (≤ 25 MB, 720p H.264) and a poster into assets/video/ and add a row to VIDEOS. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const VIDEOS = [
    {id: 'kerey-zhanibek', src: 'assets/video/kerey-zhanibek.mp4', poster: 'assets/video/kerey-zhanibek.webp', minutes: '1:32', lesson: 'khanate',
      era: ['XV ғасырдың ортасы', 'середина XV века', 'mid-15th century'],
      title: ['Керей мен Жәнібек', 'Керей и Жанибек', 'Kerey and Zhanibek'],
      text: ['Керей мен Жәнібек хандар бастаған көш және Қазақ хандығының құрылуы туралы қысқа бейнеролик.', 'Короткий ролик о переселении, которое возглавили ханы Керей и Жанибек, и о рождении Казахского ханства.', 'A short video about the migration led by Kerey and Zhanibek and the birth of the Kazakh Khanate.']},
    {id: 'kenesary', src: 'assets/video/kenesary.mp4', poster: 'assets/video/kenesary.webp', minutes: '1:49', lesson: 'kenesary-movement',
      era: ['1837–1847', '1837–1847', '1837–1847'],
      title: ['Кенесары', 'Кенесары', 'Kenesary'],
      text: ['Кенесары Қасымұлы бастаған ұлт-азаттық көтеріліс туралы қысқа бейнеролик.', 'Короткий ролик о национально-освободительном восстании под руководством Кенесары Касымулы.', 'A short video about the national liberation uprising led by Kenesary Kasymuly.']}
  ];
  const p = arr => pick(...arr);

  function render(id, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('Бейнелер', 'Видео', 'Videos');
    const current = VIDEOS.find(v => v.id === id) || VIDEOS[0];
    main.innerHTML = `<div class="shell inner videos-page" data-i18n-skip>${crumbs([[title]])}
      <div class="eyebrow">${ic('spark')} SANA History</div><h1 class="page-title">${title}</h1>
      <p class="videos-intro">${pick('Тарихи оқиғалар туралы бір-екі минуттық бейнероликтер (қазақша субтитрмен). Көріп болған соң, атластағы сабақты оқып, біліміңді бекіт.', 'Ролики на одну-две минуты об исторических событиях (с субтитрами на казахском). После просмотра прочитай урок атласа и закрепи знания.', 'One-to-two-minute videos about historical events (with Kazakh subtitles). After watching, read the atlas lesson to reinforce what you learned.')}</p>
      <section class="video-player"><video controls playsinline preload="metadata" poster="${esc(current.poster)}" src="${esc(current.src)}" aria-label="${esc(p(current.title))}"></video>
        <div class="video-meta"><span class="eyebrow">${esc(p(current.era))} · ${esc(current.minutes)}</span><h2>${esc(p(current.title))}</h2><p>${esc(p(current.text))}</p>
        ${current.lesson ? `<a class="btn" href="#lesson/${esc(current.lesson)}">${ic('book')} ${pick('Сабақты оқу', 'Читать урок', 'Read the lesson')}</a>` : ''}</div></section>
      <div class="video-grid">${VIDEOS.map(v => `<a class="video-card${v.id === current.id ? ' active' : ''}" href="#videos/${v.id}"><span class="video-thumb"><img src="${esc(v.poster)}" alt="" loading="lazy"><span class="video-time">${esc(v.minutes)}</span><span class="video-play" aria-hidden="true">▶</span></span><span class="video-card-text"><small>${esc(p(v.era))}</small><b>${esc(p(v.title))}</b></span></a>`).join('')}</div>
      <p class="videos-note">${pick('Бейнероликтер — көркем реконструкция. Тарихи деректерді сабақтағы дереккөздермен салыстыр.', 'Ролики — художественная реконструкция. Сверяй исторические факты с источниками урока.', 'The videos are artistic reconstructions. Check historical facts against the lesson’s sources.')}</p></div>`;
    const video = main.querySelector('video');
    return {title, dispose() { try { video.pause(); } catch {} }};
  }
  P.register('videos', {nav: 'videos', render});
  window.SANA_VIDEOS = VIDEOS;
})();
