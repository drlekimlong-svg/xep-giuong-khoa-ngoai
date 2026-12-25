'use strict';
// Các tình huống nhiều máy của bản 3.4. Chạy tất cả: node hoi-chan/chung/tinh-huong.test.cjs
// Chạy riêng một tình huống: thêm vài chữ trong tên của nó.
const assert=require('node:assert/strict');
const khung=require('./khung.cjs'),{benh,people,phieu,buoi}=khung;
const T5='2027-01-07T07:20:00+07:00',T2='2027-01-11';   // hôm nay thứ Năm, buổi tới thứ Hai
const p87=benh(87),p88=benh(88),p89=benh(89);
const kho=(cases,sessions={})=>({seq:20,cases,sessions});
const ca=async(K,id)=>(await K.hc()).data.cases.find(c=>c.id===id);
const mo=async a=>{await a.mo();await a.hc('.hc-detail').waitFor();};
const suaPhieu=async a=>{await a.fire('edit');await a.hc('.hcf').waitFor();if(await a.field('identityConfirmed').count())await a.field('identityConfirmed').check();};
// Ô kết quả theo tên mục, kể cả mục thêm ngoài mẫu
const oMuc=(a,ten)=>a.page.evaluateHandle(ten=>[...document.querySelectorAll('.hcf-row')].find(r=>(r.querySelector('[data-fixed]')?.textContent??r.querySelector('[data-key]').value)===ten).querySelector('[data-value]'),ten);
const o=(a,ten)=>a.hc('.hcf-row').filter({has:a.page.locator('[data-fixed]',{hasText:ten})}).locator('[data-value]');
const chot=async a=>{await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.hc('.hc-result').waitFor();};
const nhap=async a=>{await a.hc('[data-draft]').click();await a.page.waitForFunction(()=>{const f=document.querySelector('.hcn');return !f||!f.hasAttribute('aria-busy');});};
const ngoai=(id,o={})=>benh(Date.parse('2026-12-20T03:00:00Z')+id,{name:'Trần Thị Phòng Khám',yob:1960,gender:'F',hisCode:'',room:'',bed:'',admittedAt:'',from:'Phòng khám',...o});
const phieuNgoai=(id,p,day,o={})=>{const c=phieu(id,p,day,o);c.patient.from=p.from;return c;};
const ketLuan=(o={})=>({final:true,outcome:'agreed',dx:'',stage:'',opinions:'',conclusion:'Mổ',plan:'',tasks:[],nextDay:'',at:'x',chair:people.bs1.full_name,scribe:people.bs2.full_name,chairId:people.bs1.user_id,scribeId:people.bs2.user_id,recordedBy:people.bs1.user_id,...o});
const xong=a=>a.hc('.hc-detail').waitFor();
const bang=(x,y,...m)=>assert.deepEqual(x,y,...m);

const tinhHuong={
  async 'hai bác sĩ cùng sửa một phiếu, giữ được cả hai'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)])}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);await mo(b);await suaPhieu(a);await suaPhieu(b);
    await a.field('summary').fill('Bác sĩ Một bổ sung bệnh sử');await o(a,'CT / MRI').fill('U 25 mm');
    await b.field('wish').fill('Muốn mổ sớm');await o(b,'Nội soi').fill('U sùi đại tràng phải');
    await a.gui();await xong(a);await b.gui();await xong(b);
    const c=await ca(K,1);
    assert.equal(c.summary,'Bác sĩ Một bổ sung bệnh sử');assert.equal(c.wish,'Muốn mổ sớm');
    bang(c.details.map(d=>d.label).sort(),['CEA','CT / MRI','Nội soi']);
    bang(a.dialogs.concat(b.dialogs),[],'Khác mục thì không hỏi');
    return K;
  },
  async 'cùng sửa một câu hỏi, Hủy thì chữ còn nguyên, OK thì lấy bản của mình'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)])}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);await mo(b);await suaPhieu(a);await suaPhieu(b);
    await a.field('question').fill('Câu hỏi của máy A');await a.gui();await xong(a);
    b.opt.dongY=false;await b.field('question').fill('Câu hỏi của máy B');await b.gui();
    assert.match(b.dialogs.at(-1),/Câu hỏi của máy A/);
    assert.equal(await b.field('question').inputValue(),'Câu hỏi của máy B');
    assert.equal((await ca(K,1)).question,'Câu hỏi của máy A','Hủy thì chưa lưu gì');
    b.opt.dongY=true;await b.gui();await xong(b);
    assert.equal((await ca(K,1)).question,'Câu hỏi của máy B');
    return K;
  },
  async 'hai máy cùng đăng ký hai người, rồi cùng đăng ký một người'(){
    const K=await khung({now:T5}),a=await K.mo('bs1'),b=await K.mo('bs2');
    const dien=async(x,id)=>{await x.moCa(id);await x.field('identityConfirmed').check();await x.field('question').fill('Có mổ không '+id);};
    await dien(a,87);await dien(b,88);await a.gui();await xong(a);await b.gui();await xong(b);
    let d=(await K.hc()).data;bang(d.cases.map(c=>c.patient.id),[87,88]);bang(d.cases.map(c=>c.id),[1,2]);
    await a.fire('beds');await b.fire('beds');await dien(a,89);await dien(b,89);
    await a.gui();await xong(a);await b.gui();
    assert.match(b.dialogs.at(-1),/đã có phiếu trong ngày/);
    assert.equal(await b.field('question').inputValue(),'Có mổ không 89');
    assert.equal((await K.hc()).data.cases.length,3);
    return K;
  },
  async 'đã lưu nhưng mất câu trả lời, bấm lại không sinh phiếu thứ hai'(){
    const K=await khung({now:T5}),a=await K.mo('bs1');
    await a.moCa(87);await a.field('identityConfirmed').check();await a.field('question').fill('Lần một');
    K.state.fault='mat';await a.gui();
    assert.match(a.dialogs.at(-1),/Mất kết nối/);
    assert.equal((await K.hc()).data.cases.length,1);
    await a.field('question').fill('Lần hai');await a.gui();await xong(a);
    const d=(await K.hc()).data;assert.equal(d.cases.length,1);assert.equal(d.cases[0].question,'Lần hai');
    return K;
  },
  async 'người bệnh ngoài khoa: đăng ký, chốt, hẹn lại'(){
    const K=await khung({now:T5,hc:kho([],{[T2]:buoi()})}),a=await K.mo('bs1',{width:375,height:760});
    await K.ward(d=>{d.depts=['Khoa Nội','Khoa Khám bệnh','Khoa Ngoại','Khoa Ung bướu'];});await a.page.reload();await a.page.locator('#hc-open').waitFor();
    await a.mo();await a.fire('pick');await a.fire('outside');await a.hc('.hcf-outside').waitFor();
    bang((await a.field('from').locator('option').allInnerTexts()).slice(1),['Phòng khám','Khoa Nội','Khoa Ung bướu','Nơi khác (gõ tên)']);
    assert.ok(await a.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Tràn ngang trên điện thoại');
    await a.gui();assert.equal((await K.hc()).data.cases.length,0,'Thiếu nơi gửi thì không lưu');
    await a.field('from').selectOption('Phòng khám');await a.field('name').fill(p88.name);await a.field('yob').fill(String(p88.yob));await a.field('gender').selectOption('F');
    assert.match(await a.hc('[data-known]').innerText(),/đang nằm tại khoa/);
    await a.field('name').fill('Trần Thị Phòng Khám');await a.field('yob').fill('1960');await a.field('hisCode').fill('99908888');await a.field('hisCode').blur();
    assert.equal(await a.hc('[data-known]').isVisible(),false);
    await a.field('disease').fill('U gan');await a.field('question').fill('Có chỉ định mổ không?');await a.gui();await xong(a);
    let c=(await K.hc()).data.cases[0];
    assert.ok(c.patient.id>=1e12);bang([c.patient.name,c.patient.from,c.patient.hisCode,c.patient.yob,c.day],['Trần Thị Phòng Khám','Phòng khám','99908888',1960,T2]);
    assert.match(await a.hc('.hc-detail').innerText(),/Nữ · 67 tuổi · Phòng khám/);
    await a.fire('note');await a.field('outcome').nth(1).check();await a.field('conclusion').fill('Chụp thêm MRI');
    await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.hc('.hc-result').waitFor();
    const d=(await K.hc()).data;assert.equal(d.cases.length,2);
    assert.equal(d.cases[0].note.final,true);assert.equal(d.cases[1].previousId,c.id);assert.equal(d.cases[1].patient.from,'Phòng khám');assert.equal(d.cases[1].day,'2027-01-18');
    // Sau đó vào khoa: cùng mã BN thì nối vào phiếu cũ.
    await K.ward(w=>{w.patients.push(benh(95,{name:'Trần Thị Phòng Khám',hisCode:'99908888',yob:1960,gender:'F',room:'617',bed:1}));});
    const b=await K.mo('bs2');await b.moCa(95);await b.hc('.hc-detail').waitFor();
    assert.match(await b.hc('.hc-detail').innerText(),/P\.617/);assert.equal(await b.ngay(),'2027-01-18');
    return K;
  },
  async 'điều dưỡng sửa tên, gắn mã, cho đi mổ, ra khoa sau khi đã đăng ký'(){
    const cu=benh(87,{name:'Nguyen Van Gia',hisCode:''}),K=await khung({now:T5,patients:[cu,p88,p89],hc:kho([phieu(1,cu,T2,{status:'waiting'})],{[T2]:buoi()})});
    await K.ward(d=>{Object.assign(d.patients[0],{name:'Nguyễn Văn Giả',hisCode:'99900087',dx:'U đại tràng đã cắt',opAt:'2027-01-06'});});
    const a=await K.mo('bs1');await mo(a);
    let t=await a.hc('.hc-detail').innerText();
    assert.match(t,/Nguyễn Văn Giả/);assert.match(t,/Đã mổ 06\/01/);assert.match(t,/Hồ sơ giường đã thay đổi/);
    await suaPhieu(a);assert.match(await a.hc('.hcf').innerText(),/thành “Nguyễn Văn Giả”/);await a.field('disease').fill('Sau cắt đại tràng');await a.gui();await xong(a);
    assert.equal((await ca(K,1)).patient.hisCode,'99900087');assert.doesNotMatch(await a.hc('.hc-detail').innerText(),/đã thay đổi/);
    await K.ward(d=>{const p=d.patients.shift();Object.assign(p,{room:'',bed:'',outAt:'07/01/2027 09:00',outType:'TV'});d.discharged.unshift(p);});
    await a.fire('beds');await a.page.reload();await mo(a);
    assert.match(await a.hc('.hc-agenda').innerText(),/Đã tử vong 07\/01/);
    await a.fire('note');await a.field('conclusion').fill('Rút kinh nghiệm');await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.hc('.hc-result').waitFor();
    assert.equal((await ca(K,1)).note.final,true);bang(a.dialogs,[]);
    return K;
  },
  async 'đổi tên đúng lúc chủ trì sắp chốt vẫn chốt được'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)],{[T2]:buoi()})});
    await K.ward(d=>{d.patients[0].name='Tên Đã Sửa';});
    const a=await K.mo('bs1');await mo(a);await a.fire('note');await a.field('conclusion').fill('Mổ');
    await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.hc('.hc-result').waitFor();
    const c=await ca(K,1);bang([c.note.final,c.patient.name],[true,'Tên Đã Sửa']);
    return K;
  },
  async 'rút phiếu phải có lý do, gửi lại thì hết dấu rút'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)])}),a=await K.mo('bs2');
    await mo(a);await a.fire('withdraw');await a.page.waitForTimeout(300);
    assert.equal((await ca(K,1)).status,'ready','Không ghi lý do thì không rút');
    a.opt.chu='Người bệnh chuyển viện';await a.fire('withdraw');await a.hc('.hc-empty').waitFor();
    let c=await ca(K,1);assert.equal(c.status,'draft');assert.match(c.withdrawn,/07\/01, BS Thử Hai: Người bệnh chuyển viện/);
    await a.fire('history');assert.match(await a.hc('.hc-listrow').innerText(),/Rút 07\/01/);
    await a.hc('.hc-listrow').click();assert.match(await a.hc('.hcf').innerText(),/Đã rút về nháp/);
    await a.field('identityConfirmed').check();await a.gui();await xong(a);
    c=await ca(K,1);assert.equal(c.status,'ready');assert.ok(!('withdrawn' in c));
    return K;
  },
  async 'thư ký và chủ trì cùng ghi ý kiến: ghép nháp, không chốt đè'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)],{[T2]:buoi()})}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);await mo(b);await a.fire('note');await b.fire('note');
    await b.field('opinions').fill('Ý kiến thư ký ghi');await b.hc('[data-draft]').click();await xong(b);
    await a.field('conclusion').fill('Mổ nội soi');await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();
    await a.page.waitForFunction(()=>!document.querySelector('.hcn').hasAttribute('aria-busy'));
    assert.match(a.dialogs.at(-1),/Lưu nháp/);assert.equal((await ca(K,1)).note.final,false);
    await a.hc('[data-preview-draft]').click();await xong(a);
    let n=(await ca(K,1)).note;bang([n.opinions,n.conclusion,n.final],['Ý kiến thư ký ghi','Mổ nội soi',false]);
    await a.fire('note');await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.hc('.hc-result').waitFor();
    n=(await ca(K,1)).note;bang([n.opinions,n.conclusion,n.final],['Ý kiến thư ký ghi','Mổ nội soi',true]);
    return K;
  },
  async 'buổi họp không phải thứ Hai, ca cũ chưa chốt, gộp buổi'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,'2027-01-08'),phieu(2,p88,'2026-12-28'),phieu(3,p89,T2)],{'2027-01-08':buoi()})}),a=await K.mo('bs1');
    await mo(a);assert.equal(await a.ngay(),'2027-01-08');
    assert.match(await a.text(),/1 ca của buổi trước chưa chốt/);await a.fire('day:2026-12-28');assert.equal(await a.ngay(),'2026-12-28');
    await a.fire('nextday');assert.equal(await a.ngay(),'2027-01-04');await a.fire('nextday');assert.equal(await a.ngay(),'2027-01-08');
    await a.fire('config');await a.field('date').fill(T2);await a.hc('.hc-settings button.primary').click();await xong(a);
    assert.match(a.dialogs.at(-1),/đã có buổi họp với 1 phiếu/);
    const d=(await K.hc()).data;bang(d.cases.map(c=>c.day),[T2,'2026-12-28',T2]);bang(Object.keys(d.sessions),[T2]);
    return K;
  },
  async 'hội chẩn lại: kết quả cũ ghi rõ ngày, đổi nhóm bệnh không mất chữ'(){
    const c=phieu(1,p87,'2027-01-04',{details:[{label:'CEA',value:'5 ng/mL',status:'',due:''},{label:'Vị trí tổn thương',value:'Đại tràng phải'}],
      note:{final:true,outcome:'review',dx:'U',stage:'',opinions:'',conclusion:'Chờ CT',plan:'',tasks:[],nextDay:'',chairId:people.bs1.user_id,scribeId:people.bs2.user_id,recordedBy:people.bs1.user_id,chair:'x',scribe:'y'}});
    const K=await khung({now:T5,hc:kho([c],{'2027-01-04':buoi()})}),a=await K.mo('bs1');
    await a.moCa(87);await a.hc('.hc-result').waitFor();await a.fire('again');await a.hc('.hcf').waitFor();
    assert.equal(await a.field('day').inputValue(),T2);
    await a.field('group').selectOption('Gan mật');await a.field('identityConfirmed').check();await a.field('question').fill('Bàn lại');await a.gui();await xong(a);
    const moi=(await K.hc()).data.cases[1],gt=l=>moi.details.find(d=>d.label===l)?.value;
    assert.equal(gt('CEA'),'5 ng/mL (theo phiếu hội chẩn 04/01/2027)');assert.equal(gt('Vị trí tổn thương'),'Đại tràng phải');
    // Lần thứ ba: số mới của lần hai cũng phải thành số cũ, không giữ câu của lần đầu.
    await suaPhieu(a);await (await oMuc(a,'CEA')).fill('9 ng/mL · trước 5 ng/mL (theo phiếu hội chẩn 04/01/2027)');await a.gui();await xong(a);
    await a.fire('config');await a.hc('.hc-settings').waitFor();await a.field('chairId').selectOption(people.bs1.user_id);await a.field('scribeId').selectOption(people.bs2.user_id);await a.hc('.hc-settings button.primary').click();await xong(a);
    await a.fire('note');await a.field('conclusion').fill('Mổ');await chot(a);await a.fire('again');await a.hc('.hcf').waitFor();
    assert.equal(await (await oMuc(a,'CEA')).inputValue(),'9 ng/mL (theo phiếu hội chẩn 11/01/2027)');
    return K;
  },
  async 'ngoài khoa chưa có mã, hẹn lại, rồi vào khoa: phiếu hẹn vẫn lưu và chốt được'(){
    const p=ngoai(1),K=await khung({now:T5,hc:kho([phieuNgoai(1,p,'2027-01-04',{note:ketLuan({outcome:'review',nextDay:T2})}),phieuNgoai(2,p,T2,{previousId:1,status:'waiting'})],{'2027-01-04':buoi(),[T2]:buoi()})});
    await K.ward(d=>{d.patients.push(benh(95,{name:p.name,yob:1960,gender:'F',hisCode:'99909595',room:'617',bed:1,dx:'U gan'}));});
    const a=await K.mo('bs1');await mo(a);await suaPhieu(a);await a.field('hisCode').fill('99909595');await a.gui();await xong(a);
    assert.match(await a.hc('.hc-detail').innerText(),/P\.617 · G\.1/);
    await suaPhieu(a);await a.field('summary').fill('Đã vào khoa');await a.gui();await xong(a);
    assert.doesNotMatch(await a.hc('.hc-detail').innerText(),/đã thay đổi/);
    await a.fire('note');await a.field('conclusion').fill('Cắt gan');await nhap(a);await xong(a);
    await a.fire('note');await chot(a);
    const c=await ca(K,2);bang([c.note.final,c.note.conclusion,c.patient.hisCode,c.patient.from,c.summary],[true,'Cắt gan','99909595','Phòng khám','Đã vào khoa']);bang(a.dialogs,[]);
    return K;
  },
  async 'lần trước chưa có mã, vào viện lại đợt mới: hội chẩn lại vẫn lưu và chốt được'(){
    const cu=benh(87,{hisCode:''}),K=await khung({now:T5,patients:[p88],discharged:[benh(87,{room:'',bed:'',outAt:'30/12/2026 09:00',outType:'XV'})],hc:kho([phieu(1,cu,'2026-12-28',{note:ketLuan()})],{'2026-12-28':buoi(),[T2]:buoi()})});
    await K.ward(d=>{d.patients.push(benh(95,{name:p87.name,yob:p87.yob,gender:'M',hisCode:p87.hisCode,admittedAt:'2027-01-06',room:'617',bed:1}));});
    const a=await K.mo('bs1');await a.moCa(95);assert.match(a.dialogs.at(-1),/Có thể đã có phiếu/);await a.hc('.hc-result').waitFor();
    await a.fire('again');await a.hc('.hcf').waitFor();await a.field('identityConfirmed').check();await a.field('question').fill('Bàn lại');await a.gui();await xong(a);
    await a.fire('note');await a.field('conclusion').fill('Hóa trị');await chot(a);
    const c=(await K.hc()).data.cases[1];bang([c.previousId,c.note.final,c.patient.hisCode],[1,true,p87.hisCode]);assert.equal(a.dialogs.length,1);
    return K;
  },
  async 'gõ nhầm mã BN của người khác: hỏi lại, phiếu vẫn đúng người'(){
    const K=await khung({now:T5,hc:kho([],{[T2]:buoi()})}),a=await K.mo('bs1',{width:375,height:760});
    await a.mo();await a.fire('pick');await a.fire('outside');await a.hc('.hcf-outside').waitFor();
    await a.field('from').selectOption('Phòng khám');await a.field('name').fill('Trần Thị Phòng Khám');await a.field('yob').fill('1960');await a.field('gender').selectOption('F');
    await a.field('hisCode').fill(p87.hisCode);await a.field('hisCode').blur();await a.field('disease').fill('U gan');await a.field('question').fill('Mổ không?');
    a.opt.dongY=false;await a.gui();assert.match(a.dialogs.at(-1),/đang là của Người Bệnh Giả 87, không phải Trần Thị Phòng Khám/);assert.equal((await K.hc()).data.cases.length,0);
    a.opt.dongY=true;await a.gui();await xong(a);
    assert.match(await a.hc('.hc-detail').innerText(),/Trần Thị Phòng Khám/);assert.doesNotMatch(await a.hc('.hc-detail').innerText(),/Giả 87|P\.616/);
    await a.fire('note');await a.field('conclusion').fill('Theo dõi');await chot(a);
    assert.equal((await K.hc()).data.cases[0].patient.name,'Trần Thị Phòng Khám');
    const b=await K.mo('bs2');b.opt.dongY=false;await b.moCa(87);await b.hc('.hcf').waitFor();assert.match(b.dialogs.at(-1),/Trần Thị Phòng Khám · 1960/);
    return K;
  },
  async 'ngoài khoa: vào khoa không có mã thì hỏi, người từng nằm khoa vẫn giữ nơi gửi'(){
    const p=ngoai(1),t=ngoai(2,{name:'Lê Văn Tái Khám',hisCode:'99907070'});
    const K=await khung({now:T5,discharged:[benh(70,{name:t.name,hisCode:t.hisCode,room:'',bed:'',admittedAt:'2026-12-10',opAt:'2026-12-12',outAt:'19/12/2026 09:00',outType:'XV'})],hc:kho([phieuNgoai(1,p,T2),phieuNgoai(2,t,T2)])});
    await K.ward(d=>{d.patients.push(benh(95,{name:p.name,yob:1960,gender:'F',hisCode:'99909595',room:'617',bed:1}));});
    const a=await K.mo('bs1');await a.moCa(95);assert.match(a.dialogs.at(-1),/Có thể đã có phiếu/);await a.hc('.hc-detail').waitFor();
    assert.match(await a.hc('.hc-detail').innerText(),/HC-01/);
    await a.fire('select:2');assert.match(await a.hc('.hc-detail').innerText(),/Phòng khám/);assert.doesNotMatch(await a.hc('.hc-detail').innerText(),/Đã ra khoa/);
    await suaPhieu(a);await a.field('summary').fill('Tái khám');await a.gui();await xong(a);
    const c=await ca(K,2);bang([c.patient.from,c.patient.id,c.summary],['Phòng khám',t.id,'Tái khám']);
    return K;
  },
  async 'đổi cả tên lẫn ngày vào khoa lúc chưa có mã vẫn là một người'(){
    const cu=benh(87,{name:'Lan',hisCode:''}),K=await khung({now:T5,patients:[cu,p88],hc:kho([phieu(1,cu,T2)])});
    await K.ward(d=>{Object.assign(d.patients[0],{name:'Nguyễn Thị Lan',hisCode:'99900555',admittedAt:'2026-12-17'});});
    const a=await K.mo('bs1');await a.moCa(87);await a.hc('.hc-detail').waitFor();assert.match(await a.hc('.hc-detail').innerText(),/Nguyễn Thị Lan[^]*họ tên “Lan”/);
    return K;
  },
  async 'mất câu trả lời: giữ phần máy khác vừa ghi, không đổ cho máy khác'(){
    const K=await khung({now:T5,hc:kho([],{[T2]:buoi()})}),a=await K.mo('bs1');
    await a.moCa(87);await a.field('identityConfirmed').check();await a.field('question').fill('Mổ không?');K.state.fault='mat';await a.gui();
    const b=await K.mo('bs2');await mo(b);await suaPhieu(b);await b.field('summary').fill('Bệnh sử máy B');await b.gui();await xong(b);
    await b.fire('note');await b.field('opinions').fill('Thư ký ghi');await nhap(b);await xong(b);
    await a.gui();await xong(a);let c=(await K.hc()).data.cases[0];
    bang([c.summary,c.note?.opinions,c.question],['Bệnh sử máy B','Thư ký ghi','Mổ không?']);
    await a.fire('note');await a.field('conclusion').fill('Mổ');K.state.fault='mat';await nhap(a);await a.field('conclusion').fill('Mổ nội soi');await nhap(a);await xong(a);
    await a.fire('note');await a.field('stage').fill('T3');K.state.fault='mat';await nhap(a);await chot(a);
    c=(await K.hc()).data.cases[0];bang([c.note.final,c.note.conclusion,c.note.stage,c.note.opinions],[true,'Mổ nội soi','T3','Thư ký ghi']);
    await b.fire('refresh');await a.fire('beds');await a.moCa(88);await a.field('identityConfirmed').check();await a.field('question').fill('Lần một');await a.gui();await xong(a);
    await suaPhieu(a);await a.field('question').fill('Lần hai');K.state.fault='mat';await a.gui();await a.field('question').fill('Lần ba');await a.gui();await xong(a);
    assert.equal((await K.hc()).data.cases[1].question,'Lần ba');
    assert.ok(a.dialogs.every(t=>/Mất kết nối/.test(t)),a.dialogs.join('\n'));
    return K;
  },
  async 'chủ trì chỉ gõ ý kiến thì giữ kết quả thư ký đã chọn'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)],{[T2]:buoi()})}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);await mo(b);await a.fire('note');await a.hc('.hcn').waitFor();await b.fire('note');
    await b.field('outcome').nth(1).check();await b.field('conclusion').fill('Chờ MRI');await nhap(b);await xong(b);
    await a.field('dx').fill('U đại tràng');await nhap(a);await xong(a);
    const n=(await ca(K,1)).note;bang([n.outcome,n.conclusion,n.dx],['review','Chờ MRI','U đại tràng']);bang(a.dialogs,[]);
    return K;
  },
  async 'máy khác dời buổi hoặc rút phiếu trong lúc đang mở'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2),phieu(2,p88,T2)],{[T2]:buoi()})}),a=await K.mo('bs1'),b=await K.mo('qt'),c=await K.mo('bs2');
    await mo(a);await mo(b);await mo(c);await b.fire('config');await b.hc('.hc-settings').waitFor();await c.fire('config');await c.hc('.hc-settings').waitFor();
    await c.field('topic').fill('Chuyên đề thư ký');await c.hc('.hc-settings button.primary').click();await xong(c);await c.fire('config');await c.hc('.hc-settings').waitFor();
    await b.field('date').fill('2027-01-15');await b.hc('.hc-settings button.primary').click();await xong(b);
    assert.equal((await K.hc()).data.sessions['2027-01-15'].topic,'Chuyên đề thư ký');
    await c.field('speaker').fill('BS Hai');await c.hc('.hc-settings button.primary').click();await c.page.waitForTimeout(400);
    assert.match(c.dialogs.at(-1),/vừa được dời/);bang(Object.keys((await K.hc()).data.sessions),['2027-01-15']);
    await a.fire('note');await a.hc('.hcn').waitFor();assert.match(await a.text(),/Thư ký BS Thử Hai/);await a.field('conclusion').fill('Mổ');
    b.opt.chu='Chờ phim';await b.fire('select:1');await b.fire('withdraw');await b.page.waitForTimeout(400);
    await a.hc('[data-preview]').click();await a.hc('.hcn-preview input').check();await a.hc('[data-final]').click();await a.page.waitForTimeout(400);
    assert.match(a.dialogs.at(-1),/vừa được rút về nháp[^]*Chờ phim/);assert.equal((await ca(K,1)).note,undefined);
    return K;
  },
  async 'đăng ký chiều ngày họp và gửi nháp cũ đều vào buổi sắp tới, không dùng danh sách cũ'(){
    const K=await khung({now:'2027-01-08T14:30:00+07:00',hc:kho([phieu(1,p87,'2027-01-08'),phieu(2,p88,'2026-12-28',{status:'draft'})],{'2027-01-08':buoi()})}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);assert.equal(await a.ngay(),'2027-01-08');await a.fire('pick');
    await mo(b);await b.fire('pick');await b.fire('new:89');await b.hc('.hcf').waitFor();assert.equal(await b.field('day').inputValue(),T2);
    await b.field('identityConfirmed').check();await b.field('question').fill('Máy B đăng ký');await b.gui();await xong(b);
    await a.fire('new:89');await a.hc('.hc-detail').waitFor();assert.match(await a.hc('.hc-detail').innerText(),/Máy B đăng ký/);
    await a.fire('pick');await a.fire('new:88');await a.hc('.hcf').waitFor();assert.equal(await a.field('day').inputValue(),T2);
    await a.field('identityConfirmed').check();await a.gui();await xong(a);const c=await ca(K,2);bang([c.day,c.status],[T2,'ready']);
    return K;
  },
  async 'mã BN gắn nhầm được trả lại đúng người: phiếu ở lại với người đã đăng ký'(){
    const b80=benh(80,{name:'Lê Thị Đúng Mã',hisCode:'',gender:'F'}),a87=benh(87,{name:'Nguyễn Văn Có Phiếu',hisCode:'99900555'});
    const K=await khung({now:T5,patients:[b80,a87,p88],hc:kho([phieu(1,a87,T2)],{[T2]:buoi()})});
    await K.ward(d=>{d.patients[0].hisCode='99900555';d.patients[1].hisCode='99900777';});
    const a=await K.mo('bs1');await mo(a);assert.match(await a.hc('.hc-detail').innerText(),/Nguyễn Văn Có Phiếu/);
    await a.fire('note');await a.field('conclusion').fill('Mổ');await chot(a);
    const c=await ca(K,1);bang([c.patient.id,c.patient.name,c.patient.hisCode],[87,'Nguyễn Văn Có Phiếu','99900777']);
    await a.fire('beds');await a.moCa(80);await a.hc('.hcf').waitFor();
    await a.field('identityConfirmed').check();await a.field('question').fill('Mổ không?');await a.gui();await xong(a);
    const m=(await K.hc()).data.cases[1];bang([m.patient.id,m.previousId],[80,undefined],'Không nối vào phiếu của người khác');bang(a.dialogs,[]);
    return K;
  },
  async 'mã BN trên giường bị sửa sau khi hẹn lại vẫn sửa và chốt được'(){
    const cu=benh(70,{name:p87.name,hisCode:p87.hisCode,yob:p87.yob,admittedAt:'2026-11-20'});
    const K=await khung({now:T5,discharged:[{...cu,room:'',bed:'',outAt:'01/12/2026 09:00',outType:'XV'}],hc:kho([phieu(1,cu,'2026-11-30',{note:ketLuan()}),phieu(2,p87,T2,{previousId:1})],{'2026-11-30':buoi(),[T2]:buoi()})});
    await K.ward(d=>{d.patients[0].hisCode='99907777';});
    const a=await K.mo('bs1');await mo(a);await suaPhieu(a);await a.field('summary').fill('Mã vừa sửa');await a.gui();await xong(a);
    await a.fire('note');await a.field('conclusion').fill('Mổ');await chot(a);
    const c=await ca(K,2);bang([c.summary,c.note.final],['Mã vừa sửa',true]);bang(a.dialogs,[]);
    return K;
  },
  async 'ngoài khoa: sửa tên ở phiếu hẹn vẫn là một người, hỏi mã trùng một lần'(){
    const p=ngoai(1,{name:'Trần Thị Phòng Khảm Sai',hisCode:'99905555'});
    const K=await khung({now:T5,hc:kho([phieuNgoai(1,p,'2027-01-04',{note:ketLuan({outcome:'review',nextDay:T2})}),phieuNgoai(2,p,T2,{previousId:1,status:'waiting'})],{'2027-01-04':buoi(),[T2]:buoi()})}),a=await K.mo('bs1');
    await mo(a);await suaPhieu(a);await a.field('name').fill('Trần Thị Phương Khanh');await a.gui();await xong(a);
    assert.match(await a.hc('.hc-detail').innerText(),/Lịch sử \(2\)/);
    await a.page.locator('#hc-day').selectOption('2027-01-04');await a.hc('.hc-result').waitFor();
    assert.match(await a.hc('[data-hc="again"]').innerText(),/Mở lần tiếp/);await a.fire('again');await a.page.waitForFunction(()=>document.querySelector('#hc-day').value==='2027-01-11');
    await suaPhieu(a);await a.field('hisCode').fill(p88.hisCode);await a.gui();await xong(a);assert.equal(a.dialogs.length,1);
    await suaPhieu(a);await a.field('wish').fill('Mổ');await a.gui();await xong(a);assert.equal(a.dialogs.length,1,'Đã đồng ý thì không hỏi lại');
    return K;
  },
  async 'ngoài khoa đã nhập viện, hội chẩn lại: điền mã là nối giường, không bị đưa đi vòng'(){
    const p=ngoai(1),K=await khung({now:T5,hc:kho([phieuNgoai(1,p,'2027-01-04',{note:ketLuan()})],{'2027-01-04':buoi(),[T2]:buoi()})});
    await K.ward(d=>{d.patients.push(benh(95,{name:p.name,yob:1960,gender:'F',hisCode:'99909595',room:'617',bed:1}));});
    const a=await K.mo('bs1');await a.moCa(95);await a.hc('.hc-result').waitFor();await a.fire('again');await a.hc('.hcf').waitFor();
    await a.field('hisCode').fill('99909595');await a.field('hisCode').blur();assert.equal(await a.hc('[data-known]').isVisible(),false);
    await a.field('question').fill('Bàn lại');await a.gui();await xong(a);assert.match(await a.hc('.hc-detail').innerText(),/P\.617 · G\.1/);
    assert.equal((await K.hc()).data.cases[1].previousId,1);
    // Điều dưỡng sửa tên trên giường: phiếu đã nối thì đi theo.
    await K.ward(d=>{d.patients.find(x=>x.id===95).name='Trần Thị Phương Khanh';});await a.page.reload();await a.page.locator('#hc-open').waitFor();
    await mo(a);assert.match(await a.hc('.hc-detail').innerText(),/P\.617 · G\.1[^]*Trần Thị Phương Khanh/);
    await a.fire('note');await a.field('conclusion').fill('Mổ');await chot(a);assert.equal((await K.hc()).data.cases[1].patient.name,'Trần Thị Phương Khanh');
    return K;
  },
  async 'mất câu trả lời lúc dời buổi, lúc gõ lại như cũ: bấm lưu lại là xong'(){
    const D='2027-01-08',K=await khung({now:T5,hc:kho([phieu(1,p87,D),phieu(2,p88,D)],{[D]:buoi()})}),a=await K.mo('bs1'),b=await K.mo('bs2');
    await mo(a);await a.fire('config');await a.hc('.hc-settings').waitFor();await a.field('date').fill(T2);
    K.state.fault='mat';await a.hc('.hc-settings button.primary').click();await a.page.waitForFunction(()=>!document.querySelector('#hc-root').inert);
    await a.hc('.hc-settings button.primary').click();await xong(a);assert.equal(await a.ngay(),T2);bang((await K.hc()).data.cases.map(c=>c.day),[T2,T2]);
    await suaPhieu(a);await a.field('summary').fill('Tóm tắt nhầm');K.state.fault='mat';await a.gui();
    await mo(b);await suaPhieu(b);await b.field('wish').fill('Máy B');await b.gui();await xong(b);
    await a.field('summary').fill('Tóm tắt giả');await a.gui();await xong(a);
    const c=await ca(K,1);bang([c.summary,c.wish],['Tóm tắt giả','Máy B']);assert.ok(a.dialogs.every(t=>/Mất kết nối|Chuyển cả buổi/.test(t)),a.dialogs.join('\n'));
    return K;
  },
  async 'đổi tên tài khoản thư ký giữa buổi: vẫn sửa buổi và chốt ca còn lại'(){
    const D='2027-01-08',K=await khung({now:T5,hc:kho([phieu(1,p87,D,{note:ketLuan()}),phieu(2,p88,D)],{[D]:buoi()})});
    await K.su("update public.staff set full_name='BS. CKI Thử Hai' where full_name='BS Thử Hai'");
    const a=await K.mo('bs1');await mo(a);await a.fire('config');await a.hc('.hc-settings').waitFor();await a.field('attend').fill('BS A, BS B');await a.hc('.hc-settings button.primary').click();await xong(a);
    assert.equal((await K.hc()).data.sessions[D].attend,'BS A, BS B');
    await a.fire('select:2');await a.fire('note');await a.field('conclusion').fill('Mổ');await chot(a);assert.equal((await ca(K,2)).note.final,true);bang(a.dialogs,[]);
    return K;
  },
  async 'mở nháp cũ mà máy khác đã gửi; buổi bị dời lúc đang gõ phiếu mới thì nhắc'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,'2026-12-28',{status:'draft'}),phieu(2,p89,T2)],{[T2]:buoi()})}),a=await K.mo('bs2'),b=await K.mo('bs1');
    await mo(a);await a.fire('history');await mo(b);await b.fire('history');await b.fire('select:1');await b.hc('.hcf').waitFor();await b.field('identityConfirmed').check();await b.field('day').fill('2027-01-18');await b.gui();await xong(b);
    await a.fire('select:1');await xong(a);assert.equal(await a.ngay(),'2027-01-18');
    await a.fire('beds');await a.moCa(88);await a.hc('.hcf').waitFor();await a.field('identityConfirmed').check();await a.field('question').fill('Mổ không?');assert.equal(await a.field('day').inputValue(),T2);
    await b.page.locator('#hc-day').selectOption(T2);await b.fire('config');await b.hc('.hc-settings').waitFor();await b.field('date').fill('2027-01-12');await b.hc('.hc-settings button.primary').click();await xong(b);
    await a.gui();await xong(a);assert.match(await a.page.locator('#toast').innerText(),/vừa được dời/);
    return K;
  },
  async 'hai thẻ hai tài khoản: thẻ điều dưỡng hết phiên không đụng phiếu bác sĩ đang gõ'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)])}),d=await K.mo('dd'),a=await K.mo('bs1',{the:d,login:false});
    await a.page.locator('[data-act="logout"]').click();await a.login();await mo(a);await suaPhieu(a);await a.field('summary').fill('Đang gõ dở');
    K.state.fault='';await d.gio('2027-01-12T07:20:00+07:00');await a.gio(T5);await d.page.waitForTimeout(7000);
    assert.equal(await a.field('summary').inputValue(),'Đang gõ dở');
    await d.gio(T5);await d.login();await d.page.waitForTimeout(500);assert.equal(await a.field('summary').inputValue(),'Đang gõ dở','Điều dưỡng đăng nhập lại không đụng thẻ bác sĩ');
    await d.page.locator('[data-act="logout"]').click();await d.page.locator('#login').waitFor();await a.page.waitForTimeout(500);assert.equal(await a.field('summary').inputValue(),'Đang gõ dở');await a.gui();await xong(a);assert.equal((await ca(K,1)).summary,'Đang gõ dở');
    return K;
  },
  async 'quét phiếu có tên: chỉ nhắc, vẫn điền được, ảnh không gửi đi'(){
    const K=await khung({now:T5}),a=await K.mo('bs1',{width:390,height:800});
    const quet=async dau=>{
      const anh=await a.page.evaluate(dau=>{
        const c=document.createElement('canvas');c.width=1230;c.height=620;const g=c.getContext('2d');
        g.fillStyle='white';g.fillRect(0,0,1230,620);g.fillStyle='#111';g.font='32px Arial';
        [dau,['Loại mẫu: Máu    Ngày lấy mẫu: 06/01/2027'],['1','CEA','125','ng/mL','0 - 5'],['2','AST','18','U/L','0 - 40'],['3','Albumin','41','g/L','35 - 52']]
          .forEach((r,i)=>r.forEach((v,j)=>g.fillText(v,[40,152,555,766,968][j],80+i*90)));
        return c.toDataURL('image/png').split(',')[1];
      },dau);
      await a.page.locator('#bs-open').click();
      assert.match(await a.page.locator('.bs-who').innerText(),/Người Bệnh Giả 87 · mã BN 99900087/);
      await a.page.locator('#bs-files').setInputFiles([{name:'x.png',mimeType:'image/png',buffer:Buffer.from(anh,'base64')}]);
      await a.page.locator('#bs-pages .bs-item').waitFor();await a.page.locator('#bs-read').click();await a.page.locator('#bs-review').waitFor({timeout:60000});
      return a.page.locator('#bs-review').innerText();
    };
    await a.moCa(87);
    let t=await quet(['Họ tên: NGƯỜI BỆNH GIẢ 87     Mã BN: 99900087']);
    assert.match(t,/Ảnh không được lưu/);assert.doesNotMatch(t,/khác/);assert.match(t,/So lại dấu phẩy/);assert.match(t,/máy đọc ngày lấy mẫu 0\d\/01\/2027/);
    await a.page.locator('#oc-close').click();
    t=await quet(['Họ tên: NGƯỜI BỆNH GIẢ 12     Mã BN: 99900012']);
    assert.match(t,/99900012, khác mã 99900087/);
    if(process.env.ANH)await a.page.screenshot({path:process.env.ANH+'/quet.png'});
    await a.page.locator('.bs-line[data-label=AST] input[type=checkbox]').check();await a.page.locator('#bs-ok').check();await a.page.locator('#bs-insert').click();
    await a.field('identityConfirmed').check();await a.field('question').fill('Đọc phiếu');await a.gui();await xong(a);
    bang((await K.hc()).data.cases[0].details.map(d=>[d.label,d.value]),[['AST','18 U/L']]);
    bang(a.dialogs,[]);
    return K;
  },
  async 'đăng nhập: máy chủ lỗi tạm không bị đuổi ra, thẻ khác gia hạn thì dùng chung, đăng xuất chỉ máy này'(){
    const K=await khung({now:T5}),a=await K.mo('dd'),khoa=()=>a.page.evaluate(()=>Object.keys(localStorage).find(k=>/session|phien/i.test(k)));
    const k=await khoa();assert.ok(k,'Không thấy khóa lưu phiên');
    K.state.fault='dangnhap';await a.gio('2027-01-12T07:20:00+07:00');await a.page.waitForTimeout(7000);
    assert.equal(await a.page.locator('#login').isVisible(),false,'Lỗi 500 không được đăng xuất');
    // Thẻ khác vừa gia hạn xong: thẻ này dùng mã mới, không gọi máy chủ đăng nhập.
    const truoc=K.log.filter(x=>/token/.test(x)).length;
    await a.page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.refresh='r-dd-moi';s.exp=Date.now()/1000+90000;localStorage.setItem(k,JSON.stringify(s));},k);
    await a.page.waitForTimeout(7000);
    assert.equal(await a.page.locator('#login').isVisible(),false);
    assert.ok(K.log.filter(x=>/token/.test(x)).length-truoc<=1);
    K.state.fault='';await a.page.locator('[data-act="logout"]').click();await a.page.locator('#login').waitFor();
    assert.ok(K.log.some(x=>x==='POST /auth/v1/logout?scope=local'));
    return K;
  },
  async 'mạng chậm vẫn mở được phiếu để sửa'(){
    const K=await khung({now:T5,hc:kho([phieu(1,p87,T2)])}),a=await K.mo('bs1');await mo(a);
    K.state.fault='cham';const t=Date.now();await a.fire('edit');await a.hc('.hcf').waitFor({timeout:7000});assert.ok(Date.now()-t<7000);
    K.state.fault='';await a.field('identityConfirmed').check();await a.field('wish').fill('Mạng chậm');await a.gui();await xong(a);
    assert.equal((await ca(K,1)).wish,'Mạng chậm');
    return K;
  }
};

// Chia cho hai tiến trình, mỗi tiến trình một Chrome. Nhiều hơn thì máy ít bộ nhớ hay bị sập Chrome.
(async()=>{
  const loc=process.argv[2]||'',phan=process.env.HC_PHAN;
  const ten=Object.keys(tinhHuong).filter(t=>t.includes(loc)).filter((t,i)=>!phan||i%2===+phan);let hong=0;
  if(!phan&&ten.length>1){
    const {spawn}=require('node:child_process');
    const ma=await Promise.all(['0','1'].map(i=>new Promise(r=>spawn(process.execPath,[__filename,loc],{stdio:'inherit',env:{...process.env,HC_PHAN:i}}).on('exit',r))));
    hong=ma.some(Boolean);console.log(hong?'CÓ TÌNH HUỐNG HỎNG':'PASS');process.exit(hong?1:0);
  }
  for(const t of ten){
    try{const K=await tinhHuong[t]();bang(K.errors,[],'Lỗi trên trang');console.log('đạt  '+t);}
    catch(e){hong++;console.error('HỎNG '+t+'\n     '+(e.stack||e).split('\n').filter(l=>!/node_modules|node:internal/.test(l)).slice(0,12).join('\n     '));}
    await khung.dongHet();
  }
  process.exit(hong?1:0);
})();
