const allEdges=D.links.map((e,i)=>({...e,i})),chains=D.chains;
const kinds=[...new Set(allEdges.map(e=>e.kind))],families=['#ff8a73','#c499ff','#f2bf64','#f680b4','#a5bcff','#7cd5c6'];
const colorFor=kind=>families[kinds.indexOf(kind)%families.length];
const connections=id=>allEdges.filter(e=>e.from===id||e.to===id);
const pathEdges=c=>c.path.slice(1).map((k,i)=>allEdges.find(e=>e.from===c.path[i]&&e.to===k));
const rel=$('relations');
let previousGraph='',catalogScroll=0,catGroup='',catStatus='',catText='';
function selectBox(p,label,choices,value,fn){
 const s=add(p,'select','pick');s.setAttribute('aria-label',label);
 for(const [v,text] of choices)add(s,'option','',text).value=v;
 s.value=value;s.onchange=()=>fn(s.value);return s
}
function catalogPage(){
 headingBlock(page,'全部课程',D.title+' · 已学完 '+done.size+' / '+list.length+' 节');
 const bar=add(page,'div','catFilter'),field=add(bar,'input','pick');
 field.type='search';field.placeholder='搜索标题、概念或学习目标';field.setAttribute('aria-label',field.placeholder);field.value=catText;
 const gs=selectBox(bar,'课程分支',[['','全部章节'],...branches.map(n=>[n.id,n.title])],catGroup,v=>{catGroup=v;show();window.scrollTo(0,0)});
 const ss=selectBox(bar,'学习状态',[['','全部状态'],['unread','还没学'],['seen','看过了'],['done','已学完']],catStatus,v=>{catStatus=v;show();window.scrollTo(0,0)});
 const reset=button(bar,'清除筛选',()=>{field.value=gs.value=ss.value=catText=catGroup=catStatus='';show();window.scrollTo(0,0)},'mini');
 const stats=add(page,'small','catStats');stats.setAttribute('aria-live','polite');
 const body=add(page,'div','catList');
 function show(){
  const key=catText.trim().toLowerCase();body.replaceChildren();let group,result=0;
  const nameHits=key?list.filter(n=>n.title.toLowerCase().includes(key)).sort((a,b)=>Number(b.title.toLowerCase()===key)-Number(a.title.toLowerCase()===key)):[];
  const hits=new Set(nameHits);
  for(const n of [...nameHits,...list.filter(n=>!hits.has(n))]){
   if(catGroup&&n.hue!==get(catGroup)?.hue)continue;
   if(key&&!matchesCourse(n,key))continue;
   if(catStatus&&catStatus!==(done.has(n.id)?'done':viewed.has(n.id)?'seen':'unread'))continue;
   const section=hits.has(n)?'matches':n.hue;
   if(!result||group!==section){
    group=section;
    const h=add(body,'h2','catGroup',hits.has(n)?'课名匹配':n.depth?branches[group].title:'课程总览');color(h,hits.has(n)?0:group);
    h.prepend(ic(hits.has(n)?'search':n.depth?branches[group].icon:'network'));
    if(n.depth&&!hits.has(n))button(h,'看本章导图',()=>focusChapter(branches[n.hue].id),'mini','fit');
   }
   result++;
   const a=add(body,'div','catItem');color(a,n.hue);
   add(a,'span','catNum',String(n.pos+1).padStart(2,'0'));
   const copy=link(a,'',url(n.id),'catCopy');add(copy,'b','',n.title);
   add(copy,'span','level',['导入','章节','专题','知识点'][n.depth]||'深入学习');
   if(n.depth>2)add(copy,'span','catParent',' / '+get(n.parent).title);
   add(copy,'p','',n.goal);
   const right=add(a,'div','catActions');
   add(right,'small',done.has(n.id)?'learned':'',visitLabel(n));
   link(right,'看联系','#/graph/local/'+n.id,'goRel');
   link(right,done.has(n.id)?'复习':'上课',url(n.id),'startClass').append(ic('next'));
  }
  stats.hidden=reset.hidden=!(key||catStatus||catGroup);stats.textContent=result?'找到 '+result+' 节课':'没有匹配的课，请更换关键词或清除筛选。';
 }
 field.oninput=()=>{catText=field.value;show();window.scrollTo(0,0)};
 field.onkeydown=e=>{
  if(e.isComposing||e.key!=='Enter')return;
  e.preventDefault();
  body.querySelector('.catCopy')?.click()
 };
 show();window.scrollTo(0,catalogScroll);
}
let cleanupGraph=null,graphEscape=()=>false;
function graphExit(){cleanupGraph?.();cleanupGraph=null;graphEscape=()=>false;rel.replaceChildren()}
let caseStep=new Map(),pinned=D.chains[0].path[0],lastStory=0,queryText='',queryKind='';
const graphTitle=id=>get(id).title;
function nameTag(p,id,where='local'){
 const n=get(id),a=link(p,n.title,where==='lesson'?url(id):'#/graph/local/'+id,'nodeTag');color(a,n.hue);return a
}
function explain(p,e,caption=true){
 p.style.setProperty('--edge',colorFor(e.kind));
 if(caption)add(p,'div','typeLabel',e.kind+' · '+e.verb);
 const pair=add(p,'div','relPair');nameTag(pair,e.from);add(pair,'span','','→');nameTag(pair,e.to);
 add(p,'h3','','举个例子');add(p,'p','eg',e.example);
 add(p,'h3','','为什么有关');add(p,'p','why',e.why);
 const actions=add(p,'div','readPair');
 for(const k of [e.from,e.to])link(actions,'读「'+graphTitle(k)+'」↗',url(k));
 const refs=e.refs||[...new Set([...(get(e.from).refs||[]),...(get(e.to).refs||[])])];
 if(refs.length){
  const fold=add(p,'details','refList');add(fold,'summary','','两节课的参考资料');
  for(const ref of refs){const r=D.sources[ref-1];if(r.url){const x=link(fold,r.title,r.url);x.target='_blank';x.rel='noopener noreferrer'}else add(fold,'span','',r.title)}
 }
}
function graphPage(part,key){
 const mode=['all','node','edge'].includes(part)?'all':part==='local'?'local':part==='list'?'list':'story';
 rel.dataset.mode=mode;previousGraph=location.hash;
 if(mode==='local'&&get(key))pinned=key;
 if(part==='story'&&Number.isInteger(+key)&&chains[+key])lastStory=+key;
 const top=add(rel,'div','netTop'),intro=add(top,'div','netIntro');add(intro,'h1','','知识关系图');
 const description={story:'从一个例子开始，每次看懂一条联系。',local:'选一个知识点，看看它和什么有关。',list:'输入熟悉的词，找出相关的例子。',all:list.length+' 个知识点 · '+allEdges.length+' 条关系'};
 add(intro,'small','',description[mode]);
 const tabs=add(top,'nav','netTabs');tabs.setAttribute('aria-label','查看关系的方式');
 for(const [id,caption,path,symbol] of [['story','跟着案例学','/story/'+lastStory,'route'],['local','看知识点','/local/'+pinned,'target'],['list','查找关系','/list','search'],['all','完整关系图','/all','orbit']]){
  const a=link(tabs,caption,'#/graph'+path);a.prepend(ic(symbol));a.dataset.mode=id;if(id===mode)a.setAttribute('aria-current','page');
 }
 if(mode==='local')neighborhood();
 if(mode==='story')storyPage(lastStory);
 if(mode==='list')edgeList();
 if(mode==='all')wholeGraph(part==='node'&&get(key)?key:null,part==='edge'?allEdges[+key]:null);
}
// A keyboard-friendly picker keeps long course lists out of the working area.
function chooseNode(p,active,fn,label='搜索知识点'){
 const wrap=add(p,'div','nodeFinder'),field=add(wrap,'input','pick'),listbox=add(wrap,'div','nodeResults');
 wrap.prepend(ic('search'));field.type='search';field.placeholder=label;field.setAttribute('aria-label',label);field.autocomplete='off';
 listbox.hidden=true;let value=active||'';
 const set=id=>{value=id;field.value=graphTitle(id);listbox.hidden=true};
 if(active)set(active);
 function close(){listbox.hidden=true;field.value=value?graphTitle(value):''}
 const pick=n=>{set(n.id);field.blur();fn(n.id)};
 function results(showAll=false){
  listbox.replaceChildren();listbox.hidden=false;
  const text=showAll?'':field.value.trim().toLowerCase();
  const rank=n=>{
   const name=n.title.toLowerCase();
   if(!text||name===text)return 0;
   if(name.startsWith(text))return 1;
   if(name.includes(text))return 2;
   return n.terms.some(t=>t[0].toLowerCase().includes(text))?3:4
  };
  const items=list.map(n=>[n,rank(n)]).filter(([,r])=>r<4).sort((a,b)=>a[1]-b[1]).map(([n])=>n);
  for(const n of items){
   const b=button(listbox,n.title,()=>pick(n),'nodeResult');
   add(b,'small','',connections(n.id).length+' 条联系')
  }
  if(!items.length)add(listbox,'p','empty','没有匹配的知识点，换个关键词试试。');
  listbox.scrollTop=0
 }
 field.onfocus=()=>{field.select();results(true)};field.oninput=()=>results();field.onclick=()=>{if(listbox.hidden)results(true)};
 wrap.onfocusout=e=>{if(!wrap.contains(e.relatedTarget))close()};
 listbox.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
 wrap.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'&&!listbox.hidden){e.stopPropagation();e.preventDefault();field.focus();close();return}
  if(listbox.hidden)return;
  const entries=[field,...listbox.querySelectorAll('button')];
  if(e.key==='Enter'&&e.target===field){e.preventDefault();entries[1]?.click()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();entries[(entries.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+entries.length)%entries.length].focus()}
 };
 return {set value(id){if(id)set(id);else{value='';close()}}}
}
function relationStrip(parent,e,quotes){
 const strip=add(parent,'div','relationStrip'+(quotes?'':' simple'));
 for(const [index,id] of [e.from,e.to].entries()){
  if(index){
   const arrow=add(strip,'div','linkVerb');
   add(arrow,'span','',e.verb);add(arrow,'i').setAttribute('aria-hidden','true');
  }
  const tile=link(strip,'',url(id),'conceptTile');tile.setAttribute('aria-label',(quotes?quotes[index]+'，':'')+'学习'+graphTitle(id));
  const head=add(tile,'div','conceptHead');
  const name=add(head,'span','',graphTitle(id));name.prepend(ic('book'));
  head.append(ic('diagonal'));
  if(quotes)add(tile,'b','sceneWords',quotes[index]);
 }
}
function storyPage(i){
 const c=chains[i],links=pathEdges(c),guide=c.guide,count=links.length;
 const frame=add(rel,'section','journey'),rail=add(frame,'nav','caseRail');
 rail.setAttribute('aria-label','选择案例');
 const title=add(rail,'h2','','选择案例');add(title,'small','',chains.length+' 个');
 const choices=add(rail,'div','stories');
 chains.forEach((ch,j)=>{
  const a=link(choices,'','#/graph/story/'+j);add(a,'span','storyNo',two(j+1));add(a,'b','',ch.title);a.append(ic('arrow'));
  if(i===j)a.setAttribute('aria-current','page');
 });
 const select=selectBox(rail,'切换案例',chains.map((ch,j)=>[j,two(j+1)+'　'+ch.title]),i,j=>location.hash='/graph/story/'+j);
 select.classList.add('changeStory');
 const body=add(frame,'div','storyPanel');
 const top=add(body,'div','storyTitle');
 add(top,'h2','',guide?.question||c.title);
 add(top,'p','sceneIntro',guide?.setup||c.intro);
 const meter=add(body,'div','storyCount'),label=add(meter,'span'),way=add(meter,'div','stepStrip');
 const controls=add(meter,'button','textBtn','看完整过程');
 const overview=add(body,'div','storyOverview');overview.hidden=true;
 const stage=add(body,'section','stage');stage.setAttribute('aria-live','polite');stage.setAttribute('aria-atomic','true');
 const foot=add(body,'div','beats');
 const note=add(foot,'small','','点卡片读对应课程');note.prepend(ic('pointer'));
 const nav=add(foot,'div','beatActions');
 const prev=button(nav,'上一步',()=>render(step-1),'btn','back');
 const next=button(nav,'',()=>render(step===count-1?0:step+1),'stepNext');
 const extra=add(body,'div','stepData');
 const explainFold=add(extra,'details');add(explainFold,'summary','','查看原理与例子');const deeper=add(explainFold,'div','deeper');
 const showAll=link(extra,'在全图中查看','','textBtn');showAll.prepend(ic('orbit'));
 let step=caseStep.get(i)||0;
 function toggle(open){
  overview.hidden=!open;controls.setAttribute('aria-expanded',String(open));
  controls.replaceChildren(ic('outline'),open?'收起过程':'看完整过程')
 }
 toggle(false);controls.onclick=()=>toggle(overview.hidden);
 add(overview,'p','',c.intro);
 const path=add(overview,'div','pathRows');
 const dots=[],jumps=[];
 links.forEach((e,j)=>{
  const dot=button(way,'',()=>render(j),'stepDot');
  dot.title='第 '+(j+1)+' 步　'+graphTitle(e.from)+' → '+graphTitle(e.to);dot.setAttribute('aria-label',dot.title);dots.push(dot);
  const jump=button(path,'',()=>{toggle(false);render(j);controls.focus({preventScroll:true});meter.scrollIntoView({block:'nearest'})},'chEdge');
  add(jump,'span','',two(j+1));add(jump,'b','',graphTitle(e.from));add(jump,'small','',e.verb+' →');add(jump,'b','',graphTitle(e.to)+(c.path.slice(0,j+1).includes(e.to)?' ↩':''));
  jumps.push(jump)
 });
 add(overview,'p','caution',c.limit);
 function render(j){
  if(j<0||j>=count)return;
  step=j;caseStep.set(i,j);const e=links[j],last=j===count-1;
  label.textContent='第 '+(j+1)+' / '+count+' 步';
  for(const [k,b] of dots.entries()){
   b.setAttribute('aria-pressed',String(k===j));b.classList.toggle('passed',k<j);jumps[k].setAttribute('aria-pressed',String(k===j))
  }
  stage.replaceChildren();
  relationStrip(stage,e,guide?.captions.slice(j,j+2));
  const tip=add(stage,'div','stepTip');
  const cap=add(tip,'b','',guide?'为什么会这样？':'举个例子');cap.prepend(ic('idea'));
  add(tip,'p','plainReason',guide?guide.notes[j]:e.example);
  if(!guide)add(tip,'p','',e.why);
  if(last){const limit=add(stage,'div','endNote');add(limit,'b','','记住这一点');add(limit,'p','',c.limit)}
  prev.disabled=!j;
  next.replaceChildren(last?'再看一遍':'下一步',ic(last?'restart':'next'));
  explainFold.open=false;deeper.replaceChildren();explain(deeper,e);
  showAll.href='#/graph/edge/'+e.i;
  if(!guide)explainFold.querySelector('summary').textContent='关联课程与出处';
  const localTab=rel.querySelector('[data-mode=local]');pinned=e.from;localTab.href='#/graph/local/'+e.from;
 }
 render(step);
}
const localEdge=new Map();
function neighborhood(){
 const n=get(pinned),edges=connections(n.id).sort((a,b)=>Number(b.to===n.id)-Number(a.to===n.id));
 const top=add(rel,'div','localTop');
 chooseNode(top,null,v=>location.hash='/graph/local/'+v,'换一个知识点');
 const full=link(top,'在全图中定位','#/graph/node/'+pinned,'btn');full.prepend(ic('orbit'));
 const grid=add(rel,'section','focusGrid'),side=add(grid,'div','focusRail'),main=add(grid,'div','focusDetail');
 add(side,'small','','当前知识点');const title=add(side,'h2','',n.title);link(title,'读这节课',url(n.id),'textBtn').append(ic('diagonal'));
 const mobile=selectBox(side,'选择一条联系',edges.map(e=>[e.i,graphTitle(e.from)+' → '+graphTitle(e.to)]),localEdge.get(pinned)??edges[0].i,value=>show(allEdges[+value]));
 mobile.classList.add('changeEdge');
 const buttons=[];
 for(const [field,cap] of [['to','哪些知识点连到这里？'],['from','从这里还能看到什么？']]){
  const group=edges.filter(e=>e[field]===n.id);if(!group.length)continue;
  const nav=add(side,'div','nearGroup');add(nav,'h3','',cap);
  for(const e of group){
   const id=field==='from'?e.to:e.from;
   const b=button(nav,'',()=>show(e),'nearCard');
   add(b,'span','',graphTitle(id));add(b,'small','',e.verb);b.append(ic('arrow'));buttons.push([b,e])
  }
 }
 main.setAttribute('aria-live','polite');
 function show(edge){
  localEdge.set(pinned,edge.i);mobile.value=edge.i;
  for(const [b,e] of buttons)b.setAttribute('aria-pressed',String(edge===e));
  main.replaceChildren();add(main,'h3','','这两个知识点怎么连起来？');
  relationStrip(main,edge);
  add(main,'b','miniLabel','先看例子');add(main,'p','eg',edge.example);
  add(main,'b','miniLabel','为什么有关');add(main,'p','why',edge.why);
  const other=edge.from===n.id?edge.to:edge.from;
  const related=chains.findIndex(c=>pathEdges(c).includes(edge));
  const nav=add(main,'div','focusNav');
  link(nav,'继续看「'+graphTitle(other)+'」的联系','#/graph/local/'+other,'btn').append(ic('next'));
  if(related>=0){
   const a=link(nav,'看这一步的案例','#/graph/story/'+related,'caseLink');
   a.onclick=()=>caseStep.set(related,pathEdges(chains[related]).indexOf(edge))
  }
  link(nav,'在全图中查看','#/graph/edge/'+edge.i,'caseLink');
  const matching=chains.filter(c=>c.path.includes(n.id));
  if(matching.length){const sub=add(main,'div','caseLinks');add(sub,'small','','相关案例');for(const c of matching)link(sub,c.title,'#/graph/story/'+chains.indexOf(c))}
 }
 show(allEdges[localEdge.get(pinned)]||edges[0])
}
function edgeList(){
 const bar=add(rel,'div','edgeFilters');
 const q=add(bar,'input','pick');q.type='search';q.placeholder='搜索知识点、关系或例子';q.setAttribute('aria-label',q.placeholder);q.value=queryText;
 const types=selectBox(bar,'关系类型',[['','全部类型'],...kinds.map(k=>[k,k])],queryKind,v=>{queryKind=v;renderEdges()});
 const clear=button(bar,'清空筛选',()=>{q.value=queryText=types.value=queryKind='';renderEdges();q.focus()},'mini');
 const label=add(rel,'div','searchCounts');label.setAttribute('aria-live','polite');
 const body=add(rel,'div','edgeList');
 function renderEdges(){
  body.replaceChildren();const term=queryText.trim().toLowerCase();
  const filtered=allEdges.filter(e=>(!queryKind||e.kind===queryKind)&&[graphTitle(e.from),graphTitle(e.to),e.verb,e.kind,e.why,e.example].join(' ').toLowerCase().includes(term));
  label.textContent='找到 '+filtered.length+' 条联系，点标题查看例子和原因。';
  clear.disabled=!queryText&&!queryKind;
  for(const e of filtered){
   const li=add(body,'details','itemEdge');li.style.setProperty('--edge',colorFor(e.kind));
   const desc=add(li,'summary','resultPair');add(desc,'b','',graphTitle(e.from));add(desc,'span','',e.verb+' →');add(desc,'b','',graphTitle(e.to));desc.append(ic('arrow'));
   const content=add(li,'div','answer');
   add(content,'b','miniLabel','举个例子');add(content,'p','',e.example);add(content,'b','miniLabel','为什么有关');add(content,'p','',e.why);
   const nav=add(content,'div','focusNav');
   for(const k of [e.from,e.to])link(nav,'读「'+graphTitle(k)+'」',url(k),'caseLink');
   link(nav,'在全图中查看','#/graph/edge/'+e.i,'caseLink')
  }
  if(!filtered.length)add(body,'p','empty','没有找到这条联系，试试更短的关键词，或清空筛选。')
 }
 q.oninput=()=>{queryText=q.value;renderEdges()};renderEdges()
}

// Keep the network independent of tree visibility. Curves connect at the label borders.
let board;const shapesCache=new Map();
const boxFor=id=>{let [x,y,w]=board.points[id];return {x,y,w:w/2,h:16}};
// Draw long connections through visible corners when a single curve would cross a label.
function detour(a,b,avoid,port,offset){
 const gap=7+offset,sites=[a,b],minX=Math.min(a.x,b.x)-205,maxX=Math.max(a.x,b.x)+205,minY=Math.min(a.y,b.y)-125,maxY=Math.max(a.y,b.y)+125;
 const obstacles=avoid.filter(o=>o.x+o.w>minX&&o.x-o.w<maxX&&o.y+o.h>minY&&o.y-o.h<maxY);
 for(const o of obstacles)for(const sx of [-1,1])for(const sy of [-1,1]){
  const x=o.x+sx*(o.w+gap),y=o.y+sy*(o.h+gap);
  if(x>3&&x<board.w-3&&y>3&&y<board.h-3)sites.push({x,y})
 }
 function clear(u,v){
  const dx=v.x-u.x||.000001,dy=v.y-u.y||.000001;
  for(const o of obstacles){
   const x1=(o.x-o.w-5-u.x)/dx,x2=(o.x+o.w+5-u.x)/dx;
   const y1=(o.y-o.h-5-u.y)/dy,y2=(o.y+o.h+5-u.y)/dy;
   if(Math.max(0,Math.min(x1,x2),Math.min(y1,y2))<Math.min(1,Math.max(x1,x2),Math.max(y1,y2)))return false
  }
  return true
 }
 const len=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);
 const dist=sites.map(()=>Infinity),done=new Set(),prev=[];dist[0]=0;
 while(true){
  let best=Infinity,k=-1;
  sites.forEach((p,i)=>{if(!done.has(i)&&dist[i]+len(p,b)<best){best=dist[i]+len(p,b);k=i}});
  if(k<0)return '';
  if(k===1)break;
  done.add(k);
  for(let j=1;j<sites.length;j++){
   if(done.has(j))continue;
   const alt=dist[k]+len(sites[k],sites[j])+8;
   if(alt<dist[j]&&clear(sites[k],sites[j])){dist[j]=alt;prev[j]=k}
  }
 }
 const route=[b];for(let k=prev[1];k;k=prev[k])route.unshift(sites[k]);route.unshift(a);
 route[0]=port(a,route[1],1.5);route[route.length-1]=port(b,route[route.length-2],3);
 const pt=o=>o.x+' '+o.y,around=(u,v)=>{const f=Math.min(.32,6/len(u,v));return pt({x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f})};
 let path='M'+pt(route[0]);
 for(let i=1;i<route.length-1;i++){const o=route[i];path+=' L'+around(o,route[i-1])+' Q'+pt(o)+' '+around(o,route[i+1])}
 return path+' L'+pt(route[route.length-1])
}

function bezier(e){
 if(shapesCache.has(e.i))return shapesCache.get(e.i);
 const a=boxFor(e.from),b=boxFor(e.to),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 const avoid=list.filter(n=>n.id!==e.from&&n.id!==e.to).map(n=>boxFor(n.id));
 function port(s,c,pad){
  const vx=c.x-s.x,vy=c.y-s.y;
  const t=Math.min(s.w/Math.abs(vx),s.h/Math.abs(vy))+pad/Math.hypot(vx,vy);
  return {x:s.x+vx*t,y:s.y+vy*t}
 }
 let result,score=1e9;
 const multi=allEdges.some(r=>r.from===e.to&&r.to===e.from);
 const bends=multi?[27,43,65,94,132,178]:[10,-12,28,-30,54,-56,84,-86,118,-120,156,-158,210,-210];
 for(const bend of bends){
  const c={x:(a.x+b.x)/2-bend*dy/d,y:(a.y+b.y)/2+bend*dx/d};
  const u=port(a,c,1.5),v=port(b,c,3);
  const point=t=>({x:(1-t)*(1-t)*u.x+2*t*(1-t)*c.x+t*t*v.x,y:(1-t)*(1-t)*u.y+2*t*(1-t)*c.y+t*t*v.y});
  let cost=Math.abs(bend)*.04,delta=Math.min(.09,4/d);
  for(let t=0;t<=1;t+=delta){
   const p=point(t);
   if(p.x<7||p.y<7||p.x>board.w-7||p.y>board.h-7)cost+=500;
   for(const q of avoid){
    const h=Math.abs(p.y-q.y)-q.h,w=Math.abs(p.x-q.x)-q.w;
    if(w<4&&h<4)cost+=40;
    else if(w<10&&h<10)cost+=.25;
   }
  }
  if(cost<score){
   result='M'+u.x+' '+u.y+' Q'+c.x+' '+c.y+' '+v.x+' '+v.y;score=cost;
  }
  if(cost<1)break
 }
 if(score>=30){
  if(multi){
   const middle={x:(a.x+b.x)/2+dy*16/d,y:(a.y+b.y)/2-dx*16/d,w:13,h:13};
   result=detour(a,b,[...avoid,middle],port,e.i%4)||detour(a,b,avoid,port,e.i%4)||result
  }else result=detour(a,b,avoid,port,e.i%4)||result
 }
 shapesCache.set(e.i,result);return result
}
function wholeGraph(initialId,initialEdge){
 const dimensions=matchMedia('(max-width:735px) and (min-height:611px)');
 const desired=dimensions.matches?D.portraitLayout:D.layout;
 if(desired!==board){shapesCache.clear();board=desired}
 const tools=add(rel,'div','gTools'),legend=add(tools,'div','legend'),jump=add(tools,'div','nodePicker');
 const locate=chooseNode(jump,null,id=>{if(id)selectNode(id)},'搜知识点，放大查看');
 const resetFocus=button(jump,'回到全图',()=>filter(''),'mini','fit');resetFocus.hidden=true;
 const panel=add(rel,'div','workspace'),surface=add(panel,'div','surface'),side=add(panel,'aside','inspector');
 // Distribute nodes into free space without resizing letters or altering the original data.
 function sizeBoard(){
  const w=surface.clientWidth-12,h=surface.clientHeight-16;
  if(w<=0||h<=0)return false;
  const unit=Math.min(w/desired.w,h/desired.h);
  const factorX=Math.min(2.7,w/unit/desired.w),factorY=Math.min(1.8,h/unit/desired.h);
  if(Math.abs(board.w-desired.w*factorX)<2&&Math.abs(board.h-desired.h*factorY)<2)return false;
  board={w:desired.w*factorX,h:desired.h*factorY,points:{}};
  for(const [id,[px,py,pw]] of Object.entries(desired.points))board.points[id]=[px*factorX,py*factorY,pw];
  shapesCache.clear();return true
 }
 sizeBoard();
 surface.tabIndex=0;surface.setAttribute('aria-label','完整知识关系图。拖动平移，滚轮缩放，点知识点或箭头看说明。');side.hidden=true;
 const screen=svg('svg',{class:'networkSvg',role:'group','aria-label':'有向知识关系'}),defs=svg('defs',{}),g=svg('g',{});
 surface.append(screen);screen.append(defs,g);
 const allLines=svg('g',{}),allTags=svg('g',{});g.append(allLines,allTags);
 const badge=add(surface,'div','graphTip');badge.hidden=true;
 const bottom=add(rel,'div','gBottom');
 const netHint=innerWidth<=735?'双指缩放 · 拖动平移 · 点线看原因':'点名称只看与它有关的线，点箭头读例子。';
 const hint=add(bottom,'div','gHint','点名称只看与它有关的线，点箭头读例子。');
 const act=add(bottom,'div','zoomControl');

 const lines=[],tags=new Map(),filters=new Map();
 let chosenNode,chosenEdge,kind='',x=0,y=0,scale=1,fitScale=1,width,height;
 const minus=button(act,'',()=>zoom(.8),'iconBtn','minus');minus.setAttribute('aria-label','缩小关系图');
 const slider=add(act,'input','zoomRange');slider.type='range';slider.min=1;slider.max=400;slider.setAttribute('aria-label','关系图缩放比例');slider.oninput=()=>zoom(slider.valueAsNumber/100/scale);
 const plus=button(act,'',()=>zoom(1.25),'iconBtn','plus');plus.setAttribute('aria-label','放大关系图');
 const ratio=button(act,'100%',()=>zoom(1/scale),'percent');ratio.title='原始大小';
 const center=button(act,'',()=>fitNetwork(),'iconBtn','fit');center.setAttribute('aria-label','适应画布');
 const reset=button(legend,'全部类型',()=>filter(''),'kindPick');filters.set('',reset);
 kinds.forEach((kind,j)=>{
  const marker=svg('marker',{id:'head'+j,viewBox:'0 0 10 10',refX:9,refY:5,markerUnits:'userSpaceOnUse',markerWidth:9,markerHeight:9,orient:'auto'});
  marker.append(svg('path',{d:'M0,0 L10,5 L0,10 L2.5,5 Z',fill:colorFor(kind)}));defs.append(marker);
  const b=button(legend,kind,()=>filter(b.getAttribute('aria-pressed')==='true'?'':kind),'kindPick');b.style.setProperty('--edge',colorFor(kind));b.title=allEdges.filter(e=>e.kind===kind).length+' 条'+kind+'关系';
  filters.set(kind,b)
 });
 function tooltip(e,msg){
  if(e.pointerType==='touch'||fingers.size>0)return;
  const r=surface.getBoundingClientRect();badge.hidden=false;badge.textContent=msg;
  badge.style.left=Math.max(3,Math.min(r.width-badge.offsetWidth-5,e.clientX-r.left+10))+'px';
  badge.style.top=Math.max(3,Math.min(r.height-badge.offsetHeight-5,e.clientY-r.top-44))+'px';
 }
 function bind(el,label,action){
  el.setAttribute('tabindex','0');el.setAttribute('role','button');el.setAttribute('aria-label',label);
  el.addEventListener('pointermove',ev=>tooltip(ev,label));
  el.addEventListener('pointerleave',()=>badge.hidden=true);
  el.addEventListener('click',ev=>{ev.stopPropagation();if(!blockClick){badge.hidden=true;action()}});
  el.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();action()}})
 }
 for(const e of allEdges){
  const h=svg('g',{class:'netEdge','data-edge':e.i}),path=bezier(e);
  h.style.setProperty('--edge',colorFor(e.kind));
  const line=svg('path',{class:'shaft',d:path,'marker-end':'url(#head'+kinds.indexOf(e.kind)+')'});
  h.append(line,svg('path',{d:path,class:'hit'}));allLines.append(h);
  bind(h,graphTitle(e.from)+'　'+e.verb+' → '+graphTitle(e.to),()=>selectEdge(e));lines.push(h)
 }
 const priority=lines.slice().map(el=>[el,el.querySelector('path').getTotalLength()]).sort((a,b)=>b[1]-a[1]).map(p=>p[0]);
 for(const el of priority)allLines.append(el);
 for(const n of list){
  const {x:cx,y:cy,w}=boxFor(n.id),el=svg('g',{class:'netNode'+(n.depth<2?' origin':''),transform:'translate('+cx+','+cy+')','data-key':n.id});
  color(el,n.hue);if(n===root)el.classList.add('rootNode')
  const rect=svg('rect',{x:-w,y:-16,width:w*2,height:32,rx:10});
  const text=svg('text',{x:n.depth<2?0:6,y:5.1,'text-anchor':'middle'});text.textContent=n.title;
  el.append(rect);
  if(n.depth>=2)el.append(svg('circle',{cx:-w+13,cy:0,r:3.5,fill:'var(--c)'}));
  el.append(text);allTags.append(el);tags.set(n.id,el);
  el.addEventListener('pointerenter',ev=>{
   if(ev.pointerType!=='mouse'||chosenEdge||chosenNode||fingers.size)return;
   const connected=new Set([n.id]);
   for(const e of allEdges){
    const lit=(!kind||kind===e.kind)&&(e.from===n.id||e.to===n.id);
    if(lit){connected.add(e.from);connected.add(e.to)}
    lines[e.i].classList.toggle('muted',!lit);
    lines[e.i].classList.toggle('trace',lit);
   }
   tags.forEach((t,id)=>t.classList.toggle('muted',!connected.has(id)))
  });
  el.addEventListener('pointerleave',untrace);
  bind(el,n.title+' · '+connections(n.id).length+' 条关系',()=>selectNode(n.id));
 }
 function untrace(){
  for(const el of [...lines,...tags.values()])el.classList.remove('muted','trace')
 }
 function paintNet(){
  g.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
  ratio.textContent=Math.round(scale*100)+'%';showScale(slider,scale)
 }
 function zoom(mult,px=width/2,py=height/2){
  const next=Math.max(fitScale*.6,Math.min(slider.max/100,scale*mult));
  x=px-(px-x)*next/scale;y=py-(py-y)*next/scale;scale=next;paintNet()
 }
 function fitNetwork(){
  width=surface.clientWidth;height=surface.clientHeight;
  if(!width||!height)return;
  if(sizeBoard()){
   tags.forEach((el,id)=>{const a=boxFor(id);el.setAttribute('transform','translate('+a.x+','+a.y+')')});
   allEdges.forEach(e=>{const d=bezier(e);lines[e.i].querySelectorAll('path').forEach(el=>el.setAttribute('d',d))});
  }
  scale=fitScale=Math.min(Math.max(1.5,width/1060),(width-12)/board.w,(height-16)/board.h);
  slider.max=Math.max(400,Math.round(fitScale*220));
  slider.min=Math.max(1,Math.round(fitScale*60));x=(width-board.w*scale)/2;y=(height-board.h*scale)/2;paintNet()
 }
 function lineSet(node,edge){
  untrace();resetFocus.hidden=!(node||edge||kind);
  const near=new Set(),strong=new Set();
  if(node)near.add(node);
  for(const e of allEdges){
   const relLine=lines[e.i],valid=!kind||kind===e.kind;
   const active=valid&&(edge?e===edge:node?e.from===node||e.to===node:true);
   relLine.classList.toggle('hidden',!valid);relLine.classList.toggle('dim',valid&&!active);
   const hot=!!(active&&(edge||node||kind));
   relLine.classList.toggle('selected',hot);
   if(active){near.add(e.from);near.add(e.to)}
   if(hot){strong.add(e.i);allLines.append(relLine)}
  }
  tags.forEach((el,id)=>{el.classList.toggle('dim',!near.has(id));el.classList.toggle('main',id===node||!!(edge&&near.has(id)));el.classList.toggle('lit',near.has(id)&&!!(node||edge||kind))});
  if(!node&&!edge&&!kind)for(const el of priority)allLines.append(el);
  filters.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===kind)));
  hint.textContent=node?'高亮 '+strong.size+' 条直接关系 · 点空白回到全图':edge?'箭头表示所选的关系方向，具体含义见说明':kind?kind+' · '+strong.size+' 条关系 · '+near.size+' 个知识点':netHint;
 }
 function filter(value){
  kind=value;clearPanel()
 }
 function clearPanel(){
  chosenNode=chosenEdge=null;locate.value='';side.hidden=true;panel.classList.remove('withInspector');
  lineSet(null,null);fitNetwork();
  if(location.hash.startsWith('#/graph/node/')||location.hash.startsWith('#/graph/edge/'))history.replaceState(null,'','#/graph/all');previousGraph=location.hash;
 }
 function begin(caption){
  const opening=side.hidden;
  side.hidden=false;side.replaceChildren();panel.classList.add('withInspector');
  const top=add(side,'div','insHead');add(top,'small','',caption);
  button(top,'×',clearPanel,'closeInfo').setAttribute('aria-label','关闭关系说明');
  side.scrollTop=0;badge.hidden=true;
  if(opening)fitNetwork()
 }
 function selectNode(id){
  kind='';pinned=id;chosenNode=id;chosenEdge=null;locate.value=id;
  rel.querySelector('.netTabs [data-mode=local]').href='#/graph/local/'+id;
  const n=get(id);begin('知识点 · '+connections(id).length+' 条直接关联');
  lineSet(id,null);color(side,n.hue);add(side,'h2','',n.title);add(side,'p','',n.goal);
  const buttons=add(side,'div','insLinks');link(buttons,'读完整课',url(id),'primary');link(buttons,'逐条看联系','#/graph/local/'+id,'btn');
  for(const [s,caption] of [['to','哪些知识点连到这里'],['from','从这里还能看到']]){
   const group=allEdges.filter(e=>e[s]===id);if(!group.length)continue;
   add(side,'h3','',caption+' · '+group.length);
   for(const e of group){
    const b=button(side,'',()=>selectEdge(e),'nearEdge');b.style.setProperty('--edge',colorFor(e.kind));
    add(b,'b','',graphTitle(e.from)+' → '+graphTitle(e.to));add(b,'small','',e.verb);add(b,'span','',e.why);
   }
  }
  focusSelection();
  history.replaceState(null,'','#/graph/node/'+id);previousGraph=location.hash;
 }
 function selectEdge(e){
  kind='';chosenNode=null;chosenEdge=e;locate.value='';
  begin('关系说明 · '+(e.i+1)+' / '+allEdges.length);lineSet(null,e);explain(side,e);
  const sub=chains.filter(ch=>pathEdges(ch).includes(e));
  if(sub.length){add(side,'h3','','在案例中理解');for(const c of sub){const i=chains.indexOf(c);const a=link(side,c.title+' →','#/graph/story/'+i,'caseLink');a.onclick=()=>caseStep.set(i,pathEdges(c).indexOf(e))}}
  button(side,'查看起点的全部关系',()=>selectNode(e.from),'mini');
  focusSelection();
  history.replaceState(null,'','#/graph/edge/'+e.i);previousGraph=location.hash
 }
 function focusSelection(){
  if(!chosenEdge&&!chosenNode)return;
  width=surface.clientWidth;height=surface.clientHeight;
  if(width<530&&chosenNode){
   const p=boxFor(chosenNode);scale=1;x=width/2-p.x*scale;y=height/2-p.y*scale;paintNet()
  }else if(chosenEdge){
   const e=chosenEdge,a=boxFor(e.from),b=boxFor(e.to);
   const r=lines[e.i].querySelector('path').getBBox();
   const left=Math.min(a.x-a.w,b.x-b.w,r.x),right=Math.max(a.x+a.w,b.x+b.w,r.x+r.width);
   const top=Math.min(a.y-16,b.y-16,r.y),bottom=Math.max(a.y+16,b.y+16,r.y+r.height);
   scale=Math.min(Math.max(1.52,fitScale*1.25),(width-28)/(right-left),(height-26)/(bottom-top));
   x=width/2-(left+right)*scale/2;y=height/2-(top+bottom)*scale/2;paintNet()
  }else if(chosenNode){
   const group=[chosenNode,...connections(chosenNode).map(e=>e.from===chosenNode?e.to:e.from)].map(boxFor);
   const l=Math.min(...group.map(v=>v.x-v.w)),r=Math.max(...group.map(v=>v.x+v.w));
   const t=Math.min(...group.map(v=>v.y-v.h)),b=Math.max(...group.map(v=>v.y+v.h));
   scale=Math.min(Math.max(1.33,fitScale*1.25),(width-70)/(r-l),(height-70)/(b-t));x=(width-(l+r)*scale)/2;y=(height-(t+b)*scale)/2;paintNet()
  }

 }
 graphEscape=()=>{if(chosenNode||chosenEdge||kind){filter('');return true}return false};
 const fingers=new Map();let last,blockClick=false;
 function gesture(){
  const [v,w]=[...fingers.values()];
  return w?{x:(v.x+w.x)/2,y:(v.y+w.y)/2,d:Math.hypot(v.x-w.x,v.y-w.y)}:v
 }
 function at(e){const r=surface.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 surface.onwheel=e=>{e.preventDefault();badge.hidden=true;const p=at(e);zoom(Math.exp(-Math.max(-150,Math.min(e.deltaY*(e.deltaMode?20:1),150))*.0028),p.x,p.y)};
 surface.onpointerdown=e=>{
  if(e.button!==0)return;
  if(!fingers.size)blockClick=false;
  badge.hidden=true;fingers.set(e.pointerId,at(e));last=gesture();
 };
 surface.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,at(e));const now=gesture();
  if(!blockClick&&!now.d&&Math.hypot(now.x-last.x,now.y-last.y)<5)return;
  blockClick=true;
  surface.setPointerCapture(e.pointerId);
  x+=now.x-last.x;y+=now.y-last.y;
  if(now.d&&last.d)zoom(now.d/last.d,now.x,now.y);else paintNet();
  last=now
 };
 function end(e){fingers.delete(e.pointerId);last=gesture();if(!fingers.size)setTimeout(()=>blockClick=false,0)}
 surface.onpointerup=end;surface.onpointercancel=end;surface.onlostpointercapture=end;
 surface.onclick=()=>{if(!blockClick&&(chosenNode||chosenEdge))clearPanel()};
 surface.onkeydown=e=>{
  const a={ArrowUp:[0,32],ArrowDown:[0,-32],ArrowLeft:[32,0],ArrowRight:[-32,0]}[e.key];
  if(a){e.preventDefault();x+=a[0];y+=a[1];paintNet()}
  if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(.8);
 };
 lineSet(null,null);fitNetwork();
 if(initialId)selectNode(initialId);else if(initialEdge)selectEdge(initialEdge);
 const ob=new ResizeObserver(()=>{if(width!==surface.clientWidth||height!==surface.clientHeight){fitNetwork();focusSelection()}});ob.observe(surface);
 function rotate(){onRoute()}
 dimensions.addEventListener('change',rotate);
 cleanupGraph=()=>{ob.disconnect();dimensions.removeEventListener('change',rotate)};
}
