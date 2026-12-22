// The browser downloads only these static assets, and only on first OCR use.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n');
const hashes=['core.js','core.wasm','vie.traineddata'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'v31',name))).digest('hex')]);
module.exports=function scanner(practice){
 const worker=read('worker.js');
 let scan=read('scan.js');
 if(practice){
  scan=scan.replace(' // Practice-only sheet tools',()=>read('labs.js')+'\n;\n'+read('batch.js'));
 }else{
  // No sample data or sample controls in the clinical build.
  scan=scan.replace(/ function intro\(form,details\)\{[\s\S]*?\n function canvas/,' function intro(){}\n function canvas')
   .replace(/ function mock\(name\)\{[\s\S]*?\n \}\n function open/,' function open')
   .replace(/^.*oc-demo.*\n/gm,'');
  if(/oc-demo|function mock|12,5 ng|ảnh mẫu|attachSheets|parseLabSheet|bs-open/.test(scan))throw Error('Training code in live scanner');
 }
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
 return '<style>\n'+read('scan.css')+(practice?read('batch.css'):'')+'</style>\n<script>\n'+code+'\n</script>';
};
