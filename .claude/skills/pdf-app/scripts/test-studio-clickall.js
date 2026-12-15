// PDFスタジオの「押せるボタンを全部押す」点検。押すたびに JSエラー(pageerror・console.error)を集める。
//   PDFAPP_TARGET=pdf-studio node .claude/skills/pdf-app/scripts/test-studio-clickall.js
// 先に make-studio-pdfs.js / make-warp-photo.js。結果: 「NG <画面> <ボタン>: <エラー>」の行が無ければ合格。
process.env.PDFAPP_TARGET='pdf-studio';
const {launch,WORK}=require('./harness');
const S=WORK+'/samples/';
// 画面を離れる・ファイルを選ぶボタンは押さない(別の確認がある)
const SKIP_DESK=new Set(['bAdd','fAdd','bClose','bSave','bSaveAs','bSaveTop','bPrint','bPrintPage','formClose','libRetry']);
const SKIP_FORM=new Set(['embSave','embCancel','embPrint','fOpen','fImg','fMerge','bDownload','bSaveAs','libRetry','bPasteImg']);
(async()=>{
  const {browser,page}=await launch();
  const log=[];let cur='';
  const hook=p=>{p.on('pageerror',e=>log.push(cur+' :: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|net::ERR|Failed to load resource/.test(m.text()))log.push(cur+' :: console '+m.text().slice(0,160));});};
  hook(page);page.on('dialog',d=>d.dismiss().catch(()=>{}));
  await page.addInitScript(()=>{window.showOpenFilePicker=undefined;window.showSaveFilePicker=undefined;window.print=()=>{};window.__printHook=()=>{};});
  await page.reload();await page.waitForTimeout(2300);
  await page.setInputFiles('#fAdd',[S+'studio_A4.pdf',S+'studio_B1.pdf']);await page.waitForTimeout(2000);
  const clickAll=async(frame,root,skip,label)=>{
    const ids=await frame.evaluate(([root,skip,label])=>[...document.querySelectorAll(root+' button, '+root+' [role=button]')].filter(b=>{const r=b.getBoundingClientRect();return r.width>2&&r.height>2&&!b.disabled&&getComputedStyle(b).visibility!=='hidden'&&!skip.includes(b.id);}).map((b,i)=>{b.dataset.ck=label+i;return {k:label+i,t:(b.id||'')+' '+b.textContent.trim().slice(0,14)};}),[root,[...skip],label]);
    for(const b of ids){
      cur=label+' ['+b.t+']';const n0=log.length;
      await frame.evaluate(k=>{const e=document.querySelector('[data-ck="'+k+'"]');if(e&&e.isConnected)e.click();},b.k).catch(e=>log.push(cur+' :: click '+e.message));
      await page.waitForTimeout(450);
      await page.keyboard.press('Escape').catch(()=>{});
      if(log.length>n0)console.log('NG  '+cur+': '+log.slice(n0).join(' | ').slice(0,300));
    }
    return ids.length;
  };
  // 束デスク
  await page.locator('.card').nth(0).locator('.chk').click().catch(()=>{});
  const nd=await clickAll(page,'body',SKIP_DESK,'デスク');console.log('デスク: ボタン',nd);
  await page.evaluate(()=>document.getElementById('formHost')&&!document.getElementById('formHost').classList.contains('hidden')&&document.getElementById('formClose').click());await page.waitForTimeout(500);
  // 各フォーム
  for(const [kind,name] of [['edit','ページ編集'],['shape','整形'],['rule','罫線編集']]){
    cur=name+' open';
    await page.evaluate(()=>{document.querySelectorAll('.card .chk').forEach(c=>{});});
    const sel=await page.evaluate(()=>window.pdfStudioDebug.bundles().map(b=>b.sel));
    const cards=page.locator('.card');const n=await cards.count();
    for(let i=0;i<n;i++){const want=i===0;const has=await cards.nth(i).evaluate(e=>e.classList.contains('sel')||!!e.querySelector('.chk:checked')||e.classList.contains('mv'));if(has!==want)await cards.nth(i).locator('.chk').click().catch(()=>{});}
    await page.waitForTimeout(300);
    await cards.nth(0).locator('.mnb').evaluate(e=>e.click()).catch(e=>console.log('mnb',e.message));await page.waitForTimeout(300);
    const btn=page.locator('#menuBtns button',{hasText:name});
    if(!(await btn.count())){console.log('NG  メニューに '+name+' が無い');continue;}
    await btn.first().click();await page.waitForTimeout(3500);
    const f=page.frames().find(x=>x!==page.mainFrame());hook(f);
    if(kind==='shape'){ // 道具ごとに開いて押す
      const tools=await f.evaluate(()=>[...document.querySelectorAll('#shapeSeg button')].map(b=>b.dataset.t));
      for(const t of tools){await f.evaluate(t=>{document.querySelector('#shBack')&&document.querySelector('#shBack').offsetParent&&document.querySelector('#shBack').click();document.querySelector('#shapeSeg button[data-t="'+t+'"]').click();},t);await page.waitForTimeout(800);
        const k=await clickAll(f,'#embHead',SKIP_FORM,name+'/'+t);console.log(name+'/'+t+': ボタン',k);}
    }else{
      const modes=await f.evaluate(()=>[...document.querySelectorAll('#embHead [data-m]')].filter(b=>b.offsetParent).map(b=>b.dataset.m));
      for(const m of modes.length?modes:['']){if(m)await f.evaluate(m=>document.querySelector('#embHead [data-m="'+m+'"]').click(),m);await page.waitForTimeout(600);
        const k=await clickAll(f,'#embHead',SKIP_FORM,name+'/'+(m||'-'));console.log(name+'/'+(m||'-')+': ボタン',k);}
    }
    await page.screenshot({path:WORK+'/shot_clickall_'+kind+'.png'});
    cur=name+' close';await page.evaluate(()=>document.getElementById('formClose').click());await page.waitForTimeout(800);
    const closed=await page.evaluate(()=>document.getElementById('formHost').classList.contains('hidden'));
    if(!closed){console.log('NG  '+name+' が閉じない');await page.evaluate(()=>{const h=document.getElementById('formHost');h.classList.add('hidden');});}
  }
  console.log('JSエラー合計:',log.length);log.slice(0,40).forEach(l=>console.log('  ',l.slice(0,300)));
  await browser.close();
})();
