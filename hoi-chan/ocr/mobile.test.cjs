// Phone-sized browser, simulated rear camera + static HTTPS origin. No actual data or network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),host='https://ward-demo.invalid',prefix='/xep-giuong-khoa-ngoai/hoi-chan/';
async function run(browser,width){
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width,height:810},locale:'vi-VN',serviceWorkers:'block'});
 const traffic=[],leaks=[],errors=[];
 let tamper=width===360;
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url()),name=u.pathname.slice(prefix.length);
  if(u.origin!==host||!u.pathname.startsWith(prefix)||req.method()!=='GET'||!['quet-chu.html','ocr/v31/core.wasm','ocr/v31/core.js','ocr/v31/vie.traineddata'].includes(name)){
   leaks.push(u.origin);return route.abort();
  }
  if(name!=='quet-chu.html'){
   traffic.push(name);if(!/^\?v=[0-9a-f]{12}$/.test(u.search))leaks.push('unexpected query');
  }
  if(tamper&&name.endsWith('core.js'))return route.fulfill({body:'modified'});
  return route.fulfill({path:path.join(root,name)});
 });
 await context.addInitScript(()=>{
  let denied=false;
  window.denyCamera=()=>{denied=true};
  navigator.mediaDevices.getUserMedia=async options=>{
   if(denied)throw new DOMException('Camera disabled','NotAllowedError');
   if(options.audio!==false||options.video.facingMode.ideal!=='environment')throw Error('constraints');
   const c=document.createElement('canvas');c.width=1080;c.height=810;
   const g=c.getContext('2d');
   function paint(){
    g.fillStyle='white';g.fillRect(0,0,1080,810);
    g.fillStyle='#172536';g.font='48px Arial';g.textAlign='center';
    g.fillText('KHÔNG LẤY DÒNG NÀY',540,120);g.fillText('AFP  12,5 ng/mL',540,416);
   }
   paint();const stream=c.captureStream(15);
   window.testTrack=stream.getVideoTracks()[0];
   const timer=setInterval(()=>window.testTrack.readyState==='ended'?clearInterval(timer):paint(),60);
   return stream;
  };
 });
 const page=await context.newPage();page.setDefaultTimeout(11000);
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',m=>{if(m.type()==='error'&&!tamper)errors.push(m.text().slice(0,220))});
 const $=s=>page.locator(s).first();
 const checkLayout=async()=>{
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#oc-dialog')].every(el=>el.scrollWidth<=el.clientWidth+1)));
 };
 const read=async()=>{
  await $('#oc-read').click();
  await $('#oc-result:visible,#oc-msg:visible').waitFor();
 };
 const insert=async()=>{
  assert.ok(await $('#oc-insert').isDisabled());
  await $('#oc-ok').check();await $('#oc-insert').click();
 };
 const source=host+prefix+'quet-chu.html';
 try{
  await page.goto(source);
  await $('.bs-single button').click();await checkLayout();
  assert.equal(traffic.length,0);
  assert.equal(await $('#oc-label').textContent(),'Xét nghiệm');
  await read();
  if(tamper){
   assert.ok(await $('#oc-msg').isVisible());
   assert.equal(await $('#oc-result').inputValue(),'');
   tamper=false;traffic.length=0;
   await read();
  }
  assert.deepEqual(errors,[]);
  assert.match(await $('#oc-result').inputValue(),/12,5/);
  assert.equal(traffic.length,3);
  await $('#oc-zoom').click();await checkLayout();await insert();
  const row=page.locator('.hcf-row').filter({hasText:'Xét nghiệm'}).first();
  const field=row.locator('textarea[data-value]');
  const before=await field.inputValue();
  assert.match(before,/12,5/);
  await row.locator('[data-scan]').tap();await $('#oc-cam').tap();
  await $('#oc-shoot').tap();
  assert.equal(await page.evaluate(()=>window.testTrack.readyState),'ended');
  await read();await checkLayout();
  const txt=await $('#oc-result').inputValue();
  assert.match(txt,/12,5/);assert.doesNotMatch(txt,/DÒNG/);
  await insert();
  assert.equal(await field.inputValue(),before+'\n'+txt);
  assert.equal(traffic.length,3,'static tools were fetched more than once');
  await page.evaluate(()=>window.denyCamera());
  await row.locator('[data-scan]').tap();await $('#oc-cam').tap();
  await $('#oc-msg').waitFor();assert.ok(await $('#oc-filebtn').isVisible());
  await $('#oc-close').tap();
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);assert.deepEqual(leaks,[]);
  console.log('PASS',width,'camera, demo, same-origin assets, cache, review, append, denied camera and no persistence');
 }catch(e){console.error({width,errors,traffic,leaks,message:await $('#oc-msg').textContent({timeout:300}).catch(()=>'')});throw e}
 finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true});
 try{for(const w of [390,360])await run(browser,w)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
