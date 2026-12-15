// ページ編集2.06: 枠の操作(カーソルの形・見本の「あ」と矢印・自動で枠に合わせる・指のタップ/長押し)
process.env.PDFAPP_TARGET='pdf-studio';
const {launch,WORK}=require('./harness');
(async()=>{
  const {browser,page}=await launch();const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.context().grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
  const ok=(l,c)=>console.log((c?'OK  ':'NG  ')+l);page.on('dialog',d=>d.accept());   // 別のフォントを選ぶときの確認
  await page.waitForTimeout(2300);
  await page.setInputFiles('#fAdd',[WORK+'/samples/form.pdf']);await page.waitForTimeout(1500);
  await page.locator('.card').first().locator('.mnb').click();await page.locator('#menuBtns button',{hasText:'ページ編集'}).click();await page.waitForTimeout(3500);
  const fr=page.frameLocator('#formFrame'),f=page.frames().find(x=>x!==page.mainFrame());
  const items=()=>f.evaluate(()=>window.pdfEditorDebug.items());
  let ov=await fr.locator('#ov').boundingBox();const k=ov.width/420;
  const drag=async(x,y,w,h)=>{ov=await fr.locator('#ov').boundingBox();await page.mouse.move(ov.x+x*k,ov.y+y*k);await page.mouse.down();await page.mouse.move(ov.x+(x+w)*k,ov.y+(y+h)*k,{steps:6});await page.mouse.up();await page.waitForTimeout(500);};
  // --- マウス ---
  await fr.locator('[data-m=text]').click();
  await drag(40,200,200,34);
  ok('空の枠に、見本の「あ」と、ピンクの鉛筆が出る',await f.evaluate(()=>!!document.querySelector('.ibox.on .sample')&&!!document.querySelector('.ibox.on .grip')));
  const cur=await f.evaluate(()=>({mv:getComputedStyle(document.querySelector('.hdl.mv')).cursor,rs:getComputedStyle(document.querySelector('.hdl.rs')).cursor,t:getComputedStyle(document.querySelector('.ibox.on .t')).cursor,ol:getComputedStyle(document.querySelector('.ibox.on')).outline}));
  ok(`カーソルの形: 左上=${cur.mv} 右下=${cur.rs} 枠内=${cur.t}`,cur.mv==='move'&&cur.rs==='nwse-resize'&&cur.t==='text');
  ok('入力できる枠は、実線(入力モード): '+cur.ol,/solid/.test(cur.ol)&&await f.evaluate(()=>document.querySelector('.ibox.on').classList.contains('edit')));
  const s_init=(await items()).pop().size;
  await page.keyboard.type('TEST');await page.waitForTimeout(500);
  const it1=(await items()).pop();
  ok(`文字を入れると、見本は消え、矢印は文字の最後に付く。文字サイズは自動で変わらない(${it1.size}pt)`,await f.evaluate(()=>!document.querySelector('.ibox.on .sample')&&!!document.querySelector('.ibox.on .grip'))&&it1.size===s_init);
  // 移動・大きさ(角のカーソル範囲をドラッグ)
  const b=await fr.locator('.ibox.on').boundingBox();
  const x0=it1.vx;await page.mouse.move(b.x-2,b.y-2);await page.mouse.down();await page.mouse.move(b.x-2+40,b.y-2+10,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
  ok('左上の角をドラッグすると、枠が動く',(await items()).pop().vx>x0+10);
  const b2=await fr.locator('.ibox.on').boundingBox(),w0=(await items()).pop().vw;
  await page.mouse.move(b2.x+b2.width+2,b2.y+b2.height+2);await page.mouse.down();await page.mouse.move(b2.x+b2.width+2+60,b2.y+b2.height+2+10,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
  ok('右下の角をドラッグすると、枠の大きさが変わる',(await items()).pop().vw>w0+20);
  // 矢印で、文字の大きさを決めてから入力
  await fr.locator('[data-m=text]').click();await drag(40,100,200,60);
  const g=await fr.locator('.ibox.on .grip').boundingBox(),s0=(await items()).pop().size;
  await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();await page.mouse.move(g.x+g.width/2+40,g.y+g.height/2+40,{steps:6});await page.mouse.up();await page.waitForTimeout(300);
  const s1=(await items()).pop().size;ok(`矢印を引くと、1文字の大きさが変わる(${s0}→${s1}pt)`,s1>s0+3);
  await page.keyboard.type('Ab');await page.waitForTimeout(400);
  ok('大きさを決めたあとは、自動で枠に合わせない('+(await items()).pop().size+'pt)',(await items()).pop().size===s1);
  await fr.locator('[data-m=text]').click();await drag(40,235,150,34);await page.keyboard.type('ABC');await page.waitForTimeout(300);
  const q0=(await items()).find(i=>i.txt==='ABC');
  let bb=await fr.locator('.ibox.on').boundingBox();
  await page.mouse.move(bb.x+bb.width+2,bb.y+bb.height+2);await page.mouse.down();await page.mouse.move(bb.x+bb.width+2+60,bb.y+bb.height+2,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
  const q1=(await items()).find(i=>i.txt==='ABC');
  ok(`枠の幅を変えても、文字サイズは同じ(${q0.size}→${q1.size}pt)・幅は広がる`,q1.size===q0.size&&q1.vw>q0.vw+20);
  bb=await fr.locator('.ibox.on').boundingBox();
  await page.mouse.move(bb.x+bb.width+2,bb.y+bb.height+2);await page.mouse.down();await page.mouse.move(bb.x+bb.width+2,bb.y+bb.height+2+bb.height,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
  const q2=(await items()).find(i=>i.txt==='ABC');
  ok(`縦を約2倍にしても、文字サイズは同じ(${q1.size}→${q2.size}pt)。枠は自由に大きくなる(高さ${Math.round(q1.vh)}→${Math.round(q2.vh)})`,q2.size===q1.size&&q2.vh>q1.vh*1.6);
  await fr.locator('[data-m=text]').click();await drag(190,5,70,26);   // 狭い枠に長い文字
  await page.keyboard.type('WWWWWWWWWWWWWWWWWWWWWWWW');await page.waitForTimeout(400);
  const w1=(await items()).find(i=>/^W+/.test(i.txt)),h0=Math.max(26,w1.size*1.3);
  ok(`右の境界を超えたら折り返して、枠が下に伸びる(幅は${Math.round(w1.vw)}のまま・高さ${Math.round(w1.vh)}・文字サイズ${w1.size}pt)`,w1.vw<100&&w1.vh>h0*1.5);
  // 矢印は、文字の最後の右下に付く
  const gp=await f.evaluate(()=>{const g=document.querySelector('.ibox.on .grip').getBoundingClientRect(),t=document.querySelector('.ibox.on .t').getBoundingClientRect();return{gx:g.left+g.width/2,gy:g.top+g.height/2,tr:t.right,tb:t.bottom,tl:t.left,tt:t.top};});
  ok('矢印は、枠の下側(最後の行)の、文字のあたりに付く',gp.gy>gp.tt+(gp.tb-gp.tt)*0.5&&gp.gx<gp.tr+5);
  ok('枠の右上の「文字」「訂正」の表記が無い',await f.evaluate(()=>document.querySelectorAll('.ibox .tag').length===0));
  ok('文字サイズ欄は入力できる・A−/A＋・「入力」ボタンは無い',await f.evaluate(()=>!document.getElementById('sSize').readOnly&&!document.getElementById('nSize').readOnly&&!document.getElementById('sPlus')&&!document.getElementById('sMinus')&&!document.querySelector('.editbtn')));
  // ＋文字の「サイズ」欄: 選んでいる枠の文字の大きさが変わる
  await f.evaluate(()=>{const n=document.getElementById('nSize');n.value='20';n.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForTimeout(300);
  ok('「サイズ」欄に入れると、選んでいる枠の文字の大きさが変わる('+(await items()).pop().size+'pt)',(await items()).pop().size===20);
  // 貼り付け(改行・末尾の改行が増えない・カーソルが飛ばない)
  await f.evaluate(()=>document.querySelector('.ibox.on .t').focus());await page.keyboard.press('Control+End');
  await f.evaluate(()=>navigator.clipboard.writeText('P1\nP2\r\nP3\n')).catch(()=>{});
  await page.keyboard.press('Control+V');await page.waitForTimeout(800);await page.keyboard.type('Z');await page.waitForTimeout(600);
  const pt=(await items()).pop().txt;
  ok('貼り付け: 改行どおり・末尾の改行が増えず、続けて入力できる '+JSON.stringify(pt),/P1\nP2\nP3\nZ$/.test(pt)||/P1\nP2\nP3Z\n$/.test(pt));
  const mvb=await fr.locator('.hdl.mv').boundingBox();
  await page.mouse.dblclick(mvb.x+mvb.width/2,mvb.y+mvb.height/2);await page.waitForTimeout(300);
  ok('✥のダブルクリックで、文字の設定(フォント・サイズ・文字色)が出る',await f.evaluate(()=>!!document.getElementById('sizePop')&&!!document.querySelector('#sizePop .spFont')&&!!document.querySelector('#sizePop .spIn')&&!!document.querySelector('#sizePop .spColor')&&document.querySelectorAll('#sizePop .spFont option').length>=3));
  await fr.locator('#sizePop .spFont').selectOption('mincho');await fr.locator('#sizePop .spIn').fill('14');await fr.locator('#sizePop .spColor').fill('#ff0000');await fr.locator('#sizePop .spOk').click();await page.waitForTimeout(2500);
  const wq=(await items()).find(i=>/^W+/.test(i.txt));
  const cs3=await f.evaluate(()=>{const t=document.querySelector('.ibox.on .t');const c=getComputedStyle(t);return{fam:c.fontFamily,color:c.color,size:parseFloat(t.style.fontSize)};});
  ok(`フォント(明朝)・サイズ(14pt)・文字色(赤)が変わる: ${cs3.fam} ${cs3.color} ${wq.size}pt`,wq.size===14&&/PdfMincho/.test(cs3.fam)&&cs3.color==='rgb(255, 0, 0)');
  ok('矢印は、ピンクの鉛筆(✎)',await f.evaluate(()=>{const g=document.querySelector('.ibox.on .grip');return !!g&&g.textContent==='✎';}));
  // --- 指 ---
  const cdp=await page.context().newCDPSession(page);
  const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await fr.locator('[data-m=sel]').click();
  const tap=async(x,y)=>{await T('touchStart',x,y);await page.waitForTimeout(60);await T('touchEnd');await page.waitForTimeout(500);};
  ov=await fr.locator('#ov').boundingBox();ov=await fr.locator("#ov").boundingBox();await tap(ov.x+395*k,ov.y+10*k);await page.waitForTimeout(800);await page.waitForTimeout(1500);ov=await fr.locator('#ov').boundingBox();   // 先に選択を外して、反映(枠がPDFの文字になって消える)を済ませてから数える
  const n0=(await items()).length;
  await tap(ov.x+60*k,ov.y+60*k);
  ok('指で軽くタップしても、何も作られない',(await items()).length===n0);
  await T('touchStart',ov.x+60*k,ov.y+60*k);await page.waitForTimeout(700);await T('touchEnd');await page.waitForTimeout(600);   // PDFの文字を長押し→訂正の部品(タップと同じ)
  ok('PDFの文字を長押し(動かさない)すると、その文字が訂正の部品になる',(await items()).some(i=>i.type==='fix'));
  const st=()=>f.evaluate(()=>({touch:document.body.classList.contains('pt-touch'),hdl:document.querySelectorAll('.hdl').length,edit:document.querySelector('.ibox.on .t')?.contentEditable,btn:!!document.querySelector('.editbtn'),active:document.activeElement?.className,mode:document.querySelector('.ibox.on')?.classList.contains('edit')}));
  const sA=await st();ok('PDFの文字を長押しすると、枠ができて、そのまま入力モード(入力できる・枠が入力モードの見た目): '+JSON.stringify(sA),sA.edit==='true'&&sA.active==='t'&&sA.mode===true);
  ov=await fr.locator("#ov").boundingBox();await tap(ov.x+395*k,ov.y+10*k);await page.waitForTimeout(800);   // 何もない所をタップ→選択を外す
  const tb0=await fr.locator('.ibox').first().boundingBox();
  await tap(tb0.x+tb0.width/2,tb0.y+tb0.height/2);
  const s=await st();ok('指でタップ: 選ぶだけで、入力の状態にならない(キーボードなし)・印が出る: '+JSON.stringify(s),s.touch&&s.hdl===2&&s.edit!=='true'&&s.mode!==true);
  await page.evaluate(()=>{Object.defineProperty(window.visualViewport,'scale',{configurable:true,get:()=>2.5});sendZoom();});await page.waitForTimeout(300);
  const zs=await f.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zs')));
  ok(`親の画面の拡大率(2.5倍)が、フォームに伝わる(--zs=${zs})`,Math.abs(zs-0.4)<0.02);
  await page.evaluate(()=>{Object.defineProperty(window.visualViewport,'scale',{configurable:true,get:()=>1});sendZoom();});await page.waitForTimeout(200);
  const tb=await fr.locator('.ibox.on .t').boundingBox();
  await T('touchStart',tb.x+tb.width/2,tb.y+tb.height/2);await page.waitForTimeout(700);await T('touchEnd');await page.waitForTimeout(400);
  const s2=await st();ok('枠の中を長押しすると、入力モードになる: '+JSON.stringify(s2),s2.edit==='true'&&s2.active==='t'&&s2.mode===true);
  // 選んでいる枠の中をタップ→その位置で入力モード / 選んでいる間、ほかの枠の上は「ふつうの操作」(枠が選ばれない)
  ov=await fr.locator("#ov").boundingBox();await tap(ov.x+395*k,ov.y+10*k);await page.waitForTimeout(800);   // 何もない所をタップ→選択を外す
  const tbX=await fr.locator('.ibox').first().boundingBox();
  await tap(tbX.x+tbX.width/2,tbX.y+tbX.height/2);   // 1回目のタップ: 選ぶだけ
  const sT1=await st();ok('1回目のタップは、選ぶだけ(入力モードではない)',sT1.edit!=='true');
  await tap(tbX.x+tbX.width/2,tbX.y+tbX.height/2);   // 2回目のタップ: その位置で入力モード
  const sT2=await st();ok('選んでいる枠の中をタップすると、入力モードになる: '+JSON.stringify(sT2),sT2.edit==='true'&&sT2.active==='t');
  await f.evaluate(()=>{const o=document.getElementById('ov');const b=document.querySelector('.ibox.on');const c=b.cloneNode(true);c.classList.remove('on');c.style.left=(parseFloat(b.style.left)+200)+'px';c.id='';o.appendChild(c);window.__dummy=c;});
  const pe=await f.evaluate(()=>({sel:getComputedStyle(document.querySelector('.ibox.on')).pointerEvents,other:getComputedStyle(window.__dummy).pointerEvents}));
  ok('枠を選んでいる間、ほかの枠はタッチを受けない(ふつうの操作になる): '+JSON.stringify(pe),pe.sel!=='none'&&pe.other==='none');
  await f.evaluate(()=>window.__dummy.remove());
  // 1本指のスクロール / 長押し→ドラッグの範囲指定 / 2本指ドラッグの範囲指定
  await fr.locator('[data-m=text]').click();
  const nA=(await items()).length,sy0=await f.evaluate(()=>scrollY);
  await T('touchStart',ov.x+300*k,ov.y+250*k);for(let i=1;i<=8;i++){await T('touchMove',ov.x+300*k,ov.y+250*k-i*25);await page.waitForTimeout(16);}await T('touchEnd');await page.waitForTimeout(500);
  ok('1本指のドラッグでは、何も作られない(範囲指定にならない)',(await items()).length===nA);
  const R=(async()=>{await T('touchStart',ov.x+30*k,ov.y+255*k);await page.waitForTimeout(700);for(let i=1;i<=8;i++){await T('touchMove',ov.x+30*k+i*14,ov.y+255*k+i*3);await page.waitForTimeout(16);}await T('touchEnd');await page.waitForTimeout(600);});
  await f.evaluate(()=>window.scrollTo(0,0));
  const ov2=await fr.locator('#ov').boundingBox();
  await R();
  ok('何もない所を長押し→ドラッグで、範囲(文字の枠)ができる',/枠の大きさから/.test(await f.evaluate(()=>document.getElementById('status').textContent))&&(await items()).pop().vw>30);
  // 2本指(拡大・縮小)では、範囲指定にならない
  await fr.locator('[data-m=text]').click();
  ov=await fr.locator("#ov").boundingBox();await tap(ov.x+395*k,ov.y+10*k);await page.waitForTimeout(800);   // 先に、指で何もない所をタップ(指の操作に切り替わる=ほかの枠が、タッチを受けなくなる)
  const T2=(type,a,b)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:a[0],y:a[1],id:0},{x:b[0],y:b[1],id:1}]});
  await f.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);const ov3=await fr.locator('#ov').boundingBox();
  const nB=(await items()).length;
  const a0=[ov3.x+250*k,ov3.y+255*k];await T2('touchStart',a0,[a0[0]+20,a0[1]+8]);for(let i=1;i<=8;i++){await T2('touchMove',a0,[a0[0]+20+i*18,a0[1]+8+i*5]);await page.waitForTimeout(16);}await T2('touchEnd');await page.waitForTimeout(700);
  ok('2本指のドラッグでは、範囲指定(枠の作成)にならない',(await items()).length===nB);
  // 画面を拡大したとき、印の見た目の大きさを一定にする(親から拡大率を受け取る)
  await T('touchStart',ov3.x+300*k,ov3.y+20*k);await page.waitForTimeout(700);for(let i=1;i<=6;i++){await T('touchMove',ov3.x+300*k+i*12,ov3.y+20*k+i*4);await page.waitForTimeout(16);}await T('touchEnd');await page.waitForTimeout(600);
  await page.evaluate(()=>{Object.defineProperty(window.visualViewport,'scale',{configurable:true,get:()=>1});sendZoom();});await page.waitForTimeout(400);
  const sc1=await f.evaluate(()=>new DOMMatrix(getComputedStyle(document.querySelector('.hdl.mv')).transform).a);
  await page.evaluate(()=>{Object.defineProperty(window.visualViewport,'scale',{configurable:true,get:()=>3});sendZoom();});await page.waitForTimeout(600);
  await f.waitForFunction(()=>{const e=document.querySelector('.hdl.mv');return e&&new DOMMatrix(getComputedStyle(e).transform).a<0.4;},null,{timeout:4000}).catch(()=>{});
  const sc3=await f.evaluate(()=>new DOMMatrix(getComputedStyle(document.querySelector('.hdl.mv')).transform).a);
  ok(`画面を3倍に拡大すると、印は約1/3に縮む(拡大なし ${sc1.toFixed(2)} → 3倍 ${sc3.toFixed(2)})`,sc1>0.95&&Math.abs(sc3-1/3)<0.05);
  // 文字設定の吹き出しは、拡大しても同じ見た目の大きさで、いま見えている範囲の中に出る
  const popAt=async(sc,vv)=>{
    await page.evaluate(([sc,vv])=>{Object.defineProperty(window.visualViewport,'scale',{configurable:true,get:()=>sc});Object.defineProperty(window.visualViewport,'offsetLeft',{configurable:true,get:()=>vv.l});Object.defineProperty(window.visualViewport,'offsetTop',{configurable:true,get:()=>vv.t});Object.defineProperty(window.visualViewport,'width',{configurable:true,get:()=>vv.w});Object.defineProperty(window.visualViewport,'height',{configurable:true,get:()=>vv.h});sendZoom();},[sc,vv]);await page.waitForTimeout(400);
    await f.evaluate(()=>{const h=document.querySelector('.hdl.mv');h.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));});await page.waitForTimeout(400);
    return f.evaluate(()=>{const d=document.getElementById('sizePop');if(!d)return null;const r=d.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height};});};
  const fb=await page.evaluate(()=>{const r=document.getElementById('formFrame').getBoundingClientRect();return{l:r.left,t:r.top};});
  const p1=await popAt(1,{l:0,t:0,w:390,h:700});
  const vvw=130,vvh=233,vl=fb.l+120,vt=fb.t+200;   // 3倍に拡大して、ページの右下寄りを見ている
  const p3=await popAt(3,{l:vl,t:vt,w:vvw,h:vvh});
  ok(`吹き出しは、拡大しても見た目の大きさが同じ(幅 ${p1&&p1.w.toFixed(0)} → ${p3&&(p3.w*3).toFixed(0)})`,p1&&p3&&Math.abs(p1.w-p3.w*3)<4);
  ok(`吹き出しの横は、いま見えている範囲に入る(${p3&&JSON.stringify(p3)})`,p3&&p3.x>=vl-fb.l-1&&p3.x+p3.w<=vl-fb.l+vvw+1);   // 縦は、最初の表示が多少外に出てもよい(ページを動かせば見える)
  // 拡大中に、ドラッグが見えている範囲の端に来たら、ゆっくり画面を動かすよう親に頼む(止まっていても続く)
  await f.evaluate(()=>{const o=document.getElementById('sizePop');if(o)o.remove();window.scrollTo(0,0);});
  const fsz=await f.evaluate(()=>({w:innerWidth,h:innerHeight}));
  await page.evaluate(()=>{window._pan=[];window.scrollTo=(x,y)=>{window._pan.push([x,y]);};});
  const setVV=(sc,vv)=>page.evaluate(([sc,vv])=>{const d=(n,v)=>Object.defineProperty(window.visualViewport,n,{configurable:true,get:()=>v});d('scale',sc);d('offsetLeft',vv.l);d('offsetTop',vv.t);d('width',vv.w);d('height',vv.h);sendZoom();},[sc,vv]);
  const edgeRun=async(sc,dy=0)=>{
    await setVV(sc,{l:fb.l,t:fb.t,w:fsz.w/sc,h:fsz.h/sc});await page.waitForTimeout(400);
    await f.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(150);
    const ovb=await fr.locator('#ov').boundingBox();const sx=ovb.x+20,sy=Math.max(ovb.y+30,fb.t+60)+dy;
    await page.evaluate(()=>{window._pan=[];});
    await T('touchStart',sx,sy);await page.waitForTimeout(700);
    const ex=fb.l+fsz.w/sc-10;for(let i=1;i<=6;i++){await T('touchMove',sx+(ex-sx)*i/6,sy+3*i);await page.waitForTimeout(30);}
    await page.waitForTimeout(800);await T('touchEnd');await page.waitForTimeout(300);
    return page.evaluate(()=>window._pan.slice());};
  const nBefore=(await items()).length;
  await edgeRun(2.5);const toast=await f.evaluate(()=>!!document.getElementById('edgeToast'));const itz=(await items());const wz=itz.length>nBefore?itz[itz.length-1].vw:-1;
  await f.evaluate(()=>{const t=document.getElementById('edgeToast');if(t)t.remove();});
  const n2=itz.length;await edgeRun(1,120);const toast1=await f.evaluate(()=>!!document.getElementById('edgeToast'));const itN=(await items());const wNo=itN.length&&itN[itN.length-1].id!==itz[itz.length-1].id?itN[itN.length-1].vw:-1;
  ok(`端で止める機能は封印中: 拡大中でも最後まで広がり、案内も出ない(幅 ${wz.toFixed?wz.toFixed(0):wz}・案内 ${toast})`,!toast&&wz>100);
  // --- 枠のコピー・消去 ---
  await f.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);
  await fr.locator('[data-m=text]').click();
  const ovc=await fr.locator('#ov').boundingBox();   // (見出しは画面に付いているので、先に操作してから、枠の位置を測る)
  await page.mouse.move(ovc.x+15*k,ovc.y+195*k);await page.mouse.down();await page.mouse.move(ovc.x+160*k,ovc.y+232*k,{steps:6});await page.mouse.up();await page.waitForTimeout(400);
  await page.keyboard.type('COPYME');await page.waitForTimeout(500);
  const base=(await items()).filter(i=>i.txt==='COPYME');const orig=base[0];
  ok('コピー用の枠を作った',!!orig);
  // ② ✥のダブルクリック → コピー
  let mvc=await fr.locator('.hdl.mv').boundingBox();
  await page.mouse.dblclick(mvc.x+mvc.width/2,mvc.y+mvc.height/2);await page.waitForTimeout(300);
  ok('✥のダブルクリックで、コピー・消去が出る',await f.evaluate(()=>!!document.querySelector('#sizePop .spCopy')&&!!document.querySelector('#sizePop .spDel')));
  await fr.locator('#sizePop .spCopy').click();await page.waitForTimeout(400);
  let cps=(await items()).filter(i=>i.txt==='COPYME');
  const selId=await f.evaluate(()=>window.pdfEditorDebug.sel&&window.pdfEditorDebug.sel());
  ok(`コピー: 同じ内容の枠が、同じ位置にできる(${cps.length}個)`,cps.length===2&&cps[1].id!==orig.id&&Math.abs(cps[1].vx-orig.vx)<0.5&&Math.abs(cps[1].vy-orig.vy)<0.5&&cps[1].size===orig.size);
  // コピーを動かしても、元の枠は動かない
  mvc=await fr.locator('.hdl.mv').boundingBox();
  await page.mouse.move(mvc.x+mvc.width/2,mvc.y+mvc.height/2);await page.mouse.down();await page.mouse.move(mvc.x+mvc.width/2+90,mvc.y+mvc.height/2-40,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
  cps=(await items()).filter(i=>i.txt==='COPYME');
  ok(`コピーを動かすと、元の枠は動かず、コピーだけ動く(元 ${cps[0].vx.toFixed(0)},${cps[0].vy.toFixed(0)} / コピー ${cps[1].vx.toFixed(0)},${cps[1].vy.toFixed(0)})`,Math.abs(cps[0].vx-orig.vx)<0.5&&cps[1].vx>orig.vx+30);
  // ① Ctrl+ドラッグ
  const o2=cps[1];
  await page.mouse.move(0,0);await page.keyboard.down('Control');
  mvc=await fr.locator('.hdl.mv').boundingBox();
  await page.mouse.move(mvc.x+mvc.width/2,mvc.y+mvc.height/2);await page.waitForTimeout(200);
  const plus=await f.evaluate(()=>{const h=document.querySelector('.hdl.mv');return {cls:document.body.classList.contains('ctrl'),c:getComputedStyle(h,'::after').content,cur:getComputedStyle(h).cursor};});
  ok(`Ctrlを押すと、✥の右上に＋が出る(${JSON.stringify(plus)})`,plus.cls&&/＋/.test(plus.c));
  await page.mouse.down();await page.mouse.move(mvc.x+mvc.width/2-60,mvc.y+mvc.height/2+50,{steps:5});await page.mouse.up();await page.keyboard.up('Control');await page.waitForTimeout(300);
  cps=(await items()).filter(i=>i.txt==='COPYME');
  const o2now=cps.find(i=>i.id===o2.id);
  ok(`Ctrl+ドラッグで、コピーした枠を動かす(${cps.length}個・元の位置 ${o2now.vx.toFixed(0)}=${o2.vx.toFixed(0)})`,cps.length===3&&Math.abs(o2now.vx-o2.vx)<0.5&&cps.some(i=>i.vx<o2.vx-30));
  // ① Deleteキー → 確認 → 消去
  let asked=0;page.on('dialog',async d=>{asked++;});   // 受け入れは、先頭の共通の処理
  mvc=await fr.locator('.hdl.mv').boundingBox();
  await page.mouse.click(mvc.x+mvc.width/2,mvc.y+mvc.height/2);await page.waitForTimeout(200);
  await page.keyboard.press('Delete');await page.waitForTimeout(400);
  cps=(await items()).filter(i=>i.txt==='COPYME');
  ok(`選んだ枠でDeleteキーを押すと、確認が出てOKで消える(確認${asked}回・残り${cps.length}個)`,asked===1&&cps.length===2);
  // ② ✥のダブルクリック → 消去
  mvc=await fr.locator('.hdl.mv').boundingBox().catch(()=>null);
  if(!mvc){await page.mouse.click(ovc.x+20*k,ovc.y+200*k);await page.waitForTimeout(300);mvc=await fr.locator('.hdl.mv').boundingBox();}
  await page.mouse.dblclick(mvc.x+mvc.width/2,mvc.y+mvc.height/2);await page.waitForTimeout(300);
  await fr.locator('#sizePop .spDel').click();await page.waitForTimeout(400);
  cps=(await items()).filter(i=>i.txt==='COPYME');
  ok(`✥のダブルクリック→消去でも、確認のあと消える(確認${asked}回・残り${cps.length}個)`,asked===2&&cps.length===1);
  await page.screenshot({path:WORK+'/shot_edit_ui.png'});
  console.log('JSエラー:',errs.length,errs.slice(0,2));await browser.close();
})();
