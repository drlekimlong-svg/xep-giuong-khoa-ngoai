-- Hội chẩn ung thư 3.4. Chạy bằng chủ sở hữu sau thiet-lap.sql. Chạy lại được, không đổi phiếu đã có.
-- Chỉ đọc staff và ward_state. Không chuyển dữ liệu từ bản tập huấn.
-- Từ 3.4: bản lưu mỗi ngày và cách lấy lại (cuối tệp), người bệnh ngoài khoa,
-- nhận tên và mã BN mới của sơ đồ giường cho phiếu chưa chốt. App 3.0–3.2 vẫn dùng được.
-- GET hc_v3?id=eq.khoa-ngoai
-- PATCH hc_v3?id=eq.khoa-ngoai&version=eq.N, body {"data": ...}, Prefer: return=representation
-- Mảng trả về rỗng nghĩa là không ghi được. Không thử ghi lại bằng phiên bản mới
-- trước khi người dùng đã đối chiếu thay đổi từ máy khác.
begin;

create schema if not exists private;
grant usage on schema private to authenticated;

create table if not exists public.hc_v3 (
  id text primary key check (id = 'khoa-ngoai'),
  version integer not null default 1 check (version > 0),
  data jsonb not null default '{"seq":1,"cases":[],"sessions":{}}'::jsonb
);
insert into public.hc_v3(id) values ('khoa-ngoai') on conflict (id) do nothing;

-- Nhật ký phiên bản chỉ lưu tài khoản và thời điểm ghi thành công, không sao chép bệnh án.
create table if not exists private.hc_v3_audit (
  version integer primary key,
  actor uuid not null,
  changed_at timestamptz not null default clock_timestamp()
);
alter table private.hc_v3_audit enable row level security;
revoke all on private.hc_v3_audit from public, anon, authenticated, service_role;
-- Nhật ký chỉ do trigger nội bộ ghi. Không cho ứng dụng truy cập trực tiếp,
-- kể cả khi về sau có thêm chính sách cho phép đọc bảng.
drop policy if exists hc_v3_audit_internal on private.hc_v3_audit;
create policy hc_v3_audit_internal on private.hc_v3_audit
  as restrictive for all to public using (false) with check (false);

-- Dòng không có tài khoản là lần chủ dự án khôi phục từ SQL Editor.
alter table private.hc_v3_audit alter column actor drop not null;

-- Bản lưu nội dung: trước lần lưu đầu tiên trong ngày và trước mỗi lần khôi phục, giữ 60 ngày.
-- Có thông tin người bệnh nên nằm trong private, ứng dụng không đọc được.
create table if not exists private.hc_v3_backup (
  version integer primary key,
  day date not null,
  saved_at timestamptz not null default clock_timestamp(),
  data jsonb not null
);
alter table private.hc_v3_backup enable row level security;
revoke all on private.hc_v3_backup from public, anon, authenticated, service_role;
drop policy if exists hc_v3_backup_internal on private.hc_v3_backup;
create policy hc_v3_backup_internal on private.hc_v3_backup
  as restrictive for all to public using (false) with check (false);

create or replace function private.hc_v3_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff s where s.user_id = auth.uid()
      and s.active and not s.must_change and s.role in ('doctor','admin')
  )
$$;
revoke all on function private.hc_v3_allowed() from public, anon, authenticated, service_role;
grant execute on function private.hc_v3_allowed() to authenticated;

-- Không mở quyền đọc cả bảng tài khoản. Tên trùng nhau vẫn có UUID khác nhau.
create or replace function private.hc_v3_team_members()
returns table(user_id uuid, full_name text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, s.full_name from public.staff s
  where (select private.hc_v3_allowed())
    and s.active and not s.must_change and s.role in ('doctor','admin')
  order by s.full_name, s.user_id
$$;
revoke all on function private.hc_v3_team_members() from public, anon, authenticated, service_role;
grant execute on function private.hc_v3_team_members() to authenticated;

-- RPC công khai chạy theo quyền người gọi. Chỉ hàm nội bộ đã kiểm tra vai trò
-- mới truy vấn được danh bạ, kể cả khi có yêu cầu trực tiếp ngoài giao diện.
create or replace function public.hc_v3_team()
returns table(user_id uuid, full_name text)
language sql stable security invoker set search_path = '' as $$
  select t.user_id, t.full_name from private.hc_v3_team_members() t
$$;
revoke all on function public.hc_v3_team() from public, anon, authenticated, service_role;
grant execute on function public.hc_v3_team() to authenticated;

alter table public.hc_v3 enable row level security;
revoke all on public.hc_v3 from public, anon, authenticated, service_role;
grant select, update(data) on public.hc_v3 to authenticated;
drop policy if exists hc_v3_read on public.hc_v3;
drop policy if exists hc_v3_write on public.hc_v3;
create policy hc_v3_read on public.hc_v3 for select to authenticated
  using ((select private.hc_v3_allowed()));
create policy hc_v3_write on public.hc_v3 for update to authenticated
  using ((select private.hc_v3_allowed())) with check ((select private.hc_v3_allowed()));

create or replace function private.hc_v3_day(d text) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  return coalesce(d ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and d::date is not null, false);
exception when invalid_datetime_format or datetime_field_overflow then return false;
end $$;
revoke all on function private.hc_v3_day(text) from public, anon, authenticated, service_role;

-- Bốn thông tin phải khớp giữa phiếu và lượt điều trị trên sơ đồ giường.
create or replace function private.hc_v3_identity(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(p->'id', coalesce(p->>'hisCode',''), coalesce(p->>'admittedAt',''), p->'name')
$$;
revoke all on function private.hc_v3_identity(jsonb) from public, anon, authenticated, service_role;

create or replace function private.hc_v3_keep(old_version integer, old_data jsonb, actor uuid) returns void
language plpgsql set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if actor is null or not exists (select 1 from private.hc_v3_backup b where b.day=today) then
    insert into private.hc_v3_backup(version,day,data) values (old_version,today,old_data);
    delete from private.hc_v3_backup b where b.day < today-60;
  end if;
  insert into private.hc_v3_audit(version,actor) values (old_version+1,actor);
end $$;
revoke all on function private.hc_v3_keep(integer,jsonb,uuid) from public, anon, authenticated, service_role;

create or replace function private.hc_v3_check() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
  snap jsonb := new.data;
  prev jsonb := old.data;
  old_cases jsonb;
  new_cases jsonb;
  team jsonb;
  roster jsonb;
  ward jsonb;
  rec jsonb;
  prior jsonb;
  previous_case jsonb;
  patient jsonb;
  source_patient jsonb;
  note jsonb;
  meeting jsonb;
  old_meeting jsonb;
  day_key text;
  cid text;
  task jsonb;
  identities text[] := array['chairId','chair','scribeId','scribe'];
begin
  select s.role into actor_role from public.staff s
    where s.user_id=actor_id and s.active and not s.must_change and s.role in ('doctor','admin');
  if actor_role is null and actor_id is not null then
    raise exception 'Tài khoản không có quyền ghi hội chẩn.' using errcode='42501';
  end if;
  -- Điều kiện WHERE version=eq.N kiểm soát hai máy cùng ghi. Không cấp UPDATE(id,version).
  if new.id is distinct from old.id or new.version is distinct from old.version then
    raise exception 'Không được tự đổi khóa hoặc phiên bản.' using errcode='42501';
  end if;
  if jsonb_typeof(snap) is distinct from 'object'
     or jsonb_typeof(snap->'cases') is distinct from 'array'
     or jsonb_typeof(snap->'sessions') is distinct from 'object'
     or jsonb_typeof(snap->'seq') is distinct from 'number'
     or (snap - array['cases','sessions','seq']) <> '{}'::jsonb then
    raise exception 'Cấu trúc dữ liệu hội chẩn không hợp lệ.';
  end if;

  -- seq là số phiếu kế tiếp: lớn hơn mọi số đã cấp, không cần liền nhau.
  if snap->>'seq' !~ '^[1-9][0-9]{0,8}$' or exists (
    select 1 from jsonb_array_elements(snap->'cases') c
    where jsonb_typeof(c) is distinct from 'object'
       or jsonb_typeof(c->'id') is distinct from 'number'
       or c->>'id' !~ '^[1-9][0-9]*$' or (c->>'id')::numeric >= (snap->>'seq')::numeric
       or jsonb_typeof(c#>'{patient,id}') is distinct from 'number'
       or c#>>'{patient,id}' !~ '^[1-9][0-9]*$' or (c#>>'{patient,id}')::numeric > 9007199254740991
       or jsonb_typeof(c->'day') is distinct from 'string'
  ) or exists (
    select 1 from jsonb_array_elements(snap->'cases') c group by c->'id' having count(*) > 1
  ) or exists (
    select 1 from jsonb_array_elements(snap->'cases') c
    group by c#>'{patient,id}', coalesce(c#>>'{patient,hisCode}',''),
      coalesce(c#>>'{patient,admittedAt}',''), c->'day' having count(*) > 1
  ) then
    raise exception 'Số thứ tự, mã phiếu hoặc lượt hội chẩn bị trùng hay không hợp lệ.';
  end if;
  if actor_id is null then
    -- Chủ dự án lấy lại bản lưu từ SQL Editor. RLS đã chặn mọi yêu cầu qua ứng dụng không có tài khoản.
    -- Giữ số thứ tự lớn hơn để không cấp lại số của phiếu đã có.
    new.data := jsonb_set(snap,'{seq}',to_jsonb(greatest((snap->>'seq')::integer,(prev->>'seq')::integer)));
    perform private.hc_v3_keep(old.version,prev,null);
    new.version := old.version + 1;
    return new;
  end if;
  select coalesce(jsonb_object_agg(c->>'id',c),'{}') into old_cases from jsonb_array_elements(prev->'cases') c;
  select coalesce(jsonb_object_agg(c->>'id',c),'{}') into new_cases from jsonb_array_elements(snap->'cases') c;
  if exists (select 1 from jsonb_object_keys(old_cases) k where not (new_cases ? k)) then
    raise exception 'Không thể xóa phiếu hội chẩn.';
  end if;
  if (snap->>'seq')::integer < (prev->>'seq')::integer then
    raise exception 'Số thứ tự phiếu không được lùi.';
  end if;
  select jsonb_object_agg(t.user_id::text,t.full_name) into team from public.hc_v3_team() t;

  -- Không làm hỏng các buổi cũ khi một tài khoản sau đó bị khóa hoặc đổi tên.
  for day_key,old_meeting in select * from jsonb_each(prev->'sessions') loop
    meeting := snap->'sessions'->day_key;
    if meeting is not distinct from old_meeting then continue; end if;
    if meeting->'chairId' is distinct from old_meeting->'chairId'
       and actor_role<>'admin' and actor_id::text is distinct from old_meeting->>'chairId' then
      raise exception 'Chỉ chủ trì hiện tại hoặc quản trị viên được thay chủ trì hoặc dời phiên.' using errcode='42501';
    end if;
    if exists (select 1 from jsonb_array_elements(prev->'cases') c
               where c->>'day'=day_key and c#>'{note,final}'='true'::jsonb)
       and exists (select 1 from unnest(identities) k where meeting->k is distinct from old_meeting->k) then
      raise exception 'Không thể đổi chủ trì hoặc thư ký sau khi chốt ca.';
    end if;
  end loop;
  for day_key,meeting in select * from jsonb_each(snap->'sessions') loop
    if meeting is not distinct from prev->'sessions'->day_key then continue; end if;
    if not private.hc_v3_day(day_key) or jsonb_typeof(meeting) is distinct from 'object'
       or coalesce(meeting->>'time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or jsonb_typeof(meeting->'duration') is distinct from 'number'
       or meeting->>'duration' !~ '^[0-9]+$' or (meeting->>'duration')::numeric not between 10 and 240
       or not (meeting ?& identities) or meeting->>'chairId' is not distinct from meeting->>'scribeId'
       -- Tên tài khoản có thể được sửa sau khi lập buổi, nên chỉ so khi chủ trì hoặc thư ký vừa đổi.
       or exists (select 1 from unnest(identities) k where meeting->k is distinct from prev#>array['sessions',day_key,k])
         and (team->>(meeting->>'chairId') is null or team->>(meeting->>'scribeId') is null
          or meeting->'chair' is distinct from team->(meeting->>'chairId')
          or meeting->'scribe' is distinct from team->(meeting->>'scribeId')) then
      raise exception 'Chọn ngày họp cùng hai tài khoản hợp lệ, khác nhau cho chủ trì và thư ký.';
    end if;
  end loop;

  -- Kiểm tra từng phiếu thay đổi. Cho phép đổi thứ tự trình ca mà không thay đổi nội dung.
  for cid,rec in select * from jsonb_each(new_cases) loop
    prior := old_cases->cid;
    if prior is not distinct from rec then continue; end if;
    day_key := rec->>'day';
    patient := rec->'patient';
    note := rec->'note';
    if prior#>'{note,final}' = 'true'::jsonb then
      -- So sánh nguyên phiếu, trừ đúng cờ done của từng việc theo thứ tự.
      if (rec #- '{note,tasks}') is distinct from (prior #- '{note,tasks}')
         or jsonb_typeof(note->'tasks') is distinct from 'array'
         or jsonb_array_length(note->'tasks') <> jsonb_array_length(prior#>'{note,tasks}')
         or exists (
           select 1 from jsonb_array_elements(note->'tasks') with ordinality as x(t,i)
           where jsonb_typeof(t) is distinct from 'object'
              or (t ? 'done' and jsonb_typeof(t->'done') <> 'boolean')
              or (t-'done') is distinct from (((prior#>'{note,tasks}')->(i::integer-1))-'done')
         ) then
        raise exception 'Phiếu đã chốt chỉ cho phép cập nhật trạng thái hoàn thành từng việc.';
      end if;
      continue;
    end if;
    if not private.hc_v3_day(day_key) or coalesce(rec->>'status','') not in ('ready','waiting','draft')
       or jsonb_typeof(rec->'details') is distinct from 'array'
       or (rec->>'status'<>'draft' and (jsonb_typeof(rec->'question') is distinct from 'string'
            or btrim(rec->>'question')=''))
       or rec ? 'sample' or patient ? 'sample' then
      raise exception 'Kiểm tra ngày, câu hỏi, trạng thái và chi tiết phiếu.';
    end if;
    if exists (select 1 from jsonb_array_elements(rec->'details') d
      where jsonb_typeof(d)<>'object' or (coalesce(d->>'due','')<>'' and not private.hc_v3_day(d->>'due'))) then
      raise exception 'Thông tin bổ sung hoặc ngày dự kiến không hợp lệ.';
    end if;
    if rec ? 'previousId' then
      previous_case := new_cases->(rec->>'previousId');
      if jsonb_typeof(rec->'previousId') is distinct from 'number'
         or old_cases->(rec->>'previousId') is null
         or previous_case#>'{note,final}' is distinct from 'true'::jsonb
         or previous_case->>'day' >= day_key then
        raise exception 'Phiếu hội chẩn lại cần tham chiếu lần trước đã chốt, trước ngày đang chọn.';
      end if;
    else
      previous_case := null;
    end if;
    if prior is not null and (rec->'previousId' is distinct from prior->'previousId')
       and (prior ? 'previousId' or previous_case#>>'{note,nextDay}' is distinct from day_key) then
      raise exception 'Không được thay đổi liên kết với lần hội chẩn trước.';
    end if;
    -- Tên tài khoản tạo phiếu không phải tên bác sĩ trình ca do khoa phân công.
    -- Phiếu tự sinh cho lần sau có thể kế thừa người đề xuất của lần trước.
    if prior is not null then
      if rec->'requestedBy' is distinct from prior->'requestedBy'
         or rec->'requestedByName' is distinct from prior->'requestedByName' then
        raise exception 'Không được đổi người đề xuất.' using errcode='42501';
      end if;
    elsif rec ?| array['requestedBy','requestedByName'] then
      if (rec->>'requestedBy' is distinct from actor_id::text
          or rec->'requestedByName' is distinct from team->(actor_id::text))
         and (previous_case is null or rec->'requestedBy' is distinct from previous_case->'requestedBy'
          or rec->'requestedByName' is distinct from previous_case->'requestedByName') then
        raise exception 'Sai tài khoản đề xuất hội chẩn.' using errcode='42501';
      end if;
    end if;
    source_patient := coalesce(prior->'patient',previous_case->'patient');
    if source_patient is null
       or private.hc_v3_identity(source_patient) is distinct from private.hc_v3_identity(patient) then
      if (patient->>'id')::numeric >= 1000000000000 then
        -- Người bệnh ngoài khoa (phòng khám, khoa khác) không có trên sơ đồ giường.
        -- App cấp số từ 10^12 trở lên nên không trùng số hồ sơ của sơ đồ.
        if coalesce(btrim(patient->>'name'),'')='' or coalesce(btrim(patient->>'from'),'')='' then
          raise exception 'Người bệnh ngoài khoa cần có họ tên và nơi gửi.';
        end if;
      else
        if roster is null then
          select w.data into ward from public.ward_state w where w.id='khoa-ngoai';
          if ward is null or coalesce(ward->>'sample','false')<>'false' then
            raise exception 'Cần sơ đồ khoa đang hoạt động, không dùng dữ liệu mẫu.';
          end if;
          select coalesce(jsonb_object_agg(p->>'id',p),'{}') into roster
          from jsonb_array_elements(coalesce(ward->'patients','[]') || coalesce(ward->'discharged','[]')) p;
        end if;
        source_patient := roster->(patient->>'id');
        if source_patient is null or source_patient->>'note' = 'dữ liệu mẫu' then
          raise exception 'Không có lượt điều trị phù hợp trên sơ đồ khoa.';
        end if;
        if private.hc_v3_identity(source_patient) is distinct from private.hc_v3_identity(patient) then
          raise exception 'Thông tin người bệnh không khớp với lượt điều trị trên sơ đồ khoa.';
        end if;
      end if;
    end if;
    -- Sửa phiếu và nối với lần trước chỉ trong cùng một người: cùng số hồ sơ hoặc cùng mã BN.
    if exists (
      select 1 from (values (prior->'patient'),(previous_case->'patient')) src(p)
      where p is not null and p->'id' is distinct from patient->'id'
        and (coalesce(p->>'hisCode','')='' or p->>'hisCode' is distinct from patient->>'hisCode')
    ) then
      raise exception 'Thông tin người bệnh không khớp với phiếu đã có.';
    end if;

    if note is null then continue; end if;
    if note is distinct from prior->'note' and note ? 'recordedBy'
       and note->>'recordedBy' is distinct from actor_id::text then
      raise exception 'Sai tài khoản ghi hội chẩn.' using errcode='42501';
    end if;
    if jsonb_typeof(note) is distinct from 'object'
       or jsonb_typeof(note->'final') is distinct from 'boolean'
       or jsonb_typeof(note->'tasks') is distinct from 'array'
       or (coalesce(note->>'nextDay','')<>'' and not private.hc_v3_day(note->>'nextDay'))
       or exists (select 1 from jsonb_array_elements(note->'tasks') t
                  where jsonb_typeof(t)<>'object' or
                    (coalesce(t->>'due','')<>'' and not private.hc_v3_day(t->>'due'))) then
      raise exception 'Kiểm tra dữ liệu ghi nhận hội chẩn.';
    end if;
    if note->'final'<>'true'::jsonb then continue; end if;
    meeting := snap->'sessions'->day_key;
    old_meeting := prev->'sessions'->day_key;
    -- Tên, mã BN mới của sơ đồ giường được nhận cả lúc chốt, đã đối chiếu ở trên.
    if prior is null or (prior-'note'-'patient') is distinct from (rec-'note'-'patient') or rec->>'status'='draft'
       or actor_id::text is distinct from meeting->>'chairId'
       or team->>(meeting->>'chairId') is null or team->>(meeting->>'scribeId') is null
       or exists (select 1 from unnest(identities) k
                  where meeting->k is distinct from old_meeting->k or meeting->k is distinct from note->k) then
      raise exception 'Chỉ chủ trì phiên đã lưu được chốt phiếu đã đăng ký. Kiểm tra lại chủ trì và thư ký.' using errcode='42501';
    end if;
    if coalesce(note->>'outcome','') not in ('agreed','review','deferred')
       or (note->>'outcome'='deferred' and
         (jsonb_typeof(note->'plan') is distinct from 'string'
          or btrim(note->>'plan')='' or coalesce(note->>'conclusion','')<>''))
       or (note->>'outcome'<>'deferred' and
           (jsonb_typeof(note->'conclusion') is distinct from 'string' or btrim(note->>'conclusion')=''))
       or ((note->>'outcome'<>'agreed' or coalesce(note->>'nextDay','')<>'') and
           (not private.hc_v3_day(note->>'nextDay') or note->>'nextDay'<=day_key or not exists (
              select 1 from jsonb_array_elements(snap->'cases') f
                where f->'previousId'=rec->'id' and f->>'day'=note->>'nextDay'
                  and f->>'status' in ('ready','waiting')
           ))) then
      raise exception 'Cần kết luận hoặc lý do chuyển phiên và phiếu hẹn đúng ngày nếu có.';
    end if;
    for task in select value from jsonb_array_elements(note->'tasks') loop
      if jsonb_typeof(task) is distinct from 'object'
         or jsonb_typeof(task->'text') is distinct from 'string'
         or jsonb_typeof(task->'who') is distinct from 'string'
         or btrim(task->>'text')='' or btrim(task->>'who')=''
         or not private.hc_v3_day(task->>'due') or task->>'due'<day_key
         or (task ? 'done' and jsonb_typeof(task->'done')<>'boolean') then
        raise exception 'Việc cần làm phải có nội dung, người phụ trách và hạn từ ngày họp trở đi.';
      end if;
    end loop;
  end loop;

  perform private.hc_v3_keep(old.version,prev,actor_id);
  new.version := old.version + 1;
  return new;
end $$;
revoke all on function private.hc_v3_check() from public, anon, authenticated, service_role;
drop trigger if exists hc_v3_before_write on public.hc_v3;
create trigger hc_v3_before_write before update on public.hc_v3
  for each row execute function private.hc_v3_check();
notify pgrst, 'reload schema';
commit;

-- ============================================================================
-- LẤY LẠI NỘI DUNG HỘI CHẨN CỦA MỘT NGÀY TRƯỚC (chủ dự án, trong SQL Editor)
-- 1. Xem các bản lưu. Mỗi bản là nội dung TRƯỚC lần lưu đầu tiên của ngày đó.
--      select version, day, saved_at, jsonb_array_length(data->'cases') as so_phieu
--      from private.hc_v3_backup order by version desc;
-- 2. Lấy lại bản có version = N. Bản đang dùng được lưu thêm một dòng trước khi thay,
--    nên lấy nhầm thì làm lại bước 1 và 2 với dòng mới nhất.
--      update public.hc_v3 h set data = b.data
--      from private.hc_v3_backup b where h.id = 'khoa-ngoai' and b.version = N;
-- 3. Báo các bác sĩ tải lại trang.
-- ============================================================================
