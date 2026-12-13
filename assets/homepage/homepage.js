(()=>{
'use strict';
const q=(sel)=>document.querySelector(sel);
const all=(sel)=>Array.from(document.querySelectorAll(sel));
const papers=all('.paper'),opts=all('.opt'),tabs=all('[data-kind]');
const appIds=new Set(opts.filter(t=>t.dataset.group==='application').map(t=>t.dataset.tag));
const topicIds=new Set(opts.filter(t=>t.dataset.group==='topic').map(t=>t.dataset.tag));
const older=q('#older'), menuButton=q('#menu-button'),menu=q('#navigation');
const state={kind:'all',topics:new Set(),apps:new Set(),appOnly:false,expanded:false};
const clear=()=>{state.kind='all';state.apps.clear();state.topics.clear();state.appOnly=false;state.expanded=false};
function toggle(set,tag){if(set.has(tag))set.delete(tag);else set.add(tag)}
function toggleMenu(open){
  menu.dataset.open=String(open);
  menuButton.setAttribute('aria-expanded',String(open));
}
menuButton.addEventListener('click',()=>toggleMenu(menu.dataset.open!=='true'));
document.addEventListener('click',e=>{if(!menuButton.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.dataset.open==='true'){toggleMenu(false);menuButton.focus()}
});
menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget)&&!menuButton.contains(e.relatedTarget))toggleMenu(false)});
function showBio(open){
  q('#bio').hidden=!open;
  q('.bio-toggle').setAttribute('aria-expanded',String(open));
}
q('.bio-toggle').addEventListener('click',()=>showBio(q('#bio').hidden));
showBio(location.hash==='#bio');
function news(open){
  const button=q('#news-more');
  button.setAttribute('aria-expanded',String(open));
  button.querySelector('span').textContent=open?'Show fewer updates':'All 10 updates';
  all('#timeline li').slice(5).forEach(row=>row.hidden=!open)
}
q('#news-more').addEventListener('click',()=>news(q('#news-more').getAttribute('aria-expanded')!=='true'));
news(false);
function paint(){
  const filtered=state.kind!=='all'||state.apps.size>0||state.topics.size>0||state.appOnly;
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.kind===state.kind));
  for(const b of opts)b.setAttribute('aria-pressed',String(state.apps.has(b.dataset.tag)||state.topics.has(b.dataset.tag)));
  let total=0,pre=0,hiddenCount=0;
  for(const paper of papers){
    const {type,tags,year}=paper.dataset;
    const keys=tags.split(' ');
    const match=(state.kind==='all'||type===state.kind)&&
      (!state.topics.size||keys.some(key=>state.topics.has(key)))&&
      (!state.apps.size||keys.some(key=>state.apps.has(key)))&&
      (!state.appOnly||keys.some(key=>appIds.has(key)));
    if(match){total++;if(type==='pre')pre++}
    const earlier=!filtered&&type==='pub'&&Number(year)<2026;
    if(earlier)hiddenCount++;
    paper.hidden=!match||(earlier&&!state.expanded)
  }
  q('#preprint').hidden=pre===0;
  q('#articles').hidden=total===pre;
  q('#pre-heading span').textContent=String(pre);
  q('#journal-heading span').textContent=String(total-pre);
  q('#nothing').hidden=total>0;
  q('#reset').hidden=!filtered;
  q('.legend').hidden=total===pre;
  q('#results').textContent=filtered?(total+' '+(total===1?'result':'results')+(state.appOnly?' across all applications':'')):'';
  older.hidden=filtered||hiddenCount===0;
  older.setAttribute('aria-expanded',String(state.expanded));
  older.querySelector('span').textContent=state.expanded?'Show fewer papers':'Show '+hiddenCount+' earlier papers';
  markSection()
}
function hash(){
  const words=[state.kind==='all'?'':state.kind,...state.topics,...state.apps,state.appOnly?'applications':''].filter(Boolean);
  return words.length?'#pubs/'+words.join('+'):'#pubs'
}
function bookmark(push=false){
  const link=hash();
  if(link!==location.hash)history[push?'pushState':'replaceState'](null,'',link)
}
function choose(tag){
  if(appIds.has(tag)){state.appOnly=false;toggle(state.apps,tag)}
  if(topicIds.has(tag))toggle(state.topics,tag);
  if(tag==='applications')state.appOnly=true;
  if(tag==='pub'||tag==='pre')state.kind=tag;
}
function goPubs(){q('#pubs').scrollIntoView({block:'start'})}
for(const tab of tabs)tab.addEventListener('click',()=>{
  state.kind=tab.dataset.kind;
  paint();bookmark()
});
for(const opt of opts)opt.addEventListener('click',()=>{
  choose(opt.dataset.tag);paint();bookmark()
});
q('#reset').addEventListener('click',()=>{
  clear();paint();bookmark();tabs[0].focus({preventScroll:true})
});
older.addEventListener('click',()=>{
  state.expanded=!state.expanded;paint();
  if(!state.expanded)goPubs()
});
for(const a of all('[data-jump]')){
  const tag=a.dataset.jump;
  a.href=tag==='all'?'#pubs':'#pubs/'+tag;
  a.addEventListener('click',e=>{
    if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
    e.preventDefault();clear();choose(tag);paint();bookmark(true);goPubs();
    q('#pubs-title').focus({preventScroll:true})
  })
}
function handleRoute(){
  const name=location.hash.substring(1);
  if(name==='bio')showBio(true);
  if(name.startsWith('pubs/')){
    clear();name.slice(5).split('+').forEach(choose);paint();goPubs()
  }else if(name==='pubs'){
    clear();paint()
  }else if(name==='preprint'||document.getElementById(name)?.classList.contains('paper')){
    clear();state.expanded=true;paint();document.getElementById(name).scrollIntoView({block:'start'})
  }
  markSection()
}
window.addEventListener('hashchange',handleRoute);
const navLinks=all('nav a');
const sections=navLinks.map(a=>document.getElementById(a.hash.slice(1)));
function markSection(){
  let current=0;
  const probe=q('.mast').offsetHeight+Math.min(150,window.innerHeight*.24);
  sections.forEach((s,index)=>{if(s.getBoundingClientRect().top<=probe)current=index});
  const bottom=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3;
  const id=location.hash.slice(1);
  if(bottom){
    const teaching=q('#teaching');
    const teachingVisible=teaching.getBoundingClientRect().top>=q('.mast').offsetHeight-1;
    current=id==='teaching'&&teachingVisible?sections.indexOf(teaching):sections.length-1;
  }
  navLinks.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
let pending=false;
function requestMark(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;markSection()})}}
window.addEventListener('scroll',requestMark,{passive:true});
window.addEventListener('resize',()=>{toggleMenu(false);requestMark()});
q('nav a[href="#pubs"]').addEventListener('click',()=>{clear();paint()});
paint();handleRoute();
document.fonts.ready.then(markSection)
})();
