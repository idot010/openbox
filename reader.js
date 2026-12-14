(() => {
'use strict';
const $=id=>document.getElementById(id);
const mobile=matchMedia('(max-width:750px)');
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const chapterFilterStart='2026-12-01';
const entries=new Map();
const documents=new Map();
let dates=[],date='',mode='brief',expanded=true,filter='all',query='',observer=null;
let calendarMonth='',renderToken=0,painted=false;

let mobileMenu='',readingFrame=0,activeSection='',restoring=false,saveTimer=0;
let positions={};const storageKey='jingwei-v2-reading-positions';try{positions=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch(e){}
const positionKey=()=>`${date}|${mode}`;
const listFor=m=>documents.get(date+'|'+m)?.nav||[];
const navHeight=()=>$('mobile-reading').hidden?0:$('mobile-reading').getBoundingClientRect().height;
function scrollInstant(y){window.scrollTo({top:Math.max(0,y),behavior:'instant'})}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(positions))}catch(e){}}
function remember(){if(restoring)return;clearTimeout(saveTimer);let edge=scrollY+navHeight(),anchor='';for(const [id] of listFor(mode)){const el=$(id);if(el&&!el.hidden&&el.getBoundingClientRect().top+scrollY<=edge+1)anchor=id}const el=anchor?$(anchor):$('main');positions[positionKey()]={anchor,offset:edge-(el.getBoundingClientRect().top+scrollY),y:scrollY,reading:!$('mobile-reading').hidden};persist()}
function restorePosition(){const pos=positions[positionKey()];restoring=true;setMobileMenu('');$('mobile-reading').hidden=true;if(!pos||pos.y<1){scrollInstant(0)}else{if(mobile.matches&&pos.reading){expanded=false;syncNav();$('mobile-reading').hidden=false}const el=pos.anchor?$(pos.anchor):$('main');const y=el&&(pos.anchor||pos.reading)?el.getBoundingClientRect().top+scrollY+pos.offset-navHeight():pos.y;scrollInstant(y)}requestAnimationFrame(()=>{restoring=false;updateMobileReading();updateProgress()})}
function syncNav(){for(const m of ['brief','explain']){let sel=m===mode;const group=document.querySelector(`[data-mode="${m}"]`);group.classList.toggle('active',sel);group.setAttribute('aria-pressed',String(sel));document.querySelector(`[data-toggle="${m}"]`).setAttribute('aria-expanded',String(sel&&expanded));$('nav-'+m).hidden=!(sel&&expanded);document.querySelector(`[data-mobile-tab="${m}"]`).classList.toggle('active',sel);document.querySelector(`[data-mobile-mode="${m}"]`).setAttribute('aria-pressed',String(sel))}}
function drawNav(){for(const m of ['brief','explain']){const nav=$('nav-'+m);nav.innerHTML='';listFor(m).forEach(([id,title],i)=>{const b=document.createElement('button');b.type='button';b.dataset.anchor=id;b.textContent=title;const ordinal=document.createElement('span');ordinal.textContent=String(i+1).padStart(2,'0');b.append(ordinal);b.onclick=()=>changeMode(m,id);nav.append(b)})}syncNav();setMobileMenu('')}
function setActive(id){activeSection=id;document.querySelectorAll('.side-nav button,.mobile-reading-menu button').forEach(b=>{let a=b.dataset.anchor===id&&(b.closest('.side-nav')||mobileMenu===mode);b.classList.toggle('active',!!a);if(a)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')})}
function setMobileMenu(next){if(next)toggleCalendar(false);mobileMenu=next;const nav=$('mobile-reading-menu'),cal=$('mobile-reading-calendar');nav.hidden=next!=='brief'&&next!=='explain';cal.hidden=next!=='date';document.querySelectorAll('[data-mobile-menu]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.mobileMenu===next)));if(next==='date')drawCalendar('mobile-cal-grid',true);else if(next){nav.replaceChildren();listFor(next).forEach(([id,title],i)=>{const b=document.createElement('button');b.type='button';b.dataset.anchor=id;const number=document.createElement('span'),label=document.createElement('span');number.textContent=String(i+1).padStart(2,'0');label.textContent=title;b.append(number,label);b.onclick=()=>{let target=mobileMenu;setMobileMenu('');changeMode(target,id)};nav.append(b)});setActive(activeSection)}}
function jumpToSection(id){if(mode==='brief'&&(filter!=='all'||query)){filter='all';query='';$('search').value='';applyFilter()}const el=$(id);if(!el)return;setMobileMenu('');restoring=true;if(mobile.matches){expanded=false;syncNav();$('mobile-reading').hidden=false;const offset=navHeight()+10;scrollInstant(el.getBoundingClientRect().top+scrollY-offset)}else{scrollInstant(el.getBoundingClientRect().top+scrollY-24)}setActive(id);requestAnimationFrame(()=>{restoring=false;updateMobileReading();remember()})}
function updateMobileReading(){if(!mobile.matches){$('mobile-reading').hidden=true;setMobileMenu('');return}const bar=$('mobile-reading'),show=document.querySelector('.rail').getBoundingClientRect().bottom<=0;if(!show){setMobileMenu('');bar.hidden=true;return}bar.hidden=false;const threshold=bar.getBoundingClientRect().bottom+15;let active='';for(const [id] of listFor(mode)){const el=$(id);if(el&&!el.hidden&&el.getBoundingClientRect().top<=threshold)active=id}setActive(active)}
function scheduleMobileReading(){if(readingFrame)return;readingFrame=requestAnimationFrame(()=>{readingFrame=0;updateMobileReading()})}
document.querySelectorAll('[data-mobile-menu]').forEach(b=>b.onclick=()=>setMobileMenu(mobileMenu===b.dataset.mobileMenu?'':b.dataset.mobileMenu));document.querySelectorAll('[data-mobile-mode]').forEach(b=>b.onclick=()=>{const m=b.dataset.mobileMode;if(m===mode)setMobileMenu(mobileMenu===m?'':m);else{setMobileMenu('');changeMode(m)}});$('mobile-cal-close').onclick=()=>setMobileMenu('');
document.addEventListener('click',e=>{if(!e.target.closest('#mobile-reading'))setMobileMenu('')});document.addEventListener('keydown',e=>{if(e.key==='Escape')setMobileMenu('')});
window.addEventListener('scroll',()=>{scheduleMobileReading();if(!restoring){clearTimeout(saveTimer);saveTimer=setTimeout(remember,120)}},{passive:true});window.addEventListener('resize',scheduleMobileReading);window.addEventListener('pagehide',remember);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')remember()});
function watchSections(){if(observer)observer.disconnect();if(!('IntersectionObserver'in window))return;observer=new IntersectionObserver(entries=>{const e=entries.find(e=>e.isIntersecting);if(e&&!mobile.matches)setActive(e.target.id)},{rootMargin:'-8% 0px -65% 0px'});document.querySelectorAll('#main section[id]').forEach(s=>observer.observe(s))}
function initBond(){const el=$('bond-slider');if(!el)return;function draw(){let r=Number(el.value),p=1000/Math.pow(1+r/100,5);for(let i=1;i<=5;i++)p+=30/Math.pow(1+r/100,i);$('bond-rate').textContent=r.toFixed(1)+'%';$('bond-price').textContent='$'+p.toFixed(2);let x=50+r*32.5,y=15+(1150-p)*.365;let d=$('bond-dot'),g=$('bond-guide');d.setAttribute('cx',x);d.setAttribute('cy',y);g.setAttribute('x1',x);g.setAttribute('x2',x);g.setAttribute('y1',y)}el.addEventListener('input',draw);draw()}
function updateProgress(){let max=document.documentElement.scrollHeight-innerHeight;$('progress').style.width=(max>0?Math.max(0,Math.min(100,scrollY/max*100)):0)+'%'}
const types=['brief','explain'];
const names={brief:'新闻简报',explain:'每日解读'};
const legacySections=[['top','今日头条'],['reuters','路透社专题'],['bloomberg','彭博社专题'],['brief','全球快讯']];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeHref(value){
  try { const url=new URL(value,location.href); return /^https?:$/.test(url.protocol)?url.href:null; }
  catch { return null; }
}
async function fetchData(path,format='json'){
  const response=await fetch(path,{cache:'no-cache'});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  return format==='json'?response.json():response.text();
}
function parseRoute(){
  const hash=new URLSearchParams(location.hash.slice(1));
  const search=new URLSearchParams(location.search);
  const requested=hash.get('date')||search.get('date');
  const kind=hash.get('view')||search.get('view');
  return [entries.has(requested)?requested:dates.at(-1),kind==='explain'?'explain':'brief'];
}
function writeRoute(){
  const url=new URL(location.href);
  url.searchParams.delete('date');
  url.searchParams.delete('view');
  url.hash=`date=${date}&view=${mode}`;
  if(url.href!==location.href)history.pushState({},'',url);
}
function titleText(section){
  return section.querySelector('h2')?.textContent.trim().replace(/^\d+\s*\/?\s*/,'')||'';
}
function setSection(section,kind){
  section.classList.add('section');
  if(kind){section.classList.add('brief-section');section.dataset.section=kind;}
  const title=section.querySelector(':scope > h2');
  if(title){
    const head=document.createElement('div');
    head.className='sectionhead';
    title.replaceWith(head);
    head.append(title);
  }
}
function controls(edition,nav){
  const categories=edition>=chapterFilterStart
    ? [['all','全部'],...nav]
    : [['all','全部'],['top','头条'],['reuters','路透社'],['bloomberg','彭博社'],['brief','快讯'],['trends','趋势']];
  return `<div class="toolbar"><div class="filterbar" aria-label="按内容筛选">
    ${categories.map(([value,title])=>`<button type="button" data-filter="${escape(value)}">${escape(title)}</button>`).join('')}
    </div><label class="search-wrap" for="search"><span aria-hidden="true">⌕</span><input id="search" placeholder="搜索关键词 / 事件" type="search" autocomplete="off" aria-label="搜索新闻"></label></div>
    <p id="search-empty" class="read-state" hidden>本期没有符合条件的内容。</p>`;
}
function importContent(html,kind,edition){
  const parsed=new DOMParser().parseFromString(html,'text/html');
  const main=parsed.querySelector('main')||(parsed.body.querySelector(':scope > header > h1, :scope > h1')?parsed.body:null);
  const precedingHeader=main?.previousElementSibling;
  if(main&&!main.querySelector('h1')&&precedingHeader?.matches('header')&&precedingHeader.querySelector('h1')){
    main.prepend(precedingHeader);
  }
  if(!main||!main.querySelector('h1'))throw new Error('缺少正文');
  const article=main.firstElementChild;
  if(main.children.length===1&&article?.matches('article')&&article.querySelector(':scope > h1, :scope > header > h1')){
    article.replaceWith(...article.childNodes);
  }
  const tagged=main.dataset.date;
  if(tagged&&tagged!==edition)throw new Error('正文日期不一致');
  main.querySelectorAll('script,iframe,object,embed,style,link,form,foreignObject').forEach(el=>el.remove());
  for(const el of main.querySelectorAll('*')){
    for(const attr of [...el.attributes]){
      if(/^on/i.test(attr.name)||attr.name==='srcdoc'||(attr.name==='style'&&/url\s*\(|@import/i.test(attr.value)))el.removeAttribute(attr.name);
      if(['href','src','xlink:href'].includes(attr.name)&&!attr.value.startsWith('#')&&!safeHref(attr.value))el.removeAttribute(attr.name);
    }
  }
  if(kind==='explain'){
    for(const link of main.querySelectorAll('a[href]')){
      if(link.getAttribute('href')===edition+'-briefing.html'){
        link.setAttribute('href','#date='+edition+'&view=brief');
      }
    }
  }
  const wrapper=document.createElement('div');
  wrapper.className='explainer source-content';
  const initial=main.firstElementChild;
  if(initial?.matches('header:not(.hero)'))initial.className='hero';
  if(initial?.matches('h1')){
    const hero=document.createElement('div');
    hero.className='hero';
    main.prepend(hero);
    while(hero.nextElementSibling&&!hero.nextElementSibling.matches('h2,section,nav'))hero.append(hero.nextElementSibling);
  }
  // The shell provides the same chapter links in its desktop and mobile navigation.
  main.querySelector(':scope > nav')?.remove();
  let enclosing;
  const assignedIds=new Set([...main.querySelectorAll('[id]')].map(el=>el.id));
  let chapterNumber=0;
  const nextChapterId=()=>{
    let id;
    do { id='chapter-'+(++chapterNumber); } while(assignedIds.has(id));
    assignedIds.add(id);
    return id;
  };
  for(const child of [...main.children]){
    if(child.matches('h2')){
      enclosing=document.createElement('section');
      enclosing.id=child.id||nextChapterId();
      child.removeAttribute('id');
      child.replaceWith(enclosing);
      enclosing.append(child);
    }else if(child.matches('section,footer'))enclosing=undefined;
    else if(enclosing)enclosing.append(child);
  }
  const labels={core:'top',important:'brief',quick:'brief',overview:'overview',trends:'trends'};
  for(const section of main.querySelectorAll(':scope > section')){
    if(!section.id&&titleText(section))section.id=nextChapterId();
    if(kind==='brief'){
      const key=labels[section.id]||'brief';
      let story;
      for(const child of [...section.children]){
        if(child.matches('h3')){
          story=document.createElement('article');
          child.replaceWith(story);
          story.append(child);
        }else if(child.matches('article,h2'))story=undefined;
        else if(story)story.append(child);
      }
      for(const item of section.querySelectorAll(':scope > article, :scope > p, :scope > ul, :scope > ol, :scope > figure, :scope > table, :scope > div')){
        item.dataset.entry='';
        if(item.matches('article'))item.classList.add('article');
      }
      setSection(section,key);
    }else setSection(section);
  }
  if(kind==='brief'){
    const footer=main.querySelector(':scope > footer');
    if(footer){footer.className='source-note';footer.id='b-methodology';}
  }
  for(const table of main.querySelectorAll('table')){
    if(table.closest('.tablewrap,.table-scroll'))continue;
    const wrap=document.createElement('div');
    wrap.className='table-scroll';
    table.replaceWith(wrap);
    wrap.append(table);
  }
  wrapper.append(...main.childNodes);
  const nav=[...wrapper.querySelectorAll('section[id]')].filter(el=>titleText(el)).map(el=>[el.id,titleText(el)]);
  if(wrapper.querySelector('#b-methodology'))nav.push(['b-methodology','本期采编说明']);
  if(kind==='brief'){
    wrapper.querySelector(':scope > .hero')?.insertAdjacentHTML('afterend',controls(edition,nav));
  }
  return {node:wrapper,nav};
}
function paragraphs(source){
  return String(source??'').split(/\n\s*\n/).filter(Boolean).map(chunk=>{
    const lines=chunk.split('\n');
    if(lines.every(line=>line.startsWith('• ')))return `<ul>${lines.map(x=>`<li>${escape(x.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${lines.map(escape).join('<br>')}</p>`;
  }).join('');
}
function storyMarkup(story){
  const links=(story.links||[]).flatMap(({url,label})=>{
    const href=safeHref(url);
    return href?[`<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`]:[];
  });
  return `<article class="story-card" data-entry><div class="category">${escape([story.category,story.tag].filter(Boolean).join(' · '))}</div><h3>${escape(story.title)}</h3>
    ${story.stats?.length?`<div class="metric-row">${story.stats.map(([n,l])=>`<div class="metric"><strong>${escape(n)}</strong>${escape(l)}</div>`).join('')}</div>`:''}
    ${paragraphs(story.fullBody||story.summary)}
    ${story.why?`<p><strong>为什么重要</strong>　${escape(story.why)}</p>`:''}
    <p class="source">${escape([story.source,story.date].filter(Boolean).join(' · '))}${links.length?' · '+links.join(' · '):''}</p></article>`;
}
function legacyDocument(data){
  const wrapper=document.createElement('div');
  wrapper.className='explainer source-content';
  const nav=[];
  const parts=[];
  for(const [key,title] of legacySections){
    const stories=data.stories.filter(story=>story.section===key);
    if(!stories.length)continue;
    nav.push(['b-'+key,title]);
    parts.push(`<section class="section brief-section" id="b-${key}" data-section="${key}"><div class="sectionhead"><h2>${title}</h2></div><div class="story-grid">${stories.map(storyMarkup).join('')}</div></section>`);
  }
  if(data.trends?.length){
    nav.push(['b-trends','趋势与观察']);
    parts.push(`<section class="section brief-section" id="b-trends" data-section="trends"><div class="sectionhead"><h2>趋势与观察</h2></div>${data.trends.map(t=>`<article class="article" data-entry><h3>${escape(t.title)}</h3>${paragraphs(t.fullBody||t.body)}${t.watch?`<p><strong>接下来观察</strong>　${escape(t.watch)}</p>`:''}</article>`).join('')}</section>`);
  }
  nav.push(['b-methodology','编辑与核查']);
  wrapper.innerHTML=`<div class="hero"><div class="kicker">THE BIG PICTURE · TODAY IN FOCUS</div><h1>${escape(data.headline)}</h1>
  <p class="dek">${escape(data.dek)}</p><div class="hero-meta"><span class="outline-pill">${escape(data.dateLabel)}</span><span class="outline-pill">${escape(data.coverage)}</span><span class="hero-serial">${escape(data.issue)}</span></div></div>
  ${data.spotlight?.length?`<div class="stat-grid">${data.spotlight.map(([n,l])=>`<div class="stat"><strong>${escape(n)}</strong><span>${escape(l)}</span></div>`).join('')}</div>`:''}
  ${controls(data.date,nav)}${parts.join('')}
  <footer id="b-methodology" class="source-note"><h2>编辑与核查</h2>
    ${(data.coverageChecklist||[]).map(([n,v])=>`<p><strong>${escape(n)}</strong>　${escape(v)}</p>`).join('')}
    ${paragraphs(data.disclaimer)}${paragraphs(data.editorNote)}</footer>`;
  return {node:wrapper,nav};
}
async function getDocument(edition,kind){
  const key=edition+'|'+kind;
  if(documents.has(key))return documents.get(key);
  const item=entries.get(edition);
  if(kind==='explain'&&!item.explainer)return null;
  let content;
  if(kind==='explain'||item.briefing){
    const prefix=kind==='explain'?'explainer':'briefing';
    content=importContent(await fetchData(`./${prefix}-${edition}.html`,'text'),kind,edition);
  }else{
    const data=await fetchData(`./data/archive/${edition}.json`);
    if(data.date!==edition)throw new Error('归档日期不一致');
    content=legacyDocument(data);
  }
  documents.set(key,content);
  return content;
}
function updateHeader(){
  const item=entries.get(date);
  $('header-date').textContent=date.replaceAll('-','.');
  $('date-label').textContent=date.replaceAll('-',' / ');
  const [,mm,dd]=date.split('-');
  $('mobile-date-label').textContent=`${mm} / ${dd}`;
  $('brief-status').innerHTML='<i class="dot"></i>简报已发布';
  $('explain-status').innerHTML=item.explainer?'<i class="dot ex"></i>解读已收录':'解读未收录';
  $('prev').disabled=dates.indexOf(date)===0;
  $('next').disabled=dates.indexOf(date)===dates.length-1;
  document.title=`经纬 · ${names[mode]} · ${date}`;
}
function toggleCalendar(open){
  $('calendar').hidden=!open;
  $('date-main').setAttribute('aria-expanded',String(open));
  if(open){calendarMonth=date.slice(0,7);drawCalendar();}
}
function drawCalendar(gridId='cal-grid',isMobile=false){
  if(isMobile&&mobileMenu==='date'&&!calendarMonth)calendarMonth=date.slice(0,7);
  const grid=$(gridId);
  const [year,month]=(calendarMonth||date.slice(0,7)).split('-').map(Number);
  $(isMobile?'mobile-cal-month':'cal-month').textContent=`${year} 年 ${month} 月`;
  const head=grid.previousElementSibling;
  let buttons=head.querySelector('.calendar-month-controls');
  if(!buttons){
    buttons=document.createElement('span');
    buttons.className='calendar-month-controls';
    for(const [symbol,label,step] of [['‹','上个月',-1],['›','下个月',1]]){
      const button=document.createElement('button');
      button.type='button';button.textContent=symbol;button.setAttribute('aria-label',label);
      button.onclick=()=>{
        const next=new Date(Date.UTC(yearOfCalendar(),monthOfCalendar()-1+step,1));
        calendarMonth=next.toISOString().slice(0,7);
        drawCalendar(gridId,isMobile);
      };
      buttons.append(button);
    }
    head.insertBefore(buttons,head.lastElementChild);
  }
  const monthKey=`${year}-${String(month).padStart(2,'0')}`;
  buttons.firstElementChild.disabled=monthKey<=dates[0].slice(0,7);
  buttons.lastElementChild.disabled=monthKey>=dates.at(-1).slice(0,7);
  grid.replaceChildren();
  for(const weekday of ['日','一','二','三','四','五','六']){
    const label=document.createElement('span');label.className='cal-week';label.textContent=weekday;grid.append(label);
  }
  for(let i=0;i<new Date(Date.UTC(year,month-1,1)).getUTCDay();i++)grid.append(document.createElement('span'));
  for(let day=1;day<=new Date(Date.UTC(year,month,0)).getUTCDate();day++){
    const key=monthKey+'-'+String(day).padStart(2,'0');
    const entry=entries.get(key);
    const button=document.createElement('button');
    button.type='button';button.className='cal-day';button.disabled=!entry;
    button.setAttribute('aria-selected',String(key===date));
    button.setAttribute('aria-label',`${month}月${day}日${entry?(entry.explainer?'，简报和解读已收录':'，简报已发布'):'，未收录'}`);
    button.innerHTML=`<span>${day}</span><span class="cal-dots">${entry?'<i class="dot"></i>':''}${entry?.explainer?'<i class="dot ex"></i>':''}</span>`;
    button.onclick=()=>{setMobileMenu('');toggleCalendar(false);changeDate(key);};
    grid.append(button);
  }
}
const yearOfCalendar=()=>Number(calendarMonth.slice(0,4));
const monthOfCalendar=()=>Number(calendarMonth.slice(5,7));
function containsMedia(item,media){
  return [...item.querySelectorAll('.source a')].some(link=>link.textContent.toLowerCase().includes(media))||
    [...item.querySelectorAll('.source')].some(source=>source.textContent.toLowerCase().includes(media));
}
function applyFilter(){
  if(mode!=='brief'||!$('search-empty'))return;
  let hits=0;
  document.querySelectorAll('[data-filter]').forEach(button=>{
    const selected=button.dataset.filter===filter;
    button.classList.toggle('selected',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  const byChapter=date>=chapterFilterStart;
  const media=filter==='reuters'||filter==='bloomberg';
  for(const section of $('main').querySelectorAll('.brief-section')){
    const chapterSelected=filter==='all'||section.id===filter;
    let visible=0;
    for(const item of section.querySelectorAll('[data-entry]')){
      const allowed=byChapter?chapterSelected:
        filter==='all'||section.dataset.section===filter||(media&&containsMedia(item,filter));
      item.hidden=!(allowed&&(!query||item.textContent.toLowerCase().includes(query)));
      if(!item.hidden)visible++;
    }
    section.hidden=byChapter&&!query?!chapterSelected:!visible;
    hits+=byChapter&&!section.hidden?Math.max(1,visible):visible;
  }
  const footer=$('b-methodology');
  if(footer){
    const footerSelected=filter==='all'||(byChapter&&filter===footer.id);
    footer.hidden=!footerSelected||!!query;
    if(byChapter&&!footer.hidden)hits++;
  }
  $('search-empty').hidden=hits>0;
}
function initUtilization(){
  const slider=$('util');
  if(!slider||!$('utilout')||!$('revenue')||!$('surplus'))return;
  const update=()=>{
    const utilization=Number(slider.value);
    const revenue=utilization/20;
    $('utilout').textContent=utilization+'%';
    $('revenue').textContent=revenue.toFixed(2);
    $('surplus').textContent=(revenue-3).toFixed(2);
  };
  slider.addEventListener('input',update);
  update();
}
function initFundingChart(){
  const slider=$('funding'),value=$('fundingValue'),total=$('postMoney'),dilution=$('dilution');
  if(!slider||!value||!total||!dilution)return;
  const update=()=>{
    const raised=Number(slider.value);
    value.textContent=raised;
    total.textContent=2320+raised;
    dilution.textContent=(100*raised/(2320+raised)).toFixed(2)+'%';
  };
  slider.addEventListener('input',update);
  update();
}
function initMortgageChart(){
  const slider=$('rate'),rateLabel=$('rv'),payment=$('pay');
  if(!slider||!rateLabel||!payment)return;
  const update=()=>{
    const rate=Number(slider.value);
    const monthlyRate=rate/1200;
    rateLabel.textContent=rate+'%';
    payment.textContent='$'+Math.round(300000*monthlyRate/(1-Math.pow(1+monthlyRate,-360))).toLocaleString('en-US');
  };
  slider.addEventListener('input',update);
  update();
}
function initDebtCoverageChart(){
  const slider=$('rev'),revenue=$('rv'),cashFlow=$('cf'),coverage=$('ds');
  if(!slider||!revenue||!cashFlow||!coverage)return;
  const update=()=>{
    const amount=Number(slider.value);
    revenue.textContent=amount;
    cashFlow.textContent=amount-40;
    coverage.textContent=((amount-40)/40).toFixed(2);
  };
  slider.addEventListener('input',update);
  update();
}
function initBudgetChart(){
  const slider=$('interest'),interest=$('iv'),deficit=$('def');
  if(!slider||!interest||!deficit)return;
  const update=()=>{
    interest.textContent=slider.value;
    deficit.textContent=5+Number(slider.value);
  };
  slider.addEventListener('input',update);
  update();
}
function initTeachingSlider(id,format){
  const output=$(id);
  const slider=output?.closest('figure')?.querySelector('input[type="range"]');
  if(!slider)return;
  const update=()=>{output.textContent=format(Number(slider.value));};
  slider.addEventListener('input',update);
  update();
}
function initEquipmentChart(){
  const slider=$('equipment'),equipment=$('eqv'),investment=$('inv'),imports=$('imp');
  if(!slider||!equipment||!investment||!imports)return;
  const update=()=>{
    equipment.textContent=slider.value;
    investment.textContent=Number(slider.value)+10;
    imports.textContent=slider.value;
  };
  slider.addEventListener('input',update);
  update();
}
function initSeatChart(){
  const seats=$('seatdots');
  if(!seats||seats.childElementCount)return;
  for(let index=0;index<120;index++){
    const tile=document.createElementNS('http://www.w3.org/2000/svg','rect');
    const attributes={x:12+(index%20)*16,y:8+Math.floor(index/20)*15,width:12,height:11,rx:2,
      fill:index<40?'#537fa7':index<65?'#c79851':index<90?'#599783':'#9ca2ad'};
    for(const [name,value] of Object.entries(attributes))tile.setAttribute(name,String(value));
    seats.append(tile);
  }
}
function showState(message,retry){
  const state=document.createElement('p');
  state.className='read-state';
  state.setAttribute('role','status');
  state.textContent=message;
  if(retry){
    const button=document.createElement('button');button.type='button';button.textContent='重试';button.onclick=retry;state.append(button);
  }
  $('main').replaceChildren(state);
}
async function render(anchor){
  const token=++renderToken;
  const edition=date,kind=mode;
  painted=false;
  restoring=true;
  observer?.disconnect();
  updateHeader();drawNav();
  showState('正在载入'+names[kind]+'…');
  const pending=types.map(type=>getDocument(edition,type));
  for(const request of pending)request.catch(()=>{});
  try{
    const content=await pending[types.indexOf(kind)];
    if(token!==renderToken)return;
    if(!content)showState('本期每日解读尚未收录。');
    else {
      $('main').replaceChildren(content.node.cloneNode(true));
      filter='all';query='';activeSection='';
      if(kind==='brief'&&$('search')){
        $('main').querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{filter=button.dataset.filter;applyFilter();});
        $('search').oninput=event=>{query=event.target.value.trim().toLowerCase();applyFilter();};
        applyFilter();
      }else {initBond();initUtilization();initFundingChart();initMortgageChart();initDebtCoverageChart();initBudgetChart();
        initTeachingSlider('u',value=>((40-value)/(1000-value)*100).toFixed(2)+'%');
        initTeachingSlider('pv',value=>value+'%：'+(100/Math.pow(1+value/100,5)).toFixed(2)+'元');
        initEquipmentChart();
        initTeachingSlider('out',value=>value+'%；每年利息 '+Math.round(1000000*value/100).toLocaleString()+' 元');
        initSeatChart();}
      watchSections();
    }
    painted=!!content;
    drawNav();
    if(anchor&&$(anchor))jumpToSection(anchor);else restorePosition();
  }catch{
    if(token===renderToken){restoring=false;showState('暂时无法载入本期'+names[kind]+'。',()=>render(anchor));}
  }
  Promise.allSettled(pending).then(()=>{
    if(token===renderToken){
      const openMenu=mobileMenu;
      drawNav();
      if(openMenu)setMobileMenu(openMenu);
      setActive(activeSection);
    }
  });
}
function changeDate(value){
  if(!entries.has(value)||value===date)return;
  if(painted)remember();
  date=value;
  calendarMonth=value.slice(0,7);
  expanded=!mobile.matches;
  writeRoute();
  void render();
}
function changeMode(value,anchor){
  if(!types.includes(value))return;
  if(value===mode){if(anchor)jumpToSection(anchor);else{expanded=true;syncNav();}return;}
  if(painted)remember();
  mode=value;expanded=!mobile.matches;
  writeRoute();
  void render(anchor);
}
$('date-main').onclick=()=>{setMobileMenu('');toggleCalendar($('calendar').hidden);};
$('cal-close').onclick=()=>toggleCalendar(false);
$('prev').onclick=()=>changeDate(dates[dates.indexOf(date)-1]);
$('next').onclick=()=>changeDate(dates[dates.indexOf(date)+1]);
$('home').onclick=()=>{
  if(!dates.length)return;
  if(painted)remember();
  date=dates.at(-1);mode='brief';expanded=!mobile.matches;
  writeRoute();void render('top');
};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{
  const value=b.dataset.toggle;
  if(mode!==value){changeMode(value);expanded=true;syncNav();}
  else{expanded=!expanded;syncNav();}
});
document.addEventListener('click',event=>{
  if(!event.target.closest('.archive-area'))toggleCalendar(false);
  const anchor=event.target.closest('#main a[href^="#"]');
  if(anchor){
    const id=anchor.getAttribute('href').slice(1);
    if(id==='top'||$(id)){
      event.preventDefault();
      if(id==='top'){setMobileMenu('');scrollInstant(0);}
      else jumpToSection(id);
      return;
    }
  }
  const link=event.target.closest('[data-view],[data-top]');
  if(!link)return;
  event.preventDefault();
  if(link.dataset.view)changeMode(link.dataset.view);else scrollInstant(0);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')toggleCalendar(false);
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&$('search')){
    event.preventDefault();$('search').focus();
  }
});
function routeChanged(){
  if(!dates.length)return;
  const [nextDate,nextMode]=parseRoute();
  if(nextDate===date&&nextMode===mode)return;
  if(painted)remember();
  date=nextDate;mode=nextMode;calendarMonth=date.slice(0,7);expanded=!mobile.matches;
  void render();
}
window.addEventListener('popstate',routeChanged);
window.addEventListener('hashchange',routeChanged);
window.addEventListener('scroll',updateProgress,{passive:true});
window.addEventListener('resize',updateProgress);
async function init(){
  showState('正在载入期刊…');
  try{
    const [archive,manifest]=await Promise.all([fetchData('./data/archive/index.json'),fetchData('./editions.json')]);
    for(const item of archive)if(datePattern.test(item.date))entries.set(item.date,{});
    for(const [edition,entry] of Object.entries(manifest)){
      if(datePattern.test(edition)&&(entry.briefing||entries.has(edition)))entries.set(edition,entry);
    }
    dates=[...entries.keys()].sort();
    if(!dates.length)throw new Error('没有期刊');
    [date,mode]=parseRoute();
    calendarMonth=date.slice(0,7);
    expanded=!mobile.matches;
    await render();
  }catch{
    showState('暂时无法载入期刊。',init);
  }
}
void init();
})();
