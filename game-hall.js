'use strict';
(() => {
  const pick=(...text)=>window.SANA_I18N.pick(...text);
  const entries=[
    ['battle','era-khanate','award',['Дала сайысы','Баттл знаний','Steppe Challenge'],['Үш сұраққа жауап бер. Келесі тақырыпты қарсылас таңдайды.','Ответь на три вопроса. Следующую тему выберет соперник.','Answer three questions. Your opponent picks the next topic.']],
    ['territory','era-medieval','map',['Дала бекіністері','Крепости степи','Steppe Strongholds'],['Атлас сұрақтарына жауап беріп, картадағы иеліктерді ал.','Отвечай на вопросы атласа и занимай области на карте.','Answer questions from the atlas to claim regions on the map.']],
    ['chess','era-turkic','people',['Дәуірлер шахматы','Шахматы эпох','Chess of the Ages'],['Сегіз тұлғаны таңдап, шахмат тақтасында ботпен ойна.','Выбери восемь исторических персонажей и сыграй против бота.','Choose eight historical figures and play chess against the computer.']],
    ['forks','history','time',['Тарих тоғысында','На развилке истории','History at a crossroads'],['Жиырма оқиғаның бірін таңда. Шешіміңді тарихтағы оқиғамен салыстыр.','Прими решение в одном из двадцати событий и сравни его с историческим исходом.','Make a choice in one of twenty events and compare it with the historical outcome.']]
  ];
  const more=[
    ['game','people','collection',['Тұлғаны таны','Узнай личность','Who is it?'],['Тарихи бейнесі бар 70 тұлғадан 10 жұпты тап.','Найди 10 пар среди 70 личностей с портретами.','Find 10 pairs among 70 figures with portraits.']],
    ['sound','music','music',['Дала әуендері','Мелодии степи','Steppe melodies'],['Аспапты немесе күйді тыңдап тап.','Послушай и угадай инструмент или кюй.','Listen and guess the instrument or the kui.']],
    ['practice','era-ancient','compass',['Жаттығу алаңы','Тренировка','Practice'],['Оқиғаларды ретте, жұптарын тап, картадан қалаларды көрсет.','Расставь события по порядку, найди пары и города на карте.','Put events in order, match pairs and find cities on the map.']]
  ];
  const title=()=>pick('Ойындар','Игры','Games');
  const cards=({ic,img},list=entries)=>list.map(([id,art,icon,label,summary])=>`<a class="pl-game" href="#${id}" data-i18n-skip><div class="pl-game-art"><img src="${img(art)}" loading="lazy" alt=""><span>${ic(icon)}</span></div><div class="pl-game-copy"><h3>${pick(...label)}</h3><p>${pick(...summary)}</p></div></a>`).join('');
  window.SANA_GAME_HALL={cards,title};
  window.TARIH_PLAY.register('games',{nav:'games',render:(_,ctx)=>{
    document.getElementById('main').innerHTML=`<div class="shell"><section class="pl-games"><div class="pl-games-head"><h1>${title()}</h1></div><div class="pl-game-grid">${cards(ctx)}</div></section>${window.TARIH_PLAY.gamesGrid(ctx,false,true)}<section class="pl-games"><div class="pl-game-grid">${cards(ctx,more)}</div></section></div>`;
    return {title:title()};
  }});
})();
