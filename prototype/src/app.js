/* ===== 小工具 ===== */
const $=s=>document.querySelector(s);
const ICON={
 chev:'<path d="m9 6 6 6-6 6"/>',
 star:'<path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.2 5.8L12 16.5 6.8 19.4 8 13.6 3.7 9.6l5.8-.7z"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 all:'<path d="M4 6h16M4 12h16M4 18h10"/>',
 unread:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
 ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
 up:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 rss:'<path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8"/><circle cx="6" cy="18" r="1.3" fill="currentColor"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 eye:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M3 3l18 18M10.6 6a9.5 9.5 0 0 1 1.4-.1C18.5 5.9 22 12 22 12a17 17 0 0 1-3.2 3.9M6.5 7.5A16.6 16.6 0 0 0 2 12s3.5 6.1 10 6.1a9.6 9.6 0 0 0 3.3-.6"/>',
 ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/>',
 warn:'<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.4v.01"/>',
 err:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.3v.01"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
 book:'<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h10"/>',
 undo:'<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/>',
};
function ic(n,cls){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','i'+(cls?' '+cls:''));s.setAttribute('aria-hidden','true');s.innerHTML=ICON[n];return s}
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const k in (attrs||{})){const v=attrs[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')e.style.cssText=v;else e.setAttribute(k,v===true?'':v)}
 for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(c))}return e}
const hue=s=>{let x=0;for(const c of s)x=(x*31+c.codePointAt(0))%360;return x};
const favBg=n=>`hsl(${hue(n)} 52% 38%)`;
const fav=(name)=>h('span',{class:'fav',style:'background:'+favBg(name),'aria-hidden':'true',text:[...name.replace(/^[^\p{L}\p{N}]+/u,'')][0]||'#'});
function ago(hrs){if(hrs<1)return Math.max(1,Math.round(hrs*60))+' 分钟前';if(hrs<24)return Math.round(hrs)+' 小时前';if(hrs<48)return '昨天';return Math.floor(hrs/24)+' 天前'}
let toastT;function toast(msg){const t=$('#toast');t.replaceChildren(ic('ok'),msg);t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}

/* ===== 状态 ===== */
const S={groups:structuredClone(GROUPS),feeds:structuredClone(FEEDS),articles:structuredClone(ARTICLES),
 view:{t:'all',id:null},onlyUnread:false,sel:null,pinned:new Set(),
 hub:{base:'https://rsshub.example.com',key:''},size:17};
const feedOf=id=>S.feeds.find(f=>f.id===id);
const groupOf=id=>S.groups.find(g=>g.id===id);
const unreadOf=fn=>S.articles.filter(a=>a.unread&&fn(a)).length;
function inView(a){const v=S.view;if(v.t==='all')return true;if(v.t==='unread')return a.unread||S.pinned.has(a.id);if(v.t==='starred')return a.starred;
 if(v.t==='feed')return a.f===v.id;if(v.t==='group')return feedOf(a.f)?.g===v.id;return false}
function visible(){return S.articles.filter(a=>inView(a)&&(!S.onlyUnread||a.unread||S.pinned.has(a.id)||a.id===S.sel)).sort((a,b)=>a.h-b.h)}
function viewTitle(){const v=S.view;return v.t==='all'?'全部文章':v.t==='unread'?'未读':v.t==='starred'?'星标':v.t==='feed'?feedOf(v.id).name:groupOf(v.id).name}

/* ===== RSSHub 解析 / 校验 ===== */
function resolveHub(input,base,key){
 const v=(input||'').trim();
 if(!v)return{state:'empty'};
 if(/^rsshub:\/\//i.test(v)){
  const route=v.replace(/^rsshub:\/\//i,'').replace(/^\/+/,'');
  if(!route)return{state:'err',kind:'hub',msg:'rsshub:// 后面还需要路由，例如 rsshub://bilibili/user/video/946974'};
  if(/\s/.test(route)||/[<>"{}|\\^`]/.test(route))return{state:'err',kind:'hub',msg:'路由里有空格或不允许的字符，请检查后再试'};
  const ns=route.split(/[/?#]/)[0];
  if(!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(ns))return{state:'err',kind:'hub',msg:'路由必须以命名空间开头（字母、数字、- 或 _），例如 bilibili、github'};
  const b=validateBase(base);
  if(!b.ok)return{state:'err',kind:'hub',msg:'RSSHub 实例地址无效，请先到「设置」里修正'};
  const url=b.value+'/'+route, shown=url+(key?(route.includes('?')?'&':'?')+'key=••••••':'');
  const only=!route.includes('/');
  return{state:only?'warn':'ok',kind:'hub',url,shown,route,canon:'rsshub://'+route.replace(/\/+$/,'').toLowerCase(),msg:only?'只有命名空间（'+ns+'），多数路由还需要路径，例如 '+ns+'/…':'rsshub:// 地址有效，将通过你的 RSSHub 实例抓取'};
 }
 if(/^https?:\/\//i.test(v)){
  try{const u=new URL(v);if(!u.hostname.includes('.')&&u.hostname!=='localhost')throw 0;
   return{state:u.protocol==='http:'?'warn':'ok',kind:'rss',url:v,shown:v,msg:u.protocol==='http:'?'地址有效，但是 http（未加密）':'普通 RSS / Atom 地址有效'}}catch{return{state:'err',kind:'rss',msg:'这不是一个完整的网址，请检查域名'}}
 }
 return{state:'err',kind:'?',msg:'请输入以 http://、https:// 或 rsshub:// 开头的地址'};
}
function validateBase(s){
 const v=(s||'').trim();
 if(!v)return{ok:false,msg:'请填写 RSSHub 实例地址',state:'err'};
 let u;try{u=new URL(v)}catch{return{ok:false,msg:'不是有效网址，例如 https://rsshub.example.com',state:'err'}}
 if(!/^https?:$/.test(u.protocol))return{ok:false,msg:'只支持 http:// 或 https:// 开头',state:'err'};
 if((u.pathname!=='/'&&u.pathname!=='')||u.search||u.hash)return{ok:false,msg:'只填站点根地址，不要带路径或参数，例如 https://rsshub.example.com',state:'err'};
 const value=u.origin;
 if(u.protocol==='http:'&&!/^(localhost|127\.|192\.168\.|10\.)/.test(u.hostname))return{ok:true,value,state:'warn',msg:'使用 http 会明文传输 ACCESS_KEY，建议改成 https'};
 return{ok:true,value,state:'ok',msg:'地址格式正确'+(value!==v?'（已规范化为 '+value+'）':'')};
}
const scrub=u=>{let hit=false;let o=u.replace(/([?&])(key|token|access_?key|api_?key|code)=[^&#]*(&?)/gi,(m,p,k,a)=>{hit=true;return a?p:''});o=o.replace(/[?&]$/,'');return{url:o,hit}};
const norm=u=>scrub(u.trim()).url.replace(/\/+$/,'').toLowerCase();
function msgBox(kind,text,extra){const m={ok:'ok',warn:'warn',err:'err',info:'info'}[kind]||'info';return h('div',{class:'msg '+m},ic(kind==='ok'?'ok':kind==='warn'?'warn':kind==='err'?'err':'info'),h('span',{text}),extra)}

/* ===== 渲染 ===== */
function render(){
 const ae=document.activeElement, fk=ae&&ae.dataset&&ae.dataset.fk;
 renderSide();renderTimeline();renderReader();
 if(fk){const n=document.querySelector(`[data-fk="${CSS.escape(fk)}"]`);if(n)n.focus({preventScroll:true})}
}
function navBtn(fk,icon,label,count,cur,on){
 return h('button',{class:'navbtn','data-fk':fk,'aria-current':cur?'true':null,onclick:on},icon,h('span',{class:'lbl',text:label}),count?h('span',{class:'cnt',text:String(count)}):null)}
function renderSide(){
 const root=$('#sideScroll'),st=root.scrollTop;root.replaceChildren();
 const v=S.view;
 root.append(h('div',{style:'height:6px'}),
  navBtn('v-all',ic('all'),'全部',0,v.t==='all',()=>setView('all')),
  navBtn('v-unread',ic('unread'),'未读',unreadOf(()=>true),v.t==='unread',()=>setView('unread')),
  navBtn('v-star',ic('star'),'星标',S.articles.filter(a=>a.starred).length,v.t==='starred',()=>setView('starred')));
 root.append(h('div',{class:'sec'},h('span',{text:'订阅源'}),h('span',{class:'sp'}),
  h('button',{class:'ibtn',id:'btnOpml','aria-label':'导入 OPML',title:'导入 OPML','data-fk':'btnOpml',onclick:openOpml},ic('up')),
  h('button',{class:'ibtn',id:'btnAdd','aria-label':'添加订阅',title:'添加订阅','data-fk':'btnAdd',onclick:()=>openAdd()},ic('plus'))));
 for(const g of S.groups){
  const fs=S.feeds.filter(f=>f.g===g.id);
  const n=unreadOf(a=>feedOf(a.f)?.g===g.id);
  const lid='gl-'+g.id;
  root.append(h('div',{class:'grp'},
   h('button',{class:'tog','data-fk':'tog-'+g.id,'aria-expanded':String(g.open),'aria-controls':lid,'aria-label':(g.open?'折叠 ':'展开 ')+g.name,onclick:()=>{g.open=!g.open;render()}},ic('chev')),
   navBtn('g-'+g.id,null,g.name,n,v.t==='group'&&v.id===g.id,()=>setView('group',g.id))));
  const ul=h('ul',{class:'feeds',id:lid,hidden:!g.open});
  for(const f of fs){const c=unreadOf(a=>a.f===f.id);
   ul.append(h('li',{},navBtn('f-'+f.id,fav(f.name),f.name,c,v.t==='feed'&&v.id===f.id,()=>setView('feed',f.id))))}
  if(!fs.length)ul.append(h('li',{class:'help',style:'margin-left:44px',text:'（空分组）'}));
  root.append(ul)}
 root.scrollTop=st;
 $('#hubHost').textContent=new URL(S.hub.base).host;
}
function setView(t,id){S.view={t,id:id||null};S.pinned=new Set();S.sel=null;render();$('#tlScroll').scrollTop=0}
function renderTimeline(){
 $('#tlTitle').replaceChildren(viewTitle());
 const list=visible(),ul=$('#list');ul.replaceChildren();
 const un=list.filter(a=>a.unread).length;
 $('#tlSub').textContent=`${list.length} 篇 · ${un} 篇未读`+(S.view.t==='feed'?' · '+feedOf(S.view.id).url:'');
 $('#fAll').setAttribute('aria-pressed',String(!S.onlyUnread));$('#fUnread').setAttribute('aria-pressed',String(S.onlyUnread));
 $('#markAll').disabled=!un;
 if(!list.length){
  const f=S.view.t==='feed'?feedOf(S.view.id):null;
  ul.append(h('li',{},h('div',{class:'empty'},h('span',{class:'big'},ic(S.view.t==='starred'?'star':f?'rss':'check')),
   h('strong',{text:S.view.t==='starred'?'还没有星标文章':f&&!S.articles.some(a=>a.f===f.id)?'这个订阅源还没有文章':'没有未读文章'}),
   h('span',{text:S.view.t==='starred'?'在阅读区点「星标」，或按 s 键。':f&&!S.articles.some(a=>a.f===f.id)?'演示版不联网抓取；正式版会在这里显示最新文章。':'已经全部读完，去喝杯水吧。'}))));return}
 for(const a of list){
  const f=feedOf(a.f),cur=a.id===S.sel;
  const thumb=a.thumb?h('span',{class:'thumb','aria-hidden':'true',style:`background:hsl(${hue(f.name)} 55% 90%);color:hsl(${hue(f.name)} 50% 30%)`,text:[...f.name.replace(/^[^\p{L}\p{N}]+/u,'')][0]}):null;
  ul.append(h('li',{},h('button',{class:'row'+(a.unread?' unread':''),'data-id':a.id,'data-fk':'a-'+a.id,'aria-current':cur?'true':null,onclick:()=>select(a.id,true)},
   h('span',{class:'udot','aria-hidden':'true'}),
   h('span',{class:'rbody'},
    h('span',{class:'rmeta'},fav(f.name),h('span',{class:'src',text:f.name}),a.starred?ic('star','star-ic'):null,h('time',{text:ago(a.h)}),a.unread?h('span',{class:'sr',text:'未读'}):null),
    h('span',{class:'rtitle',text:a.t}),h('span',{class:'rsnip',text:snippet(a)})),thumb)))}
}
function snippet(a){const p=a.p.find(x=>typeof x==='string')||'';return p.length>70?p.slice(0,70)+'…':p}
function select(id,user){const a=S.articles.find(x=>x.id===id);if(!a)return;S.sel=id;if(user&&a.unread){a.unread=false;S.pinned.add(id)}render();$('#article').scrollTop=0}
function move(d){const l=visible();if(!l.length)return;let i=l.findIndex(a=>a.id===S.sel);i=i<0?(d>0?0:l.length-1):Math.min(l.length-1,Math.max(0,i+d));select(l[i].id,true);
 const r=document.querySelector(`[data-id="${l[i].id}"]`);r&&r.scrollIntoView({block:'nearest'})}
function toggleStar(){const a=cur();if(!a)return;a.starred=!a.starred;render();toast(a.starred?'已加星标':'已取消星标')}
function toggleRead(){const a=cur();if(!a)return;a.unread=!a.unread;if(a.unread)S.pinned.delete(a.id);else S.pinned.add(a.id);render();toast(a.unread?'已标为未读':'已标为已读')}
const cur=()=>S.articles.find(a=>a.id===S.sel);
function renderReader(){
 const a=cur(),tb=$('#rtool'),box=$('#article');tb.replaceChildren();box.replaceChildren();
 if(!a){box.append(h('div',{class:'empty',style:'height:100%'},h('span',{class:'big'},ic('book')),h('strong',{text:'选一篇文章开始阅读'}),h('span',{text:'点左侧文章，或按 j / k 键切换。'})));return}
 const f=feedOf(a.f);
 tb.append(
  h('button',{class:'btn','data-fk':'r-star','aria-pressed':String(a.starred),onclick:toggleStar},ic('star',a.starred?'star-ic':''),a.starred?'已星标':'星标'),
  h('button',{class:'btn','data-fk':'r-read',onclick:toggleRead},ic(a.unread?'check':'undo'),a.unread?'标为已读':'标为未读'),
  h('span',{class:'sp'}),
  h('span',{class:'sz',role:'group','aria-label':'字号'},h('button',{'aria-label':'缩小字号','data-fk':'r-sm',onclick:()=>size(-1),text:'A−'}),h('button',{'aria-label':'放大字号','data-fk':'r-lg',onclick:()=>size(1),text:'A+'})),
  f.home?h('a',{class:'btn pri',href:f.home,target:'_blank',rel:'noopener noreferrer','data-fk':'r-open',id:'openOrig'},ic('ext'),'打开原文'):h('button',{class:'btn',disabled:true,title:'公众号来源没有网页入口（演示）'},ic('ext'),'打开原文'));
 const art=h('article',{class:'art'},h('h1',{text:a.t}),
  h('div',{class:'byline'},fav(f.name),h('span',{text:f.name}),h('span',{class:'sep','aria-hidden':'true',text:'·'}),h('time',{text:ago(a.h)}),
   a.by?[h('span',{class:'sep','aria-hidden':'true',text:'·'}),h('span',{text:a.by})]:null,h('span',{class:'sep','aria-hidden':'true',text:'·'}),h('span',{text:'约 '+Math.max(1,Math.round(a.p.join('').length/380))+' 分钟读完'}),h('span',{class:'tag',text:'示例文章'})));
 if(a.thumb)art.append(h('figure',{},h('div',{class:'fig',style:`background:hsl(${hue(f.name)} 55% 91%);color:hsl(${hue(f.name)} 50% 32%)`,'aria-hidden':'true',text:[...f.name.replace(/^[^\p{L}\p{N}]+/u,'')][0]}),h('figcaption',{text:'图：占位插图（演示用）'})));
 for(const p of a.p){
  if(typeof p==='string')art.append(h('p',{text:p}));
  else if(p.h)art.append(h('h2',{text:p.h}));
  else if(p.q)art.append(h('blockquote',{},h('p',{text:p.q})));
  else if(p.li)art.append(h('ul',{},p.li.map(x=>h('li',{text:x}))));
  else if(p.code)art.append(h('pre',{},h('code',{text:p.code})));}
 art.append(h('div',{class:'demo-note',text:'这是演示用的虚构内容，不是该订阅源的真实文章。「打开原文」会打开订阅源的网站首页。'}));
 box.append(art);document.documentElement.style.setProperty('--read-size',S.size+'px');
}
function size(d){S.size=Math.min(22,Math.max(14,S.size+d));document.documentElement.style.setProperty('--read-size',S.size+'px')}

/* ===== 对话框通用 ===== */
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d)d.close()});d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>d.close()))});
document.querySelectorAll('[data-close].ibtn').forEach(b=>b.append(ic('x')));
let opener=null;
['dAdd','dOpml','dSet'].forEach(id=>$('#'+id).addEventListener('close',()=>{opener&&opener.focus&&opener.focus();opener=null}));
function openDlg(id){opener=document.activeElement;$('#'+id).showModal()}

/* ===== 添加订阅 ===== */
function openAdd(prefill){
 $('#addUrl').value=prefill||'';refreshGroups();$('#addNewGroup').hidden=true;openDlg('dAdd');checkAdd();$('#addUrl').focus()}
function refreshGroups(){const s=$('#addGroup');s.replaceChildren(...S.groups.map(g=>h('option',{value:g.id,text:g.name})),h('option',{value:'__new',text:'＋ 新建分组…'}))}
$('#addGroup').addEventListener('change',e=>{const n=$('#addNewGroup');n.hidden=e.target.value!=='__new';if(!n.hidden)n.focus();checkAdd()});
$('#addNewGroup').addEventListener('input',checkAdd);
let addR=null;
function checkAdd(){
 const inp=$('#addUrl'),r=resolveHub(inp.value,S.hub.base,S.hub.key);addR=r;
 const m=$('#addMsg'),res=$('#addRes');m.replaceChildren();res.replaceChildren();
 inp.removeAttribute('aria-invalid');inp.classList.remove('ok');
 let can=false;
 if(r.state==='empty'){m.append(msgBox('info','输入地址后会即时检查格式。'))}
 else{
  if(r.state==='err')inp.setAttribute('aria-invalid','true');else inp.classList.add('ok');
  const dup=r.url&&S.feeds.some(f=>norm(f.url)===(r.canon||norm(r.url)));
  if(dup){m.append(msgBox('warn','你已经订阅了这个地址。'))}
  else m.append(msgBox(r.state,r.msg));
  can=(r.state==='ok'||r.state==='warn')&&!dup;
  if(r.kind==='hub'&&r.url&&r.state!=='err'){
   res.append(h('div',{class:'resolved'},h('span',{text:'解析结果（实例：'+S.hub.base+'）'}),h('code',{text:r.shown}),
    S.hub.key?h('span',{text:'已附带 ACCESS_KEY（预览中已隐藏）'}):h('span',{text:'未填写 ACCESS_KEY；若实例需要密钥，请到「设置」里填写。'})))}}
 if($('#addGroup').value==='__new'&&!$('#addNewGroup').value.trim())can=false;
 $('#addGo').disabled=!can;
}
$('#addUrl').addEventListener('input',checkAdd);
$('#addUrl').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#addGo').disabled)$('#addGo').click()});
$('#addGo').addEventListener('click',()=>{
 const r=addR;if(!r||!r.url)return;const b=$('#addGo');b.disabled=true;b.textContent='检测中…';$('#addNote').textContent='正在检测（演示：不会真的联网）';
 setTimeout(()=>{
  let gid=$('#addGroup').value;
  if(gid==='__new'){const g={id:'g'+Date.now(),name:$('#addNewGroup').value.trim(),open:true};S.groups.push(g);gid=g.id}
  const route=r.kind==='hub'?r.route:new URL(r.url).host;
  const name=r.kind==='hub'?'RSSHub · '+route.split('?')[0].replace(/\/+$/,'').split('/').slice(0,3).join('/'):new URL(r.url).host;
  const f={id:'n'+Date.now(),g:gid,name,url:r.kind==='hub'?'rsshub://'+r.route:r.url,home:null};S.feeds.push(f);
  S.articles.push({id:'a'+Date.now(),f:f.id,t:'（演示）已添加订阅：'+name,h:.1,unread:true,starred:false,thumb:false,by:'系统',p:['这是演示版自动生成的一条占位文章，说明订阅已成功加入。','正式版会在这里显示真实抓取到的文章；演示版不会联网，也不会请求 '+(r.kind==='hub'?'你的 RSSHub 实例':'该地址')+'。']});
  groupOf(gid).open=true;S.view={t:'feed',id:f.id};S.pinned=new Set();S.sel=null;
  b.textContent='检测并添加';$('#addNote').textContent='演示版不会真的联网检测';$('#dAdd').close();render();toast('已添加订阅：'+name)},650)});

/* ===== OPML ===== */
const SAMPLE_OPML=`__SAMPLE_OPML__`;
let opParsed=null;
function openOpml(){resetOpml();openDlg('dOpml')}
function resetOpml(){opParsed=null;$('#opDrop').hidden=false;$('#opPrev').hidden=true;$('#opErr').replaceChildren();$('#opGo').disabled=true;$('#opGo').textContent='导入';$('#opBack').hidden=true;$('#opFileName').textContent='';$('#opFile').value=''}
$('#opBack').addEventListener('click',resetOpml);
$('#opFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)readFile(f)});
const dz=$('#dropZone');['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));
dz.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f)readFile(f)});
$('#opSample').addEventListener('click',()=>parseOpml(SAMPLE_OPML,'sample.opml（内置）'));
function readFile(f){if(f.size>5*1024*1024){return opError('文件超过 5 MB，不像是订阅列表。')}f.text().then(t=>parseOpml(t,f.name),()=>opError('读取文件失败。'))}
function opError(msg){$('#opErr').replaceChildren(msgBox('err',msg));$('#opPrev').hidden=true}
function parseOpml(text,name){
 $('#opErr').replaceChildren();
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror')||!doc.documentElement||doc.documentElement.nodeName.toLowerCase()!=='opml')return opError('无法解析：这不是有效的 OPML 文件（根节点应为 <opml>）。');
 const body=doc.querySelector('body');if(!body)return opError('OPML 里没有 <body>，找不到订阅列表。');
 const groups=[];let loose=null,scrubbed=0;
 const mk=(o,path)=>{const raw=(o.getAttribute('xmlUrl')||'').trim();if(!raw)return null;
  const sc=scrub(raw);if(sc.hit)scrubbed++;
  const ok=/^(https?|rsshub):\/\//i.test(sc.url);
  return{name:(o.getAttribute('text')||o.getAttribute('title')||sc.url).trim(),url:sc.url,home:(o.getAttribute('htmlUrl')||'').trim()||null,ok,hub:/^rsshub:\/\//i.test(sc.url)}};
 const walk=(node,path)=>{for(const o of node.children){if(o.nodeName!=='outline')continue;
  if(o.hasAttribute('xmlUrl')){const f=mk(o);if(!f)continue;
    if(path.length){let g=groups.find(x=>x.name===path.join(' / '));if(!g){g={name:path.join(' / '),feeds:[]};groups.push(g)}g.feeds.push(f)}
    else{loose=loose||{name:'未分组',feeds:[]};loose.feeds.push(f)}}
  else walk(o,[...path,(o.getAttribute('text')||o.getAttribute('title')||'未命名').trim()])}};
 walk(body,[]);if(loose)groups.push(loose);
 const existing=new Set(S.feeds.map(f=>norm(f.url)));
 let total=0,dup=0,hub=0,bad=0;
 const seen=new Set();
 for(const g of groups){g.feeds=g.feeds.filter(f=>{const k=norm(f.url);f.dup=existing.has(k)||seen.has(k);seen.add(k);return true});
  for(const f of g.feeds){total++;if(f.dup)dup++;if(f.hub)hub++;if(!f.ok){bad++;f.dup=false;f.bad=true}f.sel=!f.dup&&!f.bad}}
 if(!total)return opError('这个 OPML 里没有找到任何带 xmlUrl 的订阅源。');
 opParsed={groups,scrubbed};
 $('#opDrop').hidden=true;$('#opPrev').hidden=false;$('#opBack').hidden=false;$('#opFileName').textContent=name;
 const sum=$('#opSum');sum.replaceChildren(
  ...[[groups.length+' 个分组'],[total+' 个订阅源'],[hub+' 个 rsshub://'],[dup+' 个已存在（跳过）']].map(([t])=>h('span',{class:'chip',text:t})),...(bad?[h('span',{class:'chip',text:bad+' 个地址无效'})]:[]));
 const nt=$('#opNotice');nt.replaceChildren();
 if(scrubbed)nt.append(msgBox('warn',`有 ${scrubbed} 个地址的网址里带了访问密钥参数（如 key=…），为安全起见已自动去掉，不会显示也不会保存。`));
 if(hub)nt.append(msgBox('info',`rsshub:// 地址会在添加时解析为你的实例：${S.hub.base}/…`));
 drawTree();
}
function drawTree(){
 const tr=$('#opTree');tr.replaceChildren();
 opParsed.groups.forEach((g,gi)=>{
  const sel=g.feeds.filter(f=>!f.dup&&!f.bad);
  const gc=h('input',{type:'checkbox','aria-label':'选择分组 '+g.name,checked:sel.length&&sel.every(f=>f.sel),disabled:!sel.length});
  gc.indeterminate=sel.some(f=>f.sel)&&!sel.every(f=>f.sel);
  gc.addEventListener('change',()=>{sel.forEach(f=>f.sel=gc.checked);drawTree()});
  const exists=S.groups.some(x=>x.name===g.name);
  const box=h('div',{class:'tg'},h('label',{},gc,h('span',{text:g.name}),h('span',{class:'badge',style:'margin-left:auto;font:500 11px var(--mono);color:var(--muted)',text:exists?'合并到已有分组':'新分组'})));
  g.feeds.forEach(f=>{const c=h('input',{type:'checkbox','aria-label':'导入 '+f.name,checked:f.sel,disabled:f.dup||f.bad});
   c.addEventListener('change',()=>{f.sel=c.checked;drawTree()});
   box.append(h('div',{class:'tf'},c,h('span',{class:'tx'},h('span',{text:f.name}),h('span',{class:'u',title:f.url,text:f.url})),
    f.dup?h('span',{class:'badge',text:'已存在'}):f.bad?h('span',{class:'badge',text:'地址无效'}):f.hub?h('span',{class:'badge hub',text:'rsshub'}):null))});
  tr.append(box)});
 const n=opParsed.groups.reduce((s,g)=>s+g.feeds.filter(f=>f.sel).length,0);
 $('#opGo').disabled=!n;$('#opGo').textContent=n?`导入 ${n} 个订阅源`:'没有可导入的订阅源';
}
$('#opGo').addEventListener('click',()=>{
 if(!opParsed)return;let nf=0,ng=0;
 for(const g of opParsed.groups){const fs=g.feeds.filter(f=>f.sel);if(!fs.length)continue;
  let tg=S.groups.find(x=>x.name===g.name);if(!tg){tg={id:'g'+Date.now()+ng,name:g.name,open:true};S.groups.push(tg);ng++}
  for(const f of fs){S.feeds.push({id:'i'+Date.now()+'-'+nf,g:tg.id,name:f.name,url:f.url,home:f.home&&/^https?:\/\//i.test(f.home)?f.home:null});nf++}}
 $('#dOpml').close();render();toast(`已导入 ${nf} 个订阅源${ng?'，新建 '+ng+' 个分组':''}`);
});

/* ===== 设置 ===== */
const keyEye=$('#keyEye');keyEye.replaceChildren(ic('eye'));
keyEye.addEventListener('click',()=>{const k=$('#setKey'),show=k.type==='password';k.type=show?'text':'password';keyEye.setAttribute('aria-pressed',String(show));keyEye.setAttribute('aria-label',show?'隐藏密钥':'显示密钥');keyEye.replaceChildren(ic(show?'eyeoff':'eye'))});
function openSettings(){$('#setBase').value=S.hub.base;$('#setKey').value=S.hub.key;$('#setKey').type='password';keyEye.setAttribute('aria-pressed','false');keyEye.replaceChildren(ic('eye'));$('#testMsg').replaceChildren();checkSet();openDlg('dSet')}
function checkSet(){
 const b=validateBase($('#setBase').value),inp=$('#setBase'),m=$('#baseMsg');m.replaceChildren();
 inp.removeAttribute('aria-invalid');inp.classList.remove('ok');
 m.append(msgBox(b.state,b.msg));if(!b.ok)inp.setAttribute('aria-invalid','true');else inp.classList.add('ok');
 const pv=$('#setPrev');pv.replaceChildren();
 const ex='rsshub://bilibili/user/video/946974';const r=resolveHub(ex,$('#setBase').value,$('#setKey').value);
 pv.append(h('span',{text:ex}),r.url?h('code',{text:'→ '+r.shown}):h('code',{text:'→ （实例地址无效，无法解析）'}));
 $('#setSave').disabled=!b.ok;$('#setTest').disabled=!b.ok;
}
$('#setBase').addEventListener('input',checkSet);$('#setKey').addEventListener('input',checkSet);
$('#setTest').addEventListener('click',()=>{
 const m=$('#testMsg'),b=$('#setTest');m.replaceChildren(msgBox('info','正在测试…（演示：不会真的发请求）'));b.disabled=true;
 setTimeout(()=>{b.disabled=false;m.replaceChildren(
  $('#setKey').value?msgBox('ok','连接正常（演示结果：未发送任何网络请求）')
  :msgBox('warn','没填 ACCESS_KEY：如果你的实例开了访问控制，真实请求会返回 403。（演示结果）'))},600)});
$('#setSave').addEventListener('click',()=>{const b=validateBase($('#setBase').value);if(!b.ok)return;S.hub.base=b.value;S.hub.key=$('#setKey').value;$('#dSet').close();render();toast('设置已保存（仅当前页面）')});
$('#openSettings').addEventListener('click',openSettings);

/* ===== 顶层 ===== */
$('#fAll').addEventListener('click',()=>{S.onlyUnread=false;render()});
$('#fUnread').addEventListener('click',()=>{S.onlyUnread=true;render()});
$('#markAll').addEventListener('click',()=>{const l=visible();let n=0;l.forEach(a=>{if(a.unread){a.unread=false;S.pinned.add(a.id);n++}});render();toast(`已将 ${n} 篇标为已读`)});
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(document.querySelector('dialog[open]'))return;
 const t=e.target;if(t&&(t.matches('input,textarea,select')||t.isContentEditable))return;
 if(e.key==='j'){e.preventDefault();move(1)}else if(e.key==='k'){e.preventDefault();move(-1)}
 else if(e.key==='s'){toggleStar()}else if(e.key==='m'){toggleRead()}
 else if(e.key==='o'){const a=$('#openOrig');a&&a.click()}});
$('#logo').append(ic('rss'));$('#icoSet').append(ic('set'));$('#icoCheck').append(ic('check'));$('#icoUp').append(ic('up'));
S.sel=visible()[0]?.id||null;
render();
