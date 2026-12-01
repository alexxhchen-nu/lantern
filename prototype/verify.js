const {chromium}=require('/workspace/grok-66-tools-site/node_modules/playwright');
const fs=require('fs');const path=require('path');
const PORT=fs.readFileSync('/tmp/rss-port','utf8').trim();
const URL=`http://127.0.0.1:${PORT}/index.html`;
const OUT='/workspace/rss-reader-proto/shots/';
const results=[];const ok=(n,c,d)=>{results.push({n,pass:!!c,d:d===undefined?'':String(d)});console.log((c?'PASS ':'FAIL ')+n+(d!==undefined&&d!==''?'  → '+d:''))};
const contrast=[];
async function grabContrast(p,label){
  const items=await p.evaluate(()=>{
    const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
    const vis=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||x.hidden)return false;if(x.closest('dialog:not([open])'))return false}return true};
    while(n=w.nextNode()){
      const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;if(!el||el.closest('script,style,svg'))continue;
      if(!vis(el)||el.closest('[aria-hidden="true"]')||el.closest('.sr')||el.closest('button:disabled'))continue;
      const dlg=el.closest('dialog');if(dlg&&!dlg.open)continue;
      // if a modal dialog is open, ignore content behind it (covered by scrim)
      if(document.querySelector('dialog[open]')&&!dlg)continue;
      const r=document.createRange();r.selectNodeContents(n);const pr=el.getBoundingClientRect();
      const s=getComputedStyle(el);
      for(const q of r.getClientRects()){if(q.width<2||q.height<2)continue;if(q.bottom>pr.bottom+1||q.top<pr.top-1)continue;if(q.bottom<0||q.top>innerHeight||q.right<0||q.left>innerWidth)continue;
        // clipped by scroll containers?
        let clip=false;for(let x=el;x&&x!==document.body;x=x.parentElement){const o=getComputedStyle(x);if(/(hidden|auto|scroll)/.test(o.overflow+o.overflowY)){const b=x.getBoundingClientRect();if(q.top<b.top-1||q.bottom>b.bottom+1)clip=true}}
        if(clip)continue;
        out.push({t:t.slice(0,24),x:q.left,y:q.top,w:q.width,h:q.height,color:s.color,fs:parseFloat(s.fontSize),fw:parseInt(s.fontWeight)})}
    }
    for(const i of document.querySelectorAll('input.in')){if(i.value||i.closest('[hidden]')||!i.offsetParent)continue;const dlg=i.closest('dialog');if(!dlg||!dlg.open)continue;const b=i.getBoundingClientRect();const ph=getComputedStyle(i,'::placeholder');out.push({t:'placeholder:'+i.id,x:b.left+10,y:b.top+8,w:Math.min(b.width-20,200),h:b.height-16,color:ph.color,fs:13,fw:400})}
    return out});
  await p.addStyleTag({content:'*{color:transparent!important;-webkit-text-fill-color:transparent!important} .in::placeholder{color:transparent!important}'}).then(async h=>{
    await p.screenshot({path:`/tmp/cbg-${label}.png`});await h.evaluate(e=>e.remove())});
  contrast.push({label,items});
}
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:false});
 const p=await ctx.newPage();
 const reqs=[],errs=[],csp=[];
 p.on('request',r=>reqs.push(r.url()));
 p.on('console',m=>{const t=m.text();if(m.type()==='error')errs.push(t);if(/Content Security Policy/i.test(t))csp.push(t)});
 p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 await p.goto(URL);await p.waitForTimeout(300);

 // --- backdrop-filter
 const bf=await p.evaluate(()=>({sup:CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)'),panes:[...document.querySelectorAll('.pane')].map(e=>{const s=getComputedStyle(e);return s.backdropFilter||s.webkitBackdropFilter}),bg:getComputedStyle(document.querySelector('.pane')).backgroundColor}));
 ok('backdrop-filter supported in Chromium',bf.sup,JSON.stringify(bf.panes[0]));
 ok('all 3 panes have blur+saturate applied',bf.panes.length===3&&bf.panes.every(x=>/blur\(22px\)/.test(x)&&/saturate\(1\.6\)/.test(x)));
 ok('glass is translucent (alpha<1)',/rgba\(255, 255, 255, 0\.55\)/.test(bf.bg),bf.bg);
 // fallback check: disable backdrop-filter via CSS override and ensure .glass fallback rule exists in the sheet
 const fb=await p.evaluate(()=>[...document.styleSheets[0].cssRules].some(r=>r.constructor.name==='CSSSupportsRule'&&/not/.test(r.conditionText)));
 ok('@supports-not fallback rule present',fb);

 // --- initial state
 const t0=await p.textContent('#tlTitle');ok('timeline starts at 全部文章',t0==='全部文章');
 const unread0=+((await p.textContent('[data-fk="v-unread"] .cnt'))||0);
 ok('smart views exist: 全部/未读/星标',(await p.locator('[data-fk="v-all"]').count())&&(await p.locator('[data-fk="v-unread"]').count())&&(await p.locator('[data-fk="v-star"]').count()),'unread='+unread0);
 await p.screenshot({path:OUT+'01-overview-1440.png'});
 await grabContrast(p,'overview');

 // --- group collapse
 const tog=p.locator('[data-fk="tog-g2"]');
 ok('group expanded initially',(await tog.getAttribute('aria-expanded'))==='true'&&await p.locator('#gl-g2').isVisible());
 await tog.click();
 ok('group collapses (aria-expanded=false, list hidden)',(await tog.getAttribute('aria-expanded'))==='false'&&!(await p.locator('#gl-g2').isVisible()));
 await p.locator('[data-fk="tog-g2"]').click();
 ok('group re-expands',(await p.locator('[data-fk="tog-g2"]').getAttribute('aria-expanded'))==='true'&&await p.locator('#gl-g2').isVisible());
 await p.locator('[data-fk="tog-g4"]').click();
 ok('collapsed-by-default group (中文播客精读) can expand',await p.locator('#gl-g4').isVisible());
 await p.locator('[data-fk="tog-g4"]').click();

 // --- select feed / group
 await p.locator('[data-fk="f-ap"]').click();
 ok('select feed → title',await p.textContent('#tlTitle')==='小众软件');
 ok('feed view lists only that feed',(await p.locator('#list .row').count())===2,await p.locator('#list .row').count());
 ok('feed URL in subtitle',(await p.textContent('#tlSub')).includes('appinn.com'));
 await p.locator('[data-fk="g-g3"]').click();
 ok('select group → title',await p.textContent('#tlTitle')==='微信公众号');
 const gcount=await p.locator('#list .row').count();ok('group view lists group feeds',gcount>=4,gcount);

 // --- open article, mark read
 await p.locator('[data-fk="g-g2"]').click();
 const row=p.locator('#list .row.unread').first();
 const title=(await row.locator('.rtitle').textContent());
 const cntBefore=+(await p.textContent('[data-fk="g-g2"] .cnt'));
 await row.click();
 ok('open article shows h1 in reader',(await p.textContent('.art h1'))===title,title);
 ok('opening marks it read (dot removed)',(await p.locator('#list .row[aria-current="true"].unread').count())===0);
 const cntAfter=+((await p.textContent('[data-fk="g-g2"] .cnt'))||0);
 ok('group unread count decremented',cntAfter===cntBefore-1,`${cntBefore}→${cntAfter}`);
 const href=await p.getAttribute('#openOrig','href');ok('「打开原文」link present with rel=noopener',href&&/^https:\/\//.test(href)&&(await p.getAttribute('#openOrig','rel')).includes('noopener'),href);
 const fsz=await p.evaluate(()=>getComputedStyle(document.querySelector('.art')).fontSize+' / lh '+getComputedStyle(document.querySelector('.art')).lineHeight);ok('reading typography',true,fsz);
 // --- star
 await p.locator('[data-fk="r-star"]').click();
 ok('star toggles (aria-pressed)',(await p.locator('[data-fk="r-star"]').getAttribute('aria-pressed'))==='true');
 ok('star count in sidebar =3',(await p.textContent('[data-fk="v-star"] .cnt'))==='3');
 await p.locator('[data-fk="v-star"]').click();
 ok('星标 view lists starred',(await p.locator('#list .row').count())===3);
 await p.locator('[data-fk="v-all"]').click();
 // --- mark unread / read
 await p.locator('#list .row').first().click();
 await p.locator('[data-fk="r-read"]').click();
 ok('mark unread works',(await p.locator('#list .row[aria-current="true"].unread').count())===1);
 await p.locator('[data-fk="r-read"]').click();
 ok('mark read works',(await p.locator('#list .row[aria-current="true"].unread').count())===0);
 // --- filter unread
 await p.locator('#fUnread').click();
 const nUn=await p.locator('#list .row').count();ok('仅未读 filter hides read items',nUn<27&&(await p.locator('#list .row:not(.unread)').count())<=1,nUn);
 await p.locator('#fAll').click();
 ok('全部 filter restores',(await p.locator('#list .row').count())===27);
 // --- j / k
 await p.locator('[data-fk="v-all"]').click();
 await p.locator('body').click({position:{x:5,y:5}});
 await p.keyboard.press('j');const t1=await p.textContent('.art h1');await p.keyboard.press('j');const t2=await p.textContent('.art h1');await p.keyboard.press('k');const t3=await p.textContent('.art h1');
 ok('j → next, j → next, k → prev',t1!==t2&&t3===t1,`${t1.slice(0,8)}|${t2.slice(0,8)}|${t3.slice(0,8)}`);
 await p.keyboard.press('s');ok('s toggles star',(await p.locator('[data-fk="r-star"]').getAttribute('aria-pressed'))==='true');await p.keyboard.press('s');
 await p.keyboard.press('m');ok('m toggles read state',(await p.locator('#list .row[aria-current="true"].unread').count())===1);await p.keyboard.press('m');
 // --- mark all read
 await p.locator('[data-fk="g-g1"]').click();await p.locator('#markAll').click();
 ok('全部标为已读 clears group unread',(await p.locator('#list .row.unread').count())===0);

 // reading screenshot
 await p.locator('[data-fk="v-all"]').click();
 await p.locator('#list .row').nth(3).click();
 await p.locator('[data-fk="r-star"]').click();
 await p.screenshot({path:OUT+'02-reading-1440.png'});
 await grabContrast(p,'reading');

 // --- OPML
 await p.locator('#btnOpml').click();
 ok('OPML dialog opens',await p.locator('#dOpml').evaluate(d=>d.open));
 // invalid file first
 fs.writeFileSync('/tmp/bad.opml','<opml><body><outline text="x"></body>');
 await p.setInputFiles('#opFile','/tmp/bad.opml');
 await p.waitForTimeout(150);
 ok('invalid OPML → error state',(await p.textContent('#opErr')).includes('无法解析'));
 fs.writeFileSync('/tmp/empty.opml','<?xml version="1.0"?><opml version="2.0"><body><outline text="空分组"/></body></opml>');
 await p.setInputFiles('#opFile','/tmp/empty.opml');await p.waitForTimeout(150);
 ok('OPML without feeds → error state',(await p.textContent('#opErr')).includes('没有找到'));
 const feedsBefore=await p.evaluate(()=>S.feeds.length),groupsBefore=await p.evaluate(()=>S.groups.length);
 await p.setInputFiles('#opFile','/workspace/rss-reader-proto/sample.opml');
 await p.waitForSelector('#opPrev:not([hidden])');
 const sum=await p.textContent('#opSum');
 ok('OPML preview: 4 groups / 11 feeds / 4 rsshub / 2 dup',/4 个分组/.test(sum)&&/11 个订阅源/.test(sum)&&/4 个 rsshub/.test(sum)&&/2 个已存在/.test(sum),sum);
 ok('secret-like key param scrubbed + notice shown',(await p.textContent('#opNotice')).includes('已自动去掉')&&!(await p.textContent('#opTree')).includes('PLACEHOLDER'));
 ok('duplicates are disabled & tagged',(await p.locator('#opTree .badge:has-text("已存在")').count())===2&&(await p.locator('#opTree .tf input:disabled').count())===2);
 const goTxt=await p.textContent('#opGo');ok('confirm button shows count (9)',goTxt.includes('9'),goTxt);
 await p.screenshot({path:OUT+'03-opml-import-1440.png'});
 await grabContrast(p,'opml');
 // untick one feed then confirm
 await p.locator('#opTree input[aria-label="导入 少数派"]').uncheck();
 ok('unchecking a feed lowers the count (8)',(await p.textContent('#opGo')).includes('8'));
 await p.locator('#opGo').click();
 await p.waitForTimeout(200);
 const after=await p.evaluate(()=>({f:S.feeds.length,g:S.groups.length,names:S.groups.map(x=>x.name),urls:S.feeds.map(f=>f.url)}));
 ok('import adds 8 feeds',after.f===feedsBefore+8,`${feedsBefore}→${after.f}`);
 ok('import adds 3 new groups (Bilibili/科技媒体/未分组), merges 中文博客',after.g===groupsBefore+3&&after.names.filter(n=>n==='中文博客').length===1,after.names.join(','));
 ok('no key leaked into stored URLs',!after.urls.some(u=>/key=|PLACEHOLDER/i.test(u)));
 ok('imported rsshub:// feed visible in sidebar',await p.locator('.navbtn:has-text("科技美学")').count()>0);
 await p.locator('.navbtn:has-text("科技美学")').first().click();
 ok('imported feed with no articles → empty state',(await p.textContent('#list')).includes('还没有文章'));

 // --- add rsshub
 await p.locator('#btnAdd').click();
 ok('add dialog opens & Go disabled when empty',await p.locator('#dAdd').evaluate(d=>d.open)&&await p.locator('#addGo').isDisabled());
 await p.fill('#addUrl','rsshub://');
 ok('rsshub:// (no route) → error + aria-invalid',(await p.textContent('#addMsg')).includes('还需要路由')&&(await p.getAttribute('#addUrl','aria-invalid'))==='true'&&await p.locator('#addGo').isDisabled());
 await p.fill('#addUrl','rsshub://bad route');
 ok('rsshub:// with space → error',(await p.textContent('#addMsg')).includes('空格'));
 await p.fill('#addUrl','ftp://example.com/feed');
 ok('unsupported scheme → error',(await p.textContent('#addMsg')).includes('http://、https:// 或 rsshub://'));
 await p.fill('#addUrl','rsshub://bilibili');
 ok('namespace-only route → warning but allowed',/只有命名空间/.test(await p.textContent('#addMsg'))&&!(await p.locator('#addGo').isDisabled()));
 await p.fill('#addUrl','rsshub://bilibili/user/video/946974');
 ok('already-subscribed → warning, Go disabled',(await p.textContent('#addMsg')).includes('已经订阅')&&await p.locator('#addGo').isDisabled());
 await p.fill('#addUrl','rsshub://github/trending/daily/javascript');
 const res=await p.textContent('#addRes');
 ok('rsshub:// resolves to instance base',res.includes('https://rsshub.example.com/github/trending/daily/javascript'),res.replace(/\s+/g,' ').slice(0,140));
 ok('valid → green state, Go enabled',(await p.locator('#addMsg .msg.ok').count())===1&&!(await p.locator('#addGo').isDisabled()));
 await p.screenshot({path:OUT+'04-add-rsshub-1440.png'});
 await grabContrast(p,'add');
 await p.click('#addGo');await p.waitForSelector('#dAdd:not([open])',{state:'attached'});
 ok('add → feed appears and is selected',(await p.textContent('#tlTitle')).startsWith('RSSHub · github')&&(await p.locator('#list .row').count())===1,await p.textContent('#tlTitle'));

 // --- settings
 await p.locator('#openSettings').click();
 ok('settings dialog opens',await p.locator('#dSet').evaluate(d=>d.open));
 ok('ACCESS_KEY field is masked (type=password) & empty',(await p.getAttribute('#setKey','type'))==='password'&&(await p.inputValue('#setKey'))==='');
 await p.fill('#setBase','rsshub.example.com');
 ok('base without scheme → error',(await p.textContent('#baseMsg')).includes('不是有效网址')&&await p.locator('#setSave').isDisabled());
 await p.fill('#setBase','https://rsshub.example.com/some/path');
 ok('base with path → error',(await p.textContent('#baseMsg')).includes('只填站点根地址'));
 await p.fill('#setBase','http://rsshub.example.org');
 ok('base http (remote) → warning',(await p.locator('#baseMsg .msg.warn').count())===1);
 await p.fill('#setBase','https://rsshub.example.com/');
 ok('base trailing slash → ok & normalized',(await p.locator('#baseMsg .msg.ok').count())===1&&(await p.textContent('#baseMsg')).includes('已规范化'));
 await p.click('#setTest');await p.waitForTimeout(800);
 ok('test-connection w/o key → warning state',(await p.locator('#testMsg .msg.warn').count())===1);
 await p.fill('#setKey','demo-not-a-real-key');
 ok('key field still masked after typing',(await p.getAttribute('#setKey','type'))==='password');
 const prev=await p.textContent('#setPrev');
 ok('preview shows ••••••, never the typed key',prev.includes('key=••••••')&&!prev.includes('demo-not-a-real-key'),prev.replace(/\s+/g,' '));
 await p.click('#setTest');await p.waitForTimeout(800);
 ok('test-connection with key → success state (mock)',(await p.locator('#testMsg .msg.ok').count())===1);
 await p.screenshot({path:OUT+'05-settings-1440.png'});
 await grabContrast(p,'settings');
 await p.click('#setSave');
 ok('settings saved → chip shows host',(await p.textContent('#hubHost'))==='rsshub.example.com');
 const ls=await p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+document.cookie);
 ok('key not persisted to localStorage/sessionStorage/cookies',!ls.includes('demo-not-a-real-key'),ls.length);
 const domHas=await p.evaluate(()=>document.documentElement.outerHTML.includes('demo-not-a-real-key'));
 ok('key not present in DOM as text',!domHas);
 // Escape closes dialog & restores focus
 await p.locator('#openSettings').click();await p.keyboard.press('Escape');
 ok('Esc closes dialog and returns focus to trigger',(await p.evaluate(()=>document.activeElement.id))==='openSettings');
 // add dialog after key set shows key hint
 await p.locator('#btnAdd').click();await p.fill('#addUrl','rsshub://twitter/user/example');
 ok('add preview shows masked key marker after settings',(await p.textContent('#addRes')).includes('key=••••••'));
 await p.keyboard.press('Escape');

 // --- focus ring visible
 await p.locator('[data-fk="v-all"]').focus();await p.keyboard.press('Tab');
 const ring=await p.evaluate(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle+' '+s.outlineWidth});ok('focus-visible outline on keyboard focus',/solid 2px/.test(ring),ring);

 // --- network + console
 const ext=reqs.filter(u=>!u.startsWith(`http://127.0.0.1:${PORT}/`)&&!u.startsWith('data:'));
 ok('no external requests (all requests same-origin)',ext.length===0,ext.join(',')||`${reqs.length} requests`);
 ok('no console errors / page errors',errs.length===0,errs.join(' | '));
 ok('no CSP violations',csp.length===0,csp.join(' | '));

 // --- other viewports (fresh load, so shots show the default state)
 for(const [w,hh] of [[1440,900],[1280,800],[1024,768]]){
  const pg=await ctx.newPage();const e2=[];pg.on('pageerror',e=>e2.push(e.message));pg.on('console',m=>{if(m.type()==='error')e2.push(m.text())});
  await pg.setViewportSize({width:w,height:hh});await pg.goto(URL);await pg.waitForTimeout(300);
  await pg.screenshot({path:OUT+(w===1024?'06-overview-1024.png':`01-overview-${w}.png`)});
  if(w===1024){
   const ov=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,panes:[...document.querySelectorAll('.pane')].map(e=>Math.round(e.getBoundingClientRect().width))}));
   ok('1024: no horizontal overflow',ov.sw<=ov.cw,JSON.stringify(ov));
  }
  await pg.locator('#list .row').nth(2).click();await pg.screenshot({path:OUT+`02-reading-${w}.png`});
  await pg.locator('#btnOpml').click();await pg.click('#opSample');await pg.waitForSelector('#opPrev:not([hidden])');await pg.waitForTimeout(260);await pg.screenshot({path:OUT+`03-opml-import-${w}.png`});await pg.keyboard.press('Escape');
  await pg.locator('#btnAdd').click();await pg.fill('#addUrl','rsshub://github/trending/daily/javascript');await pg.waitForTimeout(260);await pg.screenshot({path:OUT+`04-add-rsshub-${w}.png`});await pg.keyboard.press('Escape');
  await pg.locator('#openSettings').click();await pg.fill('#setKey','demo-not-a-real-key');await pg.waitForTimeout(260);await pg.screenshot({path:OUT+`05-settings-${w}.png`});await pg.keyboard.press('Escape');
  ok(`${w}: no console errors`,e2.length===0,e2.join('|'));
  await pg.close();
 }
 {const pf=await ctx.newPage();const e3=[];pf.on('pageerror',e=>e3.push(e.message));pf.on('console',m=>{if(m.type()==='error')e3.push(m.text())});
  await pf.goto('file:///workspace/rss-reader-proto/index.html');await pf.waitForTimeout(300);
  await pf.locator('#btnOpml').click();await pf.click('#opSample');await pf.waitForSelector('#opPrev:not([hidden])');
  ok('file:// works offline (OPML built-in sample parses, no errors)',e3.length===0&&(await pf.textContent('#opSum')).includes('11 个订阅源'),e3.join('|'));await pf.close();}
 fs.writeFileSync('/tmp/contrast-input.json',JSON.stringify(contrast));
 fs.writeFileSync('/workspace/rss-reader-proto/verify-results.json',JSON.stringify(results,null,1));
 const f=results.filter(r=>!r.pass);console.log(`\n${results.length-f.length}/${results.length} passed`);
 await b.close();process.exit(f.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
