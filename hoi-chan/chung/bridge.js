// Internal to the ward app. Never merge HC contents into ward_state or backups.
var hcView = null, hcOwner = '', hcRevision = 0, hcBusy = false, hcTicket = 0;
function hcPracticeURL(){
  return (/\/phien-ban\/[^/]+\/[^/]+$/.test(location.pathname)?'../../':'')+'hoi-chan/quet-chu.html';
}
function hcAllowed() {
  return !!(cloud && !DEMO && session && session.uid && !session.mustChange && remoteVersion &&
    !state.sample && $('login').hidden && (session.role === 'doctor' || session.role === 'admin'));
}
function hcButtons(){
  $('hc-open').hidden=!hcAllowed();
  $('hc-practice').hidden=!DEMO;
  if(DEMO)$('hc-practice').href=hcPracticeURL();
}
function hcRelease(){
  window.hcScan?.close();
  hcTicket++;
  hcBusy = false;
  if (hcView) hcView.dispose();
  hcView=null;hcOwner='';hcRevision=0;
  $('hc-root').hidden=true;
  $('hc-root').textContent='';
  document.body.classList.remove('hc-active');
  $('hc-open').disabled=false;
}
function hcVisible(){return !!($('hc-root')&&!$('hc-root').hidden);}
function hcInactive(reason){
  hcRelease();
  showModal(mhead('Hội chẩn ung thư')+'<div class="mbody"><p>'+esc(reason)+'</p>'+
    '<p class="hint" style="margin:12px 0">Sơ đồ giường vẫn dùng bình thường. Không ghi phiếu thật vào bản tập huấn.</p>'+
    '<a target="_blank" rel="noopener noreferrer" href="'+hcPracticeURL()+'">Mở bản tập huấn với ca giả</a></div>'+
    '<div class="mfoot"><button class="btn" data-act="close">Đóng</button><button class="btn primary" data-act="hcHome">Thử lại</button></div>');
}
function hcTable(){
  return '/rest/v1/hc_v3?id=eq.'+encodeURIComponent(WARD_ID)+'&select=id,version,data';
}
function hcValidRow(row){
  if(!row || row.id!==WARD_ID || !Number.isSafeInteger(row.version)||row.version<1||!row.data)return false;
  var d=row.data,day=/^\d{4}-\d{2}-\d{2}$/;
  if(!Number.isSafeInteger(d.seq)||!Array.isArray(d.cases)||!d.sessions||Array.isArray(d.sessions))return false;
  if(!Object.keys(d.sessions).every(function(k){
    var s=d.sessions[k];
    return day.test(k)&&s&&Number.isInteger(s.duration)&&/^\d\d:\d\d$/.test(s.time);
  }))return false;
  return d.cases.every(function(c){
    return c&&Number.isSafeInteger(c.id)&&c.patient&&Number.isSafeInteger(c.patient.id)&&
      day.test(c.day)&&Array.isArray(c.details)&&c.details.every(function(r){return r&&(!r.due||day.test(r.due));})&&
      (!c.note||((!c.note.nextDay||day.test(c.note.nextDay))&&Array.isArray(c.note.tasks)&&c.note.tasks.every(function(t){return t&&(!t.due||day.test(t.due));})));
  });
}
function hcLaunch(pid,day,chosen){
  if(hcBusy||!hcAllowed())return;
  if(dirty||pushing){toast('Đang lưu sơ đồ. Vui lòng chờ lưu xong rồi mở hội chẩn.');return;}
  var owner=session.uid,token=++hcTicket;
  var start=pid?patientById(pid):null;
  var patientKey=start?JSON.stringify([start.id,start.hisCode,start.admittedAt,start.name]):null;
  function alive(){return token===hcTicket&&hcAllowed()&&session.uid===owner;}
  function problem(err){
    if(!alive())return;
    if(err.auth){signOut('Phiên đăng nhập đã hết hạn.');return;}
    if(err.status===403){hcInactive('Tài khoản không còn quyền hội chẩn. Vui lòng kiểm tra lại phân quyền.');return;}
    hcInactive(err.status===404?'Bảng hội chẩn chưa được kích hoạt trên máy chủ. Quản trị viên cần thiết lập phần hội chẩn trên Supabase.':'Chưa tải được phiên hội chẩn. Kiểm tra kết nối rồi thử lại.');
  }
  hcBusy=true;
  $('hc-open').disabled=true;
  if(hcView){hcView.dispose();hcView=null;}
  closeModal();
  toast('Đang mở hội chẩn…');
  Promise.all([api('GET',hcTable()),api('POST','/rest/v1/rpc/hc_v3_team',{})]).then(function(results){
    if(!alive())return;
    var row=(results[0]||[])[0],team=results[1],p=pid?patientById(pid):null;
    if(!hcValidRow(row)||!Array.isArray(team)||!team.some(function(t){return t.user_id===owner;})){
      hcInactive('Máy chủ chưa cấp quyền hoặc dữ liệu hội chẩn chưa sẵn sàng.');return;
    }
    if(pid&&(!p||JSON.stringify([p.id,p.hisCode,p.admittedAt,p.name])!==patientKey)){
      toast('Hồ sơ đã thay đổi. Hãy chọn lại người bệnh trên giường.');return;
    }
    hcOwner=owner;hcRevision=row.version;
    function saveHC(expected,data){
      if(!alive()||hcOwner!==owner||expected!==hcRevision)return Promise.resolve(null);
      return api('PATCH',hcTable()+'&version=eq.'+expected,{data:data},{Prefer:'return=representation'}).then(function(rows){
        if(!alive())return null;
        var result=(rows||[])[0];
        if(!hcValidRow(result)||result.version!==expected+1){
          alert('Chưa xác nhận lưu. Có thể một máy khác đã cập nhật phiếu. Quay lại và bấm Tải lại dữ liệu để đối chiếu trước khi nhập tiếp.');
          return null;
        }
        hcRevision=result.version;
        return result;
      }).catch(function(err){
        if(!alive())return null;
        if(err.auth){signOut('Phiên đăng nhập đã hết hạn.');return null;}
        if(err.status===403){
          alert('Máy chủ từ chối thay đổi. Hãy kiểm tra lại vai trò, người chủ trì và trạng thái phiếu.');return null;
        }
        alert(err.network?'Mất kết nối nên chưa xác nhận được lần lưu. Nội dung vẫn ở trên màn hình. Kiểm tra mạng rồi thử lại.':
          'Máy chủ chưa nhận thay đổi. Kiểm tra lại ngày họp, thông tin người bệnh, phân công và phiên bản mới nhất.');
        return null;
      });
    }
    hcView=window.ABConference({
      live:{team:team,row:row,uid:owner,name:session.name,ward:function(){return state;},write:saveHC,
        back:function(id){hcRelease();render();if(id&&patientById(id))openPatient(id);},
        reload:function(d,id){hcLaunch(null,d,id);}},
      $:$,esc:esc,today:today,addDays:addDays,weekday:weekday,fmtDate:fmtDate,fold:fold,pad:pad,nowStamp:nowStamp,
      GENDER:GENDER,patientById:patientById,toast:toast
    });
    if($('hoa'))hoaHide(true);
    $('toast').hidden=true;
    if(pid)hcView.patient(pid);else hcView.resume(day,chosen);
  }).catch(problem).then(function(){
    if(token===hcTicket){hcBusy=false;$('hc-open').disabled=false;}
  });
}
// Revoke the active view on logout, browser restore or role changes. Do not
// poll the full conference store in the background or overwrite an open form.
window.addEventListener('pagehide',hcRelease);
window.addEventListener('storage',function(e){
  if((!hcView&&!hcBusy)||!cloud||!session||e.key!==SESSION_KEY)return;
  var next;
  try{next=JSON.parse(e.newValue);}catch(_){}
  if(!next||next.uid!==session.uid||next.mustChange||
    (next.role&&next.role!==session.role)){hcRelease();location.reload();}
});
function hcVerifyAccess(){
  if(!hcView)return;
  if(!hcAllowed()){hcRelease();return;}
  if(document.hidden)return;
  var token=hcTicket;
  api('GET','/rest/v1/hc_v3?id=eq.'+encodeURIComponent(WARD_ID)+'&select=version').then(function(rows){
    if(token!==hcTicket||!hcView)return;
    if(!rows||!rows.length){hcInactive('Quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.');return;}
    var status=$('hc-status');
    if(status&&rows[0].version>hcRevision)status.textContent='Có thay đổi từ máy khác. Tải lại sau khi kiểm tra phần đang nhập.';
  }).catch(function(err){
    if(token!==hcTicket)return;
    if(err.auth)signOut('Phiên đăng nhập đã hết hạn.');
    else if(err.status===403)hcInactive('Tài khoản không còn quyền hội chẩn.');
  });
}
setInterval(hcVerifyAccess,30000);
document.addEventListener('visibilitychange',hcVerifyAccess);
