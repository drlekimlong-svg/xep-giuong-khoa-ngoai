'use strict';
// Khung thử nhiều máy cùng lúc: SQL thật của kho trên PostgreSQL trong bộ nhớ, mỗi máy một cửa sổ Chrome.
// Không có yêu cầu nào ra mạng thật. Chỉ dùng tên giả.
//   const K=await khung({now,patients,discharged,hc});  const a=await K.mo('bs1');
//   a.page · a.hc(sel) · a.fire(nút) · a.field(tên) · a.dialogs · a.opt.dongY · a.moCa(pid) · a.gui()
//   K.hc() dòng hc_v3 hiện tại · K.su(sql) quyền chủ sở hữu · K.ward(f) sửa sơ đồ giường · K.state.fault · K.dong()
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {PGlite}=require('@electric-sql/pglite');
const root=process.env.HC_ROOT||path.resolve(__dirname,'../..');
const host='https://hc-test.invalid',file='/XepGiuong_KhoaNgoai.html',ID='khoa-ngoai';
const raw=fs.readFileSync(path.join(root,file.slice(1)),'utf8');
const conf=/var CLOUD_DEFAULT\s*=\s*\{[^\n]*?\};/;
if(!conf.test(raw))throw Error('Khong thay CLOUD_DEFAULT');
const html=raw.replace(conf,"var CLOUD_DEFAULT = {url: '"+host+"', key: 'mock-publishable-only'};");
const uid=n=>`${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const people={
  bs1:{role:'doctor',full_name:'BS Thử Một',user_id:uid(1)},
  bs2:{role:'doctor',full_name:'BS Thử Hai',user_id:uid(2)},
  bs3:{role:'doctor',full_name:'BS Thử Ba',user_id:uid(3)},
  qt:{role:'admin',full_name:'BS Quản Trị',user_id:uid(4)},
  dd:{role:'nurse',full_name:'ĐD Thử Năm',user_id:uid(5)},
  moi:{role:'doctor',full_name:'BS Chưa Đổi',user_id:uid(6),must_change:true}
};
const benh=(id,o={})=>({id,name:'Người Bệnh Giả '+id,gender:id%2?'M':'F',yob:1950+id%30,hisCode:'9990'+String(id).padStart(4,'0'),
  admittedAt:'2026-12-18',admitTime:'09:30',room:'616',bed:(id%6)+1,spec:'TH',doctor:people.bs1.full_name,dx:'U đại tràng',want:0,src:'PK',note:'',...o});
// Chrome dùng chung cho cả tiến trình và không đóng ở đây: đóng Chrome có lúc mất 20 giây. Gọi process.exit là hết.
let browser;const moDangChay=new Set();
// Dựng cơ sở dữ liệu trống mất vài giây, nên dựng một lần rồi chép cho từng tình huống.
let trong;
const dbTrong=()=>trong||(trong=(async()=>{const d=new PGlite();await d.query('select 1');const b=await d.dumpDataDir('none');await d.close();return b;})());
const dongHet=()=>Promise.all([...moDangChay].map(K=>K.dong()));
module.exports=async function khung({now='2026-12-25T07:20:00+07:00',patients=[benh(87),benh(88),benh(89)],discharged=[],hc=null,version='',channel='chrome'}={}){
  if(!browser)browser=chromium.launch({channel,headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
  const [br,loadDataDir]=await Promise.all([browser,dbTrong()]),db=new PGlite({loadDataDir}),errors=[],log=[];
  const ddl=n=>fs.readFileSync(path.join(root,'supabase',n+'.sql'),'utf8');
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;"+
    "create schema auth; create table auth.users(id uuid primary key);"+
    "create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;"+
    "grant usage on schema auth to authenticated, anon;");
  await db.exec(ddl('thiet-lap'));
  for(const p of Object.values(people)){
    await db.query('insert into auth.users values ($1)',[p.user_id]);
    await db.query('insert into public.staff(user_id,full_name,role,active,must_change) values ($1,$2,$3,true,$4)',[p.user_id,p.full_name,p.role,!!p.must_change]);
  }
  const wardData={version:2,patients,discharged,doctors:Object.values(people).filter(p=>p.role!=='nurse').map(p=>p.full_name),seq:900,autoFile:false};
  await db.query('insert into public.ward_state(id,data) values ($1,$2::jsonb)',[ID,JSON.stringify(wardData)]);
  await db.exec(ddl('hoi-chan-3'));
  const su=(q,p=[])=>db.query(q,p).then(r=>r.rows);
  if(hc){   // nap san phieu cu: tat trigger, giong du lieu da co tren may chu
    await db.exec('alter table public.hc_v3 disable trigger hc_v3_before_write');
    await su('update public.hc_v3 set data=$1::jsonb',[JSON.stringify(hc)]);
    await db.exec('alter table public.hc_v3 enable trigger hc_v3_before_write');
  }
  const asUser=(p,q,a=[])=>db.transaction(async tx=>{
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[p.user_id]);
    await tx.exec('set local role authenticated');
    return (await tx.query(q,a)).rows;
  });
  const HC='/rest/v1/hc_v3',TEAM='/rest/v1/rpc/hc_v3_team',WARD='/rest/v1/ward_state';
  const state={version,fault:''};   // 'mat': đã lưu nhưng mất câu trả lời · 'dangnhap': máy chủ đăng nhập lỗi 500 · 'cham': đọc phiếu mất 8 giây
  async function guard(route){
    const req=route.request(),url=new URL(req.url()),method=req.method(),q=url.searchParams,pathname=url.pathname;
    const json=(v,s=200)=>route.fulfill({status:s,json:v});
    if(url.origin!==host){errors.push('Ra ngoai: '+url.origin);return route.abort('blockedbyclient');}
    log.push(method+' '+pathname+(pathname==='/auth/v1/logout'?url.search:''));
    try{
      if(method==='GET'&&pathname===file)return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      if(method==='GET'&&pathname==='/phien-ban.txt')return state.version?route.fulfill({body:state.version}):route.fulfill({status:204});
      if(method==='GET'&&pathname==='/favicon.ico')return route.fulfill({status:204});
      if(method==='GET'&&pathname.startsWith('/hoi-chan/')&&!pathname.includes('..')){
        const f=path.join(root,pathname.slice(1));
        if(fs.existsSync(f))return route.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.wasm')?'application/wasm':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});
        return route.fulfill({status:404});
      }
      if(pathname==='/auth/v1/token'){
        if(state.fault==='dangnhap')return json({message:'upstream'},500);
        const b=req.postDataJSON(),who=(b.email||b.refresh_token).split('@')[0].replace(/^r-/,'');
        if(!people[who]||(b.password&&b.password!=='mock-only'))return json({error:'invalid'},400);
        return json({access_token:'mock-'+who,refresh_token:'r-'+who,expires_in:360000,user:{id:people[who].user_id,email:who+'@khoangoai.invalid'}});
      }
      const p=people[(req.headers().authorization||'').replace(/^Bearer mock-/,'')];
      if(!p)return json({message:'JWT'},401);
      if(pathname==='/auth/v1/logout')return json({});
      if(pathname==='/rest/v1/staff')return json(await asUser(p,'select full_name,role,login_id,must_change,active from public.staff where user_id=$1',[p.user_id]));
      if(pathname===TEAM)return json(await asUser(p,'select * from public.hc_v3_team()'));
      if(pathname===HC&&method==='GET'&&state.fault==='cham')await new Promise(r=>setTimeout(r,8000));
      if(pathname===HC&&method==='GET')return json(await asUser(p,'select '+(q.get('select')==='version'?'version':'id,version,data')+' from public.hc_v3 where id=$1',[ID]));
      if(pathname===HC&&method==='PATCH'){const rows=await asUser(p,'update public.hc_v3 set data=$1::jsonb where id=$2 and version=$3 returning id,version,data',[JSON.stringify(req.postDataJSON().data),ID,+q.get('version').slice(3)]);
        if(state.fault==='mat'){state.fault='';return route.abort('connectionreset');}return json(rows);}
      if(pathname===WARD&&method==='GET')return json(await asUser(p,'select '+(q.get('select')==='version'?'version':'data,version')+' from public.ward_state where id=$1',[ID]));
      if(pathname===WARD&&method==='PATCH'){const b=req.postDataJSON();return json(await asUser(p,'update public.ward_state set data=$1::jsonb,updated_by=$2 where id=$3 and version=$4 returning version',[JSON.stringify(b.data),b.updated_by,ID,+q.get('version').slice(3)]));}
      errors.push('La: '+method+' '+pathname);return json({message:'x'},404);
    }catch(e){
      log.push('  SQL '+(e.code||'')+' '+e.message);
      return json({code:e.code,message:e.message},e.code==='42501'?403:400);
    }
  }
  const ctxs=[];
  // the: máy đã mở, để mở thêm một thẻ trong cùng trình duyệt
  async function mo(who,{width=1320,height=900,login=true,luc=now,touch=false,the=null}={}){
    const ctx=the?the.ctx:await br.newContext({serviceWorkers:'block',locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',viewport:{width,height},hasTouch:touch,isMobile:touch});
    if(!the){ctxs.push(ctx);await ctx.route('**/*',guard);}
    const page=await ctx.newPage();page.setDefaultTimeout(6000);
    const dialogs=[],o={dongY:true,chu:''};   // chu: chữ gõ vào hộp hỏi
    page.on('pageerror',e=>errors.push(who+': '+e.message));
    page.on('dialog',async d=>{dialogs.push(d.type()+': '+d.message());try{o.dongY||d.type()==='alert'?await d.accept(d.type()==='prompt'?o.chu:undefined):await d.dismiss();}catch(_){}});
    await page.clock.setFixedTime(new Date(luc));
    await page.goto(host+file+'#chung');
    const hcL=s=>page.locator('#hc-root '+s);
    const a={page,ctx,dialogs,opt:o,hc:hcL,fire:x=>hcL('[data-hc="'+x+'"]').first().click(),field:n=>hcL('[name="'+n+'"]'),
      bed:id=>page.locator('.bed[data-act="patient"][data-pid="'+id+'"]').first(),
      gio:t=>page.clock.setFixedTime(new Date(t)),
      async login(){await page.locator('#login').waitFor();await page.locator('#l_email').fill(who);await page.locator('#l_pass').fill('mock-only');await page.locator('#l_btn').click();await page.locator('#login').waitFor({state:'hidden'});},
      async mo(){await page.locator('#hc-open').click();await page.waitForFunction(()=>!document.querySelector('#hc-root').hidden);},
      async moCa(id){await a.bed(id).click();await page.locator('[data-act="hcPatient"][data-pid="'+id+'"]').click();await page.waitForFunction(()=>!document.querySelector('#hc-root').hidden);},
      ngay:()=>page.evaluate(()=>{const d=document.querySelector('#hc-day');return d&&d.value;}),
      text:()=>page.locator('#hc-root').innerText(),
      async gui(){await hcL('.hcf-send').click();await page.waitForFunction(()=>{const b=document.querySelector('.hcf-send');return !b||!b.disabled;});},
      async tim(){await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForTimeout(250);}   // hoi lai so phien ban
    };
    if(login)await a.login();
    return a;
  }
  const K={mo,su,errors,log,state,people,benh,
    hc:async()=>(await su('select * from public.hc_v3'))[0],
    ward:async f=>{const d=(await su('select data from public.ward_state'))[0].data;f(d);await su('update public.ward_state set data=$1::jsonb',[JSON.stringify(d)]);},
    async dong(){moDangChay.delete(K);for(const c of ctxs)await c.close();await db.close();}};
  moDangChay.add(K);return K;
};
module.exports.dongHet=dongHet;module.exports.benh=benh;module.exports.people=people;
// phieu mau hop le voi may chu
module.exports.phieu=(id,p,day,o={})=>({id,day,group:'Tiêu hóa',doctor:people.bs1.full_name,disease:'U đại tràng phải',reason:'Hướng điều trị',question:'Có mổ ngay được không?',summary:'Tóm tắt giả',wish:'',update:'',status:'ready',details:[{label:'CEA',value:'5 ng/mL',status:'',due:''}],
  patient:Object.fromEntries(['id','hisCode','name','yob','gender','room','bed','doctor','dx','admittedAt','opAt','outAt'].map(k=>[k,p[k]||''])),requestedBy:people.bs1.user_id,requestedByName:people.bs1.full_name,updatedAt:'18/12/2026 08:51',...o});
module.exports.buoi=(o={})=>({time:'07:30',duration:90,chairId:people.bs1.user_id,chair:people.bs1.full_name,scribeId:people.bs2.user_id,scribe:people.bs2.full_name,topic:'',speaker:'',takeaway:'',attend:'',...o});
