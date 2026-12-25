const {chromium}=require('playwright'),path=require('path'),assert=require('assert/strict');
const dir=path.resolve(__dirname,'..'),origin='https://batch.invalid';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'vi-VN',serviceWorkers:'block'});
  await c.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin||r.request().method()!=='GET'||!['/quet-chu.html','/ocr/v31/core.js','/ocr/v31/core.wasm','/ocr/v31/vie.traineddata'].includes(u.pathname))return r.abort();
    return r.fulfill({path:path.join(dir,u.pathname)});
  });
  const p=await c.newPage(),$=s=>p.locator(s);p.setDefaultTimeout(18000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(origin+'/quet-chu.html');await $('#bs-open').click();
  const pics=await p.evaluate(()=>[true,false].map(grid=>{
   const a=document.createElement('canvas');a.width=1230;a.height=800;
   const g=a.getContext('2d');g.fillStyle='white';g.fillRect(0,0,a.width,a.height);
   g.font='bold 34px Arial';g.fillStyle='#111';g.fillText('PHIẾU XÉT NGHIỆM MẪU',390,70);
   g.font='32px Arial';const lines=[['STT','Tên xét nghiệm','Kết quả','Đơn vị','Tham chiếu'],['1','AFP','26,5','ng/mL','0 - 7'],['2','CEA','3,8','ng/mL','0 - 5'],['3','AST','18','U/L','0 - 40'],['4','ALT','27','U/L','0 - 41'],['5','GGT','26','U/L','0 - 60'],['6','Albumin','41','g/L','35 - 52'],['7','TSH','1,4','mIU/L','0,4 - 4'],['8','Glucose','5,1','mmol/L','3,9 - 6,1']];
   const xx=[28,152,555,766,968,1202];
   lines.forEach((row,i)=>{
    row.forEach((cell,j)=>g.fillText(cell,xx[j]+23,167+i*70));
   });
   if(grid){for(let i=0;i<=lines.length;i++)g.fillRect(28,120+70*i,1176,2);for(const x of xx)g.fillRect(x,120,2,630)}
   return a.toDataURL().split(',')[1];
  }));
  await $('#bs-files').setInputFiles(pics.map((x,i)=>({name:i+'.png',mimeType:'image/png',buffer:Buffer.from(x,'base64')})));
  await $('#bs-read').click();await $('#bs-review').waitFor();
  // Both pages depict the same eight items. Require manual selection
  // of ONE source per analyte and verify that no reference range leaks.
  const rows=await $('.bs-section').evaluateAll(e=>e.map(s=>[...s.querySelectorAll('.bs-line')].map(l=>[l.dataset.label,l.querySelector('input[type=text]').value])));
  const expected=[['AFP','26,5 ng/mL'],['CEA','3,8 ng/mL'],['AST','18 U/L'],['ALT','27 U/L'],['GGT','26 U/L'],['Albumin','41 g/L'],['TSH','1,4 mIU/L'],['Glucose','5,1 mmol/L']];
  assert.deepEqual(rows,[expected,expected]);
  assert.equal(await $('.bs-line :checked').count(),0);
  const boxes=$('.bs-line[data-label=AFP] input[type=checkbox]');
  await boxes.first().check();await boxes.last().check();
  assert.equal(await boxes.first().isChecked(),false);
  await $('#bs-ok').check();
  await $('.bs-line[data-label=AST] input[type=checkbox]').first().check();
  assert.equal(await $('#bs-insert').isDisabled(),true);
  await $('#bs-ok').check();await $('#bs-insert').click();
  assert.deepEqual(await $('[data-key]').evaluateAll(items=>items.map(n=>n.value)),['AST','AFP']);
  assert.deepEqual(await $('.hcf-row:has([data-key]) [data-value]').evaluateAll(items=>items.map(n=>n.value)),['18 U/L','26,5 ng/mL']);
  // Return to the ordinary form, re-open multi-scan, cancel at review,
  // then switch groups and back. No additional values may be committed.
  await $('#bs-open').click();await $('#bs-demo').click();
  await $('.bs-item').first().locator('button').first().click();await $('#bs-rotate').click();await $('#bs-keep').click();
  await $('.bs-item').first().locator('button').last().click();await $('#bs-read').click();await $('#bs-review').waitFor();
  assert.equal(await $('.bs-section').count(),1);
  assert.equal(await $('.bs-line[data-label=AST] input[type=checkbox]').isDisabled(),true);
  await $('#oc-close').click();await $('select[name=group]').selectOption('Tiêu hóa');
  assert.deepEqual(await $('[data-key]').evaluateAll(items=>items.map(n=>n.value)),['AST','AFP'],'Changing group must keep results already entered');
  await $('select[name=group]').selectOption('Gan mật');
  assert.deepEqual(await $('[data-key]').evaluateAll(items=>items.map(n=>n.value)),['AST','AFP']);
  assert.deepEqual(errors,[]);
  console.log('PASS: eight synthetic results in ruled and unruled tables, duplicate selection, unchanged earlier values, rotate, remove, cancel, results kept across groups.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
