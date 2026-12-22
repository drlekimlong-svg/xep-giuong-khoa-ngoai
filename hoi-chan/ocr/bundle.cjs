// The browser downloads only these static assets, and only on first OCR use.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n');
const hashes=['core.js','core.wasm','vie.traineddata'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'v31',name))).digest('hex')]);
module.exports=function scanner(practice){
 const worker=read('worker.js');
 let scan=read('scan.js').replace(' // Sheet scanner',()=>read('labs.js')+'\n;\n'+read('batch.js'));
 if(!practice){
  // No sample data or sample controls in the clinical build.
  scan=scan.replace(/^ *\/\/ training:start\n[\s\S]*?^ *\/\/ training:end\n/gm,'')
   .replace(/^.*(?:oc-demo|bs-demo).*\n/gm,'');
  if(/training:|oc-demo|bs-demo|function (?:mock|demo)\(|12,5 ng|ảnh mẫu|phiếu mẫu/i.test(scan))throw Error('Training code in live scanner');
 }
 if(!scan.includes('id="bs-open"')||!scan.includes('function parseLabSheet('))throw Error('Missing sheet scanner');
 const code=`(function(){
 'use strict';
 const practice=${practice};
 const prefix=practice?'':(/\\/phien-ban\\/[^/]+\\/[^/]+$/.test(location.pathname)?'../../hoi-chan/':'hoi-chan/');
 const toolFolder=prefix+'ocr/v31/';
 const resourceHashes=${JSON.stringify(hashes)};
 const workerCode=${JSON.stringify(worker)};
 ${read('capture.js')}
 ;
 ${scan}
})();`;
 new vm.Script(worker);new vm.Script(code);
 return '<style>\n'+read('scan.css')+read('batch.css')+'</style>\n<script>\n'+code+'\n</script>';
};
