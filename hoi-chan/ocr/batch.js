// Only confirmed values may leave the dialog. Never pass source images,
// filenames, reference ranges or full OCR output to the registration form.
function attachSheets(form,{readDetails,addRow,who}){
 const limit=5;
 // Ảnh to thì ít mất dấu phẩy hơn. Máy ít bộ nhớ giữ cỡ cũ.
 const pixels=navigator.deviceMemory<=2?3000000:5500000;
 const panel=make('div');panel.className='oc-intro bs-intro';
 panel.innerHTML=`<div><strong>Phiếu xét nghiệm</strong><p>Chụp một lần để điền nhiều ô. Có thể chụp liên tiếp tối đa 5 ảnh.</p></div>
 <button type="button" id="bs-open">${icon}Quét cả phiếu</button>`;
 if(practice)form.querySelector('.bs-single').before(panel);
 else form.querySelector('.hcf-slots').after(panel);
 panel.querySelector('button').onclick=launch;

 const norm=s=>labKey(s)||s.trim();
 function launch(){
  if(activeClose||!form.isConnected||form.hasAttribute('aria-busy'))return;
  const group=form.elements.namedItem('group').value, existing=readDetails();
  const rows=[...form.querySelectorAll('[data-details] > .hcf-row')], patient=who?who():{};
  const targets=label=>existing.map((d,i)=>norm(d.label)===norm(label)?i:-1).filter(i=>i>=0);
  const dlg=make('dialog');dlg.id='oc-dialog';dlg.className='bs-dialog';dlg.lang='vi';
  dlg.setAttribute('aria-labelledby','bs-title');
  dlg.innerHTML=`<div class="oc-head"><div><small>${practice?'TẬP HUẤN  /  CHỈ DÙNG CA GIẢ':'HỘI CHẨN  /  XÉT NGHIỆM'}</small>
   <h2 id="bs-title">Quét cả phiếu</h2></div><button id="oc-close" aria-label="Đóng">×</button></div>
   <div class="oc-body">
    <div class="bs-who"></div>
    <div id="bs-pick">
     <p>Chụp thẳng bảng xét nghiệm, lấy đủ tên chỉ số, kết quả và đơn vị. Ảnh có họ tên vẫn dùng được.</p>
     <div class="oc-pair">
      <button id="bs-cam"><svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>Chụp liên tiếp</button>
      <button id="bs-choose"><svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 18 6-6 4 4 3-3 5 5"/><circle cx="15" cy="8" r="1.6"/></svg>Chọn nhiều ảnh</button>
     </div>
     <input type="file" multiple hidden id="bs-files" accept="image/png,image/jpeg,image/webp,image/heic,image/heif">
     <button id="bs-demo">Thử với 2 phiếu mẫu</button>
     <p class="oc-sub">Tối đa 5 ảnh của cùng người bệnh, cùng đợt điều trị và cùng ngày lấy mẫu. Ảnh chỉ đọc trên thiết bị này, không lưu và không gửi đi. Lần đầu cần mạng để tải bộ đọc (4,7 MB).</p>
     <div id="bs-tray" hidden>
      <div class="bs-between"><strong id="bs-count" role="status"></strong><button id="bs-clear">Bỏ tất cả</button></div>
      <div id="bs-pages"></div>
      <button class="oc-primary" id="bs-read">Đọc các chỉ số</button>
     </div>
    </div>
    <div id="bs-camera" hidden>
     <p>Đặt bảng kết quả trong khung. Giữ máy thẳng, chờ lấy nét rồi chụp từng phiếu.</p>
     <div class="oc-live"><video id="oc-video" autoplay muted playsinline></video><div id="oc-frame"></div></div>
     <div id="bs-status" role="status"></div>
     <div class="oc-actions"><button id="bs-finish">Xong</button><button class="oc-primary" id="bs-shoot" disabled>Chụp phiếu</button></div>
    </div>
    <div id="bs-edit" hidden>
     <p>Kéo để chọn bảng kết quả. Giữ nguyên cả dòng, gồm tên xét nghiệm và đơn vị.</p>
     <div class="oc-surface"><div id="oc-wrap"><canvas id="oc-image" aria-label="Chọn bảng cần đọc"></canvas><div id="oc-region" hidden></div></div></div>
     <div class="oc-tools"><button id="bs-rotate">↻ Xoay ảnh</button><button id="bs-all">Chọn cả ảnh</button></div>
     <div class="oc-actions"><button id="bs-back">Hủy sửa</button><button id="bs-keep" class="oc-primary">Dùng ảnh này</button></div>
    </div>
    <div id="bs-wait" hidden><div class="oc-busy" aria-hidden="true"></div><p id="bs-progress" role="status"></p><button id="bs-stop">Hủy quét</button></div>
    <div id="bs-review" hidden>
     <p class="oc-caution">So từng dòng với phiếu gốc rồi tích dòng đúng. Máy có thể bỏ dấu phẩy, đọc 7,8 thành 78 hoặc nhầm cột tham chiếu. Kiểm tra cả đơn vị và ngày lấy mẫu.</p>
     <div id="bs-results"></div>
     <p class="oc-sub">Có thể còn sót chỉ số. Bổ sung bằng “Quét chữ” hoặc nhập tay trên phiếu. Tình trạng xét nghiệm vẫn do bác sĩ chọn.</p>
     <label id="bs-agree"><input type="checkbox" id="bs-ok">Tôi đã đối chiếu các dòng đã chọn với phiếu gốc, đúng người bệnh, ngày xét nghiệm và đợt điều trị.</label>
     <div class="oc-actions"><button id="bs-again">Về danh sách ảnh</button><button id="bs-insert" class="oc-primary" disabled>Điền vào phiếu</button></div>
    </div>
    <div id="oc-msg" role="alert" hidden></div>
   </div>`;
  dlg.querySelector('.bs-who').textContent='Đang nhập cho: '+([patient.name,patient.hisCode&&'mã BN '+patient.hisCode].filter(Boolean).join(' · ')||'người bệnh chưa ghi tên');
  const $=id=>dlg.querySelector('#'+id);
  const sheets=[], answers=[];
  const image=$('oc-image'),region=$('oc-region'),ok=$('bs-ok'),insert=$('bs-insert');
  let alive=true,cam,abort,source,epoch=0,editing,start,box,choosing=false;
  const release=c=>{c.width=c.height=1};
  const valid=n=>alive&&epoch===n&&form.isConnected;
  function message(t=''){$('oc-msg').hidden=!t;$('oc-msg').textContent=t}
  function show(key,title='Quét cả phiếu'){
   if(key!=='pick')choosing=false;
   for(const name of ['pick','camera','edit','wait','review'])$('bs-'+name).hidden=name!==key;
   $('bs-title').textContent=title;message();dlg.scrollTop=0;
  }
  function stop(){
   epoch++;cam?.stop();cam=null;
   abort?.abort();abort=null;
   if(source)URL.revokeObjectURL(source);source=null;
   $('bs-files').value='';
  }
  function clearAnswers(){
   answers.length=0;$('bs-results').replaceChildren();ok.checked=false;insert.disabled=true;
  }
  function close(){
   if(!alive)return;
   alive=false;activeClose=null;stop();clearAnswers();
   sheets.splice(0).forEach(release);release(image);
   document.removeEventListener('visibilitychange',hide);
   window.removeEventListener('focus',restorePicker);
   window.removeEventListener('pagehide',close);
   document.body.classList.remove('oc-modal');dlg.close();dlg.remove();
  }
  function restorePicker(){
   if(!alive||!choosing)return;
   choosing=false;$('bs-tray').hidden=!sheets.length;
  }
  function hide(){
   // A native photo picker can temporarily hide Safari. Keep its thumbnails
   // hidden until it returns. Never exempt a running scan or a review.
   if(!document.hidden){restorePicker();return}
   if(!choosing||$('bs-pick').hidden)close();
  }
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('focus',restorePicker);
  window.addEventListener('pagehide',close);
  activeClose=close;dlg.onclose=close;$('oc-close').onclick=close;
  dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
  dlg.addEventListener('keydown',e=>e.stopPropagation());
  dlg.addEventListener('click',e=>e.stopPropagation());
  function element(tag,cls,txt){
   const el=make(tag);el.className=cls;
   if(txt!==undefined)el.textContent=txt;
   return el;
  }
  function pick(notice){
   stop();clearAnswers();release(image);show('pick');
   const pages=$('bs-pages');pages.replaceChildren();
   $('bs-tray').hidden=!sheets.length;
   $('bs-count').textContent=`Đã chọn ${sheets.length}/${limit} ảnh`;
   $('bs-cam').disabled=$('bs-choose').disabled=sheets.length>=limit;
   $('bs-demo').hidden=!!sheets.length;
   $('bs-read').textContent='Đọc các chỉ số ('+sheets.length+' ảnh)';
   sheets.forEach((sheet,i)=>{
    const item=element('div','bs-item'),edit=element('button','', 'Cắt / xoay'),remove=element('button','','Bỏ');
    sheet.setAttribute('aria-label','Ảnh '+(i+1));sheet.onclick=()=>editSheet(i);
    edit.onclick=sheet.onclick;remove.onclick=()=>{release(sheets.splice(i,1)[0]);pick()};
    item.append(sheet,element('b','','Ảnh '+(i+1)),edit,remove);pages.append(item);
   });
   message(notice);
  }
  $('bs-clear').onclick=()=>{sheets.splice(0).forEach(release);pick()};
  $('bs-again').onclick=()=>pick();
  $('bs-stop').onclick=()=>pick('Đã dừng. Có thể chọn lại hoặc bỏ ảnh.');
  // training:start
  function demo(rows,title){
   const c=canvas(1220,202+rows.length*86),g=c.getContext('2d');
   g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
   g.fillStyle='#0b5b57';g.font='bold 33px Arial';g.fillText(title+'     /     PHIẾU MẪU',52,60);
   g.fillStyle='#edf4f4';g.fillRect(36,91,1148,62);
   const draw=(items,y)=>items.forEach((s,j)=>g.fillText(s,[52,424,692,896][j],y));
   g.font='bold 31px Arial';g.fillStyle='#26454e';
   draw(['Xét nghiệm','Kết quả','Đơn vị','Tham chiếu'],133);
   g.font='42px Arial';g.fillStyle='#19212a';rows.forEach((r,i)=>draw(r,218+86*i));return c;
  }
  $('bs-demo').onclick=()=>{
   if(sheets.length)return;
   sheets.push(demo([['AFP','12,5','ng/mL','0 - 7'],['CEA','3,6','ng/mL','0 - 5'],['CA 19-9','24,8','U/mL','0 - 37']],'MIỄN DỊCH'),
    demo([['AST','28','U/L','0 - 40'],['ALT','32','U/L','0 - 41'],['Albumin','42','g/L','35 - 52']],'SINH HÓA'));
   pick();
  };
  // training:end
  $('bs-choose').onclick=()=>{
   choosing=true;$('bs-tray').hidden=true;
   $('bs-files').click();
  };
  $('bs-files').oncancel=restorePicker;
  $('bs-files').onchange=async e=>{
   restorePicker();
   const files=Array.from(e.target.files||[]);
   if(!alive||!files.length)return;
   stop();
   if(files.length>limit-sheets.length)return message(`Vui lòng chọn tối đa ${limit-sheets.length} ảnh nữa.`);
   const n=epoch;let skipped=0;
   show('wait','Chuẩn bị ảnh');
   for(const [i,f] of files.entries()){
    $('bs-progress').textContent=`Đang mở ảnh ${i+1}/${files.length}…`;
    if(f.size>30*1024*1024||!/^image\/(?:jpeg|png|webp|heic|heif)$/i.test(f.type)){skipped++;continue}
    const img=new Image();let bitmap;
    try{
     // Read dimensions before requesting a full decode. Prefer a directly
     // downsampled bitmap so several phone photos need not coexist at full size.
     source=URL.createObjectURL(f);img.decoding='async';
     await new Promise((done,fail)=>{img.onload=done;img.onerror=fail;img.src=source});
     if(!valid(n))return;
     const w=img.naturalWidth,h=img.naturalHeight;
     if(!w||!h||w*h>52000000)throw Error('size');
     const scale=Math.min(1,3300/Math.max(w,h),Math.sqrt(pixels/(w*h)));
     const dw=Math.max(1,Math.round(w*scale)),dh=Math.max(1,Math.round(h*scale));
     if(scale<1&&window.createImageBitmap){
      try{bitmap=await createImageBitmap(f,{resizeWidth:dw,resizeHeight:dh,resizeQuality:'high',imageOrientation:'from-image'})}catch{}
     }
     if(!valid(n))return;
     if(!bitmap&&w*h>18000000)throw Error('size');
     const c=canvas(dw,dh),g=c.getContext('2d');
     g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(bitmap||img,0,0,c.width,c.height);
     sheets.push(c);
    }catch{skipped++}
    finally{bitmap?.close();img.removeAttribute('src');if(valid(n)&&source){URL.revokeObjectURL(source);source=null}}
    if(!valid(n))return;
   }
   pick(skipped?`Đã bỏ qua ${skipped} ảnh. Hãy giảm độ phân giải hoặc dùng JPG, PNG tối đa 30 MB mỗi ảnh.`:'');
  };
  $('bs-cam').onclick=async()=>{
   stop();const n=epoch;show('camera','Chụp liên tiếp');$('bs-shoot').disabled=true;
   const fail=err=>{if(valid(n))pick(err.message)};
   $('bs-status').textContent='Đang mở camera…';
   try{
    cam=window.ocrCamera($('oc-video'),$('oc-frame'),fail);await cam.ready;
    if(!valid(n))return;
    $('bs-shoot').disabled=false;cameraCount();
   }catch(e){fail(e)}
  };
  function cameraCount(){
   $('bs-status').textContent=`Đã chọn ${sheets.length}/${limit} ảnh`;
   $('bs-finish').textContent=sheets.length?'Xong ('+sheets.length+')':'Quay lại';
  }
  $('bs-finish').onclick=()=>pick();
  $('bs-shoot').onclick=()=>{
   if(!cam||sheets.length>=limit)return;
   try{
    let c=cam.capture();
    const k=Math.min(1,3300/c.height,Math.sqrt(pixels/(c.width*c.height)));
    if(k<1){const small=canvas(c.width*k,c.height*k);small.getContext('2d').drawImage(c,0,0,small.width,small.height);release(c);c=small}
    sheets.push(c);cameraCount();
    if(sheets.length===limit)pick();else $('oc-frame').animate?.([{background:'#ffffffa0'},{background:'transparent'}],200);
   }catch(e){pick(e.message)}
  };
  function resetBox(){box=start=null;region.hidden=true;$('bs-keep').disabled=false;message()}
  function editSheet(i){
   editing=i;resetBox();const c=sheets[i];
   image.width=c.width;image.height=c.height;image.getContext('2d').drawImage(c,0,0);
   show('edit','Chỉnh ảnh '+(i+1));
  }
  $('bs-all').onclick=resetBox;
  $('bs-back').onclick=()=>pick();
  $('bs-rotate').onclick=()=>{
   const c=canvas(image.height,image.width),g=c.getContext('2d');
   g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(image,0,0);
   image.width=c.width;image.height=c.height;image.getContext('2d').drawImage(c,0,0);release(c);resetBox();
  };
  const point=e=>{
   const r=image.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(n,1));
   return [clamp((e.clientX-r.x)/r.width),clamp((e.clientY-r.y)/r.height)];
  };
  image.onpointerdown=e=>{if(e.isPrimary){resetBox();$('bs-keep').disabled=true;image.setPointerCapture(e.pointerId);start=point(e)}};
  image.onpointermove=e=>{
   if(!start||!e.isPrimary)return;
   const [x,y]=point(e);
   box=[Math.min(x,start[0]),Math.min(y,start[1]),Math.abs(x-start[0]),Math.abs(y-start[1])];
   region.hidden=false;
   ['left','top','width','height'].forEach((k,i)=>region.style[k]=box[i]*100+'%');
  };
  image.onpointerup=e=>{if(e.isPrimary&&start){image.onpointermove(e);start=null;$('bs-keep').disabled=false}};
  image.onpointercancel=()=>{
   resetBox();$('bs-keep').disabled=true;
   message('Thao tác cắt bị gián đoạn. Kéo lại vùng cần đọc hoặc bấm “Chọn cả ảnh”.');
  };
  $('bs-keep').onclick=()=>{
   const [x,y,w,h]=(box||[0,0,1,1]).map((v,i)=>v*(i%2?image.height:image.width));
   if(w<64||h<20)return message('Vùng đọc quá nhỏ. Kéo lại hoặc chọn cả ảnh.');
   const c=canvas(w,h);c.getContext('2d').drawImage(image,x,y,w,h,0,0,c.width,c.height);
   release(sheets[editing]);sheets[editing]=c;pick();
  };
  // Exclude long, straight table rules from the OCR copy only. The original
  // remains visible for comparison. Keep short strokes such as minus signs.
  function clearRules(ctx,w,h){
   if(w<450||h<300)return;
   const pixels=ctx.getImageData(0,0,w,h),data=pixels.data;
   const marked=[];
   function scan(outer,inner,step,stride){
    const minimum=Math.max(150,Math.floor(inner*.32));
    for(let i=0;i<outer;i++){
     let start=-1;
     for(let j=0,p=4*i*stride;j<=inner;j++,p+=4*step){
      if(j<inner&&data[p]+data[p+1]+data[p+2]<510){
       if(start<0)start=j;
      }else if(start>=0){
       if(j-start>=minimum)marked.push([i*stride+start*step,step,j-start]);
       start=-1;
      }
     }
    }
   }
   scan(h,w,1,w);scan(w,h,w,1);
   if(!marked.length||marked.length>(h+w)*.12)return;
   for(const [offset,step,len] of marked){
    for(let i=0,p=offset*4;i<len;i++,p+=4*step)data[p]=data[p+1]=data[p+2]=255;
   }
   ctx.putImageData(pixels,0,0);
  }
  // Only one WASM worker and one temporary PNG are live at a time.
  async function readSheet(c,tools,signal){
   const k=Math.min(2,Math.max(1,1200/c.width),Math.sqrt(Math.max(pixels,3600000)/(c.width*c.height)));
   const pad=canvas(c.width*k+40,c.height*k+40),ctx=pad.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,pad.width,pad.height);ctx.imageSmoothingQuality='high';
   ctx.drawImage(c,20,20,pad.width-40,pad.height-40);
   clearRules(ctx,pad.width,pad.height);
   const blob=await new Promise(resolve=>pad.toBlob(resolve,'image/png'));release(pad);
   const buf=await blob.arrayBuffer();
   if(signal.aborted)throw Error('cancel');
   const url=URL.createObjectURL(new Blob([tools.core,'\n;',workerCode],{type:'text/javascript'}));
   let job,timer,stopJob;
   try{
    const text=await new Promise((resolve,reject)=>{
     stopJob=()=>reject(Error('stop'));signal.addEventListener('abort',stopJob,{once:true});
     timer=setTimeout(stopJob,120000);
     job=new Worker(url);job.onerror=stopJob;
     job.onmessage=e=>e.data.error?stopJob():resolve(e.data.text||'');
     job.postMessage({wasm:tools.wasm,language:tools.language,png:buf},[buf]);
    });
    const lines=parseLabSheet(text);
    return {lines,text:practice?text:'',header:sheetHeader(text)};
   }finally{
    signal.removeEventListener('abort',stopJob);clearTimeout(timer);job?.terminate();URL.revokeObjectURL(url);
   }
  }
  $('bs-read').onclick=async()=>{
   if(!alive||!sheets.length||abort)return;
   const n=epoch;show('wait','Đọc bảng xét nghiệm');
   abort=new AbortController();const {signal}=abort;
   $('bs-progress').textContent='Đang chuẩn bị bộ đọc tiếng Việt…';
   let tools;
   const timer=setTimeout(()=>{if(valid(n))pick('Tải bộ đọc quá lâu. Kiểm tra mạng và thử lại.')},60000);
   try{tools=await loadTools(signal)}
   catch{if(valid(n))pick('Chưa tải được bộ đọc. Kiểm tra mạng rồi thử lại.');return}
   finally{clearTimeout(timer)}
   const pages=[];
   for(const [i,c] of sheets.entries()){
    if(!valid(n))return;
    $('bs-progress').textContent=`Đang đọc ảnh ${i+1}/${sheets.length} trên thiết bị…`;
    try{pages.push(await readSheet(c,tools,signal))}
    catch{pages.push({lines:[],text:'',failed:true,header:sheetHeader('')})}
   }
   if(valid(n)){stop();review(pages)}
  };
  const chosen=()=>answers.filter(a=>a.check.checked);
  function update(reset=true){
   if(reset)ok.checked=false;
   const n=chosen().length;ok.disabled=!n;
   insert.disabled=!ok.checked||!n;
   insert.textContent=n?'Điền '+n+' chỉ số':'Chưa chọn chỉ số';
  }
  ok.onchange=()=>update(false);
  function review(pages){
   clearAnswers();show('review','Đối chiếu kết quả');
   const names=new Map();
   pages.forEach(p=>p.lines.forEach(l=>names.set(l.label,(names.get(l.label)||0)+1)));
   const dates=new Set(pages.map(p=>p.header.date).filter(Boolean));
   pages.forEach(({lines,text,failed,header},i)=>{
    const section=element('section','bs-section'),title=element('div','bs-between');
    const zoom=element('button','','Phóng to'),proof=element('div','bs-proof');
    zoom.setAttribute('aria-pressed','false');
    zoom.onclick=()=>{
     const big=proof.classList.toggle('bs-large');
     zoom.textContent=big?'Thu nhỏ':'Phóng to';zoom.setAttribute('aria-pressed',String(big));
     proof.scrollLeft=proof.scrollTop=0;
    };
    const sheet=sheets[i];sheet.onclick=null;proof.append(sheet);
    title.append(element('strong','',`Ảnh ${i+1} · ${lines.length} dòng khớp${header.date?' · máy đọc ngày lấy mẫu '+header.date:''}`),zoom);
    section.append(title,proof);
    // Chỉ nhắc, không chặn. Bác sĩ xem ảnh rồi tự quyết định.
    const owner=sheetOwner(header,patient);
    if(owner.alert)section.append(element('p','bs-alert',owner.alert+' Kiểm tra có nhầm phiếu không.'));
    if(dates.size>1)section.append(element('p','bs-alert',header.date?'Ảnh này lấy mẫu ngày '+header.date+', khác ngày với ảnh còn lại.':'Các ảnh khác ngày lấy mẫu.'));
    if(header.other)section.append(element('p','bs-alert','Phiếu này có thể là xét nghiệm nước tiểu hoặc dịch, không phải máu. Kiểm tra trước khi điền.'));
    if(owner.same)section.append(element('p','bs-head','Ảnh có họ tên hoặc mã BN. Ảnh không được lưu, chỉ các dòng đã tích được điền vào phiếu.'));
    if(!lines.length)section.append(element('p','oc-caution',failed?'Không đọc được ảnh này. Chọn lại ảnh hoặc thử quét từng dòng.':'Chưa ghép được chỉ số. Thử cắt sát bảng, xoay ảnh hoặc quét từng dòng.'));
    if(text){
     const more=element('details','bs-raw');
     more.append(element('summary','','Xem toàn bộ chữ đã đọc'),element('p','',text));section.append(more);
    }
    for(const {label,value,raw,warning} of lines){
     const indexes=targets(label),prior=existing[indexes[0]],duplicate=names.get(label)>1;
     // Kết quả mang từ lần hội chẩn trước thì số mới được thay vào, số cũ ghi bên cạnh.
     const old=indexes.length===1&&window.HCForm?.carried?.(prior.value)?prior.value:'';
     const blocked=indexes.length>1||!!prior?.value&&!old||prior?.status==='Không áp dụng';
     const line=element('div','bs-line');line.dataset.label=label;
     const selector=element('label',''),check=make('input'),input=make('input');
     check.type='checkbox';check.autocomplete='off';selector.append(check,element('b','',label));
     input.type='text';input.value=value;input.placeholder='Nhập theo bản gốc';input.autocomplete='off';
     input.spellcheck=false;input.setAttribute('autocorrect','off');input.setAttribute('autocapitalize','off');
     input.setAttribute('aria-label',`Kết quả ${label}, ảnh ${i+1}`);
     line.append(selector,input,element('small','bs-source',raw));
     const notes=[];
     if(old)notes.push('Kết quả cũ: '+old+'. Điền số mới thì số cũ ghi bên cạnh.');
     else if(indexes.length>1||prior?.value)notes.push('Ô đã có kết quả hoặc trùng tên trên phiếu. Giữ nguyên ô cũ.');
     if(!blocked&&duplicate)notes.push('Trùng chỉ số. Chọn một dòng đúng ngày xét nghiệm.');
     if(prior?.status&&prior.status!=='Đã có')notes.push('Kiểm tra lại tình trạng “'+prior.status+'” trên phiếu.');
     if(warning&&!value)notes.push(warning);
     if(value&&!/[a-zA-Z%µμ]/.test(value)&&label!=='INR')notes.push('Chưa thấy đơn vị. Kiểm tra trên phiếu gốc.');
     if(notes.length)line.append(element('small','bs-warning',notes.join(' ')));
     if(warning&&value)line.append(element('small','bs-alert',warning));
     check.disabled=blocked||!value.trim();input.disabled=blocked;
     // Even a syntactically valid number can be wrong when OCR loses a decimal.
     check.checked=false;
     const item={check,input,label,old,idx:indexes[0],approved:null};
     const edited=element('small','bs-warning','Đã sửa. Đối chiếu rồi tích lại dòng này.');
     edited.hidden=true;line.append(edited);
     check.onchange=()=>{
      item.approved=check.checked?input.value:null;
      if(check.checked){
       edited.hidden=true;
       for(const other of answers)if(other!==item&&other.label===label){
        other.check.checked=false;other.approved=null;
       }
      }
      update();
     };
     input.oninput=()=>{
      check.disabled=blocked||!input.value.trim();
      if(check.checked)edited.hidden=false;
      check.checked=false;item.approved=null;
      update();
     };
     answers.push(item);section.append(line);
    }
    $('bs-results').append(section);
   });
   update();
  }
  insert.onclick=()=>{
   const items=chosen();
   if(!alive||!ok.checked||!items.length)return;
   if(items.some(x=>x.check.disabled||!x.input.value.trim()||x.approved!==x.input.value)){
    for(const item of items)if(item.approved!==item.input.value){item.check.checked=false;item.approved=null}
    update();message('Có giá trị đã thay đổi. Kiểm tra và tích lại từng dòng đã sửa.');return;
   }
   const current=[...form.querySelectorAll('[data-details] > .hcf-row')];
   if(!form.isConnected||form.closest('[inert],[hidden]')||form.hasAttribute('aria-busy')||
      group!==form.elements.namedItem('group').value||JSON.stringify(readDetails())!==JSON.stringify(existing)||
      current.some((r,i)=>r!==rows[i]||r.querySelector('[data-value]').disabled)||
      new Set(items.map(x=>norm(x.label))).size!==items.length){
    message('Phiếu đã thay đổi. Đóng và kiểm tra lại trước khi quét.');return;
   }
   // No automatic change to status, dates, existing values or saved records.
   let first;
   for(const item of items){
    const row=rows[item.idx]||addRow({label:item.label});
    const field=row.querySelector('[data-value]');
    field.value=item.input.value.trim()+(item.old?' · trước '+item.old:'');field.dispatchEvent(new Event('input',{bubbles:true}));
    first??=row;
   }
   const checked=form.elements.namedItem('identityConfirmed');
   if(checked?.checked){checked.checked=false;checked.dispatchEvent(new Event('change',{bubbles:true}))}
   close();
   const notice=element('div','oc-done',`Đã điền ${items.length} chỉ số. Chưa lưu phiếu. Kiểm tra lại ngày và tình trạng từng mục.`);
   notice.setAttribute('role','status');first.prepend(notice);first.scrollIntoView({block:'center'});
   form.addEventListener('input',()=>notice.remove(),{once:true});
  };
  document.body.append(dlg);document.body.classList.add('oc-modal');dlg.showModal();pick();
 }
}
