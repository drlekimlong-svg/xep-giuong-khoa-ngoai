// Offline rehearsal calls without arguments. The ward app passes a verified
// session and a separate store, never the local rehearsal persistence layer.
function createConference(live) {
  'use strict';
  const root=$('hc-root'), key='anbinh.hc3.sandbox.meetings', groups=['Tiêu hóa','Gan mật','U tuyến giáp'];
  const when=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
  const outcome={agreed:'Đã thống nhất',review:'Cần bàn lại',deferred:'Chưa kịp bàn'};
  const monday=d=>addDays(d,(8-weekday(d))%7);
  const next=d=>monday(addDays(d,1));
  const label=d=>when[weekday(d)]+', '+fmtDate(d);
  const short=d=>fmtDate(d).slice(0,5);
  const clone=o=>JSON.parse(JSON.stringify(o));
  const ward=()=>live?live.ward():state;
  const docNames=()=>live?live.team.map(x=>x.full_name):Array.from(new Set([...state.doctors,...SAMPLE_DOCTORS]));
  // Số hồ sơ của người bệnh ngoài khoa bắt đầu từ đây, khớp với hoi-chan-3.sql.
  const outsideFrom=1e12, isOutside=p=>p.id>=outsideFrom;
  const his=p=>String(p.hisCode||'').trim();
  // Cùng một người: cùng mã BN. Thiếu mã ở một bên, hoặc mã vừa được sửa, thì xét số hồ sơ của sơ đồ giường.
  // Mã của người ngoài khoa do bác sĩ gõ tay, có thể nhầm, nên phải trùng cả họ tên.
  // Mã trên phiếu mà hồ sơ giường đã bỏ thì có thể vừa trả lại cho người khác, không dùng để nhận người.
  const kept=p=>{const r=ids().find(x=>x.id===p.id);return !r||his(r)===his(p);};
  const same=(a,b)=>his(a)&&his(b)&&his(a)===his(b)&&(a.id===b.id||kept(a)&&kept(b)&&
      (!isOutside(a)&&!isOutside(b)||fold(a.name)===fold(b.name)||!!a.admittedAt&&a.admittedAt===b.admittedAt))||
    a.id===b.id&&(isOutside(a)||fold(a.name)===fold(b.name)||!(his(a)&&his(b))&&(a.admittedAt===b.admittedAt||String(a.yob)===String(b.yob)));
  // Có thể là một người, để bác sĩ xem lại: cùng mã BN, thiếu mã ở một bên thì cùng họ tên và năm sinh.
  const alike=(a,b)=>his(a)&&his(b)?his(a)===his(b):!!a.name&&fold(a.name)===fold(b.name)&&String(a.yob)===String(b.yob);
  const ids=()=>ward().patients.concat(ward().discharged);
  // Hồ sơ trên sơ đồ giường lúc này: đợt đang nằm trước, rồi đúng đợt của phiếu, rồi đợt gần nhất.
  // Người ngoài khoa thì bỏ qua đợt nằm đã kết thúc trước lúc đăng ký. Số hồ sơ của họ chính là lúc đăng ký.
  function current(p){
    const a=ids().filter(r=>same(r,p)&&!(isOutside(p)&&r.outAt&&Date.parse(r.admittedAt)<p.id-864e5));
    return a.find(r=>!r.outAt)||a.find(r=>r.id===p.id)||a[0];
  }
  const snap=p=>({...Object.fromEntries(['id','hisCode','name','yob','gender','room','bed','doctor','dx','admittedAt','opAt','outAt'].map(k=>[k,p[k]||''])),...(isOutside(p)&&{from:p.from||''})});
  // Phiếu chưa chốt luôn hiện tên, tuổi, giới đang có trên sơ đồ giường. Phiếu đã chốt giữ nguyên lúc chốt.
  const who=c=>{const p=!signed(c)&&current(c.patient);return p?snap(p):c.patient;};
  // Hồ sơ ghi vào phiếu lúc lưu. Máy chủ chỉ cho đổi sang đợt nằm khác khi trùng mã BN với phiếu này và phiếu lần trước.
  function stored(c){
    const p=c.patient,r=current(p),old=get(c.previousId)?.patient;
    const fits=r=>r&&[p,old].every(q=>!q||q.id===r.id||his(q)&&his(q)===his(r)),own=ids().find(x=>x.id===p.id&&same(x,p));
    return snap(fits(r)?r:r&&isOutside(p)?{...r,id:p.id,from:p.from}:fits(own)?own:p);
  }
  const person=p=>[GENDER[p.gender],p.yob&&(new Date().getFullYear()-Number(p.yob))+' tuổi'].filter(Boolean).join(' · ');
  const left=p=>({TV:'Đã tử vong',CV:'Đã chuyển viện',XVE:'Đã xin về',MO:'Đã chuyển mổ'}[p.outType]||'Đã ra khoa')+' '+p.outAt.slice(0,5);
  function place(p){
    const record=current(p);
    return !record?p.from||'Hồ sơ lưu':record.outAt?left(record):record.room?'P.'+record.room+' · G.'+record.bed:record.away?'Đang đi mổ':'Ngoài giường';
  }
  // Nhắc chuyện đã xảy ra với người bệnh của một ca chưa chốt.
  function since(c){
    const p=!signed(c)&&current(c.patient);
    return p?[p.away?'Đang đi mổ':p.opAt?'Đã mổ '+short(p.opAt):'',p.outAt?left(p):''].filter(Boolean).join(' · '):'';
  }
  // Những gì đã đổi trên sơ đồ giường từ lúc lập phiếu.
  function changes(c){
    const p=!signed(c)&&current(c.patient),old=c.patient;
    return !p?[]:[p.name!==old.name&&'họ tên “'+old.name+'” thành “'+p.name+'”',
      (p.dx||'')!==(old.dx||'')&&'chẩn đoán trên giường là “'+(p.dx||'chưa ghi')+'”',
      (p.opAt||'')!==(old.opAt||'')&&p.opAt&&'mổ ngày '+short(p.opAt)].filter(Boolean);
  }
  const code=c=>'HC-'+String(c.id).padStart(2,'0');
  const signed=c=>!!c.note?.final;
  const pending=c=>!signed(c)&&c.status!=='draft';
  const isReview=c=>!!c.previousId;
  const groupClass=c=>'g'+Math.max(0,groups.indexOf(c.group));
  const icon=(name,size=17)=>{
    const paths={
      logo:'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',screen:'M2 3h20v14H2z M12 17v4m-5 0h10',left:'m15 18-6-6 6-6',right:'m9 6 6 6-6 6',
      bed:'M3 19V5m0 10h18v4M3 9h6v6m0-6h9q3 0 3 3v3',week:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
      list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
      clock:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9 M12 7v5l3 2',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',
      pen:'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',plus:'M12 5v14M5 12h14',back:'M20 12H4m6-6-6 6 6 6',check:'m4 13 5 5 11-12',people:'M14 20v-2a5 4 0 0 0-5-4H7a5 4 0 0 0-5 4v2M8 10a3 3 0 1 0 0-6 3 3 0 1 0 0 6m8-6q6 3 0 6m1 4q5 1 5 6'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  };
  const btn=(action,text,style='',ico='',title='')=>`<button type="button" data-hc="${action}" class="hc-btn ${style}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${ico?icon(ico):''}${text}</button>`;
  const field=(k,v,cl='')=>v?`<div class="hc-item ${cl}"><span>${k}</span><div>${esc(v)}</div></div>`:'';
  const tag=(s,cl='')=>`<span class="hc-tag ${cl}">${esc(s)}</span>`;
  const chip=c=>signed(c)?tag(outcome[c.note.outcome],c.note.outcome==='agreed'?'ok':'wait'):
    c.status==='draft'?tag('Nháp'):c.note?tag('Chờ chốt','wait'):c.status==='waiting'?tag('Chờ bổ sung','wait'):isReview(c)?tag('Hội chẩn lại','again'):tag('Sẵn sàng','ok');
  let day=monday(today()), active=null, mode='agenda', group='', display=null, chosenTopic=false, volatile=false, version=null;
  const baseSession=()=>({chair:live?'Chưa chọn':'Bác sĩ D',scribe:live?'Chưa chọn':'Bác sĩ E',time:'07:30',duration:90,topic:'',speaker:'',takeaway:'',attend:''});
  let busy=false,expired=false;
  const lifetime=new AbortController(),events={signal:lifetime.signal};
  function seed(){
    const last=addDays(day,-7);
    function sample(id,bn,g){
      const p=ids().find(o=>o.hisCode==='990001'+bn);
      const fields=HCForm.sample(groups[g]);
      fields.details.forEach(r=>{if(r.status==='Đang chờ')r.due=day;});
      return {...fields,id,patient:snap(p),day,doctor:p.doctor,status:g===1?'waiting':'ready'};
    }
    const a=sample(1,'07',0), b=sample(2,'11',1), c=sample(3,'09',2);
    const prior={...clone(a),id:4,day:last,summary:'Đã nội soi, cần đối chiếu vị trí tổn thương trên phim.',question:'Cần bổ sung tài liệu nào để đối chiếu vị trí u?',details:[],
      note:{final:true,outcome:'review',dx:'U trực tràng',conclusion:'Đối chiếu nội soi với phim MRI gốc và trình lại khi có phim.',tasks:[{text:'Chuẩn bị phim MRI gốc',who:a.doctor,due:day,done:true}],nextDay:day}};
    a.previousId=prior.id;a.update='Đã có phim MRI gốc và bản nội soi để đối chiếu.';
    const out=sample(5,'22',0);
    Object.assign(out,{day:last,disease:'Dạ dày',summary:'Đã mổ, chờ kết quả giải phẫu bệnh.',question:'Ai sẽ theo dõi kết quả sau khi người bệnh ra viện?',wish:'Muốn nhận thông tin khi có kết quả.',details:[],reason:'Sau mổ',
      note:{final:true,outcome:'agreed',conclusion:'Bác sĩ phụ trách theo dõi kết quả và hẹn trao đổi với người bệnh.',tasks:[{text:'Kiểm tra kết quả giải phẫu bệnh và liên hệ người bệnh',who:out.doctor,due:day}]}});
    return {seq:6,cases:[a,b,c,prior,out],sessions:{[day]:{...baseSession(),topic:'Đối chiếu vị trí u trực tràng trên nội soi và MRI',speaker:'Bác sĩ C',takeaway:'Khi trình ca, ghi rõ mốc giải phẫu và ngày thực hiện của từng khảo sát.'}}};
  }
  function read(){
    if(live){version=live.row.version;return clone(live.row.data);}
    try{
      version=localStorage.getItem(key);
      if(version){
        const v=JSON.parse(version);
        if(Array.isArray(v.cases)&&v.sessions&&v.seq)return v;
        throw Error('Dữ liệu thử không hợp lệ');
      }
    }catch(_){volatile=true;}
    return seed();
  }
  let db=read();
  // Bản dùng chung trả về như live.write. Bản tập huấn trả về true hoặc false.
  async function write(data){
    if(live)return live.write(version,data);
    if(volatile)return true;
    try{
      if(localStorage.getItem(key)!==version){
        alert('Một cửa sổ khác đã sửa dữ liệu thử. Bản vừa nhập chưa lưu. Sao lại phần cần giữ rồi tải lại trang trước khi tiếp tục.');
        return false;
      }
      const text=JSON.stringify(data);
      localStorage.setItem(key,text);version=text;
    }catch(_){volatile=true;}
    return true;
  }
  if(!live&&!version)write(db);
  const get=id=>db.cases.find(c=>c.id===+id);
  const all=d=>db.cases.filter(c=>c.day===d);
  const agenda=()=>all(day).filter(c=>c.status!=='draft');
  const visible=()=>agenda().filter(c=>!group||c.group===group);
  const series=p=>db.cases.filter(c=>same(c.patient,p)).sort((a,b)=>b.day.localeCompare(a.day));
  // Lần hội chẩn tiếp theo chưa chốt: phiếu hẹn từ ca này, không có thì ca sau của cùng người.
  const ahead=c=>db.cases.find(t=>t.previousId===c.id&&!signed(t))||series(c.patient).reverse().find(t=>t.day>c.day&&!signed(t));
  const duplicate=(p,d,id,cases=db.cases)=>cases.find(c=>c.id!==id&&c.day===d&&same(c.patient,p));
  const meeting=()=>db.sessions[day]||baseSession();
  const todo=()=>db.cases.filter(signed).flatMap(c=>(c.note.tasks||[]).map((t,i)=>({c,t,i})));

  // Buổi sắp tới: ngày gần nhất trong một tuần có lịch họp hoặc có ca chưa bàn xong, không có thì thứ Hai.
  // shortcut: thứ Hai là ngày họp cố định, sửa monday() khi khoa chọn ngày khác.
  const held=d=>!!db.sessions[d]||all(d).some(c=>c.status!=='draft');
  const ended=d=>{
    const s=db.sessions[d]||baseSession(),[h,m]=s.time.split(':').map(Number),t=new Date();
    return d===today()&&60*t.getHours()+t.getMinutes()>=60*h+m+s.duration;
  };
  const over=d=>{const a=all(d).filter(c=>c.status!=='draft');return a.length>0&&a.every(signed)||ended(d);};
  function soon(from=today(),free=true){   // free: bỏ qua buổi đã chốt hết hoặc đã hết giờ, dùng khi đăng ký ca mới
    for(let i=0;i<=7;i++){const d=addDays(from,i);if(held(d)&&!(free&&over(d)))return d;}
    const d=monday(from);
    return free&&over(d)?next(d):d;
  }
  const openDay=()=>soon(today(),false);
  // Buổi điền sẵn khi đăng ký ca mới: buổi đang xem, trừ khi đã họp xong.
  const nextFree=()=>day>=today()&&!over(day)?day:soon();
  const days=()=>Array.from(new Set([day,openDay(),...db.cases.map(c=>c.day),...Object.keys(db.sessions)])).sort();
  const forgotten=()=>db.cases.filter(c=>c.day<today()&&pending(c));
  day=openDay();

  // So nội dung, bỏ qua thứ tự khóa và ô trống, vì máy chủ xếp lại thứ tự khóa khi lưu.
  const blank=v=>v===undefined||v===null||v===''||Array.isArray(v)&&!v.length;
  const canon=v=>blank(v)?'':JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)
    ?Object.fromEntries(Object.entries(x).filter(o=>!blank(o[1])).sort((a,b)=>a[0]<b[0]?-1:1)):x);
  const captions={day:'Buổi hội chẩn',doctor:'BS trình ca',group:'Nhóm bệnh',disease:'Bệnh lý',reason:'Lý do',question:'Câu hỏi',summary:'Tóm tắt',
    wish:'Nguyện vọng',update:'Thông tin mới',status:'Trạng thái',withdrawn:'Rút phiếu',note:'Ý kiến hội chẩn',name:'Họ tên',yob:'Năm sinh',gender:'Giới',hisCode:'Mã BN',from:'Nơi gửi',
    outcome:'Kết quả',dx:'Chẩn đoán',stage:'Giai đoạn',opinions:'Ý kiến tham gia',conclusion:'Kết luận',plan:'Hướng xử trí',tasks:'Việc sau hội chẩn',nextDay:'Ngày hẹn',
    time:'Giờ bắt đầu',duration:'Thời lượng',chair:'Chủ trì',scribe:'Thư ký',topic:'Chuyên đề',speaker:'Người trình bày',takeaway:'Điểm cần nhớ',attend:'Tham dự'};
  // Ghép ba bản: mục mình không sửa thì lấy của máy khác. Hai bên cùng sửa một mục thì ghi vào clash, tạm lấy của mình.
  // sent: các bản máy này đã gửi. Máy chủ đang giữ đúng chữ đó thì là của mình, chỉ mất câu trả lời.
  function merge(base,mine,theirs,clash,sent=[]){
    const out={};
    for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){
      const m=canon(mine[k]),t=canon(theirs[k]),b=sent.some(x=>canon(x[k])===t)?t:canon(base[k]);
      let v=m===b?theirs[k]:mine[k];
      if(v===undefined&&blank(mine[k]))v=mine[k];   // giữ ô trống như [] để máy chủ kiểm được kiểu
      if(m!==b&&t!==b&&m!==t&&!/Id$/.test(k)){
        const o=theirs[k],text=Array.isArray(o)?o.map(x=>x.text||x.value||'').join('; '):o&&typeof o==='object'?o.value||o.status:
          k==='outcome'?outcome[o]:k==='gender'?GENDER[o]:/^\d{4}-\d\d-\d\d$/.test(o)?fmtDate(o):o;
        clash.push('• '+(captions[k]||k)+': '+(k==='status'?chipText(theirs):String(text||'(đã xóa)').slice(0,200)));
      }
      if(v!==undefined)out[k]=v;
    }
    return out;
  }
  const chipText=c=>c.status==='draft'?'Nháp':c.status==='waiting'?'Chờ bổ sung':'Sẵn sàng';
  // Kết quả ghép theo tên mục, để hai người cùng thêm hai xét nghiệm khác nhau thì giữ được cả hai.
  function byLabel(rows){
    const o=Object.create(null);
    for(const r of rows||[]){let k=r.label,n=2;while(k in o)k=r.label+' ('+n+++')';o[k]=r;}
    return o;
  }
  function mergeCase(base,mine,theirs,clash,sent){
    const rest=({details,patient,updatedAt,previousText,...o})=>o;
    const out=merge(rest(base),rest(mine),rest(theirs),clash,sent);
    out.details=Object.values(merge(byLabel(base.details),byLabel(mine.details),byLabel(theirs.details),clash,sent.map(x=>byLabel(x.details))));
    out.patient=isOutside(mine.patient)?merge(base.patient,mine.patient,theirs.patient,clash,sent.map(x=>x.patient)):mine.patient;
    out.updatedAt=mine.updatedAt;
    if(out.status!=='draft')out.status=out.details.some(r=>r.status==='Đang chờ'||r.status==='Chưa có')?'waiting':'ready';
    return out;
  }
  // Phần bác sĩ nhập của một phiếu, để nhận ra bản mình đã gửi mà mất câu trả lời.
  const content=({id,patient,status,updatedAt,previousText,details,...o})=>
    canon({...o,details:byLabel(details),draft:status==='draft',patient:isOutside(patient)?patient:''});
  const agree=clash=>!clash.length||confirm('Máy khác vừa lưu cùng mục này với nội dung khác:\n\n'+clash.join('\n')+
    '\n\nBấm OK để lấy phần đang có trên màn hình này. Bấm Hủy thì chưa lưu, chữ vẫn còn trên màn hình.');

  // change(d) sửa bản sao d của dữ liệu. Không trả về gì = lưu; chuỗi = lời báo, không lưu; false = thôi;
  // true = máy chủ đã có sẵn. Máy khác lưu trước thì chạy lại change trên bản mới nhất, nên change phải
  // tìm phiếu theo số, không giữ tham chiếu cũ.
  async function commit(change){
    if(expired||busy)return false;
    busy=true;
    if(live){root.setAttribute('aria-busy','true');root.inert=true;}
    try{
      for(let turn=0;turn<6;turn++){
        const data=clone(db),answer=change(data);
        if(typeof answer==='string')alert(answer);
        if(answer!==undefined)return answer===true;
        const result=await write(data);
        if(expired||!result)return false;
        if(!live){db=data;return true;}
        if(!result.row)return false;
        version=result.row.version;db=clone(result.row.data);
        if(result.saved)return true;
      }
      alert('Nhiều máy đang lưu cùng lúc. Nội dung vẫn ở trên màn hình, hãy bấm lưu lại.');
      return false;
    }finally{
      busy=false;
      if(live&&!expired){root.inert=false;root.removeAttribute('aria-busy');}
    }
  }
  // Lấy bản mới nhất mà không đóng cửa sổ máy chiếu, vẫn giữ buổi và ca đang xem.
  async function sync(quiet){
    if(!live||busy||expired)return false;
    busy=true;root.setAttribute('aria-busy','true');root.inert=true;
    // Mạng chậm quá 5 giây thì mở với bản đang có, lúc lưu app sẽ ghép.
    const got=await (quiet?Promise.race([live.pull(true),new Promise(r=>setTimeout(r,5000))]):live.pull());
    busy=false;
    if(!expired){root.inert=false;root.removeAttribute('aria-busy');}
    if(expired||!got)return false;
    version=got.row.version;db=clone(got.row.data);live.team=got.team;
    return true;
  }
  function badges(){
    if(live)return;
    const n=all(day).filter(pending).length;
    $('hc-open').textContent='Hội chẩn ung thư'+(n?' · '+n:'');
  }
  function badge(p){
    const a=series(p),c=a.find(pending)||a.find(signed);
    return c?`<span class="bd hc-bed" title="${signed(c)?'Đã hội chẩn':'Hội chẩn'} ${fmtDate(c.day)}">HC${signed(c)?' ✓':''}</span>`:'';
  }
  function link(p){
    const a=series(p),c=a.find(x=>!signed(x));
    return `<button class="btn primary" data-act="hcPatient" data-pid="${p.id}">Hội chẩn ung thư</button> ${c?short(c.day)+' · '+(c.status==='draft'?'Nháp':'Đã đăng ký'):a.length?'Đã hội chẩn '+a.length+' lần':''}`;
  }
  const badgeCount=n=>n?`<b class="hc-count">${n}</b>`:'';
  function shell(content,view='agenda',editor=false){
    if(expired)return;
    mode=view;
    root.hidden=false;document.body.classList.add('hc-active');
    const nav=(k,t,i,n)=>btn(k,t+badgeCount(n),view===k?'sel':'',i);
    const strip=live?`<b>HỘI CHẨN KHOA</b><span>${esc(live.name)} · Nội bộ</span><span id="hc-status" role="status"></span>${!editor?btn('refresh','Tải lại dữ liệu','link'):''}`:`<b>BẢN TẬP HUẤN 3.0</b><span>Chỉ dùng dữ liệu giả · Không nhập thông tin người bệnh thật</span>${!editor?btn('reset','Đặt lại bản mẫu','link'):''}`;
    root.innerHTML=`<div class="hc-stripe">${icon('logo',15)} ${strip}</div>
    <div class="hc-nav"><div class="hc-wrap hc-row">
      <div class="hc-ident"><div class="hc-symbol">${icon('logo',25)}</div><div><small>KHOA NGOẠI &nbsp;/&nbsp; BV AN BÌNH</small><h1>Hội chẩn ung thư</h1></div></div>
      ${editor?'':`<div class="hc-row hc-tabs">${nav('agenda','Buổi họp','week')+nav('history','Hồ sơ','list',db.cases.filter(c=>c.status==='draft').length)+nav('tasks','Sau họp','check',todo().filter(o=>!o.t.done).length)+nav('beds','Sơ đồ giường','bed')}</div>`}
    </div></div>
    <div class="hc-wrap hc-pad">${!live&&(volatile||!storageOK)?'<p class="hc-warn">Trình duyệt chưa lưu được. Thay đổi có thể mất khi tải lại trang.</p>':''}${content}
    <div class="hc-tail">${live?'Phiếu nội bộ của khoa · Lưu kết quả chính thức trong hồ sơ bệnh án theo quy trình bệnh viện.':(volatile?'Dùng tạm trong phiên này':'Lưu trên trình duyệt này')+' · Dữ liệu thử tách riêng khỏi hệ thống của khoa'}</div></div>`;
    window.scrollTo(0,0);
    if(!['agenda','note'].includes(view))blankScreen();
  }
  function beds(pid){
    if(live){live.back(pid);return;}
    blankScreen();root.hidden=true;mode='beds';document.body.classList.remove('hc-active');render();window.scrollTo(0,0);
    if(pid&&patientById(pid))openPatient(pid);
  }
  function choose(c){
    active=c.id;day=c.day;group='';
    if(c.status==='draft')edit(c);else open();
  }
  function patient(pid){
    const p=patientById(pid);if(!p)return;
    const last=series(p)[0];
    if(last)choose(last);else newCase(p,()=>beds(pid));
  }
  // Đoán nhóm bệnh theo trọn từ. “U đại tràng ngang” hay “ung thư biểu mô tuyến” không phải gan, tụy.
  function guess(dx){
    const s=String(dx||'').normalize('NFC').toLowerCase().replace(/di căn.*$|g[óo]c gan/g,'');
    const words=fold(s)===s?/(^|[^a-z])(gan|mat|tuy|vater)(?![a-z])/:/(^|[^\p{L}])(gan|mật|tụy|tuỵ|vater)(?!\p{L})/u;
    return groups[/(^|[^a-z])giap(?![a-z])/.test(fold(s))?2:words.test(s)?1:0];
  }
  function newCase(p,back){
    if(!p){toast('Hồ sơ không còn trong danh sách. Vui lòng chọn lại.');return;}
    const d=nextFree(),dup=duplicate(p,d);
    if(dup){choose(dup);toast('Đã có phiếu cho buổi này. Đang mở phiếu hiện có.');return;}
    const a=series(p),waiting=a.find(c=>!signed(c)),last=a.find(c=>signed(c)&&c.day<d);
    if(waiting&&confirm(waiting.patient.name+' còn phiếu '+(waiting.status==='draft'?'nháp':'chưa chốt')+' ngày '+fmtDate(waiting.day)+
      '.\nBấm OK để mở phiếu đó. Bấm Hủy để lập phiếu mới cho buổi '+fmtDate(d)+'.')){choose(waiting);return;}
    if(last){repeat(last,d,back,p);return;}
    const near=!a.length&&latest(p);
    if(near&&confirm('Có thể đã có phiếu của người bệnh này:\n'+[near.patient.name,near.patient.yob,near.patient.hisCode,place(near.patient)].filter(Boolean).join(' · ')+
      '\n'+previous(near)+'\n\nĐúng người thì bấm OK để mở phiếu đó. Khác người thì bấm Hủy để lập phiếu mới.')){choose(near);return;}
    register({day:d,group:guess(p.dx),doctor:p.doctor,patient:snap(p),status:'draft',details:[]},back);
  }
  function outsider(){
    register({day:nextFree(),group:groups[0],doctor:live?live.name:'',patient:snap({id:Date.now()}),status:'draft',details:[]},pick);
  }
  const latest=p=>db.cases.filter(c=>alike(p,c.patient)).sort((a,b)=>b.day.localeCompare(a.day))[0];
  // Người vừa gõ tên ở phiếu ngoài khoa có thể đang nằm tại khoa, hoặc đã hội chẩn trước đó.
  function known(q){
    const p=ids().find(x=>!x.outAt&&alike(q,x)),c=latest(q);
    if(p)return {text:p.name+' đang nằm tại khoa, '+place(p)+'.',action:'Đăng ký theo giường',open:()=>newCase(p,pick)};
    if(c)return {text:c.patient.name+' đã có phiếu hội chẩn '+previous(c),action:'Mở phiếu đó',open:()=>choose(c)};
    return null;
  }
  function previous(c){
    return c?fmtDate(c.day)+' · '+(c.note?.conclusion||c.note?.plan||c.question):'';
  }
  // Kết quả chép từ lần trước phải ghi rõ là của lần trước. Mục mô tả như vị trí tổn thương thì không cần.
  function aged(r,d){
    const v=String(r.value||'').split(' · trước ')[0];   // bỏ số của lần trước nữa, vẫn xem được ở phiếu cũ
    return !v||HCForm.plainLabels.includes(r.label)||/\(theo phiếu hội chẩn [\d/]+\)$/.test(v)?r:
      {...r,value:v+' (theo phiếu hội chẩn '+fmtDate(d)+')'};
  }
  function follow(c,d,p){
    const {id,key,note,update,previousId,previousText,withdrawn,...copy}=clone(c),record=p||current(c.patient);
    return {...copy,patient:record?snap(record):copy.patient,details:copy.details.map(r=>aged(r,c.day)),status:'draft',previousId:c.id,day:d,question:note.outcome==='deferred'?c.question:'',update:'',reason:'Hội chẩn lại'};
  }
  function repeat(c,d,back,p){
    const dup=duplicate(c.patient,d);
    if(dup){choose(dup);toast('Đã có phiếu cho buổi này.');return;}
    const {requestedBy,requestedByName,...copy}=follow(c,d,p);
    register(copy,back);
  }
  function edit(c){
    const p=current(c.patient),diff=changes(c);
    // Phiếu nháp của buổi đã họp xong thì điền sẵn buổi sắp tới.
    register({...clone(c),patient:p?snap(p):clone(c.patient),day:c.status==='draft'&&(c.day<today()||over(c.day))?soon():c.day},c.status==='draft'?historyPage:open,
      [c.status==='draft'&&c.withdrawn?'Đã rút về nháp '+c.withdrawn+'.':'',diff.length?'Hồ sơ giường đã thay đổi từ lúc lập phiếu: '+diff.join('; ')+'. Kiểm tra lại bệnh lý trước khi lưu.':''].filter(Boolean).join(' '));
  }
  function register(c,back,remark=''){
    shell('<div class="hc-sheet" id="hc-form"></div>','form',true);
    const planned=db.sessions[c.day],prior=get(c.previousId),outside=isOutside(c.patient)&&!current(c.patient);
    const base=clone(c.id?get(c.id):c),tries=[],key=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    const from=c.id&&c.day<today()?c.day:today(),after=prior?addDays(prior.day,1):from;
    HCForm.mount($('hc-form'),{...c,previousText:previous(prior)},{
      doctors:docNames(),minDay:after>from?after:from,cancel:()=>back(),note:remark,
      live:!!live,sameName:ids().some(p=>!same(p,c.patient)&&fold(p.name)===fold(c.patient.name)),
      places:outside?['Phòng khám',...(ward().depts||[]).filter(n=>!/kham benh|khoa ngoai/.test(fold(n)))]:null,
      lookup:outside&&!c.id&&!prior?known:null,
      async save(value){
        const {previousText,...sent}={...c,...value,day:value.day||c.day,updatedAt:nowStamp()};
        if(!outside)sent.patient=stored(base);
        // Mã vừa gõ mà đang là của người khác thì hỏi một lần.
        const typed=!c.id||his(sent.patient)!==his(c.patient)||fold(sent.patient.name)!==fold(c.patient.name);
        const owner=outside&&typed&&his(sent.patient)&&ids().concat(db.cases.map(x=>x.patient)).find(x=>his(x)===his(sent.patient)&&x.id!==sent.patient.id&&!same(x,sent.patient));
        if(owner&&!confirm('Mã BN '+his(owner)+' đang là của '+owner.name+', không phải '+sent.patient.name+'.\nBấm Hủy để sửa mã. Bấm OK thì vẫn lưu với mã này.'))return false;
        // Mã vừa gõ khớp người đang nằm khoa thì ghi luôn hồ sơ giường, để sau này sửa tên trên giường vẫn nhận ra.
        const bed=outside&&current(sent.patient);
        if(bed)sent.patient=snap({...bed,id:sent.patient.id,from:sent.patient.from});
        if(sent.status!=='draft')delete sent.withdrawn;
        // Khóa riêng của phiếu mới: mất mạng đúng lúc lưu rồi bấm lại thì sửa đúng phiếu đã có, không tạo thêm.
        if(!c.id)Object.assign(sent,{key},live&&{requestedBy:live.uid,requestedByName:live.name});
        tries.push(clone(sent));
        let done;
        const ok=await commit(d=>{
          const old=d.cases.find(x=>c.id?x.id===c.id:x.key===key),clash=[];
          if(c.id&&!old)return 'Phiếu này không còn trên máy chủ. Chép phần cần giữ rồi bấm Hủy.';
          if(old&&signed(old))return 'Phiếu này vừa được chốt trên máy khác nên không sửa được nữa. Chép phần cần giữ rồi bấm Hủy.';
          const from=old&&(tries.find(t=>content(t)===content(old))||(c.id?base:tries[0]));
          done=old?{...mergeCase(from,sent,old,clash,tries),id:old.id}:{...clone(sent),id:d.seq++};
          if(duplicate(done.patient,done.day,done.id,d.cases))return 'Ca này đã có phiếu trong ngày đã chọn. Hãy chọn buổi khác hoặc mở phiếu cũ ở mục Hồ sơ.';
          if(prior&&done.day<=prior.day)return 'Buổi tiếp theo phải sau lần trước.';
          if(!agree(clash))return false;
          if(old)d.cases[d.cases.indexOf(old)]=done;else d.cases.push(done);
        });
        if(!ok)return false;
        day=done.day;group='';active=done.id;badges();
        if(done.status==='draft')historyPage('draft');else open();
        toast(done.status==='draft'?'Đã lưu nháp ở mục Hồ sơ.':'Đã lưu phiếu cho buổi '+fmtDate(day)+'.'+(planned&&day===c.day&&!db.sessions[day]?' Buổi này vừa được dời, kiểm tra lại ngày họp.':''));
        return true;
      }
    });
  }
  async function withdraw(c){
    const why=prompt('Rút phiếu của '+who(c).name+' khỏi buổi '+fmtDate(c.day)+'. Phiếu thành bản nháp, không bị xóa.\nGhi lý do:','');
    if(why===null)return;
    if(!why.trim()){alert('Ghi lý do để người khác biết vì sao phiếu không còn trong buổi họp.');return;}
    const ok=await commit(d=>{
      const x=d.cases.find(o=>o.id===c.id);
      if(signed(x))return 'Ca này vừa được chốt trên máy khác nên không rút được.';
      Object.assign(x,{status:'draft',withdrawn:short(today())+(live?', '+live.name:'')+': '+why.trim()});
    });
    if(expired)return;
    open();if(ok)toast('Đã rút về nháp. Phiếu nằm ở mục Hồ sơ.');
  }
  function note(c){
    shell(`<div class="hc-sheet"><div class="hc-row hc-between hc-bot"><h2>Ghi ý kiến hội chẩn</h2>${tag(code(c)+' · Thư ký '+meeting().scribe,'again')}</div><div id="hc-note"></div></div>`,'note',true);
    // Phần bác sĩ gõ, không kể người và giờ ghi. “Đã thống nhất” là ô chọn sẵn, không phải bác sĩ vừa đổi.
    const typed=n=>{const {at,chair,scribe,chairId,scribeId,recordedBy,final,...o}=n||{};return {outcome:'agreed',...o};};
    let base=clone(typed(c.note));
    const tries=[],later=c.day<today()?today():addDays(c.day,1);
    HCNote.mount($('hc-note'),{...clone(c),patient:who(c)},{minDay:c.day,minNext:today(),defaultNext:soon(later),doctors:docNames(),cancel:open,
      live:!!live,chairName:meeting().chairId?meeting().chair:'',canFinalize:!!live&&meeting().chairId===live.uid,
      async save(n){
        const ok=await commit(d=>{
          const entry=d.cases.find(x=>x.id===c.id),clash=[];
          if(!entry)return 'Phiếu này không còn trên máy chủ. Chép phần cần giữ rồi bấm Hủy.';
          const s=d.sessions[entry.day]||baseSession(),theirs=typed(entry.note);
          if(tries.some(t=>canon(t)===canon(theirs)))base=theirs;   // máy chủ đã nhận bản mình gửi, chỉ mất câu trả lời
          tries.push(clone(typed(n)));
          if(signed(entry))return n.final&&canon(theirs)===canon(typed(n))||'Ca này đã được chốt trước đó nên phần vừa sửa chưa lưu. Chép phần cần giữ rồi bấm Hủy.';
          if(n.final&&entry.status==='draft')return 'Phiếu vừa được rút về nháp '+(entry.withdrawn||'')+'.\nBấm “Lưu nháp” để giữ ý kiến.';
          if(n.final&&entry.day!==c.day)return 'Phiếu vừa chuyển sang ngày '+fmtDate(entry.day)+'. Bấm “Lưu nháp”, rồi mở lại ở buổi đó để chốt.';
          if(n.final&&canon(theirs)!==canon(base))return 'Máy khác vừa sửa ý kiến của ca này nên chưa chốt. Bấm “Lưu nháp” để ghép hai bản, rồi mở lại, xem trước và chốt.';
          const own=n.final?typed(n):merge(base,typed(n),theirs,clash,tries);
          if(!agree(clash))return false;
          // Tên, mã BN trên phiếu đi theo sơ đồ giường. Chẩn đoán cũ giữ lại để còn nhắc đối chiếu.
          const {dx,opAt,doctor,...now}=stored(entry);
          if(!duplicate(now,entry.day,entry.id,d.cases))Object.assign(entry.patient,now);
          entry.note={...own,final:n.final,at:nowStamp(),chair:s.chair,scribe:s.scribe};
          if(live)Object.assign(entry.note,{chairId:s.chairId,scribeId:s.scribeId,recordedBy:live.uid});
          if(!n.final||!n.nextDay)return;
          const reserved=duplicate(entry.patient,n.nextDay,entry.id,d.cases);
          if(reserved&&(signed(reserved)||reserved.status==='draft'||(reserved.previousId&&reserved.previousId!==c.id)))
            return 'Ngày này đã có một phiếu khác cần đối chiếu. Hãy kiểm tra Hồ sơ hoặc chọn ngày khác.';
          if(reserved){reserved.previousId=c.id;return;}
          const f=follow(entry,n.nextDay);
          d.cases.push({...f,id:d.seq++,question:f.question||'Sau khi bổ sung thông tin, khoa cần thống nhất điều gì tiếp theo?',status:'waiting'});
        });
        if(!ok)return false;
        open();toast(n.final?n.nextDay?'Đã chốt. Đã có phiếu ngày '+fmtDate(n.nextDay)+'.':'Đã chốt kết quả hội chẩn.':'Đã lưu nháp ý kiến.');return true;
      }
    });
  }

  function shown(c,projection=false){
    const prior=get(c.previousId),p=who(c);
    const info=c.details.filter(o=>o.value||o.status);
    const previousBlock=prior?field('Lần trước · '+short(prior.day),prior.note?.conclusion||prior.note?.plan||prior.question):'';
    const rows=info.map(o=>`<div class="hc-lab"><b>${esc(o.label)}</b><div>${o.status&&o.status!=='Đã có'?tag(o.status+(o.due?' · '+short(o.due):''),o.status==='Không áp dụng'?'':'wait')+' ':''}${esc(o.value||(!o.status?'':o.status==='Đã có'?'Đã có':''))}</div></div>`).join('');
    return `<div class="hc-question"><small>CÂU HỎI HỘI CHẨN</small><h2>${esc(c.question)}</h2></div>
      ${prior?`<div class="hc-two hc-previous">${previousBlock}${field('Cập nhật lần này',c.update||'Chưa bổ sung dữ kiện mới','new')}</div>`:''}
      ${field('Tóm tắt bệnh sử',c.summary)}
      ${rows?`<div class="hc-labs">${rows}</div>`:''}
      ${field('Nguyện vọng người bệnh',c.wish)}
      ${!projection&&p.opAt?field('Lần đi mổ ghi nhận trên sơ đồ',fmtDate(p.opAt)):''}`;
  }
  function conclusion(c){
    if(!signed(c))return '';
    const n=c.note,f=db.cases.find(x=>x.previousId===c.id)||duplicate(c.patient,n.nextDay);
    return `<div class="hc-result hc-stack">
      <div class="hc-row hc-between"><h3>${outcome[n.outcome]}</h3>${tag(live?'Đã chốt nội bộ':'Đã chốt · Mô phỏng','ok')}</div>
      ${field('Chẩn đoán',n.dx)}${field('Giai đoạn',n.stage)}${field('Ý kiến tham gia',n.opinions)}
      ${field(n.outcome==='review'?'Kết luận tạm thời':'Kết luận',n.conclusion)}
      ${field(n.outcome==='deferred'?'Lý do chuyển phiên':'Kế hoạch',n.plan)}
      ${(n.tasks||[]).map((t,i)=>field('Việc '+(i+1)+' · '+esc(t.who)+' · '+fmtDate(t.due),t.text)).join('')}
      ${n.at?`<div class="hc-sub">Chủ trì ${esc(n.chair)} · Thư ký ${esc(n.scribe)} · ${esc(n.at)}</div>`:''}
      ${f&&n.nextDay!==f.day?field('Ngày hẹn ban đầu',fmtDate(n.nextDay)):''}
      ${f?btn('select:'+f.id,'Mở phiếu hẹn '+fmtDate(f.day),'soft','week'):field('Hẹn lại',fmtDate(n.nextDay))}
    </div>`;
  }
  function detail(c){
    const p=who(c),a=series(p),diff=changes(c),happened=since(c);
    return `<section class="hc-panel hc-stack hc-detail">
      <div class="hc-row hc-between"><div>
        <div class="hc-row hc-min">${tag(code(c),'hc-code')}<span class="hc-sub">${esc(person(p))} · ${esc(place(p))}</span>${happened?`<span class="hc-now">${esc(happened)}</span>`:''}</div>
        <h2>${esc(c.disease)}</h2>
        <div class="hc-sub">${[p.name,p.hisCode,c.doctor+' trình ca'].filter(Boolean).map(esc).join(' · ')}</div>
      </div>
      <div class="hc-row">${btn('show','Trình chiếu','', 'screen')}${!signed(c)?btn('note','Ghi ý kiến','primary','pen'):btn('again',ahead(c)?'Mở lần tiếp':'Hội chẩn lại','primary','week')}</div></div>
      ${diff.length?`<div class="hc-warn">Hồ sơ giường đã thay đổi: ${esc(diff.join('; '))}. Bấm “Sửa phiếu” để đối chiếu.</div>`:''}
      ${signed(c)?conclusion(c):''}
      ${shown(c)}
      <div class="hc-row hc-between hc-bottom"><span class="hc-sub">${esc(c.reason||c.group)}${live&&c.requestedByName?' · Đề xuất bởi '+esc(c.requestedByName):''}</span><div class="hc-row">
      ${a.length>1?btn('series:'+p.id,'Lịch sử ('+a.length+')','light','clock'):''}
      ${!signed(c)?btn('withdraw','Rút về nháp','light')+btn('edit','Sửa phiếu','soft','pen'):btn('view','Xem phiếu đã chốt','soft')}</div></div>
    </section>`;
  }
  function agendaRow(c,i,arr){
    const p=who(c),sel=active===c.id,happened=since(c);
    return `<div class="hc-case ${sel?'current':''} ${groupClass(c)}">
      <button class="hc-casebtn" data-hc="select:${c.id}" aria-pressed="${sel}">
      <span class="hc-row hc-between"><small>${code(c)} &nbsp;·&nbsp; ${esc(c.group)}</small>${chip(c)}</span>
      <strong>${esc(c.disease)}</strong><span class="hc-sub">${esc(p.name)}${p.from?' · '+esc(p.from):''} · ${esc(c.doctor)}</span>${happened?`<span class="hc-now">${esc(happened)}</span>`:''}</button>
      ${arr.length>1&&!group?`<div class="hc-position">${i?btn('up:'+c.id,'','tiny','up','Đưa '+code(c)+' lên trước'):''}${i<arr.length-1?btn('down:'+c.id,'','tiny','down','Đưa '+code(c)+' xuống dưới'):''}</div>`:''}
    </div>`;
  }
  function clockText(s,offset){
    const [h,m]=s.time.split(':').map(Number),v=(60*h+m+offset)%1440;
    return pad(Math.floor(v/60))+':'+pad(v%60);
  }
  function rundown(s){
    const margin=Math.min(10,Math.floor(s.duration/5)),talk=s.topic&&s.duration>=40?15:0;
    const slots=[['Rà việc cũ',margin],['Hội chẩn từng ca',s.duration-2*margin-talk],['Chuyên đề',talk],['Chốt phân công',margin]];
    let offset=0;
    return `<details class="hc-plan"><summary>${icon('clock')} Chương trình ${s.duration} phút</summary>
      ${slots.filter(([,n])=>n).map(([k,n])=>{
        const from=clockText(s,offset);offset+=n;
        return `<div><span>${from}–${clockText(s,offset)}</span>${k}</div>`;
      }).join('')}
      ${talk?'<p>10 phút trình bày, 5 phút trao đổi. Có thể dành phần này để bàn tiếp ca phức tạp.</p>':''}
      ${s.attend?field('Tham dự',s.attend):''}</details>`;
  }
  function open(){
    badges();
    const s=meeting(), a=agenda(), filtered=visible(), n=a.filter(signed).length;
    const c=filtered.find(x=>x.id===active)||filtered.find(pending)||filtered[0];
    active=c?.id||null;chosenTopic=false;
    const dates=days(),old=forgotten().filter(c=>c.day!==day),oldDays=Array.from(new Set(old.map(c=>c.day))).sort();
    const list=filtered.map(agendaRow).join('');
    const draft=all(day).filter(c=>c.status==='draft').length;
    const options=dates.map(d=>`<option value="${d}" ${day===d?'selected':''}>${label(d)} · ${all(d).filter(x=>x.status!=='draft').length} ca</option>`).join('');
    const dayControl=`<div class="hc-days">${btn('prevday','','','left','Buổi trước')}<select id="hc-day" aria-label="Chọn buổi hội chẩn">${options}</select>${btn('nextday','','','right','Buổi sau')}</div>`;
    const empty=!a.length;
    shell(`${old.length?`<div class="hc-warn">${old.length} ca của buổi trước chưa chốt.${oldDays.slice(-3).map(d=>btn('day:'+d,'Mở buổi '+short(d),'light')).join('')}</div>`:''}
      <div class="hc-row hc-between hc-hero"><div>${dayControl}
      <div class="hc-sub hc-by">${esc(s.time)}–${clockText(s,s.duration)} · ${s.duration} phút &nbsp; / &nbsp; Chủ trì <b>${esc(s.chair)}</b> &nbsp; / &nbsp; Thư ký <b>${esc(s.scribe)}</b></div></div>
      <div class="hc-row">${btn('config','Thiết lập buổi họp','','people')}${btn('pick','Đăng ký ca','primary','plus')}</div></div>
      <div class="hc-layout">
      <aside class="hc-agenda">
        <div class="hc-row hc-between"><h3>Danh sách trình ca</h3><span class="hc-sub">Đã chốt ${n}/${a.length}</span></div>
        ${!empty?`<select aria-label="Lọc nhóm bệnh" id="hc-group"><option value="">Tất cả nhóm bệnh</option>${groups.map(g=>`<option ${g===group?'selected':''}>${g}</option>`).join('')}</select>`:''}
        <div class="hc-cases">${list}</div>
        ${draft?btn('drafts',draft+' phiếu nháp chưa gửi','light','pen'):''}
        ${s.topic?`<button class="hc-topic" data-hc="topic"><small>CHUYÊN ĐỀ · 15 PHÚT</small><b>${esc(s.topic)}</b><span>${esc(s.speaker)} &nbsp; →</span></button>`:''}
        ${rundown(s)}
      </aside>
      ${c?detail(c):`<section class="hc-panel hc-empty">${icon('week',32)}<h2>${empty?'Buổi này chưa có ca đăng ký':'Chưa có ca thuộc nhóm này'}</h2>${empty?btn('pick',live?'Chọn người bệnh':'Chọn bệnh nhân mẫu','primary','plus'):btn('all','Xem tất cả ca','soft')}${day!==openDay()?btn('today','Về buổi sắp tới','light'):''}</section>`}
      </div>`);
    if(c)syncSlide();else blankScreen();
  }
  function sessionEdit(){
    const s=meeting(),sent=[];
    const locked=live&&all(day).some(signed);
    function staffSelect(k,t){
      if(!live)return control(k,t,'text','required');
      if(locked)return field(t,s[k]);
      const choices=live.team.map(x=>`<option value="${esc(x.user_id)}" ${x.user_id===s[k+'Id']?'selected':''}>${esc(x.full_name)}</option>`).join('');
      return `<label>${t}<select name="${k}Id" required><option value="">Chọn tài khoản</option>${choices}</select></label>`;
    }
    const control=(key,title,type='text',extra='')=>`<label>${title}<input name="${key}" type="${type}" value="${esc(s[key])}" ${extra}></label>`;
    shell(`<form class="hc-panel hc-settings hc-sheet hc-stack"><h2>Thiết lập buổi họp</h2>
      <div class="hc-two">${control('time','Giờ bắt đầu','time','required')}${control('duration','Thời lượng dự kiến (phút)','number','required min="10" max="240"')}</div>
      <label>Ngày họp<input type="date" required name="date" value="${day}"></label><p class="hc-sub">Đổi ngày sẽ chuyển cả buổi và phiếu chưa chốt. Ngày mới đã có buổi chưa chốt thì gộp hai buổi. Buổi đã có kết luận được giữ nguyên ngày.</p>
      <div class="hc-two">${staffSelect('chair','Chủ trì')}${staffSelect('scribe','Thư ký')}</div>
      ${live?'<p class="hc-sub">Chỉ tài khoản chủ trì của buổi này được chốt. Đã chốt ca thì giữ nguyên người chủ trì và thư ký.</p>':''}
      ${control('attend','Thành viên tham dự')}
      <h3>Chuyên đề cập nhật nếu còn thời gian</h3>
      ${control('topic','Tên chuyên đề (tùy chọn)')}${control('speaker','Người trình bày')}
      <label>Điểm cần nhớ và nguồn tham khảo<textarea name="takeaway" rows="4">${esc(s.takeaway)}</textarea></label>
      <div class="hc-row hc-between">${btn('agenda','Quay lại')}<button class="hc-btn primary">Lưu buổi họp</button></div></form>`,'config',true);
    root.querySelector('form').oninput=e=>{e.currentTarget.dataset.dirty='';};
    root.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const oldDay=day;
      const {date,...obj}=Object.fromEntries(new FormData(e.target));
      if(live){
        for(const k of ['chair','scribe']){
          if(locked)obj[k+'Id']=s[k+'Id'];
          obj[k]=locked?s[k]:live.team.find(p=>p.user_id===obj[k+'Id'])?.full_name;
        }
      }
      if(!obj.chair?.trim()||!obj.scribe?.trim()||(live?obj.chairId===obj.scribeId:obj.chair.trim()===obj.scribe.trim()))return alert('Vui lòng chọn hai người khác nhau cho vai trò chủ trì và thư ký.');
      obj.duration=Number(obj.duration);
      if(date!==oldDay){
        const stay=all(date).length,move=all(oldDay).length;
        if(!confirm(stay||db.sessions[date]?'Ngày '+fmtDate(date)+' đã có buổi họp'+(stay?' với '+stay+' phiếu':'')+'. Gộp '+move+' phiếu của buổi '+fmtDate(oldDay)+' vào đó, dùng giờ, chủ trì, thư ký và chuyên đề vừa nhập?'
          :'Chuyển cả buổi và '+move+' phiếu sang ngày '+fmtDate(date)+'?'))return;
      }
      sent.push(obj);
      const ok=await commit(d=>{
        if(s.chairId&&!d.sessions[oldDay])return date!==oldDay&&canon(d.sessions[date])===canon(obj)||'Buổi này vừa được dời sang ngày khác trên máy khác. Chép phần cần giữ rồi bấm Quay lại.';
        const move=d.cases.filter(c=>c.day===oldDay),clash=[],mine=merge(s,obj,d.sessions[oldDay]||s,clash,sent);
        if(date===oldDay){
          d.sessions[date]=mine;
          return agree(clash)?undefined:false;
        }
        const stay=d.cases.filter(c=>c.day===date);
        if([...move,...stay].some(signed))return 'Buổi đã có ca chốt thì giữ nguyên ngày. Phiếu chưa chốt có thể đổi ngày từng phiếu ở “Sửa phiếu”.';
        if(move.some(c=>d.cases.find(x=>x.id===c.previousId)?.day>=date))return 'Ngày mới phải sau lần hội chẩn trước của tất cả các ca.';
        const twice=move.find(c=>duplicate(c.patient,date,c.id,stay));
        if(twice)return twice.patient.name+' có phiếu ở cả hai buổi. Đổi ngày một phiếu trước khi gộp.';
        if(!agree(clash))return false;
        move.forEach(c=>{c.day=date;});
        delete d.sessions[oldDay];d.sessions[date]=mine;
      });
      if(ok&&!expired){day=date;open();}
    };
  }

  function listView(title,rows,sub,kind,actions=''){
    shell(`<div class="hc-row hc-between hc-bot"><div><h2>${esc(title)}</h2><p class="hc-sub">${esc(sub)}</p></div>
        ${kind==='pick'?btn('agenda','Về buổi họp','','back'):btn('pick','Đăng ký ca','primary','plus')}</div>
      <div class="hc-panel hc-stack"><div class="hc-row hc-between"><input class="hc-search" type="search" aria-label="Tìm hồ sơ" placeholder="Tìm tên, mã BN, bệnh lý, bác sĩ…" id="hc-search">${actions}</div>
      <div id="hc-rows">${rows.join('')}</div><p class="hc-sub" id="hc-none" ${rows.length?'hidden':''}>Không có hồ sơ phù hợp.${kind==='pick'?' Người bệnh ở phòng khám hoặc khoa khác thì bấm “Người bệnh ngoài khoa”.':''}</p></div>`,kind);
    $('hc-search').oninput=e=>{
      const q=fold(e.target.value.trim());
      let n=0;Array.from($('hc-rows').children).forEach(r=>{r.hidden=!fold(r.textContent).includes(q);if(!r.hidden)n++});
      $('hc-none').hidden=!!n;
    };
  }
  function pick(){
    const target=nextFree();
    // Người vào viện lại chỉ hiện đợt đang nằm.
    const list=ids().filter(p=>!p.outAt||current(p)===p).sort((a,b)=>score(a)-score(b));
    function score(p){return (/(^|[ ;+(])(u|k|ung thu|carcinoma|nhan giap)( |$)/.test(fold(p.dx))?0:5)+(p.outAt?2:0)+(duplicate(p,target)?1:0);}
    const rows=list.map(p=>{
      const c=duplicate(p,target);
      return `<button class="hc-listrow" data-hc="new:${p.id}"><span><b>${esc(p.name)}</b><span>${esc(p.hisCode)} · ${esc(place(p))}</span></span>
        <span>${esc(p.dx)}<span>${esc(p.doctor)}</span></span>${c?chip(c):tag('Đăng ký','ok')}${icon('right')}</button>`;
    });
    listView(live?'Chọn người bệnh':'Chọn người bệnh mẫu',rows,'Dự kiến '+label(target)+'. Ca đã có phiếu sẽ mở lại để xem.','pick',btn('outside','Người bệnh ngoài khoa','soft','plus'));
  }
  function historyPage(filter='',pid){
    const cases=(pid?series(get(active).patient):db.cases).filter(c=>!filter||(filter==='draft'?c.status==='draft':filter==='signed'?signed(c):pending(c))).sort((a,b)=>b.day.localeCompare(a.day));
    const rows=cases.map(c=>`<button class="hc-listrow" data-hc="select:${c.id}"><span><b>${esc(who(c).name)}</b><span>${[who(c).hisCode,place(c.patient)].filter(Boolean).map(esc).join(' · ')}</span></span>
      <span>${code(c)} · ${esc(c.disease||c.patient.dx||'Chưa ghi bệnh lý')}<span>${fmtDate(c.day)} · ${esc(c.doctor)}${c.status==='draft'&&c.withdrawn?' · Rút '+esc(c.withdrawn):''}</span></span>${chip(c)}${icon('right')}</button>`);
    listView(pid?'Lịch sử · '+cases[0]?.patient.name:'Hồ sơ hội chẩn',rows,'Gồm cả người bệnh đã ra khoa. Chọn phiếu để xem hoặc tiếp tục nhập.','history',
      pid?btn('history','Tất cả hồ sơ'):`<select id="hc-filter" aria-label="Trạng thái phiếu">${Object.entries({'':'Tất cả trạng thái',draft:'Bản nháp',pending:'Chưa chốt',signed:'Đã chốt'}).map(([k,v])=>`<option value="${k}" ${filter===k?'selected':''}>${v}</option>`).join('')}</select>`);
    if(!pid)$('hc-filter').onchange=e=>historyPage(e.target.value);
  }
  function tasks(){
    const rows=todo().sort((a,b)=>Number(!!a.t.done)-Number(!!b.t.done)||a.t.due.localeCompare(b.t.due));
    shell(`<div class="hc-row hc-between hc-bot"><div><h2>Việc sau hội chẩn</h2><p class="hc-sub">${rows.filter(o=>!o.t.done).length} việc chưa hoàn tất · Tất cả các buổi</p></div>${btn('agenda','Về buổi họp','','back')}</div>
      <div class="hc-panel">${rows.map(({c,t,i})=>`<div class="hc-row hc-between hc-task"><label class="hc-row"><input type="checkbox" data-taskid="${c.id}" data-index="${i}" ${t.done?'checked':''}>
        <span><strong>${esc(t.text)}</strong><span class="hc-sub">${esc(c.patient.name)} · ${esc(t.who)} · Hạn ${fmtDate(t.due)}</span></span></label>
        <div class="hc-row">${t.done?tag('Hoàn tất','ok'):tag(t.due<today()?'Quá hạn':'Chưa xong','wait')}${btn('select:'+c.id,code(c),'light','right')}</div></div>`).join('')||'Chưa có việc được giao.'}</div>`,'tasks');
  }
  function slideBody(){
    const s=meeting(),c=get(active);
    const meta=`<div class="hc-row hc-between hc-slidehead"><small>KHOA NGOẠI &nbsp;/&nbsp; HỘI CHẨN UNG THƯ &nbsp; · &nbsp; ${live?'NỘI BỘ':'DỮ LIỆU GIẢ'}</small><b>${fmtDate(day)}</b></div>`;
    if(chosenTopic)return meta+`<div class="hc-talk hc-stack"><small>CHUYÊN ĐỀ CẬP NHẬT · 15 PHÚT</small><h1>${esc(s.topic)}</h1><div>${esc(s.speaker)}</div>${field('Điểm cần nhớ và tài liệu',s.takeaway)}</div>`;
    return !c?meta:meta+`<div class="hc-stack hc-slidebody"><div class="hc-row hc-between"><h1>${code(c)} · ${esc(c.disease)}</h1><div>${esc(person(who(c)))} · ${esc(c.group)}${since(c)?` · <span class="hc-now">${esc(since(c))}</span>`:''}</div></div>${shown(c,true)}</div>`;
  }
  // Cửa sổ máy chiếu bị tải lại thì trắng trang, dựng lại khung rồi mới đưa nội dung vào.
  function projector(){
    if(!display||display.closed)return null;
    const doc=display.document;
    if(!doc.getElementById('hc-root')){
      doc.title=live?'Màn hình hội chẩn · Nội bộ':'Màn hình hội chẩn · Dữ liệu giả';
      doc.documentElement.lang='vi';
      document.querySelectorAll('style').forEach(el=>doc.head.append(el.cloneNode(true)));
      doc.body.innerHTML='<div id="hc-root" class="hc-project"></div>';
    }
    return doc.getElementById('hc-root');
  }
  function blankScreen(){
    const el=projector();
    if(el)el.textContent='Tạm dừng trình chiếu';
  }
  function syncSlide(){
    const el=projector(),shows=chosenTopic?'topic':String(active);
    if(!el)return;
    el.innerHTML=slideBody();
    if(el.dataset.shows!==shows){el.dataset.shows=shows;display.scrollTo(0,0);}
  }
  function separate(){
    if(!display||display.closed){
      display=window.open('about:blank','_blank','popup,width=1200,height=840');
      if(!display){alert('Trình duyệt đã chặn cửa sổ mới. Có thể tiếp tục trình chiếu ngay trên trang này.');return;}
    }
    syncSlide();
    if(!chosenTopic){open();toast('Kéo cửa sổ mới sang máy chiếu. Chọn ca tại đây để đổi nội dung.');}
  }
  function slide(topic=false){
    chosenTopic=topic;
    mode='slide';
    const a=visible(),i=a.findIndex(c=>c.id===active);
    root.innerHTML=`<div class="hc-project">${slideBody()}
      <div class="hc-slidefoot hc-row hc-between"><div class="hc-row">${btn('agenda','Trở về','','back')}${btn('separate','Cửa sổ máy chiếu','','screen')}</div>
      <div class="hc-row">${topic?'':(i>0?btn('prev','Ca trước','','left'):'')+tag((i+1)+' / '+a.length)+(i<a.length-1?btn('next','Ca tiếp','primary','right'):meeting().topic?btn('topic','Chuyên đề','primary'):'')}
      ${topic?'':btn('note',signed(get(active))?'Xem kết quả':'Ghi ý kiến','soft','pen')}</div></div></div>`;
    syncSlide();window.scrollTo(0,0);
  }
  function reset(){
    if(live)return;
    if(!confirm('Đặt lại riêng bản tập huấn? Các thay đổi trên sơ đồ và hội chẩn mẫu trong trình duyệt này sẽ bị xóa.'))return;
    blankScreen();
    try{[key,KEY,SNAP_KEY].forEach(k=>localStorage.removeItem(k));}catch(_){}
    location.reload();
  }
  function changeDate(d){day=d;group='';active=null;open();}
  async function move(id,step){
    const arr=agenda(),other=arr[arr.findIndex(c=>c.id===+id)+step];if(!other)return;
    await commit(d=>{
      const i=d.cases.findIndex(c=>c.id===+id),j=d.cases.findIndex(c=>c.id===other.id);
      if(i<0||j<0)return 'Danh sách ca vừa thay đổi. Hãy xem lại thứ tự.';
      [d.cases[i],d.cases[j]]=[d.cases[j],d.cases[i]];
    });
    if(!expired)open();
  }
  async function act(action){
    if(busy||expired)return;
    const [a,id]=action.split(':'),c=get(active);
    switch(a){
      case 'refresh':if(await sync()){open();toast('Đã tải dữ liệu mới nhất.');}break;
      case 'reset':reset();break;
      case 'agenda':if(mode==='config'&&root.querySelector('form[data-dirty]')&&!confirm('Bỏ các thay đổi chưa lưu?'))break;open();break;
      case 'all':group='';open();break;
      case 'today':changeDate(openDay());break;
      case 'day':changeDate(id);break;
      // Mũi tên dừng ở mọi buổi có ca hoặc có lịch, và ở từng thứ Hai để đăng ký trước.
      case 'prevday':{const a=days().filter(d=>d<day).pop(),m=monday(addDays(day,-7));changeDate(a>m?a:m);break;}
      case 'nextday':{const a=days().find(d=>d>day),m=next(day);changeDate(a<m?a:m);break;}
      case 'up':move(id,-1);break;
      case 'down':move(id,1);break;
      case 'select':
        if(mode==='agenda'&&get(id).day===day){active=+id;open();if(innerWidth<=760)root.querySelector('.hc-detail')?.scrollIntoView();}
        else{if(get(id).status==='draft')await sync(true);if(!expired)choose(get(id));}
        break;
      case 'view':note(c);break;
      // Lấy bản mới nhất trước khi gõ. Mất mạng thì vẫn mở, lúc lưu app sẽ ghép.
      case 'config':case 'note':case 'edit':case 'withdraw':{
        const had=db.sessions[day];
        await sync(true);
        if(expired)return;
        const x=get(active);
        if(x&&(a!=='config'||had&&!db.sessions[day]))day=x.day;   // máy khác vừa dời ca hoặc cả buổi
        if(a==='config')sessionEdit();
        else if(a==='note'&&x.status==='draft'){open();toast('Phiếu này vừa được rút về nháp trên máy khác.');}
        else if(a==='note')note(x);
        else if(signed(x)){open();toast('Ca này vừa được chốt trên máy khác.');}
        else if(a==='edit')edit(x);
        else withdraw(x);
        break;
      }
      case 'topic':slide(true);break;
      case 'show':slide();break;
      case 'separate':separate();break;
      case 'prev':case 'next':{
        const arr=visible(),i=arr.indexOf(c)+(a==='prev'?-1:1);
        if(arr[i]){active=arr[i].id;slide();}break;
      }
      case 'again':{
        await sync(true);
        if(expired)return;
        const x=get(active),f=ahead(x),z=series(x.patient).find(signed);
        if(f)choose(f);else repeat(z,soon(z.day<today()?today():addDays(z.day,1)),open);
        break;
      }
      case 'pick':pick();break;
      case 'outside':await sync(true);if(!expired)outsider();break;
      case 'new':{
        await sync(true);
        if(expired)return;
        const patient=ids().find(p=>p.id===+id);
        if(!patient){toast('Hồ sơ đã thay đổi. Vui lòng chọn lại.');pick();return;}
        newCase(patient,pick);break;
      }
      case 'history':historyPage();break;
      case 'drafts':historyPage('draft');break;
      case 'series':historyPage('',+id);break;
      case 'tasks':tasks();break;
      case 'beds':beds();break;
    }
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-hc]');
    if(el){e.preventDefault();e.stopPropagation();act(el.dataset.hc);}
  },events);
  root.addEventListener('change',async e=>{
    if(busy||expired)return;
    const el=e.target;
    if(el.id==='hc-day')changeDate(el.value);
    if(el.id==='hc-group'){group=el.value;open();}
    if(el.dataset.taskid){
      const id=+el.dataset.taskid,i=+el.dataset.index,text=get(id).note.tasks[i].text;
      await commit(d=>{
        const t=d.cases.find(c=>c.id===id)?.note?.tasks[i];
        if(!t||t.text!==text)return 'Danh sách việc vừa thay đổi. Hãy xem lại.';
        t.done=el.checked;
      });
      if(!expired)tasks();
    }
  },events);
  document.addEventListener('keydown',e=>{
    if(mode!=='slide')return;
    if(e.key==='Escape')open();
    else if(!chosenTopic&&['ArrowLeft','ArrowRight'].includes(e.key))act(e.key==='ArrowLeft'?'prev':'next');
  },events);
  function dispose(){
    window.hcScan?.close();
    expired=true;lifetime.abort();
    if(display&&!display.closed)display.close();
    mode='closed';db=null;
    root.hidden=true;root.inert=false;root.removeAttribute('aria-busy');root.replaceChildren();
    document.body.classList.remove('hc-active');
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted&&display&&!display.closed)display.close();},events);
  window.addEventListener('beforeunload',e=>{
    if(root.querySelector('form[data-dirty]')||document.getElementById('oc-dialog')){e.preventDefault();e.returnValue='';}
  },events);
  return {open,pick,patient,badges,badge,link,dispose};
}
