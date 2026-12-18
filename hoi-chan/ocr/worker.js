// Isolated, one image per worker. The caller destroys the worker after use.
self.onmessage=async ({data:{wasm,language,png}})=>{
 try{
  const t=await TesseractCore({wasmBinary:new Uint8Array(wasm),print:()=>{},printErr:()=>{}});
  t.FS.writeFile('/vie.traineddata',new Uint8Array(language));
  const api=new t.TessBaseAPI();
  if(api.Init('/','vie',1)!==0)throw Error('lang');
  t.FS.writeFile('/input',new Uint8Array(png));
  if(api.SetImageFile(1,0)===1)throw Error('image');
  api.SetSourceResolution(300);
  api.SetPageSegMode(6);
  api.Recognize(null);
  const text=api.GetUTF8Text().trim();
  api.End();
  self.postMessage({text});
 }catch{self.postMessage({error:true})}
};
