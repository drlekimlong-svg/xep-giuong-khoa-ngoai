'use strict';
// Chỉ dùng chuỗi giả lập để kiểm tra tách cột, không cần ảnh, trình duyệt hoặc mạng.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname,'labs.js'),'utf8');
const {parseLabSheet:parse,labKey,sheetHeader,sheetOwner} = new Function('"use strict";\n'+code+'\nreturn {parseLabSheet,labKey,sheetHeader,sheetOwner};')();
const aliases = [
  [' CA19.9 ','CA 19-9'],['CA199','CA 19-9'],['CA 19–9','CA 19-9'],['ca 19 - 9','CA 19-9'],
  ['AFP','AFP'],['AFP-L3','AFP-L3'],['Hb','HGB'],['Hb A1c','HbA1c'],['HbA1c','HbA1c'],
  ['GPT','ALT'],['GOT','AST'],['AST (SGOT)','AST'],['Creatinine','Creatinin'],['Urê','Ure'],
  ['NEU#','NEU#'],['neut %','NEU%'],['LYM #','LYM#'],['MONO','MONO'],['HGB','HGB'],
  ['Na+','Na+'],['Natri (Na+)','Na+'],['K⁺','K+'],['Cl-','Cl-'],['Cl−','Cl-'],['Clorua','Cl-'],
  ['Bilirubin TP','Bilirubin toàn phần'],['Bilirubin trực tiếp'.normalize('NFD'),'Bilirubin trực tiếp'],
  ['Bilirubin','Bilirubin'],['T3','T3'],['FT3','FT3']
];
for(const [name,key] of aliases) assert.equal(labKey(name),key,name);
const unrelated = [
  null,undefined,42,{},'','  ','CA19.9 42','CA 19-90','CA 19-9 (cũ)','AFP ngày 11/5','Tầm soát AFP',
  'HbA1','Hb HGB','Hb#','GPT / GOT','ALT (AST)','CREATININE 88','NEU#%','NEU+','NEU % #',
  'LyM mg/L','Cl+','K-','Na-','K+ máu','Na+/K+','CEA; AFP','AFP\nCEA','AFP\n','Tên xét nghiệm'
];
for(const name of unrelated) assert.equal(labKey(name),'',String(name));
const valid = [
  ['AFP 12,5 ng/mL (0–7)', 'AFP', '12,5 ng/mL'],
  ['1. CA 19-9 42,5 U/mL < 37','CA 19-9','42,5 U/mL'],
  ['CA-19-9 24,8 U/mL 0 - 37','CA 19-9','24,8 U/mL'],
  ['Chỉ số INR 1.08','INR','1.08'],
  ['2 | Định lượng CEA | 3.6 | ng/mL | 0 - 5', 'CEA','3.6 ng/mL'],
  ['3\tCA19.9\t3,2\tU/ml\t<37','CA 19-9','3,2 U/ml'],
  ['CA 125 : 8,2 U/mL','CA 125','8,2 U/mL'],
  ['CA15-3 <0.2 U/ml 0-7','CA 15-3','<0.2 U/ml'],
  ['CA 72-4 KQ >= 1,1 U/mL','CA 72-4','>= 1,1 U/mL'],
  ['CEA <0,5 ng/mL (<5)','CEA','<0,5 ng/mL'],
  ['CEA | Kết quả: < 3 ng/mL','CEA','< 3 ng/mL'],
  ['AFP > 100 ng/mL Tham chiếu 0 - 7','AFP','> 100 ng/mL'],
  ['CEA kết quả ≤ 0,2 ng/mL','CEA','≤ 0,2 ng/mL'],
  ['AFP 1,23 (ng/mL) [0 - 7]','AFP','1,23 ng/mL'],
  ['AFP-L3 4,5 %','AFP-L3','4,5 %'],
  ['CEA [ng/mL] 2.3 (< 5)','CEA','2.3 ng/mL'],
  ['CEA 4,2 ng/mL (0 - 5 ng/mL)','CEA','4,2 ng/mL'],
  ['CEA | 4,2 | 0 - 5 | ng/mL','CEA','4,2 ng/mL'],
  ['AFP 18526 ng/mL','AFP','18526 ng/mL'],
  ['AFP KQ: > 500','AFP','> 500'],
  ['Đo hoạt độ AST (GOT) [Máu] 32 U/L 0 - 40', 'AST','32 U/L'],
  ['alt (sgpt) 22,8 U/L (<40)','ALT','22,8 U/L'],
  ['GGT 25 U / L','GGT','25 U / L'],
  ['ALP 10.4 U/l','ALP','10.4 U/l'],
  ['Định lượng Albumin máu: 43 g/L 35-50','Albumin','43 g/L'],
  ['Bilirubin TP 9,0 µmol/L','Bilirubin toàn phần','9,0 µmol/L'],
  ['Bilirubin trực tiếp 0.6 mg/dL','Bilirubin trực tiếp','0.6 mg/dL'],
  ['BIL GT 1.2 mg/dL','Bilirubin gián tiếp','1.2 mg/dL'],
  ['Bilirubin 12 μmol/l','Bilirubin','12 μmol/l'],
  ['Creatinine (máu) 92 umol/L 53-97','Creatinin','92 umol/L'],
  ['Urê 5,9 mmol/L','Ure','5,9 mmol/L'],
  ['eGFR 88 mL/min/1.73m²','eGFR','88 mL/min/1.73m²'],
  ['INR 1,08 0,8–1,2','INR','1,08'],
  ['aPTT 32 giây','aPTT','32 giây'],
  ['TSH 0,72 mIU/L','TSH','0,72 mIU/L'],
  ['FT3 4.5 pmol/L','FT3','4.5 pmol/L'],
  ['FT4 1,5 ng/dL','FT4','1,5 ng/dL'],
  ['WBC 4,8 10^9/L (4-10)','WBC','4,8 10^9/L'],
  ['WBC 4,8 10*9/L (4-10)','WBC','4,8 10*9/L'],
  ['RBC 4,72 x10¹²/L','RBC','4,72 x10¹²/L'],
  ['HGB 134 g/L','HGB','134 g/L'],
  ['HCT 42,5%','HCT','42,5 %'],
  ['MCV 87 fL','MCV','87 fL'],
  ['MCH 28 pg','MCH','28 pg'],
  ['MCHC 330 g/L','MCHC','330 g/L'],
  ['PLT 200 G/L','PLT','200 G/L'],
  ['NEUT% 60.2 %','NEU%','60.2 %'],
  ['NEU# 4,3 G/L','NEU#','4,3 G/L'],
  ['NEU 4,3 G/L','NEU#','4,3 G/L'],
  ['NEU 4,3 10^9/L','NEU#','4,3 10^9/L'],
  ['MONO 420 cells/µL','MONO#','420 cells/µL'],
  ['EOS 150 /mm³','EOS#','150 /mm³'],
  ['LYM 1.8 x10³/uL','LYM#','1.8 x10³/uL'],
  ['LYM 33,3 %','LYM%','33,3 %'],
  ['Glucose 96 mg/dL 70 - 100','Glucose','96 mg/dL'],
  ['HbA1c 5,1 %','HbA1c','5,1 %'],
  ['Hb A1c 5,1 %','HbA1c','5,1 %'],
  ['Natri (Na+) 138 mmol/L','Na+','138 mmol/L'],
  ['K+ 4,1 mmol/L','K+','4,1 mmol/L'],
  ['Cl- 102 mmol/l','Cl-','102 mmol/l'],
  ['Ca++ 1,17 mmol/L','Ca ion hóa','1,17 mmol/L'],
  ['CRP 0.6 mg/L Tham chiếu: 0-5','CRP','0.6 mg/L'],
  ['HBsAg Âm tính (-)','HBsAg','Âm tính (-)'],
  ['Anti-HCV Dương tính (+)','Anti-HCV','Dương tính (+)'],
  ['HBsAg Không phát hiện','HBsAg','Không phát hiện']
];
for(const [raw,label,value] of valid){
  assert.deepEqual(parse(raw),[{label,value,raw,warning:''}],raw);
  assert.equal(labKey(label),label,label);
}
const ambiguous = [
  'CEA','CEA 0 - 5 ng/mL','AFP 0–7','AFP | | < 7 ng/mL','AFP -',
  'TSH 0.4-4.0','CEA Tham chiếu < 5 ng/mL','CEA <5','ALT (0-45)',
  'CEA   < 5 ng/mL','AFP <7 ng/mL','CEA | < 5 | ng/mL |','TSH <0,04 mIU/L',
  'CA15-3 <0.2 U/ml','CA 72-4 >= 1,1 U/mL','CREATININ ≤ 95 µmol/L','INR > 2,0',
  'AFP\t\t<7 ng/mL','CEA | | > 4 ng/mL | 0 - 5',
  'NEU 120 mmol/L','NEU 5 mg/L','NEU# 4,8 g/L','NEU 2 U/L','EOS 7 mg/dL',
  'BASO 0,5 µmol/L','LYM# 5 pmol/L','WBC 1,7 mmol/L','RBC 2 g/L','PLT 200 mg/L',
  'AFP 12,5 9,8 ng/mL','CEA 2,3 ng/mL AFP 12,5 ng/mL','CEA 1,2.3 ng/mL',
  'AFP 30/01/2027','AFP 30-01-2027','AFP 2027-01-30','AFP 2027','AFP 07:45',
  'AFP Mã BN 01234567','CEA 00123456','CEA 987654321', 'CEA >','CEA < > 3 ng/mL',
  'AFP (ng/mL) < 7','K 55','PT 14','HBsAg Âm tính (+)','HBsAg Dương tính (-)',
  'CEA 1.2 ng/mL (0-5 mg/mL)','AFP 1234-56-789', 'AFP 0002',
  'FT4 1,O ng/dL', 'AFP 12,5 ng/mI','K+ 3, 8 mmol/L','K+ ? 3,8 mmol/L',
  'NEU% 4,8 G/L','LYM# 30 %','NEU 55','HBsAg +','HBsAg -','HBsAg Âm tính Dương tính',
  'Glucose 2024/08/16 6.4 mmol/L','Creatinin 1 mg/dL 9,9 µmol/L','AFP <b>5</b>'
];
for (const input of ambiguous) {
  const rows=parse(input);
  assert.equal(rows.length,1,input);
  assert.ok(rows[0].label && rows[0].warning && rows[0].value==='' && rows[0].raw===input,input);
}
// Nghi mất dấu phẩy: vẫn đưa số máy đọc được, kèm lời nhắc. Có dấu phẩy, dấu < > hoặc số hợp lý thì không nhắc.
for(const [raw,value] of [['CEA 125 ng/mL 0 - 5','125 ng/mL'],['K+ 41 mmol/L 3,5 - 5,1','41 mmol/L'],['Glucose 61 mmol/L','61 mmol/L'],
  ['TSH 14 mIU/L 0,4 - 4','14 mIU/L'],['Creatinin 976 umol/L 53 - 106','976 umol/L'],['CA 19-9 245 U/mL < 37','245 U/mL']]){
  const [r]=parse(raw);assert.equal(r.value,value,raw);assert.match(r.warning,/dấu phẩy/,raw);
}
for(const raw of ['CEA 12,5 ng/mL 0 - 5','AFP > 100 ng/mL 0 - 7','Glucose 96 mg/dL 70 - 100','AST 45 U/L 0 - 40','PLT 200 G/L 150 - 400','eGFR 88 mL/min/1.73m² > 60','Ure 6 mmol/L 2,5 - 7,5'])
  assert.equal(parse(raw)[0].warning,'',raw);
// Đầu phiếu: chỉ để nhắc nhầm người, nhầm ngày, nhầm mẫu.
const dau=sheetHeader('Họ tên: NGƯỜI BỆNH GIÁ HAI Ñ Mã BN: 99900087 „ Năm sinh: 1957\nLoại mâu: Máu Ngày lây mâu: 8/12/2026 06:15\nCEA 5 ng/mL');
assert.deepEqual([dau.code,dau.date,dau.name,dau.other],['99900087','08/12/2026','nguoi benh gia hai','']);
const chu=(name,hisCode)=>sheetOwner(dau,{name,hisCode});
assert.deepEqual(chu('Ai cũng được','99900087'),{same:true});
assert.match(chu('Người Bệnh Giả Hai','99900011').alert,/99900087.*99900011/);
assert.deepEqual(chu('Người Bệnh Giả Hai',''),{same:true});
assert.match(chu('Người Bệnh Khác','').alert,/NGUOI BENH GIA HAI/);
assert.deepEqual(sheetOwner(sheetHeader('CEA 5 ng/mL'),{name:'Người Bệnh Khác',hisCode:'99900011'}),{same:false});
assert.equal(sheetHeader('TỔNG PHÂN TÍCH NƯỚC TIỂU').other,'nuoc tieu');
assert.equal(sheetHeader('Dịch vụ: xét nghiệm máu').other,'');
assert.equal(sheetHeader('Miễn dịch bằng điện hóa phát quang').other,'');
for (const mau of ['Dịch báng','Dịch cổ trướng','Dịch cổ chướng','Dịch chọc dò']) assert.ok(sheetHeader('Loại mẫu: '+mau).other,mau);
assert.equal(sheetHeader('Thời gian lấy mẫu: 06:15 ngày 28/12/2026').date,'28/12/2026');
assert.equal(sheetHeader('Họ tên người bệnh: TRẦN VĂN MẪU').name,'tran van mau');
for (const ky of ['ThS.','BSCKII.','BSCKIl','CNĐD','PGS. TS.']) assert.equal(sheetHeader('Trưởng khoa xét nghiệm\nHọ tên: '+ky+' Lê Văn Ký').name,'',ky);
const ha={name:'Nguyễn Thị Hà',hisCode:''};
assert.match(sheetOwner(sheetHeader('Họ tên: NGUYỄN THỊ HẠNH'),ha).alert,/HANH/);
assert.equal(sheetOwner(sheetHeader('Họ tên: NGUYỄN THỊHÀ  Nam'),ha).same,true);
assert.match(parse('CA 19-9 45 U/mL 0 - 37')[0].warning,/dấu phẩy/);
assert.match(parse('CEA 13 ng/mL')[0].warning,/dấu phẩy/);
assert.equal(parse('CA 125 20 U/mL 0 - 35')[0].warning,'');
const nonLabs = [
  'Mã BN: 0025689','Họ tên: Nguyễn A','Phòng 307 Giường 05','Ngày trả 17/12/2026',
  '10/12/2026 AFP 2,8 ng/mL','19-9-2027','Ghi chú: AFP 2.4 ng/mL','Mã xét nghiệm: CEA',
  '1. AFP123456', 'GlucoseXYZ 2,3','CA 19-95 22','FT34 6','123456 9.0','GGT1 5',
  'Tên xét nghiệm Kết quả Đơn vị Giá trị tham chiếu','<script>alert(5)</script>'
];
assert.deepEqual(parse(nonLabs.join('\n')),[]);
assert.deepEqual(parse('\n\r\n '),[]);
assert.deepEqual(parse(null),[]);
assert.deepEqual(parse('CEA 1 ng/mL\r\nCEA 2 ng/mL\rAFP\n12,5 ng/mL').map(r=>[r.label,r.value]),
  [['CEA','1 ng/mL'],['CEA','2 ng/mL'],['AFP','']]);
console.log('PASS', valid.length,'results,',ambiguous.length,'manual checks,',nonLabs.length,'non-result lines,',
  aliases.length,'exact aliases,',unrelated.length,'rejected labels, duplicates and line boundaries');
