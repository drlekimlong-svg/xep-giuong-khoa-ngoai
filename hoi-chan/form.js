/* Phiếu đăng ký. Dữ liệu chỉ được chuyển cho ứng dụng qua save(). */
(function () {
  'use strict';

  const templates = {
    'Tiêu hóa': [
      ['Vị trí tổn thương', 'Cơ quan, đoạn, mốc giải phẫu'],
      ['Nội soi', 'Ngày soi, vị trí, mô tả chính', true],
      ['Giải phẫu bệnh', 'Vị trí lấy mẫu và kết quả', true],
      ['CT / MRI', 'Ngày chụp, phát hiện chính', true]
    ],
    'Gan mật': [
      ['Vị trí tổn thương', 'Phân thùy gan, đường mật…'],
      ['Bệnh gan nền', 'Tiền sử và tình trạng hiện tại'],
      ['CT / MRI', 'Số lượng, kích thước, vị trí', true],
      ['Phim gốc', 'Nơi chụp và ngày chụp', true],
      ['Xét nghiệm', 'Kết quả liên quan và ngày làm', true]
    ],
    'U tuyến giáp': [
      ['Nhân cần bàn', 'Bên, vị trí, kích thước'],
      ['Siêu âm tuyến giáp', 'Đặc điểm nhân và phân loại trên phiếu', true],
      ['Tế bào học', 'Vị trí lấy mẫu và kết quả', true],
      ['Hạch cổ', 'Vị trí và mô tả trên siêu âm', true]
    ]
  };
  const groups = Object.keys(templates);
  const states = ['Đã có', 'Đang chờ', 'Chưa có', 'Không áp dụng'];
  const reasons = ['Đối chiếu kết quả', 'Đọc lại phim', 'Xác định giai đoạn', 'Hướng điều trị', 'Trước mổ', 'Sau mổ', 'Ý kiến chuyên khoa', 'Hội chẩn lại'];
  const extra = {
    'Tiêu hóa': ['CEA', 'MRI vùng chậu', 'Giai đoạn', 'Điều trị trước đó'],
    'Gan mật': ['Số lượng và kích thước u', 'Chức năng gan', 'AFP', 'Mạch máu', 'Tổn thương ngoài gan'],
    'U tuyến giáp': ['TI-RADS và hệ thống sử dụng', 'Bethesda', 'Chức năng tuyến giáp', 'Phẫu thuật trước đó', 'Giải phẫu bệnh']
  };
  // Kết quả mang từ lần hội chẩn trước, chưa phải kết quả mới (xem follow() trong app.js).
  const carried = value => /\(theo phiếu hội chẩn [\d/]+\)$/.test(value || '') && !/ · trước /.test(value);
  // Mục mô tả, không phải kết quả có ngày làm.
  const plainLabels = Object.values(templates).flat().filter(item => !item[2]).map(item => item[0]);
  const pending = status => status === 'Đang chờ' || status === 'Chưa có';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const options = (values, active) => values.map(value =>
    `<option value="${escape(value)}"${active === value ? ' selected' : ''}>${escape(value)}</option>`).join('');

  function sample(group) {
    const result = (label, value, status = 'Đã có') => ({label, value, status, due: ''});
    if (group === 'Gan mật') return {
      group, disease: 'U gan', reason: 'Đọc lại phim',
      summary: 'Hai lần chụp tại hai cơ sở ghi nhận kích thước tổn thương khác nhau. Hiện có phim CT và báo cáo MRI.',
      question: 'Hai báo cáo có mô tả cùng một tổn thương gan không? Kích thước có thay đổi giữa hai lần chụp không?',
      wish: 'Mong hạn chế đi lại giữa các cơ sở.',
      details: [
        {label: 'Vị trí tổn thương', value: 'Gan phải, phân thùy sau'},
        result('CT / MRI', 'CT mô tả tổn thương 25 mm, báo cáo MRI ghi 29 mm.'),
        result('Phim gốc', 'Đã liên hệ cơ sở ngoài để lấy phim MRI.', 'Đang chờ')
      ]
    };
    if (group === 'U tuyến giáp') return {
      group, disease: 'Nhân giáp thùy phải', reason: 'Đối chiếu kết quả',
      summary: 'Siêu âm ghi nhận hai nhân ở thùy phải. Phiếu tế bào học chỉ ghi bên phải. Đã có sơ đồ chọc hút.',
      question: 'Mẫu tế bào học được lấy từ nhân nào trong hai nhân giáp bên phải?',
      wish: 'Muốn được giải thích vì sao cần đối chiếu hai kết quả.',
      details: [
        {label: 'Nhân cần bàn', value: 'Hai nhân ở thùy phải'},
        result('Siêu âm tuyến giáp', 'Nhân cực trên 12 mm, nhân cực dưới 18 mm.'),
        result('Tế bào học', 'Có phiếu kết quả và sơ đồ vị trí lấy mẫu.')
      ]
    };
    return {
      group: 'Tiêu hóa', disease: 'U trực tràng', reason: 'Đối chiếu kết quả',
      summary: 'Nội soi và MRI mô tả vị trí u trực tràng khác nhau. Đã có phim gốc và báo cáo đọc lại.',
      question: 'Vị trí u trên MRI và nội soi có phù hợp với nhau không? Sự khác biệt này có làm thay đổi kế hoạch điều trị?',
      wish: 'Muốn trao đổi với gia đình trước khi quyết định.',
      details: [
        {label: 'Vị trí tổn thương', value: 'Trực tràng'},
        result('Nội soi', 'Bờ dưới u cách rìa hậu môn 7 cm.'),
        result('CT / MRI', 'MRI mô tả bờ dưới u cách rìa hậu môn 9 cm.')
      ]
    };
  }

  function mount(el, initial, {save, cancel, minDay = '', doctors = [], live = false, sameName = false, places = null, lookup = null, note = ''}) {
    const p = initial.patient || {};
    // Người bệnh ngoài khoa: có danh sách nơi gửi thì họ tên, năm sinh, mã BN nhập ngay trên phiếu.
    const outside = !!places;
    const again = !!(initial.previousId || initial.previousText);
    const editing = initial.status === 'ready' || initial.status === 'waiting';
    let group = groups.includes(initial.group) ? initial.group : groups[0];
    const doctor = initial.doctor || p.doctor || '';
    const roster = [...new Set([doctor, ...doctors].filter(Boolean))];
    const hisCode = String(p.hisCode ?? '').trim();
    const admittedAt = String(p.admittedAt ?? '').replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$3/$2/$1');
    const identity = [live ? '' : hisCode, p.gender === 'M' ? 'Nam' : p.gender === 'F' ? 'Nữ' : '', p.yob,
      p.room && 'P. ' + p.room, p.bed && 'Giường ' + p.bed].filter(Boolean).join(' · ');
    let shown = {disease: initial.disease ?? p.dx ?? '', details: initial.details || []};
    let changed = false, saving = false;

    el.innerHTML = `<form class="hcf" autocomplete="off" novalidate>
      <div class="hcf-intro">
        <h2>${again ? 'Hội chẩn lại' : editing ? 'Cập nhật phiếu hội chẩn' : 'Đăng ký hội chẩn'}</h2>
        ${outside ? '<div>Người bệnh ngoài khoa</div>' : `<div><strong>${escape(p.name)}</strong> <span>${escape(identity)}</span></div>`}
      </div>
      ${note ? `<div class="hcf-caution">${escape(note)}</div>` : ''}
      ${outside ? `<div class="hcf-identity hcf-outside">
        <label>Nơi gửi<select name="from" required><option value="">Chọn nơi gửi</option>${options(places, p.from)}${
          p.from && !places.includes(p.from) ? options([p.from], p.from) : ''}<option value="*">Nơi khác (gõ tên)</option></select>
          <input name="fromOther" type="text" placeholder="Tên khoa, phòng khám, bệnh viện" aria-label="Tên nơi gửi" hidden></label>
        <label>Họ tên<input name="name" type="text" value="${escape(p.name)}" required></label>
        <label>Năm sinh<input name="yob" type="text" inputmode="numeric" maxlength="4" value="${escape(p.yob)}" required></label>
        <label>Giới<select name="gender" required><option value="">Chọn</option><option value="M"${p.gender === 'M' ? ' selected' : ''}>Nam</option><option value="F"${p.gender === 'F' ? ' selected' : ''}>Nữ</option></select></label>
        <label>Mã BN <small>nếu có</small><input name="hisCode" type="text" inputmode="numeric" maxlength="8" value="${escape(hisCode)}"></label>
        <div class="hcf-known" data-known role="status" hidden></div>
        ${live ? '<p>Không ghi họ tên, mã BN, số điện thoại hoặc địa chỉ vào phần bệnh lý và nội dung trình chiếu.</p>' : ''}
      </div>` : ''}
      ${live && !outside ? `<div class="hcf-identity">
        <div class="hcf-identifiers">
          <strong>${hisCode ? 'Mã BN ' + escape(hisCode) : 'Chưa có mã BN'}</strong>
          <span>Vào khoa ${escape(admittedAt || 'chưa rõ ngày')}</span>
          <span>Mã đợt nội bộ ${escape(p.id ?? 'chưa có')}</span>
        </div>
        ${!hisCode || sameName ? `<div class="hcf-caution">${sameName ? 'Có người bệnh trùng tên. ' : ''}${!hisCode ? 'Thiếu mã BN. ' : ''}Kiểm tra họ tên, năm sinh và ngày vào khoa trong hồ sơ gốc trước khi lưu.</div>` : ''}
        <label class="hcf-check"><input name="identityConfirmed" type="checkbox" required>
          Tôi đã đối chiếu ${hisCode ? 'mã BN, ' : ''}họ tên, năm sinh và xác nhận đúng đợt điều trị.</label>
        <p>Không ghi họ tên, mã BN, số điện thoại hoặc địa chỉ vào phần bệnh lý và nội dung trình chiếu.</p>
      </div>` : ''}
      <div class="hcf-slots">
        <label><span>Buổi hội chẩn <small data-day></small></span>
          <input name="day" type="date" value="${escape(initial.day)}" min="${escape(minDay)}" required>
        </label>
        <label>BS trình ca
          <input name="doctor" type="text" list="hcf-doctors" value="${escape(doctor)}" placeholder="Chọn hoặc nhập họ tên" required>
          <datalist id="hcf-doctors">${options(roster)}</datalist>
        </label>
        <label>Nhóm bệnh<select name="group">${options(groups, group)}</select></label>
      </div>
      ${again ? `<div class="hcf-return">
        <div><strong>Lần hội chẩn trước</strong><p>${escape(initial.previousText || 'Chưa ghi kết luận.')}</p></div>
        <label>Thông tin mới từ lần trước<textarea name="update" rows="2" placeholder="Kết quả mới hoặc vấn đề còn vướng">${escape(initial.update)}</textarea></label>
      </div>` : ''}
      <div class="hcf-columns">
        <div class="hcf-pane">
          <label>Bệnh lý cần hội chẩn<input type="text" name="disease" placeholder="Chẩn đoán hoặc vấn đề đang nghi ngờ" required></label>
          <div>
            <label for="hcf-reason">Lý do hội chẩn</label>
            <div class="hcf-choices">${reasons.map((reason, i) => `<button type="button" data-reason="${i}">${reason}</button>`).join('')}</div>
            <input id="hcf-reason" type="text" name="reason" value="${escape(initial.reason)}" placeholder="Chọn ở trên hoặc tự nhập lý do">
          </div>
          <label class="hcf-question">Khoa cần thống nhất điều gì?
            <textarea name="question" rows="3" placeholder="Ghi câu hỏi cụ thể để các bác sĩ chuẩn bị trước buổi họp." required>${escape(initial.question)}</textarea>
          </label>
          <label>Tóm tắt bệnh sử và điều trị
            <textarea name="summary" rows="3" placeholder="Diễn tiến chính, can thiệp đã thực hiện, tình trạng hiện tại…">${escape(initial.summary)}</textarea>
          </label>
          <label>Nguyện vọng của người bệnh
            <textarea name="wish" rows="2" placeholder="Mong muốn hoặc hoàn cảnh cần lưu ý, nếu có">${escape(initial.wish)}</textarea>
          </label>
        </div>
        <div class="hcf-pane">
          <div><h3>Thông tin <span data-specialty></span></h3>
            <p>Chỉ điền mục liên quan. Có thể gửi ca đang chờ kết quả.</p></div>
          <div data-details></div>
          <div class="hcf-choices" data-optional></div>
          <button type="button" class="hcf-add">+ Thêm kết quả khác</button>
        </div>
      </div>
      <div class="hcf-actions">
        <div role="status" data-status></div>
        <button type="button" data-cancel>Hủy</button>
        ${editing ? '' : '<button type="button" data-draft>Lưu nháp</button>'}
        <button type="submit" class="hcf-send">${editing ? 'Lưu thay đổi' : 'Gửi đăng ký'}</button>
      </div>
    </form>`;
    const form = el.querySelector('.hcf');
    const field = name => form.elements.namedItem(name);
    const list = form.querySelector('[data-details]');
    const notice = form.querySelector('[data-status]');
    const byReason = [...form.querySelectorAll('[data-reason]')];
    // Đánh dấu có chữ chưa lưu, để trang hỏi trước khi rời đi.
    const touch = (value = true) => { changed = value; form.toggleAttribute('data-dirty', value); };
    // Người bệnh của phiếu lúc này: ô nhập nếu là người ngoài khoa, còn lại lấy từ sơ đồ giường.
    const subject = () => !outside ? p : {...p, name: field('name').value.trim().replace(/\s+/g, ' '), yob: field('yob').value.trim(),
      gender: field('gender').value, hisCode: field('hisCode').value.trim(),
      from: (field('from').value === '*' ? field('fromOther').value : field('from').value).trim()};
    function known() {
      const box = form.querySelector('[data-known]'), found = lookup && lookup(subject());
      box.hidden = !found;
      box.replaceChildren();
      if (!found) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = found.action;
      button.onclick = () => { if (!saving && (!hasText() || window.confirm('Mở hồ sơ đó và bỏ phần đang gõ trên phiếu này?'))) { touch(false); found.open(); } };
      box.append(found.text + ' ', button);
    }
    const hasText = () => ['disease', 'question', 'summary', 'wish'].some(name => field(name).value.trim()) || readDetails().some(x => x.value);
    function reasonState() {
      byReason.forEach((button, i) => button.setAttribute('aria-pressed', String(field('reason').value.trim() === reasons[i])));
    }
    function showDay() {
      const d = field('day').value;
      form.querySelector('[data-day]').textContent = d ? new Date(d + 'T12:00:00').toLocaleDateString('vi-VN', {weekday: 'long',day:'2-digit',month:'2-digit'}) : '';
    }
    function addRow(detail, template) {
      const custom = !template;
      const [label, hint, hasState] = template || [detail.label || '', 'Ghi tóm tắt kết quả', true];
      const row = document.createElement('div');
      row.className = 'hcf-row';
      const name = label || 'kết quả khác';
      row.innerHTML = `<div class="hcf-rowtop">
        ${custom ? `<input type="text" data-key aria-label="Tên kết quả" placeholder="Tên kết quả" value="${escape(label)}">`
          : `<strong data-fixed>${escape(label)}</strong>`}
        ${hasState || detail.status ? `<select data-state aria-label="Tình trạng ${escape(name)}">
          <option value="">Tình trạng</option>${options(states, detail.status)}</select>` : ''}
        ${custom ? '<button type="button" data-remove aria-label="Bỏ kết quả này">×</button>' : ''}
      </div>
      <textarea rows="2" data-value spellcheck="false" autocorrect="off" autocapitalize="off" aria-label="${escape(name)}" placeholder="${escape(hint)}">${escape(detail.value)}</textarea>
      <label data-when hidden>Dự kiến có<input type="date" data-due value="${escape(detail.due)}"></label>`;
      window.hcScan?.attach(row);
      list.appendChild(row);
      const status = row.querySelector('[data-state]');
      const date = row.querySelector('[data-when]');
      const updateRow = () => {
        date.hidden = !pending(status?.value);
        row.classList.toggle('hcf-pending', !date.hidden);
      };
      status?.addEventListener('change', updateRow);
      row.querySelector('[data-remove]')?.addEventListener('click', () => {
        row.remove();
        touch();
        refresh();
      });
      updateRow();
      return row;
    }
    function showDetails() {
      const data = shown;
      field('disease').value = data.disease;
      form.querySelector('[data-specialty]').textContent = group;
      list.replaceChildren();
      const rest = [...data.details];
      for (const template of templates[group]) {
        const i = rest.findIndex(item => item.label === template[0]);
        addRow(i < 0 ? {} : rest.splice(i, 1)[0], template);
      }
      rest.forEach(item => addRow(item));
      const quick = form.querySelector('[data-optional]');
      quick.replaceChildren();
      extra[group].forEach(label => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '+ ' + label;
        button.onclick = () => {
          const idx = readDetails().findIndex(item => item.label === label);
          const row = idx < 0 ? addRow({label}) : list.children[idx];
          row.querySelector('[data-value]').focus();
          touch();
        };
        quick.appendChild(button);
      });
    }
    function readDetails() {
      return [...list.children].map(row => {
        const label = row.querySelector('[data-fixed]')?.textContent ?? row.querySelector('[data-key]').value.trim();
        const value = row.querySelector('[data-value]').value.trim();
        const status = row.querySelector('[data-state]')?.value || '';
        const due = pending(status) ? row.querySelector('[data-due]').value : '';
        return {label, value, status, due};
      });
    }
    function refresh() {
      const count = readDetails().filter(x => pending(x.status)).length;
      notice.textContent = count ? `${count} mục chưa có kết quả · Gửi với trạng thái chờ` : '';
    }
    function validate(control, message) {
      control.setCustomValidity(message);
      if (message) {
        control.reportValidity();
        return false;
      }
      return true;
    }
    async function submit(draft) {
      if (saving) return;
      if (outside) {
        const who = subject(), year = new Date().getFullYear();
        if (!validate(field('from'), who.from ? '' : 'Chọn nơi gửi người bệnh.')) return;
        if (!validate(field('name'), who.name ? '' : 'Nhập họ tên người bệnh.')) return;
        if (!validate(field('yob'), /^\d{4}$/.test(who.yob) && +who.yob > year - 125 && +who.yob <= year ? '' : 'Nhập năm sinh, bốn chữ số.')) return;
        if (!validate(field('gender'), who.gender ? '' : 'Chọn giới.')) return;
        if (!validate(field('hisCode'), !who.hisCode || /^\d{8}$/.test(who.hisCode) ? '' : 'Mã BN gồm 8 chữ số. Chưa có thì để trống.')) return;
      }
      if (live && !outside && !validate(field('identityConfirmed'), field('identityConfirmed').checked ? '' :
        'Đối chiếu và xác nhận đúng người bệnh, đúng đợt điều trị trước khi lưu.')) return;
      const data = {...initial, group};
      if (outside) data.patient = {...subject(), yob: +field('yob').value};
      for (const key of ['day', 'doctor', 'disease', 'reason', 'question', 'summary', 'wish', 'update']) {
        if (field(key)) data[key] = field(key).value.trim();
      }
      if (!draft) {
        if (!validate(field('day'), !data.day || data.day < minDay ? 'Chọn buổi hội chẩn từ ngày ' + minDay.split('-').reverse().join('/') + ' trở đi.' : '')) return;
        if (!validate(field('doctor'), data.doctor ? '' : 'Nhập tên bác sĩ trình ca.')) return;
        if (!validate(field('disease'), data.disease ? '' : 'Nhập bệnh lý cần hội chẩn.')) return;
        if (!validate(field('question'), data.question ? '' : 'Ghi câu hỏi cần khoa thống nhất.')) return;
      }
      const details = readDetails();
      for (const [i, detail] of details.entries()) {
        const key = list.children[i].querySelector('[data-key]');
        if (key && !validate(key, !detail.label && (detail.status || detail.value) ? 'Nhập tên kết quả.' : '')) return;
      }
      data.details = details.filter((detail, i) => detail.value || detail.status ||
        (detail.label && list.children[i].querySelector('[data-key]')));
      data.status = draft ? 'draft' : data.details.some(x => pending(x.status)) ? 'waiting' : 'ready';
      const controls = form.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled');
      saving = true;
      form.setAttribute('aria-busy', 'true');
      controls.forEach(control => { control.disabled = true; });
      notice.textContent = draft ? 'Đang lưu nháp…' : 'Đang lưu phiếu…';
      let saved = false;
      try {
        saved = (await save(data)) === true;
      } catch {
        // Không hiển thị chi tiết lỗi có thể chứa thông tin người bệnh.
      } finally {
        controls.forEach(control => { control.disabled = false; });
        form.removeAttribute('aria-busy');
        saving = false;
      }
      if (saved) {
        touch(false);
        notice.textContent = draft ? 'Đã lưu nháp.' : 'Đã lưu phiếu.';
      } else {
        notice.textContent = 'Chưa xác nhận được việc lưu. Nội dung vẫn còn trên phiếu. Hãy kiểm tra trước khi thử lại.';
      }
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      submit(false);
    });
    form.addEventListener('input', event => {
      if (event.target.name !== 'identityConfirmed') touch();
      event.target.setCustomValidity('');
      if (event.target === field('day')) showDay();
      if (event.target === field('reason')) reasonState();
    });
    form.addEventListener('change', event => {
      if (event.target.name !== 'identityConfirmed') touch();
      event.target.setCustomValidity('');
      if (event.target === field('group')) {
        // Đổi mẫu nhóm bệnh giữ nguyên bệnh lý và mọi mục đã ghi. Mục không có trong mẫu mới xếp ở cuối.
        shown = {disease: field('disease').value, details: readDetails().filter(x => x.value || x.status)};
        group = field('group').value;
        showDetails();
      }
      if (outside && event.target === field('from')) {
        field('fromOther').hidden = field('from').value !== '*';
        if (!field('fromOther').hidden) field('fromOther').focus();
      }
      if (outside && ['name', 'yob', 'gender', 'hisCode'].includes(event.target.name)) known();
      refresh();
    });
    byReason.forEach((button, i) => button.addEventListener('click', () => {
      field('reason').value = reasons[i];
      touch();
      reasonState();
    }));
    form.querySelector('.hcf-add').addEventListener('click', () => {
      addRow({}).querySelector('[data-key]').focus();
    });
    form.querySelector('[data-cancel]').addEventListener('click', () => {
      if (!saving && (!changed || window.confirm('Bỏ các thay đổi chưa lưu trên phiếu hội chẩn?'))) cancel();
    });
    form.querySelector('[data-draft]')?.addEventListener('click', () => submit(true));
    showDetails();
    window.hcScan?.intro(form,{readDetails,addRow,who:subject});
    showDay();
    reasonState();
    refresh();
  }
  window.HCForm = {mount, sample, carried, plainLabels};
})();
