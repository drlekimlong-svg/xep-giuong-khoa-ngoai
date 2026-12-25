// Dùng chung bảng tên khi đọc dòng OCR và khi tìm ô có sẵn trên phiếu.
const labFold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
const labDifferential = /^(?:NEU|LYM|MONO|EOS|BASO)$/;
const labRules = [
    ['CEA', /cea/], ['AFP-L3', /afp[ -]?l3/], ['AFP', /afp|alpha[ -]?fetoprotein/],
    ['CA 19-9', /ca[ -]?19\s*[-–‑.]?\s*9/], ['CA 125', /ca[ -]?125/],
    ['CA 15-3', /ca[ -]?15\s*[-–‑.]?\s*3/], ['CA 72-4', /ca[ -]?72\s*[-–‑.]?\s*4/],
    ['AST', /(?:ast|s?got)(?:\s*\(\s*(?:s?got|ast)\s*\))?/],
    ['ALT', /(?:alt|s?gpt)(?:\s*\(\s*(?:s?gpt|alt)\s*\))?/],
    ['GGT', /ggt|(?:gamma|γ)[ -]?gt/], ['ALP', /alp|phosphatase kiem/],
    ['Albumin', /albumin|alb/], ['Protein toàn phần', /protein (?:toan phan|tp)|total protein/],
    ['Bilirubin toàn phần', /(?:bilirubin|bil)\s*(?:toan phan|tp|total)|t[ -]?bil(?:i)?|total bilirubin/],
    ['Bilirubin trực tiếp', /(?:bilirubin|bil)\s*(?:truc tiep|tt|direct)|d[ -]?bil(?:i)?|direct bilirubin/],
    ['Bilirubin gián tiếp', /(?:bilirubin|bil)\s*(?:gian tiep|gt|indirect)|i[ -]?bil(?:i)?|indirect bilirubin/],
    ['Bilirubin', /bilirubin/], ['Creatinin', /creatinine?|crea/], ['Ure', /urea?/], ['BUN', /bun/],
    ['eGFR', /egfr/], ['INR', /(?:chi so |ti so |ty so )?inr/], ['aPTT', /aptt/], ['PT', /pt/], ['Fibrinogen', /fibrinogen/],
    ['TSH', /tsh/], ['FT3', /ft\s*3|free t3/], ['FT4', /ft\s*4|free t4/],
    ['T3', /t3/], ['T4', /t4/], ['Thyroglobulin', /thyroglobulin/],
    ['Anti-Tg', /anti[ -]?tg/], ['Anti-TPO', /anti[ -]?tpo/],
    ['WBC', /wbc|(?:so luong )?bach cau(?: \(wbc\))?/],
    ['RBC', /rbc|(?:so luong )?hong cau(?: \(rbc\))?/],
    ['HbA1c', /hb *a1c/], ['HGB', /hgb|hb|ha?emoglobin|(?:nong do )?huyet sac to(?: \(hgb\))?/],
    ['HCT', /hct|ha?ematocrit/], ['MCV', /mcv/], ['MCHC', /mchc/], ['MCH', /mch/],
    ['RDW-CV', /rdw[ -]?cv/], ['RDW-SD', /rdw[ -]?sd/], ['RDW', /rdw/],
    ['PLT', /plt|(?:so luong )?tieu cau(?: \(plt\))?/], ['MPV', /mpv/],
    ['NEU', /neut(?:rophils?)?|neu/], ['LYM', /lymph(?:ocytes?)?|lym/],
    ['MONO', /mono(?:cytes?)?|mon/], ['EOS', /eos(?:inophils?)?/], ['BASO', /baso(?:phils?)?/],
    ['Glucose', /glucose|glu|duong huyet|duong mau/],
    ['Na+', /(?:natri|na)(?:\s*\(\s*na\s*\+\s*\)|\s*[+⁺])?/],
    ['K+', /(?:kali|k)(?:\s*\(\s*k\s*\+\s*\)|\s*[+⁺])?/],
    ['Cl-', /(?:clorua|clo|cl)(?:\s*\(\s*cl\s*[-−]\s*\)|\s*[-−⁻])?/],
    ['Ca toàn phần', /(?:calci|canxi|ca) (?:toan phan|tp)|total calcium/],
    ['Ca ion hóa', /(?:calci|canxi|ca) ion(?: hoa)?|ca(?:\+\+|2\+|²⁺)|ica/],
    ['Mg', /magie|mg(?:2\+|\+\+|²⁺)?/], ['CRP', /crp/], ['hs-CRP', /hs[ -]?crp/],
    ['HBsAg', /hbsag/], ['Anti-HCV', /anti[ -]?hcv/],
    ['LDH', /ldh/], ['Lipase', /lipase/], ['Amylase', /amylase/],
    ['Cholesterol toàn phần', /cholesterol (?:toan phan|tp)|total cholesterol/],
    ['HDL-C', /hdl[ -]?c/], ['LDL-C', /ldl[ -]?c/], ['Triglycerid', /triglycerid(?:es?)?/],
    ['Acid uric', /acid uric|axit uric|uric acid/], ['Ferritin', /ferritin/]
].map(([name,re]) => [name,new RegExp('^(?:'+re.source+')(?![a-z0-9_])'),
  new RegExp('^(?:'+re.source+')'+(labDifferential.test(name)?' *([%#])?':'')+'$')]);

function labKey(input) {
  if (typeof input !== 'string' || /[\r\n\u2028\u2029]/.test(input)) return '';
  const text = labFold(input.trim().replace(/\s+/g,' '));
  for (const [label,,whole] of labRules) {
    const match = whole.exec(text);
    if (match) return label+(match[1] || '');
  }
  return '';
}

// Các chỉ số có giá trị nhỏ. Hiện số nguyên từ hai chữ số thì nhiều khả năng máy bỏ sót dấu phẩy.
// Dấu ấn ung thư gần như luôn in có số lẻ. Số nguyên cao, hoặc số nguyên 2–3 chữ số không có giới hạn để so, thì cũng nhắc.
const labMarker = /^(?:CEA|AFP|CA )/;
const labSmall = /^(?:K\+|Ca toàn phần|Ca ion hóa|Ure|Glucose|TSH|FT3|FT4|INR|Bilirubin trực tiếp)$/;
// Không sửa số thay bác sĩ, chỉ nhắc so lại dấu phẩy ở đúng dòng nghi ngờ.
function labDoubt(label, number, units, reference) {
  if (/[.,]/.test(number)) return '';   // còn dấu phẩy thì không phải lỗi này
  const value = Number(number), upper = Number((/(\d+(?:[.,]\d+)?)\D*$/.exec(reference || '') || [])[1]?.replace(',','.'));
  if (upper > 0 && value > 1.5*upper && !/>|≥/.test(reference))
    return `Cao gấp ${String(Math.round(value/upper*10)/10).replace('.',',')} lần giới hạn trên của phiếu. So lại dấu phẩy.`;
  if (labMarker.test(label) && number.length > 1 && (upper ? value > upper : value < 1000)) return 'Có thể mất dấu phẩy. So lại với phiếu.';
  if (labSmall.test(label) && number.length > 1 && !/mg/i.test(units)) return 'Có thể mất dấu phẩy. So lại với phiếu.';
  return '';
}

// Phần đầu phiếu, chỉ để nhắc nhầm người, nhầm ngày, nhầm mẫu. Không đưa ra khỏi hộp quét.
function sheetHeader(text) {
  const s = labFold(String(text ?? '')).replace(/[ \t]+/g,' ');
  const code = /\bm[a-z] ?(?:bn|nb|benh nhan|nguoi benh|y te)\b[^a-z0-9\n]{0,6}(\d{8,10})\b/.exec(s);
  const date = /\bl[a-z]y m[a-z]u[^\d\n]{0,12}(?:\d{1,2}[:h]\d{2}(?::\d{2})?[^\d\n]{0,6})?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(s);
  // Không lấy chữ của nhãn (“Họ tên người bệnh:”) và tên người ký (“Họ tên: BS …”).
  const name = /\b(?:ho (?:va )?ten(?: (?:benh nhan|nguoi benh|bn))?|ten (?:benh nhan|nguoi benh|bn))\b[^a-z\n]{0,4}(?!(?:benh nhan|nguoi benh|bn) ?[:.]|(?:bac si|bs\w*|pgs|ths|ts|cn\w*|ktv)\b)([a-z][a-z ]{2,40})/.exec(s);
  const other = /nuoc tieu|\bdich (?:o bung|mang|nao|khop|dan luu|mat|da day|bang|co (?:tr|ch)uong|choc|tuy)/.exec(s.replace(/\b(?:mien|muc) dich/g,''));
  return {text:s, code:code?code[1]:'', date:date?[date[1].padStart(2,'0'),date[2].padStart(2,'0'),date[3]].join('/'):'',
    name:name?name[1].replace(/ (?:[a-z] )?(?:m[a-z] (?:bn|nb|benh|nguoi|y)|nam sinh|ngay sinh|gioi|tuoi).*$/,'').trim():'', other:other?other[0]:''};
}
// So đầu phiếu với người bệnh đang mở. same = phiếu có tên hoặc mã của đúng người này.
function sheetOwner(header, patient) {
  const name = labFold(String(patient.name || '')).replace(/\s+/g,' ').trim(), code = String(patient.hisCode || '').trim();
  // Hết chữ ở cuối tên, để “Nguyễn Thị Hà” không khớp với “Nguyễn Thị Hạnh”.
  const named = !!name && new RegExp('(?:^|[^a-z])'+name.replace(/[^a-z0-9 ]/g,'.').replace(/ /g,' ?')+'(?![a-z])').test(header.text);
  if (code && header.code) return header.code===code ? {same:true} : {alert:`Phiếu trong ảnh ghi mã BN ${header.code}, khác mã ${code} của người bệnh đang mở.`};
  if (named) return {same:true};
  if (name && header.name) return {alert:`Phiếu trong ảnh ghi tên “${header.name.toUpperCase()}”, khác tên người bệnh đang mở.`};
  return {same:!!(header.code || header.name)};
}

// Tách từng dòng độc lập. Không sửa ký tự OCR, tra khoảng bình thường,
// suy ra đơn vị, ghép các dòng khác nhau hoặc bỏ bớt kết quả lặp lại.
function parseLabSheet(text) {
  'use strict';
  const fold = labFold, rules = labRules, differential = labDifferential;
  const num = /^[+\-−]?\d+(?:[.,]\d+)?/;
  // Chỉ kiểm tra trên một đơn vị đã được readUnit nhận dạng trọn vẹn.
  // Chữ G, T phải viết hoa để không nhận g/L là đơn vị đếm.
  const countUnit = s => /^[GT]\s*\/\s*[Ll]$/.test(s) ||
    /^(?:(?:[x×]\s*)?10|(?:cells?)?\s*\/)/i.test(s);
  const unit = /^(?:ml\s*\/\s*(?:min|phút)\s*\/\s*1[.,]73\s*m(?:²|2|\^2)|(?:[x×]\s*)?10\s*(?:[\^*]\s*(?:12|9|6|3)|¹²|⁹|⁶|³)\s*\/\s*(?:[µμu]?l|mm[³3])|(?:cells?)?\s*\/\s*(?:[µμu]l|mm[³3])|(?:[pnumµμk]?mol|[pnµμumkd]?g|mcg|[mkµμu]?(?:iu|ui|u)|meq|[gt])\s*\/\s*(?:[µμudm]?l)|mg%|%|fl|pg|giây|giay|sec|s|coi|s\/co|ratio)(?![\p{L}\d/%])/iu;
  function readUnit(s) {
    const wrapped = s.match(/^(?:\(([^()]*)\)|\[([^\]]*)\])/);
    const part = wrapped ? (wrapped[1] || wrapped[2] || '').trim() : s;
    const name = part.match(unit)?.[0];
    if (!name || (wrapped && part!==name)) return null;
    return {name, size:wrapped?wrapped[0].length:name.length};
  }
  const ref = /^(?:\(\s*|\[\s*)?(?:(?:khoang (?:tham chieu|binh thuong)|gia tri (?:tham chieu|binh thuong)|tri so (?:tham chieu|binh thuong)|tham chieu|binh thuong|csbt|gtbt|khoang tc|ref(?:erence)?(?: range)?)\s*[:=]?\s*)?(?:(?:<=|>=|[<>≤≥])\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:[-–—~−]|den)\s*\d+(?:[.,]\d+)?)(?:\s*[\])])?/;
  const warn = 'Chưa tách được kết quả chắc chắn. Đối chiếu dòng gốc và nhập tay.';
  const output = [];

  for (const input of String(text ?? '').split(/\r\n?|[\n\u2028\u2029]/)) {
    const raw = input.trim();
    if (!raw) continue;
    // Chỉ chuẩn hóa khoảng cách để dò cột. Giữ nguyên dòng OCR trong raw.
    let line = raw.normalize('NFC').replace(/\t/g,'|').replace(/\s+/g,' ')
      .replace(/^\|?\s*(?:\d{1,3}(?:[.)]\s*|\s*\|\s*| +))?/, '');
    const prefix = fold(line).match(/^(?:xet nghiem )?(?:(?:dinh luong|do hoat do|dinh tinh) )?/)[0];
    line = line.slice(prefix.length);
    const key = fold(line);
    const entry = rules.find(([,re])=>re.test(key));
    if (!entry) continue;
    let [label,pattern] = entry;
    let rest = line.slice(key.match(pattern)[0].length).trim();
    const diff = differential.test(label);
    if (diff && /^[%#]/.test(rest)) {
      label += rest[0];
      rest = rest.slice(1).trim();
    }
    const undecided = (message=warn) => output.push({label,value:'',raw,warning:message});
    const emit = (value,warning='') => output.push({label,value,raw,warning});
    if (raw.length>1500) { undecided(); continue; }

    const description = fold(rest).match(/^(?:\[(?:mau|huyet thanh|huyet tuong)\]|\((?:mau|huyet thanh|huyet tuong|dinh tinh|dinh luong)\)|mau\b|huyet thanh\b|huyet tuong\b)\s*/);
    if (description) rest = rest.slice(description[0].length);
    let units = '';
    const leadingUnit = /^[([]/.test(rest) && readUnit(rest);
    if(leadingUnit) {
      units = leadingUnit.name;
      rest = rest.slice(leadingUnit.size).trim();
    }
    rest = rest.replace(/^(?:[:=]|\|)\s*/,'');
    const resultMark = fold(rest).match(/^(?:ket qua|kq|result)\b\s*[:=]?\s*/);
    if (resultMark) rest = rest.slice(resultMark[0].length);
    if (!rest || rest.startsWith('|')) { undecided('Thiếu kết quả trên dòng này.'); continue; }
    const qualitative = fold(rest).match(/^(?:(?:am tinh|duong tinh|negative|positive|khong phat hien)(?:\s*\([+\-−]\))?|\([+\-−]\))(?=$|[ |])/);
    if (qualitative) {
      const opposed = /^(?:am tinh|negative|khong phat hien) *\(\+\)|^(?:duong tinh|positive) *\([-−]\)/.test(qualitative[0]);
      if (opposed || units || rest.slice(qualitative[0].length).replace(/[\s|]/g,'')) undecided();
      else emit(rest.slice(0,qualitative[0].length));
      continue;
    }
    const operator = rest.match(/^(?:<=|>=|[<>≤≥])\s*/)?.[0] || '';
    const number = rest.slice(operator.length).match(num)?.[0];
    if (!number || /^0\d/.test(number)) {
      undecided(); continue;
    }
    const value = operator+number;
    rest = rest.slice(value.length);
    // Chỉ bỏ cờ đánh dấu, đơn vị và khoảng tham chiếu có cấu trúc nhận biết được.
    const skip = s => s.replace(/^[ |]*/,'').replace(/^(?:[HL](?=[ |]|$)|[↑↓*])[ |]*/,'');
    rest=skip(rest);
    const afterValue=readUnit(rest);
    if (afterValue) {
      if (units && units!==afterValue.name) { undecided(); continue; }
      units=afterValue.name;
      rest=skip(rest.slice(afterValue.size));
    }
    let hasReference=false, limits='';
    if (rest) {
      const reference = fold(rest).match(ref)?.[0];
      if (!reference) { undecided(); continue; }
      hasReference=true;limits=reference;
      rest=skip(rest.slice(reference.length));
      const after=readUnit(rest);
      if (after) {
        if (units && units!==after.name) { undecided(); continue; }
        units=after.name;
        rest=skip(rest.slice(after.size));
        if (/^[([]/.test(reference)) rest=rest.replace(/^[)\]]\s*/,'');
      }
      if (rest) { undecided(); continue; }
    }
    if (!units && !resultMark && (/^\d{5,}$/.test(number) || /^(19|20)\d\d$/.test(number) ||
        /^(?:k|na|cl|mg|pt)$/.test(key.match(pattern)[0]))) { undecided(); continue; }
    // Khi OCR bỏ sót kết quả, dấu bất đẳng thức và đơn vị có thể đều
    // thuộc cột tham chiếu. Cần thêm dấu hiệu để phân biệt hai cột.
    if (operator && !resultMark && (!hasReference || !units)) {
      undecided('Chưa rõ đây là kết quả hay giới hạn tham chiếu.'); continue;
    }
    if (/^(?:WBC|RBC|PLT)$/.test(label) && units && !countUnit(units)) {
      undecided('Đơn vị chưa rõ. Kiểm tra lại cột kết quả và đơn vị đếm.'); continue;
    }
    if (diff) {
      const suffix = units==='%' ? '%' : countUnit(units) ? '#' : '';
      if (differential.test(label)) {
        if (!suffix) { undecided(); continue; }
        label += suffix;
      } else if (units && !label.endsWith(suffix || '?')) { undecided(); continue; }
    }
    emit(value+(units?' '+units:''),operator?'':labDoubt(label,number,units,limits));
  }
  return output;
}
