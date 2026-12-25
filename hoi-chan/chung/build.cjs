/* Build the single-file shared app without changing the legacy launch URLs.
 * The ward core remains outside the module script. A parse failure in the
 * optional feature must never disable sign-in or bed management.
 */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,p),'utf8').replace(/\r\n/g,'\n');
const base='../../XepGiuong_KhoaNgoai.html';
let html=read(base);
function splice(a,b) {
  if(html.split(a).length!==2)throw Error('Đã đổi điểm ghép '+a.slice(0,80));
  html=html.replace(a,()=>b);
}
function before(a,b){splice(a,b+'\n'+a);}
function after(a,b){splice(a,a+'\n'+b);}
if(!html.includes('<!-- hc3:start -->')){
  splice("var VERSION = '2.9-thu3', VERSION_DATE = '01/12/2026';","var VERSION = '3.0-thu1', VERSION_DATE = '16/12/2026';");
  before('</head>','<!-- hc3:start --><!-- hc3:end -->');
  before('<header class="top">','<div id="hc-root" hidden></div>');
  before('    <button class="btn" data-act="report">Báo cáo</button>',`    <button class="btn primary" data-act="hcHome" id="hc-open" hidden>Hội chẩn ung thư</button>
    <a id="hc-practice" class="btn" href="hoi-chan/HoiChan-UngThu-3.0.html" target="_blank" rel="noopener noreferrer" hidden>Hội chẩn ung thư · Tập huấn</a>`);
  before("    row('Mã bệnh nhân', esc(p.hisCode",`    (hcAllowed() ? row('Hội chẩn', '<button class="btn primary" data-act="hcPatient" data-pid="' + p.id + '">Hội chẩn ung thư</button>') : '') +`);
  before('function startCloud() {','/* hc3:connect *//* hc3:done */');
  after('function signOut(msg) {','  hcRelease();');
  after("    $('pwbox').hidden = true; toast('Đã đổi mật khẩu.');","    hcButtons();");
  after("  $('wardName').textContent = state.ward;",'  hcButtons();');
  after('function newsCheck() {','  if(hcVisible())return;');
  after('function hoaShow() {','  if(hcVisible())return;');
  before("  hoaMaybe(d.act);",`  if (d.act==='hcHome'||d.act==='hcPatient') {hcLaunch(d.act==='hcPatient'?+d.pid:null);return;}`);
  after("document.addEventListener('click', function (e) {\n  var eye = e.target.closest ? e.target.closest('[data-eye]') : null;","  if(e.target.closest&&e.target.closest('#hc-root'))return;");
  before("  if (e.target && e.target.id === 'f_dx' && icdKey(e)) return;","  if(hcVisible())return;");
}
function section(a,b,v){
  const i=html.indexOf(a),j=html.indexOf(b,i+a.length);
  if(i<0||j<i)throw Error('Thiếu vùng '+a);
  html=html.slice(0,i+a.length)+'\n'+v+'\n'+html.slice(j);
}
const ui=['app','form','note'].map(n=>read('../'+n+'.css')).join('\n');
const app=read('../app.js');
const form=read('../form.js'),note=read('../note.js');
// Rehearsal-only data generators and browser persistence never enter the
// shared bundle. Connected mode has no persistence fallback.
function reduceShared(source,from,to,v){
  const i=source.indexOf(from),j=source.indexOf(to,i);
  if(i<0||j<=i)throw Error('Đổi điểm ghép '+from);
  return source.slice(0,i)+v+source.slice(j);
}
let shared=reduceShared(app,'  function seed(){','  let db=read();',`  function read(){version=live.row.version;return clone(live.row.data);}\n`);
shared=reduceShared(shared,'    if(volatile)return true;','  const get=id=>','    return false;\n  }\n');
shared=reduceShared(shared,'  function reset(){','  function changeDate','  function reset(){return;}\n');
shared=shared.replace("key='anbinh.hc3.sandbox.meetings', ",'');
const liveForm=reduceShared(form,'  function sample(group) {','  function mount(', '').replace('{mount, sample, ','{mount, ');
const bundle=`${require('../ocr/bundle.cjs')(false)}
<style id="hc-styles">\n${ui}</style>
<script>
(function(){
'use strict';
${liveForm}
;
${note}
;
window.ABConference=function({live,$,esc,today,addDays,weekday,fmtDate,fold,pad,nowStamp,GENDER,patientById,toast}){
  if(!live||!live.row||!live.uid)throw Error('Chưa có phiên hội chẩn.');
  ${shared}
  return createConference(live);
};
})();
</script>`;
if(/localStorage|sessionStorage|anbinh\.hc3\.sandbox|990001/.test(bundle))throw Error('Không đưa dữ liệu tập huấn vào bản chung.');
section('<!-- hc3:start -->','<!-- hc3:end -->',bundle);
section('/* hc3:connect */','/* hc3:done */',read('bridge.js'));
html=html.replace("var VERSION = '3.0-thu1', VERSION_DATE = '16/12/2026';","var VERSION = '3.1-thu1', VERSION_DATE = '18/12/2026';")
 .replace("var VERSION = '3.1-thu1', VERSION_DATE = '18/12/2026';","var VERSION = '3.2-thu1', VERSION_DATE = '22/12/2026';")
 .replace("var VERSION = '3.2-thu1', VERSION_DATE = '22/12/2026';","var VERSION = '3.4-thu1', VERSION_DATE = '25/12/2026';")
 .replace('href="hoi-chan/HoiChan-UngThu-3.0.html"','href="hoi-chan/quet-chu.html"');
for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
fs.writeFileSync(path.resolve(__dirname,base),html);
console.log('Integrated ward application',Buffer.byteLength(html),'bytes');
