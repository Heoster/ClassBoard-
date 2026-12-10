// Real browser regression tests; set BROWSER_EXECUTABLE_PATH to Chromium.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
const executablePath = process.env.BROWSER_EXECUTABLE_PATH;
if (!executablePath) throw new Error('Set BROWSER_EXECUTABLE_PATH to a Chromium executable.');
const server = await createServer({ configFile:'vite.config.ts', server:{host:'127.0.0.1',port:0} });
await server.listen(); const port = server.httpServer.address().port;
let browser;
try {
  const args = ['--no-sandbox', '--disable-dev-shm-usage'];
  // Some serverless Chromium builds need single-process mode, but normal
  // desktop/CI Chromium must use its standard multi-process configuration.
  if (process.env.BROWSER_SINGLE_PROCESS === '1') args.push('--no-zygote', '--single-process');
  browser = await chromium.launch({ executablePath, headless: true, args });
  const page = await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true}); const errors=[], external=[];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => {if(m.type()==='error') errors.push(m.text());});
  await page.route('**/*', route => {const url=route.request().url(); if(!url.startsWith(`http://127.0.0.1:${port}/`) && !url.startsWith('blob:') && !url.startsWith('data:')) {external.push(url); return route.abort();} return route.continue();});
  await page.goto(`http://127.0.0.1:${port}/`,{waitUntil:'networkidle'});
  const result = await page.evaluate(async () => {
    const {pdfExporter}=await import('/lib/export/pdf-exporter.tsx');
    const {PDFDocument,degrees,rgb}=await import('/node_modules/.vite/deps/pdf-lib.js');
    const pdfjs=await import('/node_modules/pdfjs-dist/build/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc='/node_modules/pdfjs-dist/build/pdf.worker.min.mjs';
    const bitmap=document.createElement('canvas'); bitmap.width=bitmap.height=30; const c=bitmap.getContext('2d');c.fillStyle='#ff0000';c.fillRect(0,0,30,30);const image=bitmap.toDataURL();
    const make=(type,x,y,width,height,style={},other={})=>({id:'test',documentId:'',pageNumber:1,type,x,y,width,height,rotation:0,style:{color:'#000000',strokeWidth:10,opacity:1,...style},createdAt:'',updatedAt:'',...other});
    async function pixels(blob,positions){
      const pdf=await pdfjs.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise;const out=[];
      for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i),view=pg.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;const ctx=canvas.getContext('2d');await pg.render({canvasContext:ctx,viewport:view}).promise;out.push(positions.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(x*canvas.width),Math.floor(y*canvas.height),1,1).data).slice(0,3)));} await pdf.destroy();return out;
    }
    const src=await PDFDocument.create();
    for(const angle of [0,90,180,270]){const pg=src.addPage([400,300]);pg.setCropBox(20,30,200,100);pg.setRotation(degrees(angle));pg.drawRectangle({x:0,y:0,width:400,height:300,color:rgb(1,1,1)});}
    const marks=[];for(let n=1;n<=4;n++) marks.push(make('image',.1,.1,.2,.2,{}, {pageNumber:n,content:image}),make('rectangle',.7,.7,.2,.2,{color:'#0000ff',fill:'#0000ff'}, {pageNumber:n}));
    const rotations=await pixels(await pdfExporter.export((await src.save()).buffer,marks,[1,2,3,4].map(sourcePage=>({sourcePage,background:'#ffffff'}))),[[.2,.2],[.8,.8]]);
    const highlight=make('highlighter',.1,.3,.4,0,{color:'#ff0000',strokeWidth:30},{points:[{x:.1,y:.3},{x:.3,y:.3},{x:.5,y:.3}]});
    const join=await pixels(await pdfExporter.export(null,[highlight],[{background:'#ffffff'}]),[[.2,.3],[.3,.3],[.4,.3]]);
    const kinds = [
      make('ink',.1,.1,.2,.1,{strokeWidth:25},{points:[{x:.1,y:.1},{x:.2,y:.2},{x:.3,y:.1}]}),
      make('pencil',.1,.4,.2,.1,{strokeWidth:25},{points:[{x:.1,y:.4},{x:.2,y:.5},{x:.3,y:.4}]}),
      make('marker',.4,.1,.2,.1,{strokeWidth:25},{points:[{x:.4,y:.1},{x:.5,y:.2},{x:.6,y:.1}]}),
      make('calligraphy',.4,.4,.2,.1,{strokeWidth:25},{points:[{x:.4,y:.4},{x:.5,y:.5},{x:.6,y:.4}]}),
      make('ink',.8,.2,0,0,{strokeWidth:25},{points:[{x:.8,y:.2}]}),
      make('heart',.7,.5,.2,.3,{color:'#00aa00',fill:'#00aa00'},{rotation:15}),
    ];
    const strokes=await pixels(await pdfExporter.export(null,kinds,[{background:'#ffffff'}]),[[.2,.2],[.2,.5],[.5,.2],[.5,.5],[.8,.2],[.8,.65]]);
    let failure='';try {await pdfExporter.export(null,[make('image',.1,.1,.3,.3,{}, {content:'data:image/png;base64,AAAA'})],[{background:'#ffffff'}]);}catch(e){failure=e.message;}
    return {rotations,join,strokes,failure};
  });
  for(const pixels of result.rotations){assert.deepEqual(pixels[0],[255,0,0]);assert.deepEqual(pixels[1],[0,0,255]);}
  const colors=result.join[0];assert(colors[0][0]>245 && colors[0][1]>110 && colors[0][1]<180,`unexpected highlighter ${JSON.stringify(colors)}`);
  for(const color of colors)assert(color.every((v,i)=>Math.abs(v-colors[0][i])<=2),`non-uniform join: ${JSON.stringify(colors)}`);
  const marks=result.strokes[0];
  for (const [i,color] of marks.entries()) {
    if(i===5) assert(color[1] > color[0] && color[1] > color[2], `rotated shape missing: ${color}`);
    else assert(color[0]<210 && color[1]<210 && color[2]<210, `stroke or single-point tap missing: ${color}`);
  }
  assert.match(result.failure,/could not be decoded/i);
  await page.evaluate(async()=>{const {saveSession}=await import('/lib/offline/session.ts');await saveSession({source:null,name:'Bounds test',pages:[{id:'p',background:'#ffffff'}],page:1,annotations:[{id:'a',documentId:'',pageNumber:1,type:'ink',x:.9,y:.4,width:.2,height:.01,rotation:0,style:{color:'#000000',strokeWidth:6,opacity:1},points:[{x:.9,y:.4},{x:1.1,y:.41}],createdAt:'',updatedAt:''}]});});
  await page.reload({waitUntil:'networkidle'});await page.getByText('Previous board restored from this device').waitFor();
  await page.getByRole('button',{name:'More options'}).click();await page.getByRole('menuitem',{name:'Export PDF'}).click();
  const confirm=page.getByRole('alertdialog');await confirm.getByText(/outside the PDF page/).waitFor();await confirm.getByRole('button',{name:'Cancel'}).click();
  await page.getByRole('button',{name:'More options'}).click();await page.getByRole('menuitem',{name:'Export PDF'}).click();const download=page.waitForEvent('download');await confirm.getByRole('button',{name:'Confirm'}).click();assert.match((await download).suggestedFilename(),/\.pdf$/i);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('Browser PDF regressions passed: uniform strokes, images, crop/rotation, errors, clipping warning and export.');
} finally { if(browser)await browser.close();await server.close(); }
