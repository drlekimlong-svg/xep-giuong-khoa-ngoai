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
  const same=(a,b)=>a.id===b.id&&(!live||(a.name===b.name&&a.admittedAt===b.admittedAt&&String(a.hisCode||'')===String(b.hisCode||'')));
  const current=p=>ids().find(a=>same(a,p));
  const ids=()=>ward().patients.concat(ward().discharged);
  const snap=p=>Object.fromEntries(['id','hisCode','name','yob','gender','room','bed','doctor','dx','admittedAt','opAt','outAt'].map(k=>[k,p[k]||'']));
  const person=p=>[GENDER[p.gender],p.yob&&(new Date().getFullYear()-Number(p.yob))+' tuổi'].filter(Boolean).join(' · ');
  function place(p){
    const record=current(p);
    return !record?'Hồ sơ lưu':record.outAt?'Đã ra khoa':record.room?'P.'+record.room+' · G.'+record.bed:'Ngoài giường';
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
    c.note?tag('Chờ chốt','wait'):c.status==='draft'?tag('Nháp'):c.status==='waiting'?tag('Chờ bổ sung','wait'):isReview(c)?tag('Hội chẩn lại','again'):tag('Sẵn sàng','ok');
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
  async function write(){
    if(live){
      if(expired||busy)return false;
      busy=true;
      root.setAttribute('aria-busy','true');
      root.inert=true;
      try{
        const result=await live.write(version,db);
        if(!result||expired)return false;
        version=result.version;db=clone(result.data);return true;
      }finally{
        busy=false;
        if(!expired){root.inert=false;root.removeAttribute('aria-busy');}
      }
    }
    if(volatile)return true;
    try{
      if(localStorage.getItem(key)!==version){
        alert('Một cửa sổ khác đã sửa dữ liệu thử. Bản vừa nhập chưa lưu. Sao lại phần cần giữ rồi tải lại trang trước khi tiếp tục.');
        return false;
      }
      const data=JSON.stringify(db);
      localStorage.setItem(key,data);version=data;
    }catch(_){volatile=true;}
    return true;
  }
  if(!live&&!version)write();
  const get=id=>db.cases.find(c=>c.id===+id);
  const all=d=>db.cases.filter(c=>c.day===d);
  const agenda=()=>all(day).filter(c=>c.status!=='draft');
  const visible=()=>agenda().filter(c=>!group||c.group===group);
  const series=p=>db.cases.filter(c=>same(c.patient,p)).sort((a,b)=>b.day.localeCompare(a.day));
  const duplicate=(p,d,id)=>db.cases.find(c=>same(c.patient,p)&&c.day===d&&c.id!==id);
  const meeting=()=>db.sessions[day]||baseSession();
  const todo=()=>db.cases.filter(signed).flatMap(c=>(c.note.tasks||[]).map((t,i)=>({c,t,i})));
  if(!all(day).length&&db.cases.some(pending))day=db.cases.filter(pending).map(o=>o.day).sort()[0];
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
    if(c.status==='draft')register(c,historyPage);else open();
  }
  function patient(pid){
    const p=patientById(pid);if(!p)return;
    const list=series(p),has=list.find(x=>!signed(x))||list[0];
    if(has)choose(has);else newCase(p,()=>beds(pid));
  }
  function newCase(p,back){
    if(!p){toast('Hồ sơ không còn trong danh sách. Vui lòng chọn lại.');return;}
    const dx=fold(p.dx), g=/giap/.test(dx)?2:/gan|mat|tuy/.test(dx)?1:0;
    const d=day>=today()?day:monday(today());
    const dup=duplicate(p,d);
    if(dup){
      if(!same(dup.patient,p))return alert('Mã đợt trùng với phiếu có thông tin khác. Kiểm tra lại mã BN và ngày nhập khoa.');
      choose(dup);toast('Đã có phiếu cho buổi này. Đang mở phiếu hiện có.');return;
    }
    const last=series(p).find(c=>signed(c)&&c.day<d);
    if(last){repeat(last,d,back);return;}
    register({day:d,group:groups[g],doctor:p.doctor,patient:snap(p),status:'draft',details:[]},back);
  }
  function previous(c){
    return c?fmtDate(c.day)+' · '+(c.note?.conclusion||c.note?.plan||c.question):'';
  }
  function follow(c,d){
    const {id,note,update,previousId,previousText,...copy}=clone(c);
    return {...copy,patient:snap(current(c.patient)||c.patient),status:'draft',previousId:c.id,previousText:previous(c),day:d,question:note.outcome==='deferred'?c.question:'',update:'',reason:'Hội chẩn lại'};
  }
  function repeat(c,d,back){
    const dup=duplicate(c.patient,d);
    if(dup){choose(dup);toast('Đã có phiếu cho buổi này.');return;}
    register(follow(c,d),back);
  }
  function edit(c){
    const p=current(c.patient);
    const obj=clone(c);
    if(p&&(p.dx!==c.patient.dx||(p.opAt||'')!==c.patient.opAt)&&confirm('Hồ sơ trên sơ đồ đã thay đổi. Dùng thông tin hiện tại cho phiếu này? Hãy kiểm tra lại bệnh lý trước khi gửi.')){
      if(c.disease===c.patient.dx)obj.disease=p.dx;
      obj.patient=snap(p);
    }
    register(obj,c.status==='draft'?historyPage:open);
  }
  function register(c,back){
    shell('<div class="hc-sheet" id="hc-form"></div>','form',true);
    const prior=get(c.previousId);
    HCForm.mount($('hc-form'),{...c,previousText:previous(prior)},{
      doctors:docNames(),minDay:prior?addDays(prior.day,1):c.day<today()?c.day:today(),cancel:()=>back(),
      live:!!live,sameName:ids().some(p=>p.id!==c.patient.id&&fold(p.name)===fold(c.patient.name)),
      async save(value){
        if(expired||busy)return false;
        if(!value.day)value.day=c.day;
        if(duplicate(c.patient,value.day,c.id)){alert('Ca này đã có phiếu trong ngày đã chọn. Hãy chọn buổi khác hoặc mở phiếu cũ ở mục Hồ sơ.');return false;}
        if(prior&&value.day<=prior.day){alert('Buổi tiếp theo phải sau lần trước.');return false;}
        const before=clone(db),obj={...c,...value,id:c.id||db.seq++,updatedAt:nowStamp()};
        if(c.id)Object.assign(get(c.id),obj);else db.cases.push(obj);
        if(live&&!c.id){obj.requestedBy=live.uid;obj.requestedByName=live.name;}
        if(!await write()){db=before;return false;}
        day=obj.day;group='';active=obj.id;badges();
        if(obj.status==='draft')historyPage('draft');else open();
        toast(obj.status==='draft'?'Đã lưu nháp ở mục Hồ sơ.':'Đã lưu phiếu cho buổi '+fmtDate(day)+'.');
        return true;
      }
    });
  }
  function note(c){
    shell(`<div class="hc-sheet"><div class="hc-row hc-between hc-bot"><h2>Ghi ý kiến hội chẩn</h2>${tag(code(c)+' · Thư ký '+meeting().scribe,'again')}</div><div id="hc-note"></div></div>`,'note',true);
    HCNote.mount($('hc-note'),clone(c),{minDay:c.day,defaultNext:next(c.day),doctors:docNames(),cancel:open,
      live:!!live,chairName:meeting().chairId?meeting().chair:'',canFinalize:!!live&&meeting().chairId===live.uid,
      async save(n){
        if(expired||busy)return false;
        const before=clone(db);
        if(n.final&&n.nextDay&&n.nextDay<=c.day){alert('Vui lòng chọn buổi sau ngày đang họp.');return false;}
        const entry=get(c.id);
        entry.note={...n,at:nowStamp(),chair:meeting().chair,scribe:meeting().scribe};
        if(live)Object.assign(entry.note,{chairId:meeting().chairId,scribeId:meeting().scribeId,recordedBy:live.uid});
        const reserved=n.final&&n.nextDay&&duplicate(c.patient,n.nextDay);
        if(reserved&&(signed(reserved)||reserved.status==='draft'||(reserved.previousId&&reserved.previousId!==c.id))){
          db=before;alert('Ngày này đã có một phiếu khác cần đối chiếu. Hãy kiểm tra Hồ sơ hoặc chọn ngày khác.');return false;
        }
        if(reserved)reserved.previousId=c.id;
        if(n.final&&n.nextDay&&!reserved){
          const f=follow(entry,n.nextDay);
          db.cases.push({...f,id:db.seq++,question:f.question||'Sau khi bổ sung thông tin, khoa cần thống nhất điều gì tiếp theo?',status:'waiting'});
        }
        if(!await write()){db=before;return false;}
        open();toast(n.final?n.nextDay?'Đã chốt. Đã có phiếu ngày '+fmtDate(n.nextDay)+'.':'Đã chốt kết quả hội chẩn.':'Đã lưu nháp ý kiến.');return true;
      }
    });
  }

  function shown(c,projection=false){
    const prior=get(c.previousId),p=c.patient;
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
    const p=c.patient, now=current(p),a=series(p);
    const other=a.find(t=>t.day>c.day&&!signed(t));
    const changed=now&&!signed(c)&&(now.dx!==p.dx||(now.opAt||'')!==p.opAt);
    return `<section class="hc-panel hc-stack hc-detail">
      <div class="hc-row hc-between"><div>
        <div class="hc-row hc-min">${tag(code(c),'hc-code')}<span class="hc-sub">${esc(person(p))} · ${esc(place(p))}</span></div>
        <h2>${esc(c.disease)}</h2>
        <div class="hc-sub">${esc(p.name)} · ${esc(p.hisCode)} · ${esc(c.doctor)} trình ca</div>
      </div>
      <div class="hc-row">${btn('show','Trình chiếu','', 'screen')}${!signed(c)?btn('note','Ghi ý kiến','primary','pen'):btn('again',other?'Mở lần tiếp':'Hội chẩn lại','primary','week')}</div></div>
      ${changed?'<div class="hc-warn">Hồ sơ giường đã thay đổi. Hãy đối chiếu và cập nhật trước khi trình ca.</div>':''}
      ${signed(c)?conclusion(c):''}
      ${shown(c)}
      <div class="hc-row hc-between hc-bottom"><span class="hc-sub">${esc(c.reason||c.group)}${live&&c.requestedByName?' · Đề xuất bởi '+esc(c.requestedByName):''}</span><div class="hc-row">
      ${a.length>1?btn('series:'+p.id,'Lịch sử ('+a.length+')','light','clock'):''}
      ${!signed(c)?btn('edit','Sửa phiếu','soft','pen'):btn('view','Xem phiếu đã chốt','soft')}</div></div>
    </section>`;
  }
  function agendaRow(c,i,arr){
    const p=c.patient,sel=active===c.id;
    return `<div class="hc-case ${sel?'current':''} ${groupClass(c)}">
      <button class="hc-casebtn" data-hc="select:${c.id}" aria-pressed="${sel}">
      <span class="hc-row hc-between"><small>${code(c)} &nbsp;·&nbsp; ${esc(c.group)}</small>${chip(c)}</span>
      <strong>${esc(c.disease)}</strong><span class="hc-sub">${esc(p.name)} · ${esc(c.doctor)}</span></button>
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
    const dates=Array.from(new Set([day,monday(today()),...db.cases.map(c=>c.day),...Object.keys(db.sessions)])).sort();
    const list=filtered.map(agendaRow).join('');
    const draft=all(day).filter(c=>c.status==='draft').length;
    const options=dates.map(d=>`<option value="${d}" ${day===d?'selected':''}>${label(d)} · ${all(d).filter(x=>x.status!=='draft').length} ca</option>`).join('');
    const dayControl=`<div class="hc-days">${btn('prevday','','','left','Tuần trước')}<select id="hc-day" aria-label="Chọn buổi hội chẩn">${options}</select>${btn('nextday','','','right','Tuần sau')}</div>`;
    const empty=!a.length;
    shell(`<div class="hc-row hc-between hc-hero"><div>${dayControl}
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
      ${c?detail(c):`<section class="hc-panel hc-empty">${icon('week',32)}<h2>${empty?'Buổi này chưa có ca đăng ký':'Chưa có ca thuộc nhóm này'}</h2>${empty?btn('pick',live?'Chọn người bệnh':'Chọn bệnh nhân mẫu','primary','plus'):btn('all','Xem tất cả ca','soft')}${day!==monday(today())?btn('today','Về thứ Hai gần nhất','light'):''}</section>`}
      </div>`);
    if(c)syncSlide();else blankScreen();
  }
  function sessionEdit(){
    const s=meeting();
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
      <label>Ngày họp<input type="date" required name="date" value="${day}"></label><p class="hc-sub">Đổi ngày sẽ chuyển cả buổi và phiếu chưa chốt. Buổi đã có kết luận được giữ nguyên ngày.</p>
      <div class="hc-two">${staffSelect('chair','Chủ trì')}${staffSelect('scribe','Thư ký')}</div>
      ${live?'<p class="hc-sub">Chỉ tài khoản chủ trì của buổi này được chốt. Đã chốt ca thì giữ nguyên người chủ trì và thư ký.</p>':''}
      ${control('attend','Thành viên tham dự')}
      <h3>Chuyên đề cập nhật nếu còn thời gian</h3>
      ${control('topic','Tên chuyên đề (tùy chọn)')}${control('speaker','Người trình bày')}
      <label>Điểm cần nhớ và nguồn tham khảo<textarea name="takeaway" rows="4">${esc(s.takeaway)}</textarea></label>
      <div class="hc-row hc-between">${btn('agenda','Quay lại')}<button class="hc-btn primary">Lưu buổi họp</button></div></form>`,'config',true);
    root.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const before=clone(db),oldDay=day;
      const {date,...obj}=Object.fromEntries(new FormData(e.target));
      if(live){
        for(const k of ['chair','scribe']){
          if(locked)obj[k+'Id']=s[k+'Id'];
          obj[k]=locked?s[k]:live.team.find(p=>p.user_id===obj[k+'Id'])?.full_name;
        }
      }
      if(!obj.chair?.trim()||!obj.scribe?.trim()||(live?obj.chairId===obj.scribeId:obj.chair.trim()===obj.scribe.trim()))return alert('Vui lòng chọn hai người khác nhau cho vai trò chủ trì và thư ký.');
      if(date!==day){
        if(all(day).some(signed)||all(date).length||db.sessions[date])return alert('Buổi này đã chốt ca hoặc ngày mới đã có buổi khác. Hãy chọn ngày trống cho buổi chưa chốt.');
        if(all(day).some(c=>get(c.previousId)?.day>=date))return alert('Ngày mới phải sau lần hội chẩn trước của tất cả các ca.');
        if(!confirm('Chuyển cả buổi và '+all(day).length+' phiếu sang ngày '+fmtDate(date)+'?'))return;
        all(day).forEach(c=>{c.day=date;});
        delete db.sessions[day];day=date;
      }
      db.sessions[day]={...obj,duration:Number(obj.duration)};
      if(await write())open();else {db=before;day=oldDay;}
    };
  }

  function listView(title,rows,sub,kind,actions=''){
    shell(`<div class="hc-row hc-between hc-bot"><div><h2>${esc(title)}</h2><p class="hc-sub">${esc(sub)}</p></div>
        ${kind==='pick'?btn('agenda','Về buổi họp','','back'):btn('pick','Đăng ký ca','primary','plus')}</div>
      <div class="hc-panel hc-stack"><div class="hc-row hc-between"><input class="hc-search" type="search" aria-label="Tìm hồ sơ" placeholder="Tìm tên, mã BN, bệnh lý, bác sĩ…" id="hc-search">${actions}</div>
      <div id="hc-rows">${rows.join('')}</div><p class="hc-sub" id="hc-none" ${rows.length?'hidden':''}>Không có hồ sơ phù hợp.</p></div>`,kind);
    $('hc-search').oninput=e=>{
      const q=fold(e.target.value.trim());
      let n=0;Array.from($('hc-rows').children).forEach(r=>{r.hidden=!fold(r.textContent).includes(q);if(!r.hidden)n++});
      $('hc-none').hidden=!!n;
    };
  }
  function pick(){
    const list=ids().sort((a,b)=>score(a)-score(b));
    function score(p){return (/^(u |nhan giap)/.test(fold(p.dx))?0:5)+(p.outAt?2:0)+(duplicate(p,day)?1:0);}
    const target=day<today()?monday(today()):day;
    const rows=list.map(p=>{
      const c=duplicate(p,target);
      return `<button class="hc-listrow" data-hc="new:${p.id}"><span><b>${esc(p.name)}</b><span>${esc(p.hisCode)} · ${esc(place(p))}</span></span>
        <span>${esc(p.dx)}<span>${esc(p.doctor)}</span></span>${c?chip(c):tag('Đăng ký','ok')}${icon('right')}</button>`;
    });
    listView(live?'Chọn người bệnh':'Chọn người bệnh mẫu',rows,'Dự kiến '+label(day<today()?monday(today()):day)+'. Ca đã có phiếu sẽ mở lại để xem.','pick');
  }
  function historyPage(filter='',pid){
    const cases=(pid?series(get(active).patient):db.cases).filter(c=>!filter||(filter==='draft'?c.status==='draft':filter==='signed'?signed(c):pending(c))).sort((a,b)=>b.day.localeCompare(a.day));
    const rows=cases.map(c=>`<button class="hc-listrow" data-hc="select:${c.id}"><span><b>${esc(c.patient.name)}</b><span>${esc(c.patient.hisCode)} · ${esc(place(c.patient))}</span></span>
      <span>${code(c)} · ${esc(c.disease||c.patient.dx||'Chưa ghi bệnh lý')}<span>${fmtDate(c.day)} · ${esc(c.doctor)}</span></span>${chip(c)}${icon('right')}</button>`);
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
    return !c?meta:meta+`<div class="hc-stack hc-slidebody"><div class="hc-row hc-between"><h1>${code(c)} · ${esc(c.disease)}</h1><div>${esc(person(c.patient))} · ${esc(c.group)}</div></div>${shown(c,true)}</div>`;
  }
  function blankScreen(){
    if(display&&!display.closed)display.document.getElementById('hc-root').textContent='Tạm dừng trình chiếu';
  }
  function syncSlide(){
    if(display&&!display.closed)display.document.getElementById('hc-root').innerHTML=slideBody();
  }
  function separate(){
    if(!display||display.closed){
      display=window.open('about:blank','_blank','popup,width=1200,height=840');
      if(!display){alert('Trình duyệt đã chặn cửa sổ mới. Có thể tiếp tục trình chiếu ngay trên trang này.');return;}
      const doc=display.document;
      doc.title=live?'Màn hình hội chẩn · Nội bộ':'Màn hình hội chẩn · Dữ liệu giả';
      doc.documentElement.lang='vi';
      document.querySelectorAll('style').forEach(el=>doc.head.append(el.cloneNode(true)));
      doc.body.innerHTML='<div id="hc-root" class="hc-project"></div>';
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
    const arr=agenda(),c=get(id),other=arr[arr.indexOf(c)+step];if(!other)return;
    const i=db.cases.indexOf(c),j=db.cases.indexOf(other);
    [db.cases[i],db.cases[j]]=[other,c];if(await write())open();else [db.cases[i],db.cases[j]]=[c,other];
  }
  function act(action){
    if(busy||expired)return;
    const [a,id]=action.split(':'),c=get(active);
    switch(a){
      case 'refresh':if(live)live.reload(day,active);break;
      case 'reset':reset();break;
      case 'agenda':open();break;
      case 'all':group='';open();break;
      case 'today':changeDate(monday(today()));break;
      case 'prevday':changeDate(addDays(day,-7));break;
      case 'nextday':changeDate(addDays(day,7));break;
      case 'up':move(id,-1);break;
      case 'down':move(id,1);break;
      case 'select':
        if(mode==='agenda'&&get(id).day===day){active=+id;open();if(innerWidth<=760)root.querySelector('.hc-detail')?.scrollIntoView();}
        else choose(get(id));
        break;
      case 'config':sessionEdit();break;
      case 'note':case 'view':note(c);break;
      case 'topic':slide(true);break;
      case 'show':slide();break;
      case 'separate':separate();break;
      case 'prev':case 'next':{
        const arr=visible(),i=arr.indexOf(c)+(a==='prev'?-1:1);
        if(arr[i]){active=arr[i].id;slide();}break;
      }
      case 'edit':edit(c);break;
      case 'again':{
        const f=series(c.patient).reverse().find(t=>t.day>c.day&&!signed(t));
        if(f)choose(f);else repeat(c,c.day<today()?monday(today()):next(c.day),open);
        break;
      }
      case 'pick':pick();break;
      case 'new':{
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
      const t=get(el.dataset.taskid).note.tasks[+el.dataset.index];t.done=el.checked;
      if(await write())tasks();else {t.done=!el.checked;el.checked=t.done;}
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
  window.addEventListener('pagehide',()=>{if(display&&!display.closed)display.close();},events);
  function resume(d,id){if(d)day=d;active=id;open();}
  return {open,pick,patient,badges,badge,link,dispose,resume};
}
