window.hcScan=(()=>{
 'use strict';
 const make=t=>document.createElement(t);
 // Cache only verified, public OCR resources in memory. Neither the image
 // nor the text is in any URL, request body, persistent store or log.
 let assets,activeClose;
 async function loadTools(signal){
  if(assets)return assets;
  const files=await Promise.all(resourceHashes.map(async ([name,hash])=>{
   const url=new URL(toolFolder+name,location.href);
   url.searchParams.set('v',hash.slice(0,12));
   const r=await fetch(url,{signal,credentials:'omit',redirect:'error',mode:'same-origin',referrerPolicy:'no-referrer'});
   if(!r.ok)throw Error('resource');
   const data=await r.arrayBuffer();
   const digest=await crypto.subtle.digest('SHA-256',data);
   if([...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('checksum');
   return data;
  }));
  if(signal.aborted)throw Error('aborted');
  assets={core:files[0],wasm:files[1],language:files[2]};
  return assets;
 }
 const icon='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4M7 8h10M7 12h10M7 16h6"/></svg>';
 function attach(row){
  if(!('showModal' in make('dialog'))||!window.Worker||!window.WebAssembly||!window.crypto?.subtle||location.protocol==='file:')return;
  const top=row.querySelector('.hcf-rowtop'), b=make('button');
  b.type='button';b.dataset.scan='';b.innerHTML=icon+'Quét chữ';
  const key=()=>row.querySelector('[data-fixed]')?.textContent||row.querySelector('[data-key]')?.value.trim()||'Kết quả khác';
  b.setAttribute('aria-label','Quét chữ vào ô '+key());
  b.onclick=()=>open(row,key());
  top.insertBefore(b,top.querySelector('select, [data-remove]'));
 }
 let subject=()=>({});
 function intro(form,details){
  if(!form.querySelector('[data-scan]'))return;
  // training:start
  const panel=make('div');panel.className='oc-intro';
  panel.innerHTML=`<div><strong>Quét một dòng</strong><p>Chọn “Quét chữ” cạnh ô cần điền hoặc thử một dòng có sẵn.</p></div><button type="button">${icon}Thử với ảnh mẫu</button>`;
  panel.querySelector('button').onclick=()=>{
   const rows=[...form.querySelectorAll('.hcf-row')];
   const row=rows.find(r=>/^(Xét nghiệm|Nội soi|Siêu âm tuyến giáp)$/.test(r.querySelector('[data-fixed]')?.textContent))||rows[0];
   if(!row)return;
   row.querySelector('[data-scan]').click();
   document.getElementById('oc-demo')?.click();
  };
  form.querySelector('.hcf-intro').after(panel);
  panel.classList.add('bs-single');
  // training:end
  subject=details.who||subject;
  attachSheets(form,details);
 }
 // Sheet scanner
 function canvas(w,h){const c=make('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
 // training:start
 function mock(name){
  const line=({
   'Vị trí tổn thương':'Vị trí tổn thương ở gan phải.',
   'Nội soi':'Ghi nhận tổn thương ở đại tràng phải.',
   'Siêu âm tuyến giáp':'Nhân thùy phải kích thước 12 mm.',
   'Bệnh gan nền':'Chưa ghi nhận tiền sử bệnh gan.',
   'CT / MRI':'Kích thước tổn thương 25 mm.',
   'Giải phẫu bệnh':'Vị trí lấy mẫu ở đại tràng phải.',
   'CEA':'CEA  3,6 ng/mL'
  })[name]||'AFP  12,5 ng/mL';
  const w=canvas(1,1).getContext('2d');w.font='52px Arial';
  const c=canvas(w.measureText(line).width+104,148);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.font=w.font;g.fillStyle='#18222d';g.fillText(line,52,92);
  return c;
 }
 // training:end
 function open(row,label){
  if(activeClose||!row.isConnected)return;
  const field=row.querySelector('textarea[data-value]'),prior=field.value;
  const form=field.closest('form');
  if(!form||field.disabled)return;
  const dlg=make('dialog');dlg.id='oc-dialog';dlg.lang='vi';dlg.setAttribute('aria-labelledby','oc-label');
  dlg.innerHTML=`<div class="oc-head"><div><small>QUÉT CHỮ  /  ${practice?'TẬP HUẤN':'HỘI CHẨN'}</small><h2 id="oc-label"></h2></div><button type="button" id="oc-close" aria-label="Đóng">×</button></div>
  <div class="oc-body">
   <div id="oc-pick">
    <p class="oc-lead">Chỉ chụp phần chữ in cần dùng.</p>
    <div class="oc-pair">
     <button type="button" id="oc-cam"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>Mở camera</button>
     <button type="button" id="oc-filebtn"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 18 6-6 4 4 3-3 5 5"/><circle cx="15" cy="8" r="1.6"/></svg>Chọn ảnh</button>
    </div>
    <input type="file" hidden id="oc-file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif">
    ${practice?'<button type="button" class="oc-wide" id="oc-demo">Dùng ảnh mẫu có sẵn</button>':''}
    <p class="oc-sub">${practice?'Chỉ dùng ca giả. ':''}Ảnh được đọc ngay trên thiết bị. Ứng dụng không gửi ảnh lên máy chủ. Lần đầu đọc chữ cần mạng để tải bộ tiếng Việt (4,7 MB).</p>
   </div>
   <div id="oc-camera" hidden>
    <p class="oc-lead">Đưa dòng chữ vào khung, giữ thẳng và chờ lấy nét.</p>
    <div class="oc-live"><video id="oc-video" autoplay muted playsinline></video><div id="oc-frame"></div></div>
    <div class="oc-actions"><button data-back>Quay lại</button><button class="oc-primary" id="oc-shoot" disabled>Chụp vùng chữ</button></div>
   </div>
   <div id="oc-edit" hidden>
    <p class="oc-lead" id="oc-hint">Kéo trên ảnh để khoanh vùng chữ cần đọc.</p>
    <div class="oc-surface"><div id="oc-wrap"><canvas id="oc-image" aria-label="Ảnh cần quét"></canvas><div id="oc-region" hidden></div></div></div>
    <div class="oc-tools"><button type="button" id="oc-rotate">↻ Xoay ảnh</button><button type="button" id="oc-all">Chọn cả ảnh</button></div>
    <div class="oc-actions"><button data-back>Đổi ảnh</button><button class="oc-primary" id="oc-read">${icon}Đọc chữ</button></div>
   </div>
   <div id="oc-wait" hidden><div class="oc-busy" aria-hidden="true"></div><p id="oc-progress" role="status"></p><button type="button" id="oc-stop">Hủy quét</button></div>
   <div id="oc-review" hidden>
    <div class="oc-caption oc-proof-label">Ảnh đối chiếu<button type="button" id="oc-zoom" aria-pressed="false">Phóng to</button></div><div id="oc-proof" class="oc-surface"></div>
    <label class="oc-caption" for="oc-result">Chữ nhận được <span>· có thể sửa</span></label>
    <textarea autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" id="oc-result" rows="3"></textarea>
    <p class="oc-caution">Có thể đọc sai số, dấu phẩy, đơn vị, từ “không” hoặc bên trái và phải.</p>
    <p class="oc-caution" id="oc-named" hidden>Chữ vừa đọc có họ tên hoặc mã BN và sẽ hiện trên màn chiếu. Xóa nếu không cần, hoặc cứ điền.</p>
    <label id="oc-agree"><input type="checkbox" id="oc-ok">Tôi đã đối chiếu phiếu gốc, đúng người bệnh, đợt điều trị và ô nhập.</label>
    <div class="oc-actions"><button id="oc-again">Quét lại</button><button id="oc-insert" class="oc-primary" disabled></button></div>
   </div>
   <div id="oc-msg" role="alert" hidden></div>
  </div>`;
  document.body.append(dlg);
  const $=id=>dlg.querySelector('#oc-'+id);
  const proof=$('proof'), ok=$('ok'), insert=$('insert'), result=$('result'),image=$('image'),region=$('region');
  $('label').textContent=label;
  insert.textContent=prior.trim()?'Nối vào cuối ô':'Chèn vào ô';
  let alive=true,cam=null,job=null,timer,jobUrl,gen=0,box=null,start=null,source=null,loading=null,needsCrop=false;
  function message(t=''){$('msg').hidden=!t;$('msg').textContent=t}
  function show(view){
   for(const key of ['pick','camera','edit','wait','review'])$(key).hidden=key!==view;
   message();dlg.scrollTop=0;
  }
  function stop(){
   ++gen;clearTimeout(timer);
   loading?.abort();loading=null;
   if(cam){let old=cam;cam=null;old.stop()}
   job?.terminate();job=null;
   if(jobUrl)URL.revokeObjectURL(jobUrl);jobUrl=null;
   if(source)URL.revokeObjectURL(source);source=null;
  }
  function resetConfirm(){ok.checked=false;insert.disabled=true}
  function zoom(value){
   proof.classList.toggle('oc-zoomed',value);
   $('zoom').setAttribute('aria-pressed',String(value));
   $('zoom').textContent=value?'Thu nhỏ':'Phóng to';
   proof.scrollTop=0;proof.scrollLeft=0;
  }
  $('zoom').onclick=()=>zoom(!proof.classList.contains('oc-zoomed'));
  function erase(){
   stop();box=start=null;region.hidden=true;
   resetConfirm();proof.replaceChildren();result.value='';$('file').value='';
   image.width=image.height=1;
  }
  function close(){
   if(!alive)return;
   alive=false;activeClose=null;erase();dlg.close();dlg.remove();document.body.classList.remove('oc-modal');
   document.removeEventListener('visibilitychange',hide);
   window.removeEventListener('pagehide',close);
  }
  function hide(){
   // Native file selection can hide Safari before the user has chosen a file.
   if(document.hidden&&$('pick').hidden)close();
  }
  document.addEventListener('visibilitychange',hide);
  activeClose=close;
  dlg.onclose=close;
  $('close').onclick=close;
  dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
  dlg.addEventListener('keydown',e=>e.stopPropagation());
  dlg.addEventListener('click',e=>e.stopPropagation());
  window.addEventListener('pagehide',close);
  dlg.querySelectorAll('[data-back]').forEach(el=>el.onclick=()=>{erase();show('pick')});
  function problem(t){erase();show('pick');message(t)}
  function edit(c,select=false){
   stop();box=start=null;region.hidden=true;
   needsCrop=select;
   $('hint').textContent=select?'Kéo trên ảnh để khoanh dòng cần đọc. Nếu ảnh đã cắt gọn, bấm “Chọn cả ảnh”.':'Có thể kéo trên ảnh để thu hẹp vùng đọc chữ.';
   image.width=c.width;image.height=c.height;const g=image.getContext('2d');
   g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(c,0,0);
   c.width=c.height=1;
   show('edit');
  }
  // training:start
  $('demo').onclick=()=>edit(mock(label));
  // training:end
  $('filebtn').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
   let f=e.target.files?.[0];if(!f)return;
   if(!alive)return;
   stop();const ver=gen;$('file').value='';
   if(f.size>30*1024*1024||!/^(image\/(png|jpeg|webp|heic|heif))$/i.test(f.type)){
    message('Chọn ảnh JPG, PNG hoặc WebP tối đa 30 MB.');return;
   }
   try{
    const img=new Image();source=URL.createObjectURL(f);img.src=source;await img.decode();
    if(!alive||gen!==ver)return;
    const scale=Math.min(1,2800/Math.max(img.naturalWidth,img.naturalHeight),Math.sqrt(5200000/(img.naturalWidth*img.naturalHeight)));
    const c=canvas(img.naturalWidth*scale,img.naturalHeight*scale);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    edit(c,Math.min(c.width,c.height)/Math.max(c.width,c.height)>.34);
   }catch{if(alive&&gen===ver)problem('Trình duyệt không đọc được ảnh. Hãy chọn tệp JPG hoặc PNG.')}
  };
  $('cam').onclick=async()=>{
   stop();show('camera');$('shoot').disabled=true;
   const ver=gen;
   const fail=err=>{if(alive&&gen===ver)problem(err.message)};
   try{
    cam=window.ocrCamera($('video'),$('frame'),fail);await cam.ready;
    if(alive&&gen===ver)$('shoot').disabled=false;
   }catch(e){fail(e)}
  };
  $('shoot').onclick=()=>{try{edit(cam.capture())}catch(e){problem(e.message)}};
  $('rotate').onclick=()=>{
   const c=canvas(image.height,image.width),g=c.getContext('2d');
   g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(image,0,0);edit(c,true);
  };
  $('all').onclick=()=>{
   box=null;start=null;needsCrop=false;region.hidden=true;message();
   $('hint').textContent='Đã chọn cả ảnh.';
  };
  const pos=e=>{
   const r=image.getBoundingClientRect(),clamp=x=>Math.max(0,Math.min(1,x));
   return [clamp((e.clientX-r.x)/r.width),clamp((e.clientY-r.y)/r.height)];
  };
  image.onpointerdown=e=>{
   if(!e.isPrimary)return;
   message();needsCrop=true;image.setPointerCapture(e.pointerId);start=pos(e);box=null;region.hidden=true;
  };
  image.onpointermove=e=>{
   if(!start||!e.isPrimary)return;
   const [x,y]=pos(e);
   box=[Math.min(start[0],x),Math.min(start[1],y),Math.abs(x-start[0]),Math.abs(y-start[1])];
   region.hidden=false;
   ['left','top','width','height'].forEach((k,i)=>region.style[k]=100*box[i]+'%');
  };
  image.onpointerup=e=>{if(e.isPrimary&&start){
   image.onpointermove(e);start=null;needsCrop=false;
   $('hint').textContent='Chỉ phần sáng sẽ được đọc. Kéo lại để thay đổi vùng chọn.';
  }};
  image.onpointercancel=()=>{start=null;box=null;needsCrop=true;region.hidden=true;message('Kéo lại để chọn phần cần đọc.')};
  function extract(){
   const [x,y,w,h]=box||[0,0,1,1];const iw=image.width,ih=image.height;
   if(w*iw<38||h*ih<12)return;
   const factor=Math.min(3,Math.max(1,800/(w*iw)),2350/Math.max(w*iw,h*ih),Math.sqrt(3200000/(w*iw*h*ih)));
   const c=canvas(w*iw*factor,h*ih*factor);
   const g=c.getContext('2d');g.imageSmoothingQuality='high';
   g.drawImage(image,x*iw,y*ih,w*iw,h*ih,0,0,c.width,c.height);return c;
  }
  function retry(err){
   stop();result.value='';proof.replaceChildren();resetConfirm();show('edit');message(err);
  }
  $('again').onclick=()=>retry();
  $('stop').onclick=()=>retry('Đã hủy quét.');
  $('read').onclick=async()=>{
   if(needsCrop){message('Kéo chọn vùng kết quả hoặc bấm “Chọn cả ảnh”.');return}
   const c=extract();if(!c){message('Vùng chọn quá nhỏ. Kéo chọn lại hoặc chọn cả ảnh.');return}
   stop();const ver=gen;
   show('wait');resetConfirm();
   const valid=()=>alive&&ver===gen&&field.isConnected;
   const fail=()=>{if(valid())retry(assets?'Không đọc được ảnh. Hãy chọn vùng nhỏ hơn hoặc nhập tay.':'Chưa tải được bộ đọc. Kiểm tra mạng rồi thử lại hoặc nhập tay.')};
   try{
    timer=setTimeout(fail,60000);
    loading=new AbortController();
    $('progress').textContent=assets?'Đang đọc chữ trên thiết bị…':'Đang tải bộ nhận dạng tiếng Việt…';
    const {core,wasm,language}=await loadTools(loading.signal);
    if(!valid())return;
    $('progress').textContent='Đang đọc chữ trên thiết bị…';
    const pad=canvas(c.width+42,c.height+42),g=pad.getContext('2d');
    g.fillStyle='white';g.fillRect(0,0,pad.width,pad.height);g.drawImage(c,21,21);
    const png=await new Promise(resolve=>pad.toBlob(resolve,'image/png'));
    pad.width=pad.height=1;
    if(!valid())return;
    const buf=await png.arrayBuffer();
    if(!valid())return;
    jobUrl=URL.createObjectURL(new Blob([core,'\n;',workerCode],{type:'text/javascript'}));
    job=new Worker(jobUrl);
    job.onerror=fail;
    job.onmessage=e=>{
     if(!valid())return;
     if(e.data.error)return fail();
     const text=e.data.text?.trim();
     if(!text)return retry('Chưa thấy chữ rõ. Hãy chọn sát một dòng hoặc chụp lại đủ sáng.');
     stop();proof.replaceChildren(c);result.value=text;resetConfirm();show('review');zoom(false);
     const head=sheetHeader(text);$('named').hidden=!(head.code||head.name||sheetOwner(head,subject()).same);
    };
    job.postMessage({wasm,language,png:buf},[buf]);
   }catch{fail()}
  };
  ok.onchange=()=>{insert.disabled=!ok.checked||!result.value.trim()};
  result.oninput=resetConfirm;
  insert.onclick=()=>{
   if(!alive||!ok.checked||!result.value.trim())return;
   if(!field.isConnected||field.disabled||field.value!==prior||field.closest('[inert],[hidden]')){message('Ô đã thay đổi. Đóng và kiểm tra lại trước khi quét.');return}
   field.value=prior+(prior&&!prior.endsWith('\n')?'\n':'')+result.value.trim();
   const checked=form.elements.namedItem('identityConfirmed');
   if(checked&&checked.checked){
    checked.checked=false;
    checked.dispatchEvent(new Event('change',{bubbles:true}));
   }
   field.dispatchEvent(new Event('input',{bubbles:true}));close();
   field.scrollIntoView({block:'center'});
   field.scrollTop=field.scrollHeight;
   let tip=row.querySelector('.oc-done');
   if(!tip){tip=make('div');tip.className='oc-done';tip.setAttribute('role','status');row.append(tip)}
   tip.textContent='Đã chèn chữ. Chưa lưu phiếu.'+(checked?' Xác nhận lại người bệnh trước khi lưu.':'');
   field.addEventListener('input',()=>tip.remove(),{once:true});
  };
  document.body.classList.add('oc-modal');dlg.showModal();
 }
 return {attach,intro,close:()=>activeClose?.()};
})();
