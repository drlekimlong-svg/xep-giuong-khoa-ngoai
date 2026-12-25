'use strict';
// Browser integration test for #chung. Synthetic accounts and data only.
// From repo root: node hoi-chan/chung/live.test.cjs (Playwright and Chrome).
// Add --pglite to run the HC requests under PostgreSQL policies and triggers
// using @electric-sql/pglite in memory. Both modes block all real HTTP traffic.
// No test server: serve local assets via Playwright, mock every HTTP response
// and reject unexpected requests. Never use route.continue() or route.fetch().
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const host = 'https://hc-test.invalid';
const file = '/XepGiuong_KhoaNgoai.html';
const entry = host + file + '#chung';
const ward = 'khoa-ngoai';
const day = '2027-01-11'; // Monday following Sunday 10 January.
const question = 'QA-HC-001 Đối chiếu vị trí trên phim và báo cáo mẫu?';
const changed = 'QA-HC-002 Bổ sung kết quả giả định sau khi kết nối lại.';
const actors = {
  doctor: {role:'doctor', user_id:'11111111-1111-4111-8111-111111111111', full_name:'BS Thử Một'},
  scribe: {role:'doctor', user_id:'22222222-2222-4222-8222-222222222222', full_name:'BS Thử Hai'},
  nurse: {role:'nurse', user_id:'33333333-3333-4333-8333-333333333333', full_name:'ĐD Thử Ba'}
};
const team = [actors.doctor, actors.scribe].map(({user_id, full_name}) => ({user_id, full_name}));
const patient = {id:87, name:'Bệnh Nhân Giả QA', gender:'M', yob:1965, hisCode:'999000087',
  admittedAt:'2027-01-08', admitTime:'09:30', room:'618', bed:1, spec:'TH',
  doctor:actors.doctor.full_name, dx:'U trực tràng', want:0, src:'PK', note:''};
const wardData = {version:2, patients:[patient], doctors:team.map(x=>x.full_name), seq:88, autoFile:false};
const row = {id:ward, data:{seq:1,cases:[],sessions:{}}, version:1};
let sql;
async function startPostgres(){
  const {PGlite}=require('@electric-sql/pglite');
  const db=new PGlite();
  const ddl=name=>fs.readFileSync(path.join(root,'supabase',name+'.sql'),'utf8');
  await db.exec(
    "create role anon; create role authenticated; create role service_role bypassrls;"+
    "create schema auth; create table auth.users(id uuid primary key);"+
    "create function auth.uid() returns uuid language sql stable as $$"+
    "select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;"+
    "grant usage on schema auth to authenticated, anon;"
  );
  await db.exec(ddl('thiet-lap'));
  for(const person of Object.values(actors)){
    await db.query('insert into auth.users values ($1)',[person.user_id]);
    await db.query('insert into public.staff(user_id,full_name,role,active,must_change) values ($1,$2,$3,true,false)',
      [person.user_id,person.full_name,person.role]);
  }
  await db.query('insert into public.ward_state(id,data) values ($1,$2::jsonb)',[ward,JSON.stringify(wardData)]);
  const wardSnapshot=async()=>(await db.query('select * from public.ward_state')).rows;
  const before=await wardSnapshot();
  await db.exec(ddl('hoi-chan-3'));
  // Role and identity apply to one request, including concurrent GET + team RPC.
  const asUser=(actor,stmt,params=[])=>db.transaction(async tx=>{
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[actor.user_id]);
    await tx.exec('set local role authenticated');
    return (await tx.query(stmt,params)).rows;
  });
  const read=actor=>asUser(actor,'select * from public.hc_v3 where id=$1',[ward]);
  const patch=(actor,expected,data)=>asUser(actor,'update public.hc_v3 set data=$1::jsonb where id=$2 and version=$3 returning *',
    [JSON.stringify(data),ward,expected]);
  assert.deepEqual(await read(actors.doctor),[row]);
  assert.deepEqual(await read(actors.nurse),[]);
  return {
    read,patch,
    team:actor=>asUser(actor,'select * from public.hc_v3_team()'),
    async verify(includingFollowup=false){
      assert.deepEqual(await wardSnapshot(),before,'Original ward changed in SQL');
      assert.deepEqual(await read(actors.doctor),[row]);
      const audit=(await db.query('select version,actor from private.hc_v3_audit order by version')).rows;
      const expected=['doctor','doctor','scribe','doctor','doctor','scribe','doctor'];
      if(includingFollowup)expected.push('doctor','doctor'); // draft, then explicit submission
      assert.deepEqual(audit,expected.map((who,i)=>({version:i+2,actor:actors[who].user_id})));
      console.log('PASS: PostgreSQL stored the signed UI record; actor/version audit, triggered updates and ward snapshot verified.');
    },
    close:()=>db.close()
  };
}
const config = /var CLOUD_DEFAULT\s*=\s*\{[^\n]*?\};/;
const raw = fs.readFileSync(path.join(root,file.slice(1)),'utf8');
assert.match(raw,config,'Missing CLOUD_DEFAULT. Review mocking before running.');
const html = raw.replace(config,"var CLOUD_DEFAULT = {url: '"+host+"', key: 'mock-publishable-only'};");
const log = [], errors = [], dialogs = [];
const merged='QA-HC-003 Mẫu xung đột.', elsewhere='QA-HC-007 Máy khác bổ sung.';
let rejectNext = '', moduleReady=true, step = 'initialize';
const assetPrefix='/hoi-chan/ocr/v31/';
const ocrResources=()=>log.filter(x=>x.pathname.startsWith(assetPrefix));
const imageSignature=/data:image\/|iVBORw0KGgo|\/9j\/4A|UklGR[a-zA-Z0-9+/]{10}|blob:(?:https:|null)|qa-(?:ocr-fixture|sheet-\d+)\.png|[A-Za-z0-9+/]{1200}/i;
// The follow-up accepts only a manually corrected AFP. The original reading,
// table headers, other results, raw OCR content and attachments stay local.
const unreviewed=/26[,.]5(?!\d)\s*ng|3[,.]8\s*ng|Glucose|Albumin|GGT|PHIẾU XÉT NGHIỆM|"(?:ocr|ocrText|raw|rawText|images?|attachments?)"\s*:/i;
let scanning=false, revoked=false;
function mark(name) { step=name; console.log(name); }
function count(pathname,method) {
  return log.filter(x=>x.pathname===pathname && (!method || x.method===method)).length;
}
const HC='/rest/v1/hc_v3', TEAM='/rest/v1/rpc/hc_v3_team', WARD='/rest/v1/ward_state';
const hcReads=()=>count(HC,'GET')+count(TEAM);
const offlineGuard = async route => {
  const req=route.request(), url=new URL(req.url()), method=req.method();
  const {pathname}=url, params=url.searchParams, headers=req.headers();
  const json=(value,status=200)=>route.fulfill({status,json:value});
  log.push({pathname,method});
  try {
    assert.equal(url.origin,host,'Attempted request outside isolated test origin');
    const bodyText=req.postData()||'';
    assert.ok(!imageSignature.test(bodyText+url.search),'Unexpected image data in request');
    assert.doesNotMatch(bodyText+decodeURIComponent(url.search),unreviewed,'Unapproved OCR data in request');
    if(scanning){
      assert.equal(method,'GET','Reading the OCR image should not send application data');
      assert.ok(!/12[,.]5|QA-HC-|999000087/i.test(decodeURIComponent(url.search)),'Unexpected OCR or patient data in query');
    }
    if(pathname.startsWith(assetPrefix)){
      assert.equal(method,'GET');
      assert.match(pathname.slice(assetPrefix.length),/^[\w.-]+\.(?:js|wasm|bin|traineddata)(?:\.gz)?$/);
      const allHeaders=await req.allHeaders();
      for(const name of ['authorization','apikey','cookie','referer'])assert.ok(!allHeaders[name],'Unexpected credential or referrer on OCR asset');
      assert.match(url.search,/^\?v=[a-f0-9]{12}$/i,'OCR asset URL should contain only a static version hash');
      const filePath=path.join(root,pathname.slice(1));
      const contentType=pathname.endsWith('.js')?'application/javascript':pathname.endsWith('.wasm')?'application/wasm':'application/octet-stream';
      return route.fulfill({body:fs.readFileSync(filePath),contentType});
    }
    if(method==='GET' && pathname===file)
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(method==='GET' && /^\/hoi-chan\/(?:chung\/)?[\w.-]+\.(js|css)$/.test(pathname))
      return route.fulfill({path:path.join(root,pathname.slice(1))});
    if(method==='GET' && ['/phien-ban.txt','/favicon.ico'].includes(pathname))
      return route.fulfill({status:204});
    if(method==='POST' && pathname==='/auth/v1/token'){
      assert.equal(params.get('grant_type'),'password');
      const {email,password}=req.postDataJSON();
      assert.equal(password,'mock-only');
      const who=email.split('@')[0], actor=actors[who];
      assert.ok(actor,'Unknown mock account');
      return json({access_token:'mock-'+who,refresh_token:'local-mock-only',
        expires_in:3600,user:{id:actor.user_id,email}});
    }
    const who=(headers.authorization||'').replace(/^Bearer mock-/,'');
    const actor=actors[who];
    assert.ok(actor,'Request without a mock account');
    if(method==='POST' && pathname==='/auth/v1/logout')return json({});
    if(method==='GET' && pathname==='/rest/v1/staff'){
      assert.equal(params.get('user_id'),'eq.'+actor.user_id);
      return json([{...actor,login_id:who,active:true,must_change:false}]);
    }
    if(pathname===WARD){
      assert.equal(method,'GET','Conference activity attempted to change the ward');
      assert.equal(params.get('id'),'eq.'+ward);
      return json([{id:ward,data:wardData,version:4}]);
    }
    if(pathname===TEAM || pathname===HC)assert.equal(actor.role,'doctor','Nurse attempted an HC request');
    if(!moduleReady && (pathname===TEAM || pathname===HC))return json({message:'Optional module not installed'},404);
    if(pathname===TEAM && method==='POST')return json(sql?await sql.team(actor):team);
    if(pathname===HC && method==='GET'){
      assert.equal(params.get('id'),'eq.'+ward);
      if(revoked)return json({message:'Test permission revoked'},403);
      return json(sql?await sql.read(actor):[row]);
    }
    if(pathname===HC && method==='PATCH'){
      assert.equal(params.get('id'),'eq.'+ward);
      assert.match(headers.prefer||'',/return=representation/);
      assert.match(params.get('version')||'',/^eq\.\d+$/,'Missing optimistic version');
      const body=req.postDataJSON();
      assert.ok(body.data && Array.isArray(body.data.cases) && body.data.sessions);
      assert.ok(!body.data.rooms && !body.data.patients,'Unexpected ward payload');
      const fault=rejectNext; rejectNext='';
      if(fault==='offline')return route.abort('internetdisconnected');
      if(sql){
        const expected=Number(params.get('version').slice(3));
        if(fault==='conflict'){
          // A second session fills in another field first, advancing the SQL version.
          const data=structuredClone(row.data);data.cases[0].update=elsewhere;
          const [newer]=await sql.patch(actors.scribe,row.version,data);
          assert.equal(newer.version,row.version+1);
          Object.assign(row,newer);
        }
        const saved=await sql.patch(actor,expected,body.data);
        if(fault==='conflict')assert.deepEqual(saved,[]);
        else {
          assert.deepEqual(saved,[{id:ward,data:body.data,version:expected+1}]);
          Object.assign(row,saved[0]);
        }
        return json(saved);
      }
      if(fault==='conflict'){row.version++;row.data=structuredClone(row.data);row.data.cases[0].update=elsewhere;}
      if(params.get('version')!=='eq.'+row.version)return json([]);
      row.version++; row.data=body.data;
      return json([row]);
    }
    assert.fail('Unexpected '+method+' '+pathname);
  }catch(err){
    errors.push(err.message);
    return route.abort('blockedbyclient');
  }
};

(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
  const ctx=await browser.newContext({serviceWorkers:'block',locale:'vi-VN',
    timezoneId:'Asia/Ho_Chi_Minh',viewport:{width:1320,height:900}});
  await ctx.route('**/*',offlineGuard);
  if (ctx.routeWebSocket) await ctx.routeWebSocket('**/*',socket=>{
    errors.push('Unexpected WebSocket'); return socket.close();
  });
  await ctx.addInitScript(([imagePattern,unreviewedPattern])=>{
    // Track transient writes too, even when the key is removed before reload.
    window.qaLeaks=[];
    const sensitive=new RegExp(imagePattern+'|'+unreviewedPattern+'|QA-HC-|999000087|anbinh\\.hc3\\.sandbox|hc_v3|"cases"\\s*:|CEA\\s*12[,.]5|26[,.]50\\s*ng','i');
    window.qaStorageLeaks=()=>[...window.qaLeaks,...[localStorage,sessionStorage].flatMap(store=>
      Object.keys(store).filter(k=>sensitive.test(k+' '+store.getItem(k))))];
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(sensitive.test(k+' '+v))window.qaLeaks.push(k);
      return set.apply(this,arguments);
    };
  },[imageSignature.source,unreviewed.source]);
  const page=await ctx.newPage();
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',async d=>{
    dialogs.push(d.message());
    if(d.type()==='confirm' && !/Đăng xuất/i.test(d.message()))await d.dismiss();
    else await d.accept();
  });
  const $=s=>page.locator(s);
  const hc=s=>$('#hc-root '+s);
  const fire=a=>hc('[data-hc="'+a+'"]').first().click();
  const field=n=>hc('[name="'+n+'"]');
  const bed=$('.bed[data-act="patient"][data-pid="87"]');
  const home=$('#hc-open[data-act="hcHome"]');
  const request=$('[data-act="hcPatient"][data-pid="87"]');
  async function clean(){
    const leaks=await page.evaluate(()=>window.qaStorageLeaks());
    assert.deepEqual(leaks,[],'HC data written to browser storage');
    assert.equal(count(WARD),count(WARD,'GET'),'Ward state was changed');
    assert.deepEqual(errors,[]);
  }
  async function login(who){
    await $('#login').waitFor();
    await $('#l_email').fill(who); await $('#l_pass').fill('mock-only');
    await $('#l_btn').click();
    await bed.waitFor();
    await $('#login').waitFor({state:'hidden'});
  }
  async function logout(){
    await $('[data-act="logout"]').click();
    await $('#login').waitFor();
    assert.equal(await $('#hc-root').isVisible(),false);
    assert.equal(await home.isVisible(),false);
    assert.equal(await bed.count(),0);
    assert.doesNotMatch(await page.evaluate(()=>document.querySelector('#hc-root')?.textContent||''),/QA-HC-|999000087/);
    await clean();
  }
  async function openSaved(){
    await home.click();
    await hc('.hc-detail').waitFor();
    assert.equal(await hc('#hc-day').inputValue(),day);
    assert.equal(await hc('.hc-casebtn').count(),1);
    assert.equal(await hc('[data-hc="reset"]').count(),0);
    assert.ok((await hc('.hc-question').innerText()).includes(row.data.cases[0].question));
  }
  const send=()=>hc('.hcf-send').click();
  const confirm=async()=>{await field('identityConfirmed').check();};
  async function testOCR(){
    mark('01b. On-demand OCR, isolated review and confirmed insertion in one field');
    const rows=hc('.hcf-row');
    await hc('[data-optional] button').filter({hasText:'CEA'}).click();
    const rowForLab=rows.last();
    const fieldForLab=rowForLab.locator('textarea[data-value]');
    assert.equal(await hc('.hcf-row [data-scan]').count(),await rows.count());
    assert.equal(await fieldForLab.inputValue(),'');
    assert.equal(ocrResources().length,0,'OCR assets should not load on opening a record or form');
    assert.equal(await field('identityConfirmed').isChecked(),false);
    await confirm();
    const allValues=()=>hc('.hcf-row textarea[data-value]').evaluateAll(xs=>xs.map(x=>x.value));
    const before=await allValues();
    const png=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=680;canvas.height=150;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.font='56px Arial';ctx.fillStyle='#142030';ctx.fillText('CEA  12,5 ng/mL',72,95);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    scanning=true;
    try{
      await rowForLab.locator('[data-scan]').click();
      await $('#oc-dialog').waitFor();
      assert.equal(await $('#oc-demo').count(),0,'Training examples must not appear in the shared form');
      await $('#oc-file').setInputFiles({name:'qa-ocr-fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
      await $('#oc-read').waitFor();
      assert.equal(ocrResources().length,0,'Do not fetch the OCR engine before the user asks to read');
      await $('#oc-read').click();
      await page.waitForFunction(()=>{
        const out=document.querySelector('#oc-result'),msg=document.querySelector('#oc-msg');
        return (out?.getClientRects().length&&out.value.trim())||(!msg?.hidden&&msg?.textContent);
      },null,{timeout:30000});
      assert.ok(ocrResources().length,'OCR did not request local static assets');
      const result=$('#oc-result'),ok=$('#oc-ok'),insert=$('#oc-insert');
      const recognized=(await result.inputValue()).trim();
      assert.match(recognized,/12[,.]5/,'OCR could not read test image: '+recognized);
      assert.deepEqual(await allValues(),before,'Recognizing an image must not commit unreviewed text');
      assert.ok(await insert.isDisabled());
      await ok.check();assert.ok(await insert.isEnabled());
      const reviewed='CEA 12,5 ng/mL (QA-HC-005)';
      await result.fill(reviewed);
      assert.ok(!await ok.isChecked()&&await insert.isDisabled());
      await ok.check();await insert.click();
      await $('#oc-dialog').waitFor({state:'hidden'});
      assert.equal(await field('identityConfirmed').isChecked(),false,'OCR insertion must require a fresh patient identity check');
      const expected=before.slice();
      expected[expected.length-1]=reviewed;
      assert.deepEqual(await allValues(),expected);
      assert.equal(count(HC,'PATCH'),0,'Inserting reviewed text must not send the form');
      for(const name of ['core.js','core.wasm','vie.traineddata'])assert.ok(count(assetPrefix+name,'GET')>0,'Missing OCR asset '+name);
      await clean();
      console.log('Local OCR read',JSON.stringify(recognized),'using',ocrResources().map(x=>x.pathname));
      return reviewed;
    }finally{scanning=false;}
  }
  async function testBatchOCR(){
    mark('11. Shared sheet OCR: two synthetic pages, preserve prior CEA, approve only one edited AFP');
    const signed=structuredClone(row.data.cases[0]);
    const writes=count(HC,'PATCH'), version=row.version;
    revoked=false;
    await login('doctor');await openSaved();await fire('again');
    await hc('#bs-open').waitFor();
    const details=()=>hc('.hcf-row').evaluateAll(rows=>rows.map(r=>({
      label:r.querySelector('[data-key]')?.value||r.querySelector('[data-fixed]').textContent,
      value:r.querySelector('[data-value]').value,
      status:r.querySelector('[data-state]')?.value||'',
      due:r.querySelector('[data-due]')?.value||''
    })));
    const prior=await details();
    const [y,m,dd]=signed.day.split('-'),aged=signed.details.map(d=>({...d,value:d.value+` (theo phiếu hội chẩn ${dd}/${m}/${y})`}));
    assert.deepEqual(prior.filter(d=>d.value),aged,'Old results must carry their meeting date');
    assert.ok(prior.some(d=>d.label==='CEA'&&d.value.includes('QA-HC-005')));
    const reviewed={label:'AFP',value:'26,50 ng/mL',status:'',due:''};
    const expected=[...aged,reviewed];
    await field('question').fill('QA-HC-006 Đối chiếu các kết quả bổ sung?');
    await confirm();
    scanning=true;
    try{
      await hc('#bs-open').click();await $('#oc-dialog').waitFor();
      assert.equal(await $('#bs-demo').count(),0,'Live users must not see training samples');
      assert.ok(await $('#bs-files').evaluate(el=>el.multiple));
      // Two copies of one entirely synthetic lab report, with and without a grid.
      // Run the app's real OCR engine. Never replace worker or parser results.
      const pages=await page.evaluate(()=>[true,false].map(grid=>{
        const table=[['STT','Tên xét nghiệm','Kết quả','Đơn vị','Tham chiếu'],
          ['1','AFP','26,5','ng/mL','0 - 7'],['2','CEA','3,8','ng/mL','0 - 5'],
          ['3','AST','18','U/L','0 - 40'],['4','ALT','27','U/L','0 - 41'],
          ['5','GGT','26','U/L','0 - 60'],['6','Albumin','41','g/L','35 - 52'],
          ['7','TSH','1,4','mIU/L','0,4 - 4'],['8','Glucose','5,1','mmol/L','3,9 - 6,1']];
        const c=document.createElement('canvas');c.width=1230;c.height=800;
        const g=c.getContext('2d'),columns=[28,152,555,766,968,1202];
        g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='#111';
        g.font='bold 34px Arial';g.fillText('PHIẾU XÉT NGHIỆM MẪU',390,70);
        g.font='32px Arial';
        table.forEach((r,i)=>r.forEach((v,j)=>g.fillText(v,columns[j]+23,167+i*70)));
        if(grid){
          for(let i=0;i<=table.length;i++)g.fillRect(28,120+70*i,1176,2);
          for(const x of columns)g.fillRect(x,120,2,630);
        }
        return c.toDataURL('image/png').split(',')[1];
      }));
      await $('#bs-files').setInputFiles(pages.map((s,i)=>({
        name:'qa-sheet-'+i+'.png',mimeType:'image/png',buffer:Buffer.from(s,'base64')
      })));
      await $('#bs-pages .bs-item').nth(1).waitFor();
      await $('#bs-read').click();
      await $('#bs-review').waitFor({timeout:60000});
      const lines=label=>$('#bs-review .bs-line[data-label="'+label+'"]');
      const boxes=label=>lines(label).locator('input[type=checkbox]');
      const inputs=label=>lines(label).locator('input[type=text]');
      const ok=$('#bs-ok'),insert=$('#bs-insert');
      assert.equal(await $('#bs-review .bs-section').count(),2);
      assert.equal(await $('#bs-review .bs-line input[type=checkbox]:checked').count(),0);
      assert.ok(await ok.isDisabled()&&!(await ok.isChecked())&&await insert.isDisabled());
      for(const label of ['AFP','CEA','AST'])assert.equal(await lines(label).count(),2);
      for(const i of [0,1]){
        assert.ok(await boxes('CEA').nth(i).isEnabled()&&!await boxes('CEA').nth(i).isChecked(),'A new result may replace a carried-over one, only when ticked');
        assert.match(await lines('CEA').nth(i).innerText(),/Kết quả cũ/);
        assert.match(await inputs('AFP').nth(i).inputValue(),/^26[,.]5\s*ng\s*\/\s*ml$/i);
      }
      await boxes('AST').first().check();
      await boxes('AFP').first().check();
      await boxes('AFP').last().check();
      assert.equal(await boxes('AFP').first().isChecked(),false,'At most one source per analyte');
      await ok.check();assert.ok(await insert.isEnabled());
      await inputs('AFP').last().fill(reviewed.value);
      assert.equal(await boxes('AFP').last().isChecked(),false,'Edited line needs fresh approval');
      assert.ok(await boxes('AST').first().isChecked(),'Editing AFP must preserve unrelated choices');
      assert.ok(!await ok.isChecked()&&await insert.isDisabled(),'A change must invalidate final confirmation');
      await boxes('AST').first().uncheck();
      assert.ok(await ok.isDisabled()&&await insert.isDisabled());
      await boxes('AFP').last().check();
      assert.ok(!await ok.isChecked()&&await insert.isDisabled());
      await ok.check();assert.ok(await insert.isEnabled());
      assert.deepEqual(await details(),prior,'Review must not mutate the registration form');
      await insert.click();await $('#oc-dialog').waitFor({state:'detached'});
      assert.deepEqual(await details(),[...prior,reviewed],'Expected only the approved text and no status changes');
      assert.equal(await field('identityConfirmed').isChecked(),false,'Confirm identity again after sheet insertion');
      assert.equal(count(HC,'PATCH'),writes,'Scanning or inserting must never save a case');
      assert.equal(row.version,version);await clean();
    }finally{scanning=false;}
    mark('12. Explicit draft, reload and submit: the stored and projected text excludes unreviewed results');
    const draft=hc('.hcf [data-draft]');
    await draft.click();
    assert.equal(count(HC,'PATCH'),writes,'Cannot save without rechecking the patient');
    await confirm();await draft.click();
    await hc('.hc-listrow').waitFor();
    assert.equal(row.data.cases.length,2);
    const follow=()=>row.data.cases.find(c=>c.previousId===signed.id);
    assert.equal(follow().status,'draft');assert.deepEqual(follow().details,expected);
    assert.equal(count(HC,'PATCH'),writes+1);await clean();
    await page.reload();await bed.waitFor();await bed.click();await request.click();
    await hc('.hcf').waitFor();
    assert.equal(await field('identityConfirmed').isChecked(),false);
    assert.deepEqual(await details(),[...prior,reviewed],'Server draft must restore just the reviewed fields');
    await confirm();await send();await hc('.hc-detail').waitFor();
    assert.equal(count(HC,'PATCH'),writes+2);
    assert.equal(row.version,version+2);
    assert.equal(row.data.cases.length,2);
    assert.deepEqual(row.data.cases.find(c=>c.id===signed.id),signed,'Prior signed record was changed');
    assert.equal(follow().status,'ready');assert.deepEqual(follow().details,expected);
    await fire('show');
    const projected=await hc('.hc-slidebody').innerText();
    assert.ok(projected.includes(reviewed.value)&&projected.includes('QA-HC-005'));
    assert.doesNotMatch(projected,unreviewed);
    await fire('agenda');await fire('beds');await logout();await clean();
    console.log('PASS: shared sheet OCR, manual re-approval, draft roundtrip and explicit submission.');
  }
  try{
    if(process.argv.includes('--pglite'))sql=await startPostgres();
    await page.clock.setFixedTime(new Date('2027-01-10T07:00:00+07:00'));
    mark('01. Sign in with mocked doctor and register from ward record');
    await page.goto(entry);
    await $('#login').waitFor();
    assert.equal(hcReads(),0);
    await login('doctor');
    await home.waitFor();
    await bed.click(); await request.click();
    await hc('.hcf').waitFor();
    assert.ok((await hc('.hcf').textContent()).includes(patient.name));
    assert.equal(await field('day').inputValue(),day);
    assert.equal(await field('disease').inputValue(),patient.dx);
    assert.equal(await field('doctor').inputValue(),patient.doctor);
    const reviewed=await testOCR();
    await field('question').fill(question);
    assert.equal(await field('identityConfirmed').isChecked(),false);
    await send();
    assert.equal(count(HC,'PATCH'),0,'Must check patient identity first');
    await confirm();await send();
    await hc('.hc-detail').waitFor();
    assert.equal(count(HC,'PATCH'),1);
    assert.equal(row.version,2);assert.equal(row.data.cases.length,1);
    const saved=row.data.cases[0];
    assert.equal(saved.details.find(x=>x.label==='CEA')?.value,reviewed);
    assert.ok(!imageSignature.test(JSON.stringify(saved)));
    assert.equal(saved.patient.id,patient.id);
    assert.equal(saved.patient.hisCode,patient.hisCode);
    assert.equal(saved.requestedBy,actors.doctor.user_id);
    assert.equal(saved.question,question);assert.equal(saved.day,day);
    assert.equal(saved.status,'ready'); assert.ok(count(HC,'GET')>0);
    await clean();
    mark('02. Reload from server, keep a single request, check 90-minute meeting');
    const prevReads=count(HC,'GET');
    await page.reload(); await bed.waitFor();await openSaved();
    assert.ok(count(HC,'GET')>prevReads);
    assert.match(await $('#hc-root').innerText(),/90 phút/);
    await fire('beds');await bed.click();await request.click();
    await hc('.hc-detail').waitFor();
    assert.equal(row.data.cases.length,1);
    await clean();
    mark('03. Failed save preserves editing text, retry succeeds');
    await fire('edit');await field('question').fill(changed);await confirm();
    rejectNext='offline';
    const failure=page.waitForEvent('requestfailed',req=>req.method()==='PATCH'&&new URL(req.url()).pathname===HC);
    await send();await failure;
    await page.waitForFunction(()=>!document.querySelector('.hcf-send')?.disabled);
    assert.equal(await field('question').inputValue(),changed);
    assert.equal(row.version,2);assert.equal(row.data.cases[0].question,question);
    await clean();await send();
    await hc('.hc-detail').waitFor();
    assert.equal(row.version,3);assert.equal(row.data.cases[0].question,changed);
    assert.equal(row.data.cases.length,1);
    await clean();
    mark('04. Another computer saved first: keep both changes, save once on the newer version');
    await fire('edit');await field('question').fill(merged);await confirm();
    rejectNext='conflict';
    await send();await hc('.hc-detail').waitFor();
    assert.equal(row.version,5);assert.equal(row.data.cases.length,1);
    assert.equal(row.data.cases[0].question,merged);
    assert.equal(row.data.cases[0].update,elsewhere,'The other computer lost its change');
    assert.ok(!dialogs.some(t=>/Máy khác vừa lưu/.test(t)),'Different fields must merge without asking');
    await clean();
    await page.reload();await bed.waitFor();await openSaved();
    assert.equal(count(HC,'PATCH'),5);
    assert.ok(count(TEAM)>0,'Missing staff directory query');
    await fire('beds');await logout();
    mark('05. Nurse and signed-out users cannot access conference data');
    const before=hcReads();
    await login('nurse');
    assert.equal(await home.isVisible(),false);
    await bed.click();await $('#modal').waitFor();
    assert.equal(await request.isVisible(),false);
    assert.equal(await $('.hc-bed:visible').count(),0);
    await $('#modal [data-act="close"]').first().click();
    await logout();
    assert.equal(before,hcReads(),'Unexpected conference reads for nurse or signed-out visitor');
    assert.equal(count('/auth/v1/logout','POST'),2);
    await clean();
    mark('06. Optional tables absent: no fallback to demo storage, ward still available');
    moduleReady=false;
    await login('doctor');await home.click();
    await $('#modal [data-act="hcHome"]').waitFor();
    assert.match(await $('#modal').innerText(),/chưa được kích hoạt/i);
    assert.equal(await $('#hc-root').isVisible(),false);
    await $('#modal [data-act="close"]').first().click();
    await bed.click();await request.click();
    await $('#modal [data-act="hcHome"]').waitFor();
    assert.equal(count(HC,'PATCH'),5);
    await clean();
    moduleReady=true;
    await $('#modal [data-act="hcHome"]').click();
    await hc('.hc-detail').waitFor();
    mark('07. Configure paired doctor identities and a 15-minute topic');
    await fire('config');await hc('.hc-settings').waitFor();
    const saveMeeting=()=>hc('.hc-settings button.primary').click();
    const topic='Chuyên đề đối chiếu vị trí mẫu';
    for(const fieldName of ['chairId','scribeId']){
      const values=await field(fieldName).locator('option').evaluateAll(els=>els.filter(e=>e.value).map(e=>[e.value,e.label]));
      assert.deepEqual(values.sort(),team.map(t=>[t.user_id,t.full_name]).sort());
      await field(fieldName).selectOption(actors.doctor.user_id);
    }
    await saveMeeting();
    assert.match(dialogs.at(-1),/hai người khác nhau/);
    assert.equal(count(HC,'PATCH'),5);
    await field('scribeId').selectOption(actors.scribe.user_id);
    await field('topic').fill(topic);
    await field('speaker').fill(actors.scribe.full_name);
    await saveMeeting();
    await hc('.hc-detail').waitFor();
    const session=row.data.sessions[day];
    assert.equal(session.duration,90);
    assert.equal(session.time,'07:30');
    assert.equal(session.chairId,actors.doctor.user_id);
    assert.equal(session.chair,actors.doctor.full_name);
    assert.equal(session.scribeId,actors.scribe.user_id);
    assert.equal(session.scribe,actors.scribe.full_name);
    assert.equal(session.topic,topic);
    await hc('.hc-plan summary').click();
    const plan=await hc('.hc-plan').innerText();
    for(const slot of ['07:30–07:40','07:40–08:35','08:35–08:50','08:50–09:00'])assert.ok(plan.includes(slot));
    await fire('beds');await logout();
    mark('08. Scribe saves draft but cannot sign. Separate projection omits identifiers and notes');
    await login('scribe');await openSaved();
    await fire('show');
    await hc('.hc-slidebody').waitFor();
    const projection=await hc('.hc-project').innerText();
    assert.ok(projection.includes(merged));
    assert.doesNotMatch(projection,/999000087|Bệnh Nhân Giả QA|DỮ LIỆU GIẢ/);
    await fire('topic');assert.ok((await hc('.hc-talk').innerText()).includes(topic));
    await fire('agenda');await fire('show');
    const popup=page.waitForEvent('popup');
    await fire('separate');
    const projectionPage=await popup;
    const external=projectionPage.locator('#hc-root');
    await projectionPage.locator('.hc-slidebody').waitFor();
    assert.ok((await external.innerText()).includes(merged));
    await fire('note');
    const conclusion='QA-HC-004 Ý kiến thư ký chỉ có trên máy chính';
    await field('conclusion').fill(conclusion);
    await hc('[data-preview]').click();
    await hc('.hcn-preview').waitFor();
    assert.equal(await hc('[data-final]').count(),0);
    assert.doesNotMatch(await external.innerText(),/QA-HC-004|999000087|Bệnh Nhân Giả QA/);
    await hc('[data-preview-draft]').click();
    await hc('.hc-detail').waitFor();
    assert.equal(row.data.cases[0].note.final,false);
    assert.equal(row.data.cases[0].note.recordedBy,actors.scribe.user_id);
    assert.equal(row.data.cases[0].note.conclusion,conclusion);
    const closed=projectionPage.waitForEvent('close');
    await fire('beds');await closed;await logout();
    mark('09. Chair verifies, signs and locks the meeting assignments');
    await login('doctor');await openSaved();await fire('note');
    assert.equal(await field('conclusion').inputValue(),conclusion);
    await hc('[data-preview]').click();
    const final=hc('[data-final]');
    await final.waitFor();
    assert.ok(await final.isDisabled());
    await hc('.hcn-preview input[type=checkbox]').check();
    await final.click();
    await hc('.hc-result').waitFor();
    const signed=row.data.cases[0].note;
    assert.equal(signed.final,true);
    assert.equal(signed.chairId,actors.doctor.user_id);
    assert.equal(signed.scribeId,actors.scribe.user_id);
    assert.equal(signed.conclusion,conclusion);
    await fire('config');await hc('.hc-settings').waitFor();
    assert.equal(await field('chairId').count(),0);
    assert.equal(await field('scribeId').count(),0);
    await fire('agenda');
    mark('10. Access revocation closes an active scan without another write');
    await fire('again');
    await hc('.hcf-row [data-scan]').first().click();
    await $('#oc-dialog').waitFor();
    revoked=true;
    const denial=page.waitForResponse(r=>new URL(r.url()).pathname===HC&&r.status()===403);
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await denial;
    await $('#oc-dialog').waitFor({state:'detached'});
    assert.equal(await $('#hc-root').isVisible(),false);
    await $('#modal [data-act="close"]').first().click();
    await logout();
    assert.equal(count(HC,'PATCH'),8);
    await clean();
    if(sql)await sql.verify();
    await testBatchOCR();
    if(sql)await sql.verify(true);
    console.log('PASS: #chung, doctor, nurse, persistence, optimistic saves, network failure, logout, storage isolation.');
  }catch(err){
    console.error('FAIL',step,err,errors,dialogs,log.slice(-15));
    console.error((await page.locator('body').innerText()).slice(0,650));
    process.exitCode=1;
  }finally{await browser.close();if(sql)await sql.close();}
})().catch(err=>{console.error(err); process.exitCode=1;});
