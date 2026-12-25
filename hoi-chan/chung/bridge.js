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
  if(window.hcScan)window.hcScan.close();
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
// Câu trả lời tiếng Việt của máy chủ nói đúng chỗ sai, hiện nguyên văn. Câu tiếng Anh của hệ thống thì không.
function hcReason(err,fallback){
  return /[à-ỹđ]/i.test(err.message||'')&&!err.network?err.message:fallback;
}
function hcLaunch(pid){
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
  function load(){
    return Promise.all([api('GET',hcTable()),api('POST','/rest/v1/rpc/hc_v3_team',{})]).then(function(results){
      var row=(results[0]||[])[0],team=results[1];
      return hcValidRow(row)&&Array.isArray(team)&&team.some(function(t){return t.user_id===owner;})?{row:row,team:team}:null;
    });
  }
  load().then(function(got){
    if(!alive())return;
    var p=pid?patientById(pid):null;
    if(!got){hcInactive('Máy chủ chưa cấp quyền hoặc dữ liệu hội chẩn chưa sẵn sàng.');return;}
    var row=got.row;
    if(pid&&(!p||JSON.stringify([p.id,p.hisCode,p.admittedAt,p.name])!==patientKey)){
      toast('Hồ sơ đã thay đổi. Hãy chọn lại người bệnh trên giường.');return;
    }
    hcOwner=owner;hcRevision=row.version;
    // Đọc lại bản mới nhất khi bấm Tải lại hoặc sắp mở một biểu mẫu. Lỗi mạng thì dùng tiếp bản đang có.
    function pull(quiet){
      return load().then(function(fresh){
        if(!alive())return null;
        if(!fresh){hcInactive('Máy chủ chưa cấp quyền hoặc dữ liệu hội chẩn chưa sẵn sàng.');return null;}
        hcRevision=fresh.row.version;
        return fresh;
      }).catch(function(err){
        if(!alive())return null;
        if(err.auth||err.status===403)problem(err);
        else if(!quiet)alert('Chưa tải được dữ liệu mới. Kiểm tra mạng rồi thử lại.');
        return null;
      });
    }
    // {row, saved:true} đã lưu · {row} máy khác lưu trước, kèm bản mới nhất để ghép · {network:true} chưa rõ · null đã báo lý do
    function saveHC(expected,data){
      if(!alive()||hcOwner!==owner)return Promise.resolve(null);
      return api('PATCH',hcTable()+'&version=eq.'+expected,{data:data},{Prefer:'return=representation'}).then(function(rows){
        if(!alive())return null;
        var result=(rows||[])[0];
        if(hcValidRow(result)&&result.version===expected+1){
          hcRevision=result.version;
          return {row:result,saved:true};
        }
        return api('GET',hcTable()).then(function(latest){
          if(!alive())return null;
          if(!hcValidRow((latest||[])[0])){hcInactive('Quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.');return null;}
          return {row:latest[0]};
        });
      }).catch(function(err){
        if(!alive())return null;
        if(err.auth){signOut('Phiên đăng nhập đã hết hạn.');return null;}
        if(err.network||err.status>=500){
          alert('Mất kết nối nên chưa xác nhận được lần lưu. Nội dung vẫn ở trên màn hình. Kiểm tra mạng rồi bấm lưu lại.');
          return {network:true};
        }
        alert('Chưa lưu được. '+hcReason(err,'Kiểm tra lại vai trò, ngày họp, người chủ trì và trạng thái phiếu.')+'\nNội dung vẫn ở trên màn hình.');
        return null;
      });
    }
    hcView=window.ABConference({
      live:{team:got.team,row:row,uid:owner,name:session.name,ward:function(){return state;},write:saveHC,pull:pull,
        back:function(id){hcRelease();render();if(id&&patientById(id))openPatient(id);}},
      $:$,esc:esc,today:today,addDays:addDays,weekday:weekday,fmtDate:fmtDate,fold:fold,pad:pad,nowStamp:nowStamp,
      GENDER:GENDER,patientById:patientById,toast:toast
    });
    if($('hoa'))hoaHide(true);
    $('toast').hidden=true;
    if(pid)hcView.patient(pid);else hcView.open();
  }).catch(problem).then(function(){
    if(token===hcTicket){hcBusy=false;$('hc-open').disabled=false;}
  });
}
// Revoke the active view on logout, browser restore or role changes. Do not
// poll the full conference store in the background or overwrite an open form.
// Lỡ vuốt quay lại rồi mở lại trang (trình duyệt giữ nguyên trang): giữ phiếu đang gõ nếu vẫn là tài khoản đó.
window.addEventListener('pagehide',function(e){if(!e.persisted)hcRelease();});
window.addEventListener('pageshow',function(e){
  if(!e.persisted||(!hcView&&!hcBusy))return;
  var kept=null;
  try{kept=JSON.parse(localStorage.getItem(SESSION_KEY));}catch(_){}
  if(!kept||!session||kept.uid!==session.uid){hcRelease();location.reload();return;}
  hcVerifyAccess();
});
window.addEventListener('storage',function(e){
  if(!cloud||!session||e.key!==SESSION_KEY)return;
  var next,old;
  try{next=JSON.parse(e.newValue);old=JSON.parse(e.oldValue);}catch(_){}
  // Chỉ theo phiên của chính tài khoản này. Người khác đăng nhập, gia hạn hay đăng xuất ở thẻ khác thì không đụng.
  if((next||old||session).uid!==session.uid)return;
  if(!next||(hcView||hcBusy)&&(next.mustChange||(next.role&&next.role!==session.role))){hcRelease();location.reload();}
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
    if(status&&rows[0].version>hcRevision)status.textContent='Có thay đổi từ máy khác. Đang nhập thì cứ lưu, app tự ghép.';
  }).catch(function(err){
    if(token!==hcTicket)return;
    if(err.auth)signOut('Phiên đăng nhập đã hết hạn.');
    else if(err.status===403)hcInactive('Tài khoản không còn quyền hội chẩn.');
  });
}
setInterval(hcVerifyAccess,30000);
document.addEventListener('visibilitychange',hcVerifyAccess);
