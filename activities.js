'use strict';

(() => {
  // The base map and modern city coordinates use Natural Earth's public-domain data.
  // Both geometry and pins use an equirectangular projection at 48° N.
  const countryOutline='M99,290.4 97.5,291 95.9,288.4 96.4,285.9 97.8,285 96.6,288.2Z M101,287.6 100.1,286.4 101.6,285Z M138.9,277.1 136.9,275.6 137.7,274.3Z M431.1,352.7 427.4,354.6 425.3,357.8 422.7,356.8 417.5,363 402.5,372.4 399.8,377.7 393.3,385.5 393.2,391.6 390.6,391.7 384.8,387.1 385.8,381.9 383,377.9 365,379.2 363.4,378.3 360,358.8 352.2,358.6 353.6,335 348.8,337.7 343.9,327.3 334.5,317.7 327.1,321.6 307.3,319.7 287.8,323 274.6,306.8 272.1,301.4 232.9,273.7 191.6,287.1 191.6,374.9 184.7,376.3 183,375.5 173.7,359.5 161.9,350.7 155,351.6 144.9,355.1 135.9,363.9 135.4,356.3 137.9,348.4 137.5,340.5 135.9,339.1 132.4,339.5 130.9,337.9 126.4,337.9 121.9,331 116.7,330.6 116.8,323.2 113,316.8 109.3,306.2 101.3,303.1 100,299.8 100.8,296.9 102.6,295.9 109.8,295.8 114.8,298.9 120.7,298.2 117,296.1 112.9,291.4 112.1,288.8 118.7,278.4 134.8,277.3 142.6,279.3 147.2,279 140.4,273.2 146.2,258.4 145,251.7 146.7,247 145.1,242.6 142.7,240.2 135.7,239.3 130.2,243.2 128.2,241.5 123.9,240.7 121.8,238.4 114.8,236.5 105.3,241.9 102.7,242 94.2,248.8 85.6,250.6 85.8,253.2 84.6,252.6 83.7,255 73.4,249.2 72.1,247.5 72.9,244.9 78.1,246.2 79.4,244.5 66.7,222.2 55.7,219.9 52.7,221.4 49.5,216.5 49,209.6 42.6,205.3 41.7,201.5 43.2,195.9 48.5,187.7 44.8,182.5 47.9,170.9 52.7,166 53.2,160.8 57.6,157.5 61.6,160.6 69.4,170.8 70.9,171.5 76.1,169.1 77.5,167.1 74,152.7 76.9,153 85.2,147 88,141.5 93.2,140.3 100.9,135.8 108.7,126 114.6,128 117.5,132.1 121.7,131.9 128.1,127.4 131.5,126.5 137.1,132 149.4,131.9 162.2,142.5 166.7,148.7 167.5,153.4 168.9,154.6 170.4,151.6 168.7,144.8 170.3,143.2 181.8,151.5 187,153.4 192.8,150.3 194.3,147.2 199.9,143 201.9,143.9 208.2,141.9 210.9,142.6 215.1,146.1 218.5,145.3 221.4,141.3 229.7,141.9 238.1,150.8 247.2,152.5 248.4,155.6 253,153.5 256.9,147 262.8,151.1 271.1,150.8 278.2,146.8 281.4,138 280.9,135.7 277.8,132.9 263.4,127.9 262.2,125 256.5,121.2 262.8,116.6 266.7,116 271.9,111.5 268.4,103.4 272.8,96.3 278.4,95.7 287.6,97 289.3,95.5 288.2,93.1 282.6,90.2 275.2,88.8 275.7,85 280.6,83.1 279.6,81.8 276,82.5 271.7,80.8 275.7,71.3 277.3,70.6 286.9,73 288.6,71.7 296,71.4 298.1,70.1 305.2,69.2 307.1,67.6 317.6,66.1 327.4,62.5 330.4,63.3 334.8,62.3 337.4,63.6 339.8,59.4 343.6,56.8 347.3,56.9 350.6,55.2 355.6,55.8 386.5,48.4 387.9,46.6 387.3,44 392.4,42.9 399.6,38.5 407.9,39.3 418.9,43.9 423.8,41.1 427.8,40.5 430.6,44.8 435,57.4 434.4,63 432.8,65.5 433.5,66.7 437.4,67.9 448.1,66.8 451,63.9 454.2,68.8 455.1,73.1 457.4,71.8 458,68.5 462.6,69.2 467.7,72.7 474.7,70.2 474.9,73.4 470.4,76.2 468.9,78.7 468.6,81.3 470.5,84.9 474.3,81.9 477.7,80.8 483.4,81.9 485.6,84 487.2,80.2 493.3,75.9 496.8,75.9 499.5,74.3 502,72.4 503,69.6 507.1,69 525.4,61.2 522.5,68.3 518.7,68.1 519.8,71.2 541.8,89.2 567.5,131.7 575.8,148.9 577.1,149.3 577.4,147.3 579.5,145.6 582.8,144.8 583.2,139.1 587.8,136.5 590,136.7 591.5,138.9 594,138.9 593.1,144.2 598.2,144.5 599.5,149.7 615.9,150 620.2,146 624.3,145.9 626.6,143.7 629.7,143.6 639.1,148.9 645.2,161.7 649.7,162.5 655.8,165.9 656,169.9 659.7,176.6 674.9,179.4 681.8,172.9 683.7,173.4 682,177.8 685,179.6 688,184.4 691.7,186.1 693.2,189.2 688.8,188.7 684.9,190.1 683.7,192.7 683.5,198.5 680.8,202.6 668,206 664.4,217.2 666.5,233 663.8,237.6 659.7,238.2 652.6,243.2 650.7,239.8 640.3,239.8 625.4,234.1 624.5,234.7 613,272.7 613.2,274.5 617.8,276.8 616.3,283.9 612.3,281.7 607.1,283.1 604.6,281.5 603.1,278.6 589.7,283.8 576.9,286.8 574,289.7 576,291.8 580.1,291.5 583.7,293.8 581.7,297.7 581.7,308.5 588.6,330.9 588,332.3 585.9,331.7 582.2,333.7 582.1,335.4 584.6,337.8 580,339.6 579.2,341.1 578.6,343.7 580.1,353 579.3,354.1 574.7,348.8 566.9,347.1 562,340.1 558.2,340.1 552.4,338 531.8,336.9 527.8,335.4 520.1,336.7 509.4,336.3 506.2,339.2 501.9,338.7 493.1,335.3 483.3,329 482.3,330.1 479.2,330.1 472.9,334.7 470.8,344.5 471.9,348.9 452.4,340.6 444.2,339 436.1,341.1 430.3,350.5Z';
  const balkhashOutline='M559.9,245.1 563.9,247.6 558.2,254.2 551.1,255.9 505.8,250.9 503.4,247 502.5,251.8 494.6,253.4 492.3,260.4 484.4,262.9 481.6,287.2 471,272.4 471,267.7 475.8,262.7 474.9,258.7 480.3,258.1 481.5,252.8 495,243.5 515.3,244.4 530.9,247.6 541.8,247.5 548.8,251.8 550.4,247.3Z';
  const places={
    astana:[71.427774,51.181125,'Солтүстікке қарай, Есіл өзенінің бойында'],
    almaty:[76.913090,43.326936,'Оңтүстік-шығыста, Іле Алатауының баурайында'],
    turkistan:[68.254893,43.301555,'Оңтүстікте, Қаратау жотасының етегінде'],
    // UNESCO WHC 1764-033: N42 51 8.65, E68 18 11.89.
    otyrar:[68.303303,42.852403,'Оңтүстікте, Арыс пен Сырдарияның тоғысқан тұсына жақын'],
    taraz:[71.364987,42.899977,'Оңтүстікте, Талас өзенінің бойында'],
    semey:[80.275038,50.434995,'Шығыста, Ертіс өзенінің бойында'],
    oral:[51.334995,51.271120,'Батыста, Жайық өзенінің бойында'],
    shymkent:[69.595018,42.320012,'Оңтүстікте, Қаратаудың оңтүстігіне қарай'],
    kyzylorda:[65.464986,44.800016,'Оңтүстікте, Сырдарияның төменгі ағысында'],
    aktau:[51.236500,43.623189,'Оңтүстік-батыста, Каспий теңізінің жағалауында'],
    // Kazakhstan Ministry of Culture and Sport / UNESCO WHC 139846: N43 16 40, E77 13 20.
    talgar:[77.222222,43.277778,'Оңтүстік-шығыста, Іле Алатауының солтүстік беткейінде']
  };
  const markerLetters=['А','Ә','Б','В','Г','Ғ','Д','Е','Ж','З','И'];

  function node(tag,style,text) {
    const el=document.createElement(tag);
    if(style) el.className=style;
    if(text!==undefined) el.textContent=text;
    return el;
  }

  function button(style,text,onClick) {
    const el=node('button',style,text);
    el.type='button';
    el.addEventListener('click',onClick);
    return el;
  }

  function shuffled(items) {
    const copy=Array.from(items);
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }

  function shuffledAgainst(values,reference) {
    const result=shuffled(values);
    if(result.length>1 && result.every((item,i)=>item===reference[i])) result.push(result.shift());
    return result;
  }

  function orderActivity(root,q,onChange) {
    const selected=[];
    const indexes=q.order.map((_,i)=>i);
    const bankOrder=shuffledAgainst(indexes,indexes);
    const instruction=node('p','ac-instruction','Карточкаларды қажетті ретпен таңда. Орнын өзгерткің келсе, таңдалған карточканы басып, қайта орналастыр.');
    const timeline=node('ol','ac-timeline');
    timeline.setAttribute('aria-label','Сен таңдаған рет');
    const bank=node('div','ac-order-bank');
    bank.setAttribute('role','group');bank.setAttribute('aria-label','Таңдауға болатын карточкалар');
    const bankButtons=new Map();
    const status=node('p','ac-count');status.setAttribute('aria-live','polite');
    root.append(instruction,timeline,bank,status);

    function update(){
      timeline.replaceChildren();
      q.order.forEach((_,pos)=>{
        const li=node('li','ac-slot'), n=node('span','ac-number',String(pos+1));
        n.setAttribute('aria-hidden','true');li.append(n);
        if(pos>=selected.length){
          li.classList.add('ac-empty');
          li.append(node('span','ac-slot-label',pos===selected.length?'Келесі карточканы таңда':'Бос орын'));
        } else {
          const idx=selected[pos], item=q.order[idx];
          const takeOut=button('ac-placed',item.label,()=>{
            selected.splice(pos,1);update();bankButtons.get(idx).focus({preventScroll:true});
          });
          takeOut.dataset.placed=String(idx);
          takeOut.setAttribute('aria-label',(pos+1)+'-орын. '+item.label+'. Қатардан алу.');
          const remove=node('span','ac-remove','×');remove.setAttribute('aria-hidden','true');takeOut.append(remove);li.append(takeOut);
        }
        timeline.append(li);
      });
      bankButtons.forEach((btn,id)=>{btn.disabled=selected.includes(id);});
      status.textContent='Орналастырылғаны: '+selected.length+' / '+q.order.length;
      onChange();
    }
    bankOrder.forEach(index=>{
      const item=q.order[index];
      const btn=button('ac-chip',item.label,()=>{
        if(selected.includes(index))return;
        selected.push(index);update();
        const focus=bank.querySelector('button:enabled')||timeline.querySelector('li:last-child button');
        focus?.focus({preventScroll:true});
      });
      btn.dataset.order=String(index);
      bankButtons.set(index,btn);bank.append(btn);
    });
    // Initial render is silent, since the form isn't bound until mount returns.
    timeline.append(...q.order.map((_,pos)=>{
      const li=node('li','ac-slot ac-empty');li.append(node('span','ac-number',String(pos+1)),node('span','ac-slot-label',pos?'Бос орын':'Алғашқы карточканы таңда'));return li;
    }));
    status.textContent='Орналастырылғаны: 0 / '+q.order.length;
    return {
      ready:()=>selected.length===q.order.length,
      check:()=>selected.length===q.order.length&&selected.every((item,index)=>item===index),
      feedback:()=>{
        const first=selected.findIndex((item,index)=>item!==index);
        return first<0?'Барлық карточканы орналастыр.':(first+1)+'-орындағы карточканы қайта қарап, ретін түзет.';
      },
      freeze(){
        timeline.querySelectorAll('button').forEach(b=>b.disabled=true);
        bank.hidden=true;status.textContent='Реті дұрыс.';
        selected.forEach((idx,pos)=>{
          const detail=q.order[idx].detail;
          if(detail) timeline.children[pos].append(node('small','ac-date',detail));
        });
      }
    };
  }

  function matchActivity(root,q,onChange) {
    const pairs=q.pairs;
    const indexes=pairs.map((_,i)=>i);
    const leftOrder=shuffled(indexes),rightOrder=shuffledAgainst(indexes,leftOrder);
    const chosen=new Map(), leftButtons=new Map(),rightButtons=new Map();
    let active=null;
    const guide=node('p','ac-instruction','Алдымен сол жақтағы карточканы, одан кейін оған сәйкес оң жақтағы карточканы таңда. Жұпты ауыстыру үшін оларды қайта таңда.');
    const grid=node('div','ac-pair-grid');
    const left=node('div','ac-pair-stack'),right=node('div','ac-pair-stack');
    const live=node('p','ac-count');live.setAttribute('aria-live','polite');
    grid.append(left,right);root.append(guide,grid,live);
    const badges=new Map(leftOrder.map((id,i)=>[id,String(i+1)]));
    function refresh(){
      leftButtons.forEach((btn,id)=>{
        const connected=chosen.has(id);
        btn.setAttribute('aria-pressed',String(active===id));
        btn.classList.toggle('ac-paired',connected);
        btn.firstChild.textContent=badges.get(id);
        btn.setAttribute('aria-label',badges.get(id)+'-карточка. '+pairs[id].left+(connected?'. Жұбы: '+pairs[chosen.get(id)].right:''));
      });
      rightButtons.forEach((btn,id)=>{
        const paired=[...chosen].find(([,value])=>value===id);
        btn.classList.toggle('ac-paired',Boolean(paired));btn.disabled=active===null;
        btn.firstChild.textContent=paired?badges.get(paired[0]):'·';
        btn.setAttribute('aria-label',pairs[id].right+(paired?'. '+badges.get(paired[0])+'-жұпқа таңдалды.':''));
      });
      live.textContent=active===null?'Құрылған жұп: '+chosen.size+' / '+pairs.length
        :badges.get(active)+'-карточка таңдалды. Оң жақтағы сәйкес карточканы таңда.';
    }
    function pairCard(style,text,select){
      const b=button('ac-pair '+style,'',select);
      const number=node('span','ac-badge');number.setAttribute('aria-hidden','true');
      b.append(number,node('span','ac-pair-label',text));
      return b;
    }
    leftOrder.forEach(id=>{
      const b=pairCard('ac-left',pairs[id].left,()=>{
        active=active===id?null:id;refresh();onChange();
        if(active!==null)rightButtons.get(rightOrder[0]).focus({preventScroll:true});
      });
      b.dataset.left=String(id);leftButtons.set(id,b);left.append(b);
    });
    rightOrder.forEach(id=>{
      const b=pairCard('ac-right',pairs[id].right,()=>{
        if(active===null)return;
        for(const [from,to] of chosen)if(to===id)chosen.delete(from);
        const previous=active;
        chosen.set(previous,id);active=null;refresh();onChange();
        leftButtons.get(leftOrder.find(leftId=>!chosen.has(leftId))??previous).focus({preventScroll:true});
      });
      b.dataset.right=String(id);rightButtons.set(id,b);right.append(b);
    });
    refresh();
    return {
      ready:()=>active===null&&chosen.size===pairs.length,
      check:()=>active===null&&chosen.size===pairs.length&&[...chosen].every(([a,b])=>a===b),
      feedback:()=>{
        const wrong=[...chosen].filter(([a,b])=>a!==b).map(([a])=>badges.get(a)).sort();
        return wrong.length?'Мына жұптарды қайта қарап, сәйкестігін түзет: '+wrong.join(', ')+'.':'Әр карточкаға бір жұп таңда.';
      },
      freeze(){
        root.querySelectorAll('button').forEach(b=>b.disabled=true);live.textContent='Барлық жұп дұрыс.';
      }
    };
  }

  const mapShapes='<path class="ac-border" d="'+countryOutline+'"/><path class="ac-lake" d="'+balkhashOutline+'"/>';
  function projectedPoint(lon,lat){
    return [(lon-44)*16,(57-lat)*16/Math.cos(48*Math.PI/180)];
  }
  function mapPreview(){
    const marks=[['oral','Орал'],['semey','Семей'],['otyrar','Отырар']].map(([id,name])=>{
      const [x,y]=projectedPoint(...places[id]);
      return `<g transform="translate(${x} ${y})"><circle r="7"/><text x="14" y="4">${name}</text></g>`;
    }).join('');
    return `<svg class="lab-atlas" viewBox="0 0 720 432" aria-hidden="true">${mapShapes}<g class="atlas-marks">${marks}</g></svg>`;
  }

  function mapActivity(root,q,onChange) {
    const cityOrder=shuffled(q.cities);
    const pins=[],choices=[];
    let selected=null;
    const hint=node('p','ac-instruction','Қала орналасқан нүктені картадан таңда. Қажет болса, нүктелердің географиялық сипаттамасын аш.');
    const surface=node('div','ac-map');
    surface.innerHTML='<svg class="ac-map-drawing" viewBox="0 0 720 432" aria-hidden="true">'+mapShapes+'<g class="ac-compass-mark"><path d="M665 66V30 M657 41l8-12 8 12"/><text x="665" y="22" text-anchor="middle">С</text></g></svg>';
    surface.setAttribute('role','group');surface.setAttribute('aria-label','Қазақстанның қазіргі аумағындағы белгіленген нүктелер');
    const details=node('details','ac-map-details');
    details.append(node('summary','','Нүктелердің сипаттамасы'));
    const list=node('div','ac-map-choices');details.append(list);
    const legend=node('div','ac-map-legend');
    legend.append(node('span','','Қазақстанның қазіргі шекарасы'),node('span','','С · солтүстік'));
    const status=node('p','ac-count','Нүкте таңда.');status.setAttribute('aria-live','polite');
    const sources=node('details','ac-map-sources');sources.append(node('summary','','Карта деректері'));
    function source(label,url){
      const link=node('a','',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';sources.append(link);
    }
    source('Natural Earth · елдің шекарасы мен қалалар','https://www.naturalearthdata.com/downloads/');
    if(cityOrder.includes('otyrar'))source('ЮНЕСКО · Отырар қалашығының орны','https://whc.unesco.org/document/226095');
    if(cityOrder.includes('talgar'))source('ЮНЕСКО · Талғар қалашығының орны','https://whc.unesco.org/document/139846');
    root.append(hint,surface,legend,details,status,sources);
    function select(i){
      selected=i;
      pins.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      status.textContent=markerLetters[i]+' нүктесі таңдалды.';onChange();
    }
    cityOrder.forEach((id,i)=>{
      const [lon,lat,description]=places[id], letter=markerLetters[i];
      const pin=button('ac-map-pin',letter,()=>select(i));
      const [x,y]=projectedPoint(lon,lat);
      pin.style.left=(x/720*100)+'%';pin.style.top=(y/432*100)+'%';
      pin.setAttribute('aria-label',letter+' нүктесі. '+description+'.');pin.setAttribute('aria-pressed','false');pin.dataset.pin=id;
      surface.append(pin);pins.push(pin);
      const option=button('ac-location','',()=>select(i));option.dataset.location=id;
      option.append(node('b','',letter),node('span','',description+'. '+lat.toFixed(1).replace('.',',')+'° с.е., '+lon.toFixed(1).replace('.',',')+'° ш.б.'));
      option.setAttribute('aria-pressed','false');list.append(option);choices.push(option);
    });
    return {
      ready:()=>selected!==null,
      check:()=>selected!==null&&cityOrder[selected]===q.target,
      feedback:()=>selected===null?'Алдымен нүктені таңда.':markerLetters[selected]+' нүктесі сәйкес келмейді. Қаланың қай өңірде орналасқанын еске түсіріп, басқа нүктені таңда.',
      freeze(){pins.concat(choices).forEach(b=>b.disabled=true);status.textContent='Қаланың орны дұрыс табылды.';}
    };
  }

  function mount(container,q,onChange){
    const root=node('div','ac-exercise ac-'+q.type+'-task');
    container.replaceChildren(root);
    const create={order:orderActivity,match:matchActivity,map:mapActivity}[q.type];
    return create(root,q,onChange);
  }
  window.TARIH_ACTIVITIES={mount,mapPreview,mapShapes,projectedPoint,places};
})();
