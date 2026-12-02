// 日本語PDF(フォント非埋め込み+CMap。e-Taxと同じ形式)の文字が、pdf.jsで読めて描画されるか
const {launch,APP,WORK}=require('./harness');const fs=require('fs');
(async()=>{const {browser,page}=await launch();await page.goto(APP);
const b64=fs.readFileSync(WORK+'/samples/cmap_jp.pdf').toString('base64');
const r=await page.evaluate(async(b64)=>{
  const u8=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const run=async(opt)=>{const d=await pdfjsLib.getDocument({data:u8.slice(),...opt}).promise,pg=await d.getPage(1),tc=await pg.getTextContent();
    const cv=document.createElement('canvas'),vp=pg.getViewport({scale:1.5});cv.width=vp.width;cv.height=vp.height;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
    await pg.render({canvasContext:cx,viewport:vp}).promise;const im=cx.getImageData(0,0,cv.width,cv.height).data;let ink=0;for(let i=0;i<im.length;i+=4)if(im[i]<128)ink++;
    return {text:tc.items.map(i=>i.str).join(''),ink}};
  return {without:await run({}),withOpt:await run(PDFJS_OPT)}},b64);
console.log('オプションなし',JSON.stringify(r.without));console.log('オプションあり',JSON.stringify(r.withOpt));
const ok=r.withOpt.text.includes('収入金額')&&r.withOpt.ink>r.without.ink;console.log(ok?'PASS':'FAIL');await browser.close();process.exit(ok?0:1)})();
