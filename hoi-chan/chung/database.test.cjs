'use strict';
// node hoi-chan/chung/database.test.cjs, dependency @electric-sql/pglite.
// Uses the original ward DDL against an ephemeral, in-memory PostgreSQL database.
// Never reads Supabase credentials or connects to a running database.
const {PGlite} = require('@electric-sql/pglite');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sql = name => fs.readFileSync(path.join(__dirname,'../../supabase',name+'.sql'),'utf8');
const uid = n => '10000000-0000-4000-8000-' + String(n).padStart(12,'0');
const day = '2027-01-11', later = '2027-01-18';
const officers = {chairId:uid(1), chair:'BS 1', scribeId:uid(2), scribe:'BS 2'};
const patient = {id:87, name:'Ca giả lập', hisCode:'999000087', admittedAt:'2027-01-08'};
const other = {id:88, name:'Ca giả lập 2', hisCode:'', admittedAt:'2027-01-09'};
const initial = {seq:1,cases:[],sessions:{}};
const ward = {sample:false,patients:[patient],discharged:[other]};
const first = {id:1,day,patient,question:'Cần bổ sung gì?',details:[],status:'ready'};
const visit = {id:2,day:later,patient,previousId:1,question:'Câu hỏi mới?',details:[],status:'waiting'};
const review = {...officers,final:true,outcome:'review',conclusion:'Đối chiếu phim.',nextDay:later,
  tasks:[{text:'Bổ sung phim mẫu',who:'BS 2',due:later}]};
const clone = structuredClone;
const db = new PGlite();
const run = async (s,ps=[]) => (await db.query(s,ps)).rows;
const admin = () => db.exec('reset role');
const login = async n => {
  await admin();
  await run("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);
  await db.exec(n ? 'set role authenticated':'set role anon');
};
const read = async () => (await run('select * from public.hc_v3'))[0];
const patch = (n,data) => run("update public.hc_v3 set data=$1::jsonb where id='khoa-ngoai' and version=$2 returning *",[JSON.stringify(data),n]);
const team = () => run('select * from public.hc_v3_team()');
const next = async (state, mutate) => {
  const data = clone(state.data);
  mutate(data);
  const got = await patch(state.version,data);
  assert.deepEqual(got,[{id:'khoa-ngoai',version:state.version+1,data}]);
  return got[0];
};
const blocked = async (state, mutate, reason) => {
  const data = clone(state.data);
  mutate(data);
  await assert.rejects(() => patch(state.version,data),reason);
  assert.deepEqual(await read(),state);
};
const staff = async (n,what) => {
  await admin();
  await run('update public.staff set '+what+' where user_id=$1',[uid(n)]);
};
const setWard = async data => {
  await admin();
  await run("select set_config('request.jwt.claim.sub','',false)");
  await run("update public.ward_state set data=$1 where id='khoa-ngoai'",[JSON.stringify(data)]);
};

async function test(){
  await db.exec(
    "create role anon; create role authenticated; create role service_role bypassrls;"+
    "create schema auth; create table auth.users(id uuid primary key);"+
    "create function auth.uid() returns uuid language sql stable as $$"+
    "select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;"+
    "grant usage on schema auth to authenticated, anon;"
  );
  await db.exec(sql('thiet-lap'));
  const roles = ['doctor','doctor','admin','nurse','headnurse','view','doctor','doctor'];
  for (const [i,role] of roles.entries()) {
    const n=i+1;
    await run('insert into auth.users values ($1)',[uid(n)]);
    await run('insert into public.staff(user_id,full_name,role,active,must_change) values ($1,$2,$3,$4,$5)',
      [uid(n),'BS '+n,role,n!==7,n===8]);
  }
  await run("insert into public.ward_state(id,data) values ('khoa-ngoai',$1)",[JSON.stringify(ward)]);
  const snapshot = async () => run('select * from public.ward_state');
  const before = await snapshot();
  await db.exec(sql('hoi-chan-3'));
  await db.exec(sql('hoi-chan-3'));
  assert.deepEqual(await snapshot(),before);
  const seed = {id:'khoa-ngoai',version:1,data:initial};
  assert.deepEqual(await read(),seed);
  assert.deepEqual(await run("select permissive, qual, with_check from pg_policies where schemaname='private' and tablename='hc_v3_audit' and policyname='hc_v3_audit_internal'"),[{permissive:'RESTRICTIVE',qual:'false',with_check:'false'}]);
  assert.deepEqual(await run("select prosecdef from pg_proc where oid='public.hc_v3_team()'::regprocedure"),[{prosecdef:false}]);
  console.log('01 install, rerun, original ward preserved');
  await login(0);
  const internalTeam = () => run('select * from private.hc_v3_team_members()');
  for(const f of [read,team,internalTeam,()=>patch(1,initial)]) await assert.rejects(f,{code:'42501'});
  for(const who of [4,5,6,7,8,9]){
    await login(who);
    assert.equal(await read(),undefined);
    assert.deepEqual(await team(),[]);
    assert.deepEqual(await internalTeam(),[]);
    assert.deepEqual(await patch(1,initial),[]);
  }
  for(const who of [3,2,1]){
    await login(who);
    assert.deepEqual(await read(),seed);
    assert.deepEqual(await team(),[1,2,3].map(n=>({user_id:uid(n),full_name:'BS '+n})));
    for(const stmt of [
      "insert into public.hc_v3(id) values ('khoa-ngoai')",'delete from public.hc_v3',
      'update public.hc_v3 set version=20','update public.hc_v3 set id=id',
      'select * from private.hc_v3_audit','delete from private.hc_v3_audit'
    ]) await assert.rejects(()=>run(stmt),{code:'42501'});
  }
  console.log('02 RLS, team RPC, account flags, column privileges, no audit access');
  await login(2);
  const submit = d => { d.cases.push({...clone(first),requestedBy:uid(2),requestedByName:'BS 2'}); d.seq++; };
  await blocked(seed,d=>{submit(d); d.sample=true;},/Cấu trúc/);
  await blocked(seed,d=>{submit(d); d.cases[0].patient.id=99;},/lượt điều trị/);
  await blocked(seed,d=>{submit(d); d.cases[0].day='2027-02-29';},/Kiểm tra ngày/);
  await setWard({...ward,sample:true});
  await login(2);
  await blocked(seed,submit,/dữ liệu mẫu/);
  await setWard(ward);
  await login(2);
  await blocked(seed,d=>{submit(d); d.cases[0].requestedBy=uid(1);},{code:'42501'});
  let state=await next(seed,submit);
  assert.deepEqual(await patch(1,initial),[]);
  assert.deepEqual(await read(),state);
  for (const key of ['id','hisCode','admittedAt']) {
    await blocked(state,d=>{d.cases[0].patient[key]=key==='id'?88:'x';},/không khớp/);
  }
  await blocked(state,d=>{d.cases=[];d.seq=1;},/xóa phiếu/);
  await blocked(state,d=>{d.cases[0].requestedByName='BS 1';},{code:'42501'});
  await blocked(state,d=>{d.cases.push({...first,id:2});d.seq++;},/bị trùng/);
  console.log('03 sample rejection, calendar validation, compare-and-swap, identity, no deletion');
  const configure = d => {d.sessions[day]={...officers,time:'07:30',duration:90};};
  const sign = d => {
    d.cases[0].note={...clone(review),recordedBy:uid(1)};
    d.cases.push({...clone(visit),requestedBy:uid(2),requestedByName:'BS 2'});
    d.seq++;
  };
  await blocked(state,d=>{configure(d);d.sessions[day].chair='Sai tên';},/hai tài khoản/);
  await blocked(state,d=>{configure(d);d.sessions[day].time='25:00';},/hai tài khoản/);
  await blocked(state,d=>{configure(d);d.sessions[day].scribeId=uid(1);d.sessions[day].scribe='BS 1';},/hai tài khoản/);
  await login(1);
  await blocked(state,d=>{configure(d);sign(d);},{code:'42501'});
  await login(3);
  state=await next(state,configure);
  await login(2);
  await blocked(state,d=>{delete d.sessions[day];},{code:'42501'});
  state=await next(state,d=>{d.cases[0].note={...review,final:false,recordedBy:uid(2)};});
  await blocked(state,d=>{sign(d);d.cases[0].note.recordedBy=uid(2);},{code:'42501'});
  await login(3);
  await blocked(state,d=>{sign(d);d.cases[0].note.recordedBy=uid(3);},{code:'42501'});
  await login(1);
  await blocked(state,d=>{sign(d);d.cases[0].note.recordedBy=uid(2);},{code:'42501'});
  await blocked(state,d=>{sign(d);d.cases[0].note.scribe='Sai tên';},{code:'42501'});
  await blocked(state,d=>{sign(d);d.cases[0].note.chairId=uid(2);},{code:'42501'});
  await blocked(state,d=>{sign(d);d.cases[0].note.tasks[0].due='2027-01-10';},/Việc cần làm/);
  await blocked(state,d=>{sign(d);d.cases[0].note.nextDay=day;},/phiếu hẹn/);
  await blocked(state,d=>{d.cases[0].note=review;},/phiếu hẹn/);
  await blocked(state,d=>{sign(d);d.cases[1].patient=other;},/không khớp/);
  await staff(2,'active=false');
  await login(1);
  await blocked(state,sign,{code:'42501'});
  await staff(2,'active=true');
  await setWard({...ward,patients:[]}); // Old admission already pruned by the ward.
  await login(1);
  state=await next(state,sign);
  console.log('04 session signatories, stored draft, chair approval, follow-up after discharge');
  for (const change of [
    d=>{d.cases[0].note.final=false;},
    d=>{d.cases[0].note.conclusion='Thay câu trả lời';},
    d=>{d.cases[0].question='Thay câu hỏi';},
    d=>{d.cases[0].patient.id=89;},
    d=>{d.cases[0].day='2027-01-10';},
    d=>{d.cases[0].note.tasks=[];},
    d=>{d.cases[0].note.tasks[0].who='BS 1';},
    d=>{d.cases[0].note.tasks[0].done='yes';},
    d=>{delete d.sessions[day];}
  ]) await blocked(state,change,/đã chốt|khi chốt/);
  await staff(1,'active=false');
  await login(1);
  assert.equal(await read(),undefined);
  assert.deepEqual(await patch(state.version,state.data),[]);
  await login(2);
  state=await next(state,d=>{d.cases[0].note.tasks[0].done=true;});
  state=await next(state,d=>{d.cases[0].note.tasks[0].done=false;});
  state=await next(state,d=>{d.cases[1].day='2027-01-19';d.cases.reverse();});
  state=await next(state,d=>{d.cases.push({...first,id:3,patient:other});d.seq++;});
  await admin();
  const finalWard=await snapshot();
  await db.exec(sql('hoi-chan-3'));
  assert.deepEqual(await snapshot(),finalWard);
  assert.deepEqual(await read(),state);
  const audit=await run('select * from private.hc_v3_audit order by version');
  assert.equal(audit.length,state.version-1);
  assert.deepEqual(audit.map(x=>x.actor),[2,3,2,1,2,2,2,2].map(uid));
  assert.ok(audit.every((x,i)=>x.version===i+2 && x.changed_at && Object.keys(x).length===3));
  console.log('05 locked decisions, task toggles, disabled chair, revisit, reordering, audit, reinstall');
  await staff(1,'active=true');
  await login(1);
  const defer = d => {
    d.cases.find(c=>c.id===3).note={...officers,final:true,outcome:'deferred',plan:'Hết giờ',
      conclusion:'',tasks:[],nextDay:later};
    d.cases.push({...visit,patient:other,id:4,previousId:3}); d.seq++;
  };
  await blocked(state,d=>{defer(d);d.cases[2].note.conclusion='Không được kết luận';},/lý do/);
  state=await next(state,defer);
  state=await next(state,d=>{d.sessions[later]={...officers,time:'07:30',duration:90};});
  state=await next(state,d=>{d.cases[3].note={...officers,final:true,outcome:'agreed',
    conclusion:'Thống nhất sau đối chiếu.',tasks:[],nextDay:''};});
  await blocked(state,d=>{d.cases[3].note.tasks.push({...review.tasks[0]});},/đã chốt/);
  await staff(1,'must_change=true');
  await login(1);
  assert.deepEqual(await team(),[]);
  assert.equal(await read(),undefined);
  assert.deepEqual(await patch(state.version,state.data),[]);
  console.log('06 deferred, agreed, no fake conclusions or post-approval tasks, password reset');
  console.log('PASS');
}
test().catch(e=>{ console.error(e.code,e.message,e.where,e.stack?.slice(0,900));process.exitCode=1; }).finally(()=>db.close());
