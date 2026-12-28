'use strict';
const $=id=>document.getElementById(id);
const D=JSON.parse($('map-data').textContent);
const list=D.nodes,root=list[0],nodes=new Map(list.map(n=>[n.id,n]));
const get=id=>nodes.get(id),canvas=$('canvas'),world=$('world');
const paint=['#ff7878','#fca457','#de8fe3','#ff8a64','#b592fa','#f67fa7'].map(c=>[c,c+'14',c+'62','#fafafa']);
const shapes={
 diagonal:'M6 18 18 6M7 6h11v11',
 idea:'M9 18h6m-5 4h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7',
 restart:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 orbit:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10.5 7.6l-4 7.8M13.5 7.6l4 7.8M8 18h8',
 outline:'M4 6h.1M4 12h.1M4 18h.1M9 6h12M9 12h12M9 18h12',
 next:'M4 12h16M14 6l6 6-6 6',

 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17M15 5v17',
 search:'M16 16l5 5M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0',
 route:'M7 5h9a4 4 0 1 1 0 8H8a3 3 0 1 0 0 6h8M7 5a2.4 2.4 0 1 1-4.8 0A2.4 2.4 0 0 1 7 5M16 16l4 3-4 3',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6z',
 layers:'M2 7l10-5 10 5-10 5-10-5M2 12l10 5 10-5M2 17l10 5 10-5',
 chat:'M5 17a9 9 0 1 1 5 3L3 22zM8 9h8m-8 4h5',
 flask:'M8 3h8M10 3v7L4 19q-1 2 1 2h14q2 0 1-2l-6-9V3M8 14h8',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a8 7 0 0 1 16 0M17 5a4 4 0 0 1 0 7m2 3q3 2 3 6',
 flag:'M5 22V4c5-4 9 4 15 0v11c-6 4-10-4-15 0',
 book:'M12 6c-3-3-6-3-10-3v16c5 0 7 0 10 2 3-2 5-2 10-2V3c-4 0-7 0-10 3v15',
 target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 11v2',
 arrow:'M9 5l7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',fit:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M9 9h6v6H9z',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',expand:'M3 9V3h6M15 3h6v6M3 15v6h6m12-6v6h-6',
 fold:'M4 9h5V4m6 0v5h5m-16 6h5v5m6 0v-5h5',
 pointer:'M4 3l6 18 3-8 8-3zM14 14l6 6',
 network:'M6 12h5M11 12V5h6m-6 7v7h6M6 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 check:'M4 13l5 5L20 6',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z'
};
function svg(name,attrs){const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el}
function ic(key){
 const el=svg('svg',{class:'ico',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 el.append(svg('path',{d:Object.hasOwn(shapes,key)?shapes[key]:shapes.book}));return el;
}

document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(ic(el.dataset.icon)));
$('subject').textContent=D.title;
function add(p,tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;p.append(el);return el}
function button(p,txt,fn,cls='btn',key){const b=add(p,'button',cls,txt);if(key)b.prepend(ic(key));b.onclick=fn;return b}
function link(p,txt,href,cls){const el=add(p,'a',cls,txt);el.href=href;return el}
const url=id=>'#/lesson/'+id;
function color(el,index=0){paint[index%paint.length].forEach((v,i)=>el.style.setProperty(['--c','--soft','--stroke','--dark'][i],v))}
list.forEach((n,i)=>{n.pos=i;n.children=[];n.depth=n.parent?get(n.parent).depth+1:0;if(n.parent)get(n.parent).children.push(n.id)});
const branches=root.children.map(get);
const symbols=['compass','layers','chat','flask','users','flag'];
branches.forEach((n,i)=>{n.hue=i;n.icon=n.icon||symbols[i%symbols.length];n.dir=i<Math.ceil(branches.length/2)?-1:1});
list.filter(n=>n.depth>1).forEach(n=>{n.hue=get(n.parent).hue;n.dir=get(n.parent).dir});
const depth=Math.max(...list.map(n=>n.depth));
if(depth<=2)$('level2').hidden=true;
if(depth<=1)document.querySelector('.levels').hidden=true;
$('summary').textContent=branches.length+' 章 · '+list.length+' 节课';
const chapter=$('chapter'),indexBox=$('index');
branches.forEach(n=>add(chapter,'option','',n.title).value=n.id);
const storeKey='study-map:'+location.pathname+':'+D.title,readKey=storeKey+':view:fluid';
let toastId;
function note(txt){$('toast').textContent=txt;$('toast').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,2400)}
function load(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function write(key,obj){try{localStorage.setItem(key,JSON.stringify(obj))}catch{if(key===storeKey)note('当前浏览器不允许保存，进度仅本次有效。')}}
const old=load(storeKey),done=new Set(list.filter(n=>old.learned?.includes(n.id)).map(n=>n.id)),completed=new Set(D.steps.filter(s=>old.steps?.includes(s.do)).map(s=>s.do));
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const two=i=>String(i).padStart(2,'0');
function headingBlock(parent,title,desc=''){
 const h=add(parent,'div','titleBlock');
 add(h,'h1','',title);if(desc)add(h,'p','',desc);
 return h
}
function progress(){
 document.querySelectorAll('[data-count]').forEach(el=>{
  const count=el.dataset.count==='courses'?done.size:completed.size;
  const max=el.dataset.count==='courses'?list.length:D.steps.length;
  const pct=100*count/max,prev=parseFloat(el.dataset.now||'0');
  const val=el.querySelector('.value'),ratio=el.querySelector('.ratio');
  const track=el.querySelector('.track');
  track.setAttribute('aria-valuenow',count);track.firstChild.style.width=pct+'%';
  cancelAnimationFrame(el.frame);
  function render(num){
   el.dataset.now=num;val.textContent=Math.round(num);ratio.textContent=Math.round(num*100/max)+'%';
  }
  if(!el.dataset.now||count===prev||reduceMotion.matches)render(count);
  else{
   const start=performance.now();
   const tick=t=>{const f=Math.min(1,Math.max(0,(t-start)/360));render(prev+(count-prev)*(1-(1-f)**3));if(f<1)el.frame=requestAnimationFrame(tick)};
   el.frame=requestAnimationFrame(tick)
  }
 })
}
function meterCard(p,kind){
 const courses=kind==='courses',total=courses?list.length:D.steps.length;
 const box=add(p,'section','meter');box.dataset.count=kind;
 const title=add(box,'div','meterTitle');add(title,'h2','',courses?'学习进度':'练习进度');
 add(title,'span','ratio');
 const line=add(box,'div','meterNum');add(line,'b','value');add(line,'span','','/ '+total+(courses?' 节课':' 个练习'));
 const bar=add(box,'div','track');add(bar,'div');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',total);
 bar.setAttribute('aria-label',courses?'已学完课程':'已完成练习');progress()
}
// Contour lines stay behind the live card content at every width.
function wave(p){
 const art=svg('svg',{class:'wave',viewBox:'0 0 220 200',fill:'none','aria-hidden':'true'});
 for(let i=0;i<32;i++){
  const t=i/31;
  art.append(svg('path',{d:'M '+(54+144*t)+' -30 C '+(240+70*t)+' '+(12+117*t)+' '+(18-90*t)+' '+(92+102*t)+' 245 '+(118+93*t),stroke:'#fff','stroke-width':.9,opacity:.48-.18*t}))
 }
 p.prepend(art)
}
function feature(parent,cap,title,description,action,href){
 const box=add(parent,'section','feature');wave(box);
 add(box,'span','featLabel',cap);add(box,'h2','',title);
 if(description)add(box,'p','',description);
 const a=link(box,action,href,'launch');a.append(ic('next'));return box
}
// The short route is an on-ramp. The rest of the syllabus stays in tree order.
const introSet=new Set(D.steps.map(s=>s.at)),introIds=[...introSet];
const courseOrder=[...introIds.map(get),...list.filter(n=>!introSet.has(n.id))];
function recommended(){
 const recent=get(old.last);
 return (recent&&!done.has(recent.id)?recent:null)||courseOrder.find(n=>!done.has(n.id))||root
}
function roadmap(parent,next){
 const phases=[];
 for(const s of D.steps){
  const name=s.phase||get(s.at).title;
  if(!phases.length||phases.at(-1).name!==name)phases.push({name,ids:[]});
  const group=phases.at(-1);if(!group.ids.includes(s.at))group.ids.push(s.at);
 }
 const plan=add(parent,'section','plan');
 const top=add(plan,'div','planHead');add(top,'h2','','入门顺序');
 link(top,'看学习计划','#/guide').append(ic('arrow'));
 const track=add(plan,'ol','steps');
 const current=phases.findIndex(phase=>phase.ids.some(id=>!done.has(id)));
 const start=phases.length<=5?0:Math.max(0,Math.min((current<0?phases.length:current)-1,phases.length-5));
 phases.slice(start,start+5).forEach((group,j)=>{
  const i=start+j,unfinished=group.ids.find(id=>!done.has(id));
  const target=group.ids.includes(next.id)?next.id:(unfinished||group.ids[0]);
  const row=add(track,'li');
  const a=link(row,'',url(target),'stepLink'+(unfinished?'':' studied'));
  if(i===current)a.setAttribute('aria-current','step');
  add(a,'span','stepIndex',unfinished?i+1:'✓');
  add(a,'b','',group.name);
  add(a,'small','',!unfinished?'学完了':group.ids.length+' 节');
  a.title='打开「'+get(target).title+'」';
 });
}
function dashboard(){
 const side=$('studySide');side.replaceChildren();
 const box=$('courseProgress');box.replaceChildren();meterCard(box,'courses');
 const next=recommended(),fresh=!viewed.size&&!done.size&&!completed.size,finished=done.size===list.length;
 const cap=finished?'全部学完了':fresh?'从这里开始':next.id===old.last?'上次学到':'接下来学';
 feature(side,cap,next.title,next.role,finished?'复习课程':fresh?'开始学习':'继续学习',url(next.id));
 roadmap(side,next)
}
function save(){
 write(storeKey,{learned:[...done],viewed:[...viewed],steps:[...completed],last:old.last});
 progress()
}
for(const a of document.querySelectorAll('#mast a[href="#/"]')){
 a.addEventListener('click',()=>{mapY=0;if(activeMap)window.scrollTo(0,0)})
}
function setFull(active){
 document.body.classList.toggle('fullscreen',active);
 const b=$('full');b.setAttribute('aria-pressed',String(active));b.replaceChildren(ic(active?'fold':'expand'));
 b.title=active?'退出大图（Esc）':'放大画布';b.setAttribute('aria-label',b.title);
 if(activeMap){draw();fit();lastW=canvas.clientWidth;lastH=canvas.clientHeight}
}
$('full').onclick=()=>setFull(!document.body.classList.contains('fullscreen'));

const compact=()=>canvas.clientWidth<640;
const keysFor=level=>list.filter(n=>n.children.length&&n.depth<level).map(n=>n.id);
const mobileMap=matchMedia('(max-width:719px)');
const saved=load(readKey);
if(saved.mobile!==mobileMap.matches){delete saved.open;delete saved.focused;delete saved.k}
mobileMap.addEventListener('change',()=>{
 if(!focused)openSet=new Set(keysFor(mobileMap.matches?1:2));
 ready=false;
 if(activeMap){draw();fit()}
});
let focused=branches.some(n=>n.id===saved.focused)?saved.focused:'';
chapter.value=focused;
let portrait=false,narrow=false,stacked=false;
let openSet=new Set(Array.isArray(saved.open)?saved.open:keysFor(mobileMap.matches?1:2)),tx=0,ty=0,k=1,bounds,chosen=saved.chosen,activeMap=false,saveTimer;
openSet.add(root.id);
function persist(){if(!activeMap||!canvas.clientWidth)return;write(readKey,{mobile:mobileMap.matches,focused,open:[...openSet],tx,ty,k,w:canvas.clientWidth,h:canvas.clientHeight,chosen})}
function showScale(range,k){
 const pct=Math.round(k*100);range.value=pct;
 range.setAttribute('aria-valuetext',pct+'%');
 range.style.setProperty('--fill',(range.valueAsNumber-Number(range.min))/(Number(range.max)-Number(range.min))*100+'%')
}
$('zoomRange').oninput=e=>zoomBy(e.target.valueAsNumber/100/k);
function paintWorld(){
 showScale($('zoomRange'),k);
 const help=document.querySelector('.hint span:last-child');
 help.textContent=k<.76?'选一章放大看':'点 + 看下一级';
 world.style.transform='translate('+tx+'px,'+ty+'px) scale('+k+')';
 $('zoom').textContent=Math.round(k*100)+'%';clearTimeout(saveTimer);saveTimer=setTimeout(persist,160);
}
const shown=n=>openSet.has(n.id)?(n===root&&focused?[get(focused)]:n.children.map(get)):[];
const ctx=document.createElement('canvas').getContext('2d');
function measure(text,size){ctx.font='600 '+size+'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';return Math.ceil(ctx.measureText(text).width+text.length*.38)}
function point(n){
 const el=add($('points'),'div','node '+(n.depth===0?'hub':n.depth===1?'major':'leaf'));
 el.dataset.id=n.id;
 color(el,n.hue);
 el.style.cssText+=';left:'+n.x+'px;top:'+n.y+'px;width:'+n.w+'px;height:'+n.h+'px';
 el.classList.toggle('last',chosen===n.id);
 el.classList.toggle('complete',done.has(n.id));el.classList.toggle('read',viewed.has(n.id));
 const a=link(el,'',url(n.id),'nodeTitle');
 a.title='进入「'+n.title+'」 · '+visitLabel(n);a.setAttribute('aria-label',a.title);
 if(!n.depth){if(D.badge&&D.badge!==n.title)add(a,'span','badge',D.badge)}
 else if(n.depth===1)add(a,'span','mark').append(ic(n.icon));
 else if(done.has(n.id))a.append(ic('check'));
 add(a,'span','txt',n.title);
 if(n.children.length&&n.depth){
  const expanded=openSet.has(n.id),toggle=button(el,'',()=>branch(n),'switch',expanded?'minus':'plus');
  if(portrait)toggle.style.top=n.y<0?'-16px':'calc(100% + 16px)';else toggle.style[n.dir<0?'left':'right']='-13px';toggle.title=(expanded?'收起':'展开')+n.title+' · '+n.children.length+' 个子节点';
  toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-expanded',String(expanded));
 }
}
function wire(n,p){
 const dir=n.dir,pad=p.depth?14:0,start=p.x+dir*(p.w/2+pad),end=n.x-dir*n.w/2;
 const d=(end-start)*.5;
 const path='M '+start+' '+p.y+' C '+(start+d)+' '+p.y+' '+(end-d)+' '+n.y+' '+end+' '+n.y;
 $('wires').append(svg('path',{d:path,stroke:paint[n.hue%paint.length][0],'stroke-width':n.depth===1?2:1.25,opacity:n.depth===1?.91:.64,fill:'none','stroke-linecap':'round'}));
}
// A vertical connected tree keeps long labels and taps at their natural size on a phone.
function drawTree(){
 function row(parent,n){
  const section=add(parent,'div','limb');color(section,n.hue);
  const line=add(section,'div','node '+(!n.depth?'hub':n.depth===1?'major':'leaf'));
  line.dataset.id=n.id;line.classList.toggle('last',chosen===n.id);
  const a=link(line,'',url(n.id),'nodeTitle');
  if(n.depth<2)a.append(ic(n.icon||'network'));
  add(a,'span','txt',n.title);
  if(done.has(n.id))add(a,'span','checked','✓');
  if(n.depth&&n.children.length){
   const opened=openSet.has(n.id);
   const b=button(line,'',()=>branch(n),'switch',opened?'minus':'plus');
   b.setAttribute('aria-expanded',String(opened));b.setAttribute('aria-label',(opened?'收起':'展开')+n.title);
  }else a.append(ic('arrow'));
  const kids=shown(n);
  if(kids.length){const sub=add(section,'div','limbs');for(const kid of kids)row(sub,kid)}
 }
 row($('tree'),root);
}
function draw(initial=false){
 $('tree').replaceChildren();$('points').replaceChildren();$('wires').replaceChildren();
 stacked=mobileMap.matches&&!document.body.classList.contains('fullscreen');
 $('tree').hidden=!stacked;world.hidden=stacked;
 canvas.classList.toggle('stacked',stacked);
 canvas.style.removeProperty('--need');
 canvas.tabIndex=stacked?-1:0;
 $('bottom').hidden=stacked;
 const visible=[],small=compact(),g=small?13:6;
 const main=shown(root);
 const maxDepth=focused?Math.max(...list.filter(n=>n.hue===get(focused).hue).map(n=>n.depth)):depth;
 for(const [id,level] of [['fold',1],['level2',2],['expand',maxDepth]]){
  const same=list.every(n=>!n.children.length||(focused&&n.depth&&n.hue!==get(focused).hue)||openSet.has(n.id)===(n.depth<level));
  $(id).setAttribute('aria-pressed',String(same));
 }
 portrait=!focused&&small&&branches.length<=6&&!branches.some(n=>openSet.has(n.id));
 narrow=(canvas.clientWidth<=1070||focused&&canvas.clientWidth<1170)&&!portrait;
 canvas.classList.toggle('portrait',portrait);canvas.classList.toggle('narrow',narrow);
 if(stacked){document.querySelector('.hint span:last-child').textContent='点 + 看下一级';drawTree();return}
 function size(n){
  const depth=n.depth;
  n.w=depth===0?Math.max(145,measure(n.title,19)+(narrow?24:35),measure(D.badge||'',15)+34):
    depth===1?Math.max(narrow?111:124,measure(n.title,16)+(narrow?43:54)):Math.max(narrow?85:93,measure(n.title,14)+(narrow?23:31));
  n.h=depth===0?79:depth===1?51:depth===2?33:32;
  const kids=shown(n);kids.forEach(size);
  n.bh=Math.max(n.h,kids.reduce((sum,c)=>sum+c.bh,0)+Math.max(0,kids.length-1)*g);
 }
 size(root);root.x=0;root.y=0;visible.push(root);
 function place(parent,kids,space){
  const height=kids.reduce((sum,n)=>sum+n.bh,0)+Math.max(0,kids.length-1)*space;
  let y=parent.y-height/2;
  for(const n of kids){
   n.y=y+n.bh/2;n.x=parent.x+n.dir*(parent.w/2+n.w/2+(n.depth===1?(narrow?32:64):(narrow?36:52)));
   visible.push(n);place(n,shown(n),g);
   y+=n.bh+space;
  }
 }
 if(portrait){
  root.w=Math.max(root.w,198);root.h=102;
  const boxWidth=Math.max(107,...branches.map(n=>measure(n.title,17)+17));
  for(const d of [-1,1]){
   const row=branches.filter(n=>n.dir===d);
   row.forEach((n,i)=>{
    n.w=boxWidth;n.h=90;n.x=(i-(row.length-1)/2)*(n.w+12);n.y=d*158;visible.push(n);
    $('wires').append(svg('path',{d:'M 0 '+d*50+' C 0 '+d*99+' '+n.x+' '+d*86+' '+n.x+' '+d*113,stroke:paint[n.hue%paint.length][0],'stroke-width':2.6,opacity:.8,fill:'none'}))
   })
  }
 }else for(const d of [-1,1])place(root,main.filter(n=>n.dir===d),small?38:21);
 // Allocate horizontal and vertical whitespace independently. Never stretch the text.
 const extent=()=>({
  l:Math.min(...visible.map(n=>n.x-n.w/2-(n.children.length?23:0))),
  r:Math.max(...visible.map(n=>n.x+n.w/2+(n.children.length?23:0))),
  t:Math.min(...visible.map(n=>n.y-n.h/2)),b:Math.max(...visible.map(n=>n.y+n.h/2))
 });
 bounds=extent();
 if(!portrait){
  const w=canvas.clientWidth,full=document.body.classList.contains('fullscreen');
  const rawW=bounds.r-bounds.l,rawH=bounds.b-bounds.t;
  const maxScale=Math.max(1.16,Math.min(1.38,w/900),w/1060);
  // Deep trees may extend down the page. The fullscreen view always fits the entire tree.
  const widthBudget=w-Math.max(22,w*.055);
  if(initial&&!full&&!focused&&depth>1&&widthBudget/rawW<.78){
   openSet=new Set(keysFor(1));return draw()
  }
  const minScale=Math.min(widthBudget/rawW,Math.max(.91,w/1650));
  if(!full)canvas.style.setProperty('--need',Math.ceil(rawH*minScale+28)+'px');
  const h=canvas.clientHeight,heightBudget=h-24;
  const scale=Math.max(.035,Math.min(maxScale,widthBudget/rawW,heightBudget/rawH));
  const extraX=Math.max(0,widthBudget/scale-rawW);
  const extraY=Math.max(0,heightBudget/scale*(visible.length<=4 ? .62 : .90)-rawH);
  const xs=visible.map(n=>n.x),ys=visible.map(n=>n.y);
  const spanX=Math.max(...xs)-Math.min(...xs),spanY=Math.max(...ys)-Math.min(...ys);
  const padding=Math.min(44,extraX*.15);
  for(const n of visible){
   n.w+=padding;
   if(spanX)n.x*=1+(extraX-padding)/spanX;
   if(spanY)n.y*=1+extraY/spanY;
  }
  bounds=extent();bounds.scale=Math.min(scale,widthBudget/(bounds.r-bounds.l),heightBudget/(bounds.b-bounds.t));
  for(const n of visible)if(n.parent)wire(n,get(n.parent));
 }
 visible.forEach(point);
}
function fit(){
 lastW=canvas.clientWidth;lastH=canvas.clientHeight;
 if(stacked)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const {l,r,t,b}=bounds;
 if(portrait){
  k=Math.max(.06,Math.min(1.46,(w-22)/(r-l-46),(h-12)/(b-t+52)));tx=w/2;ty=h/2-2;paintWorld();return;
 }
 k=Math.max(.035,bounds.scale);
 $('zoomRange').max=Math.max(330,Math.round(k*220));
 tx=w/2-(l+r)*k/2;ty=h/2-(t+b)*k/2;paintWorld();
}
function focusNode(n){
 lastW=canvas.clientWidth;lastH=canvas.clientHeight;
 if(stacked){$('tree').querySelector('[data-id="'+n.id+'"]')?.scrollIntoView({block:'center'});return}
 canvas.scrollIntoView({block:'center'});
 k=Math.max(k,compact()?1:.92);
 tx=canvas.clientWidth/2-n.x*k;ty=(canvas.clientHeight)/2-n.y*k;paintWorld()
}
function branch(n){
 const row=canvas.querySelector('[data-id="'+n.id+'"]');
 const top=row?.getBoundingClientRect().top;
 if(openSet.has(n.id))openSet.delete(n.id);else openSet.add(n.id);
 draw();fit();persist();
 if(stacked){
  const line=$('tree').querySelector('[data-id="'+n.id+'"]');
  if(top!=null)window.scrollBy(0,line.getBoundingClientRect().top-top);
  line.querySelector('button')?.focus({preventScroll:true})
 }else if(!document.body.classList.contains('fullscreen')){
  const line=$('points').querySelector('[data-id="'+n.id+'"]');
  if(line&&top!=null&&canvas.clientHeight>innerHeight*.8)window.scrollBy(0,line.getBoundingClientRect().top-top);
  line?.scrollIntoView({block:'nearest'});
  line?.querySelector('button')?.focus({preventScroll:true});
 }
}
function zoomBy(r,x=canvas.clientWidth/2,y=(canvas.clientHeight)/2){
 const next=Math.max(.035,Math.min(Number($('zoomRange').max)/100,k*r));tx=x-(x-tx)*next/k;ty=y-(y-ty)*next/k;k=next;paintWorld();
}
$('minus').onclick=()=>zoomBy(1/1.2);$('plus').onclick=()=>zoomBy(1.2);$('zoom').onclick=()=>zoomBy(1/k);
$('fit').onclick=fit;
function setLevel(level){
 openSet=new Set(keysFor(level));draw();fit();persist()
}
$('fold').onclick=()=>setLevel(1);
$('level2').onclick=()=>setLevel(2);
$('expand').onclick=()=>setLevel(Infinity);
function focusChapter(id){
 focused=id;chapter.value=id;
 openSet=new Set(keysFor(id?Infinity:mobileMap.matches?1:2));
 if(!activeMap){ready=false;mapY=0;forceFit=true;location.hash='/';return}
 draw();fit();persist();
}
chapter.onchange=()=>focusChapter(chapter.value);
canvas.addEventListener('wheel',e=>{if(stacked||!(e.ctrlKey||e.metaKey||document.body.classList.contains('fullscreen')))return;e.preventDefault();zoomBy(Math.exp(-Math.max(-230,Math.min(230,e.deltaY*(e.deltaMode?16:1)))*(e.ctrlKey?.008:.002)),e.clientX-canvas.getBoundingClientRect().left,e.clientY-canvas.getBoundingClientRect().top)},{passive:false});
const touches=new Map();
let p0,moved=false,block=false;
function touchState(){
 let [a,b]=[...touches.values()];if(!a)return;
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.hypot(a.x-b.x,a.y-b.y)}:a;
}
function xy(e){return {x:e.clientX-canvas.getBoundingClientRect().left,y:e.clientY-canvas.getBoundingClientRect().top}}
canvas.addEventListener('pointerdown',e=>{
 if(stacked||e.button!==0)return;
 if(!touches.size){moved=false;block=false}
 if(!e.target.closest('a,button'))canvas.setPointerCapture(e.pointerId);
 touches.set(e.pointerId,xy(e));p0=touchState();
});
canvas.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,xy(e));const p=touchState();
 if(!moved&&!p.dist&&Math.hypot(p.x-p0.x,p.y-p0.y)<5)return;
 moved=true;block=true;canvas.classList.add('grabbing');if(!canvas.hasPointerCapture(e.pointerId))canvas.setPointerCapture(e.pointerId);
 tx+=p.x-p0.x;ty+=p.y-p0.y;
 if(p.dist&&p0.dist)zoomBy(p.dist/p0.dist,p.x,p.y);else paintWorld();p0=p;
});
function end(e){touches.delete(e.pointerId);p0=touchState();if(!touches.size){canvas.classList.remove('grabbing');setTimeout(()=>block=false,0)}}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,end);
canvas.addEventListener('click',e=>{if(block){e.preventDefault();e.stopPropagation()}},true);
canvas.onkeydown=e=>{if(e.target!==canvas)return;if(stacked)return;if(e.key==='+'||e.key==='=')zoomBy(1.2);if(e.key==='-')zoomBy(1/1.2);const d={ArrowUp:[0,40],ArrowDown:[0,-40],ArrowLeft:[40,0],ArrowRight:[-40,0]}[e.key];if(d){e.preventDefault();tx+=d[0];ty+=d[1];paintWorld()}};
const viewed=new Set((old.viewed||[]).filter(id=>nodes.has(id)));
const page=$('lesson'),drafts=new Map();
function siblings(n){return n.parent?get(n.parent).children:root.children}
function trail(n){const path=[];while(n){path.unshift(n);n=get(n.parent)}return path}
function openOutline(){
 closeSearch();
 const box=$('outline');box.replaceChildren();
 const stats=Array.from({length:depth},(_,i)=>list.filter(n=>n.depth===i+1).length+' 个'+(['一级分支','二级专题','三级知识点'][i]||'第 '+(i+1)+' 级节点'));
 $('indexCount').textContent='共 '+list.length+' 节课（含导入课） · 已学 '+done.size+' 节';
 add(box,'small','indexInfo',stats.join(' · '));
 function row(n,p){
  const wrap=add(p,'div',n.depth===1?'chapterBlock':'treeRow');
  if(n.depth===1)color(wrap,n.hue);
  const entry=add(wrap,'div','entry'),a=link(entry,'',url(n.id));
  a.title=n.goal;
  if(n.depth===1)a.prepend(ic(n.icon));
  else if(!n.depth)a.prepend(ic('network'));
  add(a,'span','indexName',n.title);
  if(done.has(n.id))add(a,'span','checked','✓');
  if(n.id===chosen)a.setAttribute('aria-current','page');
  a.onclick=()=>{indexBox.close();if(location.hash===url(n.id))scrollTo(0,0)};
  if(n.depth===1)button(entry,'聚焦本章',()=>{indexBox.close();focusChapter(n.id)},'focusBtn','fit');
  else add(entry,'small','num',String(n.pos+1).padStart(2,'0'));
  if(n.children.length){
   const sub=add(wrap,'div',n.depth===0?'roots':'subtree');
   for(const id of n.children)row(get(id),sub);
  }
 }
 row(root,box);
 indexBox.showModal();box.scrollTop=0;
 box.querySelector('[aria-current]')?.scrollIntoView({block:'center'});
}
$('indexBtn').onclick=openOutline;$('indexClose').onclick=()=>indexBox.close();
indexBox.onclick=e=>{if(e.target===indexBox&&e.clientX<indexBox.getBoundingClientRect().left)indexBox.close()};
function crumbs(n){
 const path=add(page,'nav','crumb');const back=lessonOrigin.startsWith('#/graph')?['返回关系图',lessonOrigin]:lessonOrigin==='#/guide'?['返回计划','#/guide']:lessonOrigin==='#/catalog'?['返回全部课程','#/catalog']:['返回导图','#/'];
 link(path,...back).prepend(ic('back'));
 for(const t of n?trail(n):[root]){add(path,'span','','/');link(path,t.title,url(t.id))}

}
function sourceBox(body,refs,all=false){
 if(!refs?.length)return;
 if(!all)add(body,'h2','','延伸阅读');
 const ul=add(body,'ul','source');
 for(const i of refs){const s=D.sources[i-1],li=add(ul,'li');if(s.url){const a=link(li,s.title,s.url);a.target='_blank';a.rel='noopener noreferrer'}else li.textContent=s.title}
}
function selfTest(body,n){
 add(body,'p','',n.test[0]);
 const details=add(body,'details','selfcheck');add(details,'summary','','查看参考答案与理由');add(details,'p','',n.test[1]);
}
const practiceDrafts=new Map();
function practice(body,n){
 add(body,'p','do',n.practice);
 if(n.sheet)sheet(body,n);
 if(!n.sheet){
  const draft=add(body,'textarea','try');draft.rows=3;draft.autocomplete='off';draft.spellcheck=false;
  draft.placeholder='先写下你的判断和理由，再看示范。';draft.setAttribute('aria-label','我的练习答案');
  const mirror=add(body,'div','printOnly');draft.value=practiceDrafts.get(n.id)||'';mirror.textContent=draft.value;
  draft.oninput=()=>{practiceDrafts.set(n.id,draft.value);mirror.textContent=draft.value};
  add(body,'small','noPrint','可选填。草稿仅在本次打开期间保留，刷新或关闭后清空。');
 }
 const result=add(body,'details','solution');
 add(result,'summary','','对照示范作答与检查标准');
 add(result,'p','sample',n.solution);add(result,'b','','怎样算掌握');add(result,'p','criteria',n.criterion)
}
function quiz(body,n){
 const box=add(body,'div','checkArea noPrint');
 const printed=add(body,'div','printOnly');
 n.quiz.forEach(([q,options,ans,why])=>{
  add(printed,'h3','',q);
  options.forEach((text,i)=>add(printed,'p','',String.fromCharCode(65+i)+'　'+text));
  add(printed,'p','','参考答案　'+String.fromCharCode(65+ans)+'。'+why);
 });
 let i=0;
 function show(){
  box.replaceChildren();
  const [prompt,choices,ans,why]=n.quiz[i];add(box,'small','',n.quiz.length===1?'情境判断 · 选一项看解析':'随堂练习　'+(i+1)+' / '+n.quiz.length);add(box,'h3','',prompt);
  const row=add(box,'div','row choices');const info=add(box,'p','result','选择一项查看解析。');info.setAttribute('role','status');
  const next=button(box,'下一题 →',()=>{i=(i+1)%n.quiz.length;show()},'mini');next.hidden=true;
  choices.forEach((c,j)=>button(row,String.fromCharCode(65+j)+'　'+c,e=>{
   [...row.children].forEach((b,index)=>{b.className=index===ans?'primary':index===j?'btn incorrect':'btn';b.setAttribute('aria-pressed',String(index===j))});
   info.textContent=(ans===j?'答对了。':'更合适的选项是 '+String.fromCharCode(65+ans)+'。')+why;
   next.hidden=false;if(i===n.quiz.length-1)next.textContent='重新练习';
  }));
 }show();
}
function sheet(body,n){
 const draftsHere=drafts.get(n.id)||[];drafts.set(n.id,draftsHere);
 add(body,'h2','','练习记录表');const controls=add(body,'div','row noPrint');
 const a=button(controls,'看示例',()=>mode(false)),b=button(controls,'自己试填',()=>mode(true));
 const note=add(body,'small','noPrint','示例为虚构情境。填写内容只留在本次打开的页面中，刷新或关闭会丢失。需要保留可在试填时打印或存为 PDF。');
 const rows=n.sheet.map(([field,hint,example],i)=>{
  const block=add(body,'div','sheetRow');add(block,'b','',i+1+'　'+field);add(block,'small','',hint);
  const ex=add(block,'p','',example),area=add(block,'textarea'),mirror=add(block,'div','printOnly');
  area.setAttribute('aria-label',field);area.rows=2;area.autocomplete='off';area.spellcheck=false;area.value=draftsHere[i]||'';mirror.textContent=area.value;
  area.oninput=()=>{mirror.textContent=area.value;draftsHere[i]=area.value};
  return {ex,area,mirror}
 });
 function mode(own){a.className=own?'btn':'primary';b.className=own?'primary':'btn';for(const r of rows){r.ex.hidden=own;r.area.hidden=!own;r.mirror.hidden=!own}}
 mode(false);
}
function visitLabel(n){return done.has(n.id)?'已学完':viewed.has(n.id)?'看过了':'还没学'}
function sideList(box,n){
 add(box,'h3','',n.parent?'同一组的课':'各章导读');
 for(const key of siblings(n)){
  const t=get(key),a=link(box,'',url(key),'sideLink'+(key===n.id?' active':''));
  a.title=visitLabel(t);add(a,'span','',done.has(key)?'✓':viewed.has(key)?'◉':'○');a.append(t.title);
 }
 add(box,'small','footnote','○ 未读　◉ 看过　✓ 已学完');
}
function detail(n){
 viewed.add(n.id);old.last=n.id;save();
 color(page,n.hue);crumbs(n);
 const layout=add(page,'div','layout'),body=add(layout,'article','paper'),side=add(layout,'aside','aside');
 const tag=add(body,'div','tag');add(tag,'span','mark').append(ic(n.depth?branches[n.hue].icon:'network'));
 const intro=introIds.indexOf(n.id);
 tag.append(intro>=0?'入门课 '+(intro+1)+' / '+introIds.length:n.depth?branches[n.hue].title+' · '+(n.depth===1?'章节导读':n.depth===2?'专题':'知识点'):'课程总览');
 add(body,'h1','',n.title);add(body,'p','lead',n.role);
 const outlets=add(body,'div','lessonOut noPrint');
 link(outlets,'看知识联系','#/graph/local/'+n.id).prepend(ic('orbit'));
 link(outlets,'在导图中看','#/find/'+n.id).prepend(ic('target'));

 const goal=add(body,'div','goal');add(goal,'b','','本课目标').prepend(ic('target'));add(goal,'p','',n.goal);
 const navbox=add(layout,'nav','asideBox inLesson');layout.prepend(navbox);navbox.setAttribute('aria-label','本课目录');add(navbox,'h3','','本课目录');
 const mob=add(body,'nav','tocMobile noPrint');mob.setAttribute('aria-label','本课快速跳转');
 const anchors=[];
 function heading(name){
  const number='0'+(anchors.length+1),h=add(body,'h2','sectionTitle',name);h.prepend(Object.assign(document.createElement('span'),{textContent:number}));
  const b=button(navbox,number+'　'+name,()=>h.scrollIntoView({block:'start'}),'jump');
  button(mob,['讲解','例子','对比','练习','自测'][anchors.length],b.onclick,'jump');
  anchors.push([h,b]);
 }
 heading('理解原理');
 for(const para of n.lecture.split(/\n/))if(para.trim())add(body,'p','lecture',para);
 const dl=add(body,'dl');
 for(const [t,d] of n.terms){add(dl,'dt','',t);add(dl,'dd','',d)}
 heading('看一个例子');
 const example=add(body,'div','callout case');add(example,'p','',n.example);
 const walk=add(body,'ol','walk');
 n.walk.forEach(([title,text],i)=>{const step=add(walk,'li');add(step,'b','',title);add(step,'p','',text)});
 heading('换个条件再判断');
 add(body,'h3','variant',n.contrast[0]);add(body,'p','',n.contrast[1]);
 const warn=add(body,'div','callout warn');add(warn,'b','','容易混淆');add(warn,'p','',n.pitfall);
 heading('自己练一练');if(n.quiz)quiz(body,n);practice(body,n);
 heading('测一测');selfTest(body,n);
 const takeaway=add(body,'div','callout recap');add(takeaway,'b','','本课要点');add(takeaway,'p','',n.takeaway);
 function markSection(){
  const pos=anchors.filter(([h])=>h.getBoundingClientRect().top<innerHeight*.28).length;
  anchors.forEach(([,b],i)=>b.classList.toggle('current',Math.max(0,pos-1)===i))
 }
 window.onscroll=markSection;markSection();
 if(n.depth)button(navbox,'看本章导图',()=>focusChapter(branches[n.hue].id),'mini','fit');
 if(n.children.length){
  add(body,'h2','','继续深入');const grid=add(body,'div','sublist');
  for(const key of n.children){const t=get(key),a=link(grid,'',url(key));add(a,'b','',t.title+' ↗');add(a,'small','',t.role)}
 }
 sourceBox(body,n.refs);
 for(const task of D.steps.filter(step=>step.at===n.id)){
  const block=add(body,'details','solution taskReview');
  add(block,'summary','','学习计划里的练习');
  add(block,'p','',task.do);add(block,'p','criteria','检查一下　'+task.check);
  const label=add(block,'label','taskCheck'),check=add(label,'input');
  check.type='checkbox';check.checked=completed.has(task.do);label.append('我完成了这项练习');
  check.onchange=()=>{if(check.checked)completed.add(task.do);else completed.delete(task.do);save()};
 }
 const acts=add(body,'div','acts');
 const toggle=button(acts,'',()=>{
  if(done.has(n.id))done.delete(n.id);else done.add(n.id);save();label();toc.replaceChildren();sideList(toc,n);note(done.has(n.id)?'已学完 '+done.size+' / '+list.length+' 节课':'已撤销完成标记');
 },'primary');
 function label(){toggle.textContent=done.has(n.id)?'✓ 已学完 · 撤销':'标记为学完';toggle.setAttribute('aria-pressed',String(done.has(n.id)))}
 label();
 const returnLink=page.querySelector('.crumb a');
 link(acts,returnLink.textContent,returnLink.hash,'btn');button(acts,'打印本课',()=>window.print(),'mini','print');
 const foot=add(body,'div','footer');
 const sequence=courseOrder.indexOf(n);
 for(const dir of [-1,1]){
  const k=courseOrder[sequence+dir];if(!k){add(foot,'span');continue}
  const a=link(foot,'',url(k.id),'neighbor');add(a,'small','',dir<0?'← 上一课':intro>=0&&sequence+1===introIds.length?'继续学各章 →':'下一课 →');add(a,'b','',k.title)
 }
 add(body,'div','footnote',D.scope);
 const toc=add(side,'div','asideBox');sideList(toc,n);
 const related=D.links.filter(l=>[l.from,l.to].includes(n.id));
 if(related.length){
  const box=add(side,'div','asideBox');add(box,'h3','','相关课程');
  link(box,'在关系图中查看这 '+related.length+' 条联系 →','#/graph/local/'+n.id,'caseLink');
  for(const l of related){
   const k=n.id===l.from?l.to:l.from,a=link(box,'',url(k),'edge');
   add(a,'b','',get(k).title+' ↗');add(a,'small','',get(l.from).title+' → '+l.verb+' → '+get(l.to).title);a.title=l.why;
  }
 }
}
let guideY=0,mapY=0;
function guidePage(){
 headingBlock(page,'学习计划','共 '+D.steps.length+' 个练习。做完一项勾一项，和课程分开记录。');
 const grid=add(page,'div','routeGrid'),body=add(grid,'section','tasks'),side=add(grid,'aside','routeSide');
 const next=add(side,'div','nextTask');next.setAttribute('aria-live','polite');
 meterCard(side,'tasks');
 const jump=button(side,'跳到下一项',()=>body.querySelector('.activeTask')?.scrollIntoView({block:'center'}),'btn','target');
 const rows=[];
 function update(){
  const i=D.steps.findIndex(s=>!completed.has(s.do));
  rows.forEach((r,j)=>{r.classList.toggle('activeTask',i===j);r.classList.toggle('checked',completed.has(D.steps[j].do))});
  next.replaceChildren();jump.hidden=i<0;
  if(i>-1){
   const s=D.steps[i];feature(next,'下一步   /   '+two(i+1),get(s.at).title,s.do,'进入课程',url(s.at))
  }else feature(next,'全部完成','走完学习路径','换一个案例，检验自己能不能独立运用。','回顾案例','#/graph/story/0');
 }
 let num=0;
 D.steps.forEach((s,i)=>{
  if(!i||s.phase!==D.steps[i-1].phase){
   const h=add(body,'h2','phase');add(h,'span','',two(++num));h.append(s.phase||'入门练习');
  }
  const row=add(body,'article','routeLine');rows.push(row);
  const check=add(row,'label','checkLabel'),input=add(check,'input');input.type='checkbox';input.checked=completed.has(s.do);input.setAttribute('aria-label','完成练习 '+(i+1)+' '+s.do);
  const tick=add(check,'span','checkTile');tick.append(ic('check'));
  const content=add(check,'span','taskCopy');add(content,'b','',get(s.at).title);add(content,'span','',s.do);
  const below=add(row,'div','taskBelow');
  link(below,'去上课',url(s.at),'caseLink').append(ic('arrow'));
  if(s.chain!=null)link(below,'看例子','#/graph/story/'+s.chain,'caseLink').title=D.chains[s.chain].title;
  const fold=add(row,'details','standard');add(fold,'summary','','怎样算做对');add(fold,'p','',s.check);
  input.onchange=()=>{if(input.checked)completed.add(s.do);else completed.delete(s.do);save();update()}
 });
 update();
 const extra=add(page,'div','extra');
 const bg=add(extra,'details');add(bg,'summary','','学习目标与贯穿案例');add(bg,'p','',D.overview);add(bg,'p','',D.story);
 for(const t of D.anchors){add(bg,'p','',t.term+'（'+t.state+'）　'+t.note);const row=add(bg,'div','row');for(const id of t.at)link(row,get(id).title,url(id),'btn')}
 for(const [label,key] of [['可以稍后再学','later'],['接下来可以问','questions']]){
  const fold=add(extra,'details');add(fold,'summary','',label);const ul=add(fold,'ul');for(const s of D[key])add(ul,'li','',s)
 }
 if(D.sources.length){const fold=add(extra,'details');add(fold,'summary','','全部参考资料 · '+D.sources.length);sourceBox(fold,D.sources.map((s,i)=>i+1),true)}
 add(extra,'p','footnote',D.scope);button(extra,'打印学习路线',()=>window.print(),'mini','print');
 if(guideY)window.scrollTo(0,guideY)
}

/* course modules */
let ready=false,forceFit=false,lessonOrigin='#/',previous='';
function onRoute(){
 window.onscroll=null;
 if(document.body.classList.contains('fullscreen'))setFull(false);
 if(document.body.dataset.view==='guide')guideY=window.scrollY;
 if(document.body.dataset.view==='graph'&&previous)previous=previousGraph||previous;
 if(indexBox.open)indexBox.close();
 const [,kind,id,detailId]=location.hash.split('/');
 if(document.body.dataset.view==='catalog'&&!page.hidden)catalogScroll=window.scrollY;
 graphExit();
 if(activeMap){mapY=window.scrollY;persist()}
 closeSearch();activeMap=false;
 if(kind==='find'&&get(id)){
  history.replaceState(null,'','#/');
 }
 const subject=kind==='lesson'?get(id):null;
 if(subject&&!previous.startsWith('#/lesson/'))lessonOrigin=previous||'#/';
 previous=kind==='find'?'#/':location.hash||'#/';
 const view=subject?'lesson':['guide','catalog','graph'].includes(kind)?kind:'map';
 const isMap=view==='map',network=view==='graph';
 document.body.dataset.view=view;
 $('indexBtn').hidden=!subject;
 searchBox.hidden=view==='catalog';

 for(const tab of $('modes').children){
  if(tab.dataset.view===(subject?'catalog':view))tab.setAttribute('aria-current','page');
  else tab.removeAttribute('aria-current');
 }
 document.body.classList.toggle('map',isMap);
 $('atlas').hidden=!isMap;page.hidden=isMap||network;$('relations').hidden=!network;
 page.replaceChildren();window.scrollTo(0,0);canvas.scrollTop=0;canvas.scrollLeft=0;
 document.title=(subject?subject.title+' · ':isMap?'':({catalog:'全部课程',graph:'知识联系',guide:'学习计划'})[view]+' · ')+D.title;
 if(network){graphPage(id,detailId);return}
 if(!isMap){
  if(subject){chosen=id;detail(subject)}
  else if(view==='catalog')catalogPage();
  else guidePage();
  page.tabIndex=-1;page.focus({preventScroll:true});page.style.outline='none';return
 }
 dashboard();activeMap=true;
 if(kind==='find'&&get(id)){
  if(focused&&get(id).hue!==get(focused).hue)focused=chapter.value='';
  chosen=id;for(const n of trail(get(id)).slice(0,-1))openSet.add(n.id)}
 draw(!ready&&!saved.open&&!forceFit&&kind!=='find');
 if(kind==='find'&&get(id))focusNode(get(id));
 else if(stacked)window.scrollTo(0,mapY);
 else if(!forceFit&&!ready&&saved.w===canvas.clientWidth&&saved.h===canvas.clientHeight&&Number.isFinite(saved.k)&&saved.k>0){tx=saved.tx;ty=saved.ty;k=saved.k;paintWorld()}
 else if(!ready||lastW!==canvas.clientWidth||lastH!==canvas.clientHeight)fit();
 else paintWorld();
 if(!stacked&&kind!=='find'&&mapY)window.scrollTo(0,mapY);
 forceFit=false;ready=true;lastW=canvas.clientWidth;lastH=canvas.clientHeight;
}
let lastW,lastH;
const input=$('search'),searchBox=$('searchBox'),results=$('results');
function closeSearch(){results.hidden=true;searchBox.classList.remove('open');input.value='';input.blur()}
function matchesCourse(n,key){
 return [n.title,n.role,n.goal,n.lecture,...n.terms.flat(),n.example,...n.walk.flat(),...n.contrast,n.pitfall,n.practice,n.solution,n.criterion,n.takeaway,...n.test,...(n.sheet||[]).flat(),...(n.quiz||[]).flat(2)].join(' ').toLowerCase().includes(key)
}
function find(){
 const term=input.value.trim().toLowerCase();results.replaceChildren();results.hidden=false;
 const ranked=list.map(n=>[n,n.title.toLowerCase()===term?-1:n.title.toLowerCase().includes(term)?0:matchesCourse(n,term)?1:2]).filter(([,i])=>i<2).sort((a,b)=>a[1]-b[1]);
 for(const [n] of ranked){const item=link(results,n.title,url(n.id));add(item,'small','',trail(n).slice(0,-1).map(t=>t.title).join(' / ')+'　·　'+visitLabel(n));item.onclick=closeSearch}
 if(!ranked.length)add(results,'p','','没有匹配的课程，试试更短的关键词。')
}
function startSearch(){if(searchBox.hidden){page.querySelector('.catFilter input')?.focus();return}searchBox.classList.add('open');input.focus();find()}
$('searchBtn').onclick=()=>searchBox.classList.contains('open')&&innerWidth<=735?closeSearch():startSearch();
input.onfocus=()=>{searchBox.classList.add('open');find()};input.oninput=find;
searchBox.onfocusout=e=>{if(e.relatedTarget&&!searchBox.contains(e.relatedTarget))closeSearch()};
document.addEventListener('pointerdown',e=>{if(!searchBox.contains(e.target))closeSearch()});
document.addEventListener('keydown',e=>{
 if(e.isComposing||indexBox.open)return;
 if(e.key==='Escape'&&document.body.classList.contains('fullscreen')){setFull(false);return}
 if(e.key==='Escape'&&!$('relations').hidden&&results.hidden&&graphEscape()){e.preventDefault();return}
 if(e.key==='Escape'&&e.target.tagName==='INPUT'&&e.target!==input)return;
 if(e.key==='Escape'){if(!results.hidden)closeSearch();else if(!activeMap&&e.target.tagName!=='TEXTAREA')location.hash='/';return}
 if(e.key==='/'&&document.body.classList.contains('fullscreen'))setFull(false);
 if(e.key==='/'&&!['TEXTAREA','INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();startSearch()}
 if(!results.hidden&&searchBox.contains(e.target)){
  if(e.key==='Enter'&&e.target===input){e.preventDefault();results.querySelector('a')?.click()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();const items=[input,...results.querySelectorAll('a')];items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
  }
 }
});
window.addEventListener('hashchange',onRoute);window.addEventListener('pagehide',persist);
let resizeFrame;
function resizeMap(){
 cancelAnimationFrame(resizeFrame);
 resizeFrame=requestAnimationFrame(()=>{
  if(!activeMap||!canvas.clientWidth||stacked)return;
  if(lastW!==canvas.clientWidth||lastH!==canvas.clientHeight){
   draw();fit();lastW=canvas.clientWidth;lastH=canvas.clientHeight;
  }
 });
}
window.addEventListener('resize',resizeMap);
new ResizeObserver(resizeMap).observe(canvas);
window.addEventListener('beforeprint',()=>{for(const d of page.querySelectorAll('details:not([open])')){d.dataset.auto='1';d.open=true}});
window.addEventListener('afterprint',()=>{for(const d of page.querySelectorAll('details[data-auto]')){d.open=false;delete d.dataset.auto}});
canvas.addEventListener('focusin',e=>{
 if(stacked||!e.target.matches(':focus-visible'))return;
 const el=e.target.closest('.node');if(!el)return;
 const r=el.getBoundingClientRect(),b=canvas.getBoundingClientRect();
 if(r.left<b.left||r.right>b.right||r.top<b.top||r.bottom>b.bottom)focusNode(get(el.dataset.id));
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
onRoute();
