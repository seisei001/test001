// 整形「📖 曲がった紙を平らに」(整形1.18) と、指での「範囲と補正」の点置き
// 事前: python3 make-book-photo.py(本を開いた写真の見本。上下の辺がのどへ曲がり、紙の上に横線11本・縦線)
process.env.PDFAPP_TARGET='pdf-studio';
const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const {launch,WORK}=require('./harness');
const {PDFDocument}=require(path.join(WORK,'lib/node_modules')+'/pdf-lib');
(async()=>{
  const S=WORK+'/samples/',src=S+'book.pdf';
  {const d=await PDFDocument.create(),img=await d.embedPng(fs.readFileSync(S+'book.png')),p=d.addPage([600,450]);p.drawImage(img,{x:0,y:0,width:600,height:450});fs.writeFileSync(src,await d.save());}
  let allOk=true;const ok=(l,c)=>{console.log((c?'OK  ':'NG  ')+l);if(!c)allOk=false;};
  const {browser,page}=await launch();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',d=>d.accept());
  const open=async pg=>{await pg.reload();await pg.waitForTimeout(2300);await pg.setInputFiles('#fAdd',[src]);await pg.waitForTimeout(1800);
    await pg.locator('.card').first().locator('.mnb').click();await pg.locator('#menuBtns button',{hasText:'整形'}).click();await pg.waitForTimeout(3500);
    return {fr:pg.frameLocator('#formFrame'),f:pg.frames().find(x=>x!==pg.mainFrame())};};
  let {fr,f}=await open(page);
  ok('道具は4つ(平らに・範囲と補正・傾き・回転)',(await fr.locator('#shapeSeg button').count())===4);
  await fr.locator('#shapeSeg button',{hasText:'平らに'}).click();await page.waitForTimeout(1200);
  ok('平らにする道具の操作が出る',await fr.locator('#flApply').isVisible()&&await fr.locator('#flFold').isVisible());
  ok('支点を選んでいないとき「選んだ支点を消す」は薄い(押せない理由つき)',await fr.locator('#flDel').evaluate(e=>e.classList.contains('off')));
  await fr.locator('#flFold').click();await page.waitForTimeout(500);
  ok('基準線を足すと、橙の支点が上下に1つずつ',JSON.stringify(await f.evaluate(()=>window.pdfEditorDebug.flatPairs()))==='[[0,0],[1,1],[2,2]]');
  await fr.locator('#flUndo').click();await page.waitForTimeout(300);
  ok('戻すで、基準線が消える',(await f.evaluate(()=>window.pdfEditorDebug.flatPairs())).length===2);
  // 見本の曲線(正解)を与えて、平らにした結果の横線がまっすぐか
  const J=JSON.parse(fs.readFileSync(S+'book.json')),h=p=>[p[0]/2,p[1]/2];
  const E=Q=>[{p:h(Q[0][0]),c:[h(Q[0][1]),h(Q[0][2])],j:0},{p:h(Q[1][0]),c:[h(Q[1][1]),h(Q[1][2])],j:1},{p:h(Q[1][3]),c:null,j:0}];
  await f.evaluate(o=>window.pdfEditorDebug.flatSet(o),{dir:'v',A:E(J.A),B:E(J.B),jid:1});await page.waitForTimeout(1200);
  ok('補正後のイメージが出る',await fr.locator('#wPrevBox').isVisible());
  await fr.locator('#flApply').click();await page.waitForTimeout(6000);
  await fr.locator('#embSave').click();await page.waitForTimeout(3000);
  fs.writeFileSync('/tmp/flat_out.pdf',Buffer.from(await page.evaluate(()=>Array.from(window.pdfStudioDebug.bytes(0)))));
  execSync('pdftoppm -r 144 -png -singlefile /tmp/flat_out.pdf /tmp/flat_out');
  const r=JSON.parse(execSync(`python3 -W ignore -c "
from PIL import Image
import json
a=Image.open('/tmp/flat_out.png').convert('RGB');W,H=a.size;px=a.load();rows=[]
for x in [int(W*f) for f in [0.05,0.2,0.35,0.45,0.55,0.65,0.8,0.95]]:
  ys=[y for y in range(H) if sum(px[x,y])<150];g=[];cur=[]
  for y in ys:
    if cur and y-cur[-1]>2:g.append(sum(cur)/len(cur));cur=[]
    cur.append(y)
  if cur:g.append(sum(cur)/len(cur))
  rows.append(g)
n=min(len(r) for r in rows)
print(json.dumps({'n':[len(r) for r in rows],'dev':max(max(r[i] for r in rows)-min(r[i] for r in rows) for i in range(n))}))"`).toString());
  ok(`平らにすると、曲がっていた横線11本がまっすぐ(線の上下のずれ ${r.dev.toFixed(1)}px・各列の本数 ${r.n})`,r.n.every(x=>x===11)&&r.dev<=3);
  // 鏡写し・対称
  ({fr,f}=await open(page));await fr.locator('#shapeSeg button',{hasText:'平らに'}).click();await page.waitForTimeout(1000);
  await fr.locator('#flFold').click();await page.waitForTimeout(300);
  await f.evaluate(()=>{const s=window.pdfEditorDebug.flatState();s.A[0].c=[[s.A[0].c[0][0],s.A[0].c[0][1]+40],[s.A[0].c[1][0],s.A[0].c[1][1]+40]];window.pdfEditorDebug.flatSet(s);});
  await fr.locator('#flMirror').click();await page.waitForTimeout(300);
  let st=await f.evaluate(()=>window.pdfEditorDebug.flatState());
  ok('基準線の両側を対称に: 右側の上の辺も同じだけ下に曲がる',st.A[1].c[0][1]>st.A[1].p[1]+20&&st.A[1].c[1][1]>st.A[2].p[1]+20);
  await fr.locator('#flCopy').click();await page.waitForTimeout(300);st=await f.evaluate(()=>window.pdfEditorDebug.flatState());
  ok('向かいの辺へ鏡写し: 下の辺は上へ曲がる',st.B[0].c[0][1]<st.B[0].p[1]-20);
  await browser.close();
  // 指(タッチ): 「四点を自分で選ぶ」「頂点を置く」は、タップだけで点が置ける(以前は長押しが必要で、何も起きないように見えた)
  const {browser:b2,page:p0}=await launch();const ctx=await b2.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const tp=await ctx.newPage();
  await tp.route('https://cdn.jsdelivr.net/npm/**',async r3=>{const u=r3.request().url().split('/npm/')[1];const m={'pdf-lib@1.17.1/dist/pdf-lib.min.js':'pdf-lib/dist/pdf-lib.min.js','@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js':'@pdf-lib/fontkit/dist/fontkit.umd.min.js'}[u]||(/^pdfjs-dist@[^/]+\//.test(u)?'pdfjs-dist/'+u.split('/').slice(1).join('/'):null);const L=path.join(WORK,'lib/node_modules',m||'_');
    if(m&&fs.existsSync(L))r3.fulfill({body:fs.readFileSync(L),headers:{'access-control-allow-origin':'*'},contentType:'application/javascript'});else r3.abort();});
  tp.on('pageerror',e=>errs.push(e.message));tp.on('dialog',d=>d.accept());await tp.goto(require('./harness').APP);await tp.waitForTimeout(1500);
  ({fr,f}=await open(tp));const shBtn=async t=>{await fr.getByRole('button',{name:t,exact:true}).tap();await tp.waitForTimeout(700);};
  const tapRel=async(x,y)=>{const o=await fr.locator('#ov').boundingBox();await tp.touchscreen.tap(o.x+o.width*x,o.y+o.height*y);await tp.waitForTimeout(450);};
  await fr.locator('#shapeSeg button',{hasText:'範囲と補正'}).tap();await tp.waitForTimeout(800);await shBtn('四角の四隅を選ぶ');await shBtn('四点を自分で選ぶ');
  await tapRel(.15,.15);await tapRel(.85,.2);await tapRel(.8,.85);await tapRel(.12,.8);
  ok('指: 四点をタップで置ける',/四点を置きました/.test(await f.evaluate(()=>document.getElementById('status').textContent)));
  await shBtn('← 戻る');await shBtn('← 戻る');await shBtn('完全自由な多角形を選ぶ');await shBtn('頂点を置く');
  await tapRel(.3,.3);await tapRel(.7,.3);await tapRel(.5,.7);
  ok('指: 頂点をタップで置ける(3つで確定が押せる)',!(await fr.getByRole('button',{name:'確定',exact:true}).evaluate(e=>e.classList.contains('off'))));
  ok('案内の文は省略しない(整形)',await f.evaluate(()=>getComputedStyle(document.getElementById('status')).whiteSpace)==='normal');
  ok('エラーなし '+errs.join('|'),!errs.length);
  await b2.close();process.exit(allOk?0:1);
})();
