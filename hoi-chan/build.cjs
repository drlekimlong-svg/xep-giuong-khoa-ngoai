/* Build a self-contained offline rehearsal from the unmodified ward app.
   Each anchor is required, so changes to the underlying app fail the build. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');
// Pin the rehearsal to the last unconnected baseline. Never import the live
// bridge or any login session from the currently deployed app.
let page = read('../phien-ban/v2.9-thu3/XepGiuong_KhoaNgoai.html');
function replace(old, value) {
  if (!page.includes(old)) throw Error('Không tìm thấy điểm tích hợp: ' + old);
  page=page.replace(old,()=>value);
}
function span(start,end,value='') {
  const i=page.indexOf(start), j=page.indexOf(end,i+start.length);
  if(i<0||j<0) throw Error('Không còn đoạn '+start+' … '+end);
  page=page.slice(0,i)+value+page.slice(j);
}
replace('<meta charset="utf-8">',`<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; img-src data:; form-action 'none'; base-uri 'none'; frame-src 'none'">
<link rel="icon" href="data:,">`);
span('<link rel="apple-touch-icon"', '<style>', '<title>Hội chẩn ung thư 3.0 · Bản tập huấn</title>\n');
span("var VERSION = '2.9-thu3'",'var SAMPLE_VER',`var VERSION = '3.0-demo', VERSION_DATE = '16/12/2026';
var DEMO = true;
var KEY = 'anbinh.hc3.sandbox.ward';
`);
span('// DÙNG CHUNG NHIỀU MÁY QUA SUPABASE','// Sơ đồ khoa:');
span('function cloudConfig()', 'function myRole()');
span('function loginEmail(v)', 'function renderStatus()');
span('function checkUpdate(force)', '/* ---- lịch sử ---- */');
span('var XLSX_URL = ', 'function cancelled()', 'var imp = null;\n');
span('function openSettings()', 'function loadSample(');
span('<!-- Màn hình đăng nhập:', '<div id="toast"');
span('<input type="file" id="fileRestore"', '<!-- Danh mục ICD-10');
span('    <button class="btn primary big" data-act="new"', '    <button class="btn" data-act="report"',`    <button class="btn primary big" data-act="hcHome" id="hc-open">Hội chẩn ung thư</button>
    <button class="btn" data-act="hcPick">Đăng ký ca</button>
`);
span('    <button class="btn" data-act="sv"', '    <span id="userBox"');
replace('function can(act) {',`function can(act) {
  if (['importHis','new','admit','settings','sample','wipe','wipeSample','restore','cloudOn','snap','backup','sv','delRec','delConfirm','restoreDel'].indexOf(act)>=0) return false;`);
replace("document.title = 'Xếp giường – ' + state.ward;", "document.title = 'Hội chẩn ung thư 3.0 · Tập huấn · ' + state.ward;");
replace('<ol class="steps"><li>Bấm <b>+ Nhận bệnh</b>, chọn giới và chuyên khoa.</li><li>Phần mềm gợi ý giường – bấm <b>Lưu</b>.</li><li>Bấm vào giường có người để chuyển giường hoặc cho ra khoa.</li></ol>', '<ol class="steps"><li>Chọn giường có người bệnh mẫu.</li><li>Bấm <b>Hội chẩn ung thư</b> để đăng ký.</li><li>Giường có ký hiệu HC đã có phiếu hội chẩn.</li></ol>');
span("  if (!storageOK && !cloud) h +=", '  var skp = state.patients.filter',`  h += '<div class="hc-demo-bar"><b>3.0 · TẬP HUẤN</b> Chỉ dùng dữ liệu giả. Không nhập hồ sơ thật. Chọn giường để mở hồ sơ và đăng ký hội chẩn.</div>';
`);
span('function renderFoot() {','/* ================= HỘP THOẠI',`function renderFoot() {
  $('foot').textContent = '3.0 · Sơ đồ tập huấn. Dữ liệu giả chỉ lưu ở trình duyệt trên máy này.';
}
`);
replace('  renderStatus(); renderStats();', '  if (typeof hc !== "undefined" && hc) hc.badges();\n  renderStatus(); renderStats();');
replace(' + stayBadge(p) + svBadge(p) +',' + stayBadge(p) + svBadge(p) + (hc ? hc.badge(p) : "") +');
replace("    row('Mã bệnh nhân', esc(p.hisCode",`    (hc ? row('Hội chẩn', hc.link(p)) : '') +
    row('Mã bệnh nhân', esc(p.hisCode`);
replace("  hoaMaybe(d.act);", "  if (el.closest('#hc-root')) return;");
replace("    case 'hoa': hoaShow(); break;",`    case 'hcHome': hc.open(); break;
    case 'hcPatient': closeModal(); hc.patient(+d.pid); break;
    case 'hcPick': hc.pick(); break;`);
replace("  if (e.target && e.target.id === 'f_dx' && icdKey(e)) return;",`  if (!$('hc-root').hidden) return;
  if (e.target && e.target.id === 'f_dx' && icdKey(e)) return;`);
span("$('loginForm').addEventListener", "})();\n</script>",`
// Local-only bootstrap. URL fragments cannot select a different data source.
var hc = null;
state = load();
if (!state.sample || state.sampleVer !== SAMPLE_VER) {
  state = defaultState(); loadSample(true);
} else render();
${read('app.js')}
hc = createConference();
render();
hc.open();
`);
// Adapt only the fictional seed records used in the preview.
replace("'Võ Thị Phượng', 1978, 'F', 'TH', 'Bác sĩ C', 2, 'U đại tràng sigma'", "'Võ Thị Phượng', 1978, 'F', 'TH', 'Bác sĩ C', 2, 'U trực tràng'");
replace("'Bùi Thị Hoa', 1990, 'F', 'TH', 'Bác sĩ A', 0, 'Viêm túi mật cấp', 1","'Bùi Thị Hoa', 1990, 'F', 'TH', 'Bác sĩ A', 0, 'Nhân giáp thùy phải', 4");
replace("'Ngô Thị Kim', 1967, 'F', 'TH', 'Bác sĩ C', 0, 'Sỏi ống mật chủ', 2","'Ngô Thị Kim', 1967, 'F', 'TH', 'Bác sĩ B', 0, 'U gan', 5");
replace("'Trần Thị Bích', 1985, 'F', 'TH', 'Bác sĩ A', 0, 'Sỏi túi mật'", "'Trần Thị Bích', 1985, 'F', 'TH', 'Bác sĩ A', 0, 'U đại tràng phải'");
replace("'Huỳnh Văn Em', 1992, 'M', 'TH', 'Bác sĩ A', 0, 'Viêm ruột thừa cấp'", "'Huỳnh Văn Em', 1992, 'M', 'TH', 'Bác sĩ A', 0, 'U đầu tụy'");
replace("'Hồ Thị Mai', 1999, 'F', 'TH', 'Bác sĩ A', 0, 'Viêm ruột thừa cấp'", "'Hồ Thị Mai', 1999, 'F', 'TH', 'Bác sĩ A', 0, 'Nhân giáp thùy trái'");
replace("'Kiều Văn Thành', 1962, 'M', 'TH', 'Bác sĩ A', 'Viêm ruột thừa cấp đã mổ', 3", "'Kiều Văn Thành', 1962, 'M', 'TH', 'Bác sĩ A', 'U dạ dày sau mổ', 18");
replace('<header class="top">', '<div id="hc-root" hidden></div>\n<header class="top">');
replace('</head>', '<style>\n'+['app','form','note'].map(n=>read(n+'.css')).join('\n')+'\n</style>\n</head>');
replace('<script>\n(function () {','<script>\n'+read('form.js')+'\n;\n'+read('note.js')+'\n</script>\n<script>\n(function () {');
replace("closeModal(); commit(); toast('Đã nạp dữ liệu mẫu để tập thao tác.');","closeModal(); commit();");
if (/sb_publishable_|https:\/\/[^/]*\.supabase\.co|fetch\s*\(|indexedDB\.|xepgiuong\.khoangoai\.|\.src\s*=\s*XLSX_URL|<script [^>]*src=/.test(page)) throw Error('Điểm kết nối bên ngoài chưa loại bỏ');
const scan=process.argv[2]==='--scan';
if(scan){
  // No Supabase clients, ward credentials, shared storage or real data.
  // A same-origin GET for the verified OCR runtime is allowed.
  replace("script-src 'unsafe-inline';","script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; child-src blob:;");
  replace("img-src data:;","img-src data: blob:; media-src blob:;");
  replace("connect-src 'none';","connect-src 'self';");
  replace("hc = createConference();\nrender();\nhc.open();", "hc = createConference();\nrender();\nhc.patient(state.patients.find(p=>p.hisCode==='99000106').id);");
  replace("'Huỳnh Văn Em', 1992, 'M', 'TH', 'Bác sĩ A', 0, 'U đầu tụy', 0", "'Huỳnh Văn Em', 1992, 'M', 'TH', 'Bác sĩ A', 0, 'U gan', 0");
  replace('BẢN TẬP HUẤN 3.0','TẬP HUẤN 3.2 · QUÉT PHIẾU');
  replace('Lưu trên trình duyệt này','Tải lại trang sẽ xóa dữ liệu thử');
  page=page.replaceAll('3.0-demo','3.2-demo').replaceAll('Hội chẩn ung thư 3.0','Hội chẩn ung thư 3.2').replaceAll('3.0 ·','3.2 ·').replaceAll('localStorage.', 'ocMemory.');
  const memory=`<script>const ocMemory=(()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}})();</script>`;
  replace('</head>',memory+require('./ocr/bundle.cjs')(true)+'</head>');
  if(/localStorage\.|sessionStorage\.|sb_publishable_|https:\/\/[^/]*\.supabase\.co/.test(page))throw Error('Kiểm tra cách ly dữ liệu tập huấn');
}
for (const block of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(block[1]);
const target=scan?path.join(__dirname,'quet-chu.html'):process.argv[2]||path.join(__dirname,'HoiChan-UngThu-3.0.html');
fs.writeFileSync(target,page);
console.log(target, Buffer.byteLength(page), 'bytes');
