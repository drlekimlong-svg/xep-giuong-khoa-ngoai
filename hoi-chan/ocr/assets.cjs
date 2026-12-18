// Reproduce the static assets offline from the two pinned npm packages.
// Usage: node assets.cjs <directory containing node_modules>
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const pkg=path.resolve(process.argv[2]||__dirname,'node_modules');
function from(module,expected,file){
 const dir=path.join(pkg,module);
 if(JSON.parse(fs.readFileSync(path.join(dir,'package.json'))).version!==expected)throw Error(module);
 return fs.readFileSync(path.join(dir,file));
}
const root=path.join(__dirname,'v31');
fs.mkdirSync(root,{recursive:true});
for (const ext of ['wasm','js']){
 const v=from('tesseract.js-core','6.1.2','tesseract-core-lstm.'+ext);
 fs.writeFileSync(path.join(root,'core.'+ext),v);
}
const data=from('@tesseract.js-data/vie','1.0.0','4.0.0_best_int/vie.traineddata.gz');
fs.writeFileSync(path.join(root,'vie.traineddata'),z.gunzipSync(data));
