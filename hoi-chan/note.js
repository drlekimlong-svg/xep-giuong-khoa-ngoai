// Phiếu ghi nhận nội bộ. Trang hội chẩn đảm nhiệm phần lưu dữ liệu.
(function () {
  'use strict';

  const outcomes = {
    agreed: 'Đã thống nhất',
    review: 'Cần hội chẩn lại',
    deferred: 'Chưa kịp bàn'
  };
  const escape = s => String(s ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const date = s => s ? s.split('-').reverse().join('/') : '';
  let counter = 0;

  function mount(el, c, {
    save, cancel, doctors = [], defaultNext = '', minDay = c.day, minNext = '',
    live = false, canFinalize = false, chairName = ''
  }) {
    const old = c.note || {};
    const person = c.patient || {};
    const allowed = !live || canFinalize === true;
    const chair = String((old.final && old.chair) || chairName || '').trim();
    const instruction = chair
      ? `Chỉ chủ trì ${chair} có thể xác nhận kết quả sau khi xem trước.`
      : allowed ? 'Bạn là chủ trì. Hãy xem trước khi xác nhận kết quả.'
        : 'Chưa chọn chủ trì. Hãy lưu nháp, sau đó chọn chủ trì trong “Thiết lập buổi họp”.';
    let saving = false, finalized = !!old.final;
    const listId = 'hcn-staff-' + ++counter;
    // Nháp “Chưa kịp bàn” giữ cả ý kiến đã ghi và lý do ở hai ô riêng. Nháp cũ chỉ có lý do, nằm ở plan.
    const oldReason = old.reason ?? (old.outcome === 'deferred' ? old.plan : '');
    const oldPlan = old.outcome === 'deferred' && old.reason === undefined ? '' : old.plan;
    const chosen = Object.prototype.hasOwnProperty.call(outcomes, old.outcome) ? old.outcome : 'agreed';
    const title = [person.name, person.hisCode, date(c.day)].filter(Boolean).join(' · ');
    const label = (name, caption, value, hint = '', rows = 0) => {
      const attrs = `name="${name}" placeholder="${escape(hint)}"`;
      const control = rows
        ? `<textarea ${attrs} rows="${rows}">${escape(value)}</textarea>`
        : `<input ${attrs} value="${escape(value)}">`;
      return `<label>${caption}${control}</label>`;
    };

    el.innerHTML = `
      <div class="hcn">
        <div class="hcn-context">
          <div>${escape(title)}</div>
          <strong>${escape(c.question || c.disease || person.dx)}</strong>
          ${c.summary ? `<details><summary>Tóm tắt lúc đăng ký</summary><p>${escape(c.summary)}</p></details>` : ''}
          ${live && !old.final ? `<p>${escape(instruction)}</p>` : ''}
        </div>
        <form autocomplete="off" novalidate>
          <fieldset class="hcn-select">
            <legend>Kết quả phiên họp</legend>
            ${Object.entries(outcomes).map(([key, text]) =>
              `<label><input type="radio" name="outcome" value="${key}" ${key === chosen ? 'checked' : ''}>${text}</label>`
            ).join('')}
          </fieldset>
          <div class="hcn-discussed">
            <div class="hcn-pair">
              ${label('dx', 'Chẩn đoán hội chẩn', old.dx, 'Ghi mức độ chắc chắn nếu cần')}
              ${label('stage', 'Giai đoạn', old.stage, 'Nếu đã xác định')}
            </div>
            ${label('opinions', 'Ý kiến tham gia', old.opinions, 'Ý kiến chính, chuyên khoa và điểm còn khác biệt', 2)}
            ${label('conclusion', '<span class="hcn-conclusion"></span>', old.conclusion, 'Trả lời câu hỏi của ca này', 2)}
            ${label('plan', 'Hướng xử trí đề xuất', oldPlan, 'Bước tiếp theo và điều kiện cần xem xét', 2)}
          </div>
          <div class="hcn-defer" hidden>
            ${label('reason', 'Lý do chuyển phiên', oldReason, 'Ví dụ, phiên họp hết giờ', 2)}
            <div class="hcn-actions">
              <button type="button" data-reason>Hết giờ</button>
              <button type="button" data-reason>Thiếu tài liệu</button>
              <button type="button" data-reason>Vắng bác sĩ trình ca</button>
            </div>
          </div>
          <div class="hcn-follow">
            <label class="hcn-check"><input type="checkbox" name="again" ${old.nextDay ? 'checked' : ''}>Hẹn hội chẩn lại</label>
            <label class="hcn-next">Ngày dự kiến
              <input type="date" name="nextDay" min="${escape(minNext || minDay)}" value="${escape(old.nextDay || defaultNext)}">
            </label>
          </div>
          <div class="hcn-work">
            <h3>Việc sau hội chẩn</h3>
            <datalist id="${listId}">${[...new Set([...doctors, c.doctor])].filter(Boolean)
              .map(d => `<option value="${escape(d)}"></option>`).join('')}</datalist>
            <div class="hcn-tasks"></div>
            <div class="hcn-actions">
              <button type="button" data-task="Bổ sung kết quả">+ Bổ sung kết quả</button>
              <button type="button" data-task="Trao đổi với người bệnh">+ Trao đổi với người bệnh</button>
              <button type="button" data-task="">+ Việc khác</button>
            </div>
          </div>
          <div class="hcn-message" role="status" hidden></div>
          <div class="hcn-bar">
            <button type="button" data-back>Hủy</button>
            <button type="button" data-draft>Lưu nháp</button>
            <button type="button" data-preview class="hcn-primary">Xem trước</button>
          </div>
        </form>
        <div class="hcn-preview" hidden></div>
      </div>`;
    const box = el.querySelector('.hcn');
    const find = s => box.querySelector(s);
    const form = find('form');
    const preview = find('.hcn-preview');
    const field = name => form.elements.namedItem(name);
    const value = name => field(name).value.trim();
    const tasks = find('.hcn-tasks');
    const follow = () => value('outcome') !== 'agreed' || field('again').checked;
    function update() {
      const mode = value('outcome');
      find('.hcn-discussed').hidden = mode === 'deferred';
      find('.hcn-defer').hidden = mode !== 'deferred';
      find('.hcn-check').hidden = mode !== 'agreed';
      find('.hcn-next').hidden = !follow();
      find('.hcn-conclusion').textContent = mode === 'review' ? 'Kết luận tạm thời' : 'Kết luận hội chẩn';
    }
    function addTask(t = {}) {
      const row = document.createElement('div');
      row.className = 'hcn-task';
      row.innerHTML = `
        <label>Việc cần làm<input name="text" value="${escape(t.text)}"></label>
        <label>Người phụ trách<input name="who" list="${listId}" value="${escape(t.who)}" placeholder="Chọn hoặc nhập"></label>
        <label>Hạn hoàn thành<input name="due" type="date" min="${escape(minDay)}" value="${escape(t.due)}"></label>
        <button type="button" aria-label="Xóa việc">Xóa</button>`;
      row.querySelector('button').onclick = () => { row.remove(); mark(); };
      tasks.append(row);
      return row;
    }
    (old.tasks || []).forEach(addTask);
    update();
    form.onchange = update;
    form.onsubmit = e => e.preventDefault();
    box.querySelectorAll('[data-task]').forEach(btn => {
      btn.onclick = () => addTask({ text: btn.dataset.task }).querySelector('input').focus();
    });
    box.querySelectorAll('[data-reason]').forEach(btn => {
      btn.onclick = () => {
        const reason = field('reason');
        reason.value += (reason.value ? ' · ' : '') + btn.textContent;
        reason.focus();
      };
    });
    function read() {
      const outcome = value('outcome');
      const list = Array.from(tasks.children, row => {
        const [text, who, due] = Array.from(row.querySelectorAll('input'), n => n.value.trim());
        return { text, who, due };
      });
      return {
        outcome, dx: value('dx'), stage: value('stage'), opinions: value('opinions'), conclusion: value('conclusion'),
        plan: value('plan'), reason: value('reason'), tasks: list, nextDay: follow() ? value('nextDay') : '', final: false
      };
    }
    // Nội dung sẽ chốt. Ca chưa kịp bàn chỉ có lý do, không có chẩn đoán hay kết luận.
    function settled({reason, ...note}) {
      return note.outcome === 'deferred' ? {...note, dx: '', stage: '', opinions: '', conclusion: '', plan: reason} : note;
    }
    let initial = JSON.stringify(read());
    // Đánh dấu có chữ chưa lưu, để trang hỏi trước khi rời đi.
    const mark = () => form.toggleAttribute('data-dirty', !finalized && initial !== JSON.stringify(read()));
    form.addEventListener('input', mark);
    form.addEventListener('change', mark);
    async function persist(note) {
      if (saving || finalized || (note.final && (!allowed || preview.hidden))) return;
      if (note.final && note.outcome === 'deferred' && ['dx', 'stage', 'opinions', 'conclusion', 'plan'].some(value) &&
        !window.confirm('Chốt “Chưa kịp bàn” sẽ bỏ chẩn đoán, ý kiến và kết luận đã ghi. Muốn giữ, bấm Hủy, bấm “Sửa nội dung” rồi chọn “Cần hội chẩn lại”. Vẫn chốt?')) return;
      const message = (preview.hidden ? form : preview).querySelector('.hcn-message');
      const controls = box.querySelectorAll('button:enabled, input:enabled, textarea:enabled');
      saving = true;
      controls.forEach(control => { control.disabled = true; });
      box.setAttribute('aria-busy', 'true');
      message.hidden = false;
      message.textContent = note.final ? 'Đang xác nhận…' : 'Đang lưu nháp…';
      let saved = false;
      try {
        saved = (await save(note)) === true;
      } catch {
        // Không đưa chi tiết hệ thống hoặc dữ liệu hồ sơ vào thông báo.
      } finally {
        controls.forEach(control => { control.disabled = false; });
        box.removeAttribute('aria-busy');
        saving = false;
      }
      if (!saved) {
        message.textContent = 'Chưa xác nhận được việc lưu. Nội dung vẫn còn trên màn hình. Hãy kiểm tra trước khi thử lại.';
        return;
      }
      initial = JSON.stringify(read());
      finalized = !!note.final;
      mark();
      if (note.final) {
        if (box.isConnected) showPreview(note);
      } else {
        message.textContent = 'Đã lưu nháp.';
      }
    }
    find('[data-back]').onclick = () => {
      if (!saving && (initial === JSON.stringify(read()) || window.confirm('Bỏ các thay đổi chưa lưu?'))) cancel();
    };
    find('[data-draft]').onclick = () => persist(read());
    function invalid(input, message) {
      input.setCustomValidity(message);
      input.reportValidity();
      // Giữ câu nhắc tới khi gõ lại. Xóa ngay thì trình duyệt không kịp hiện.
      input.addEventListener('input', () => input.setCustomValidity(''), {once: true});
    }
    find('[data-preview]').onclick = () => {
      if (saving || finalized) return;
      form.querySelectorAll('input, textarea').forEach(el => el.setCustomValidity(''));
      const note = settled(read());
      if (note.outcome === 'deferred') {
        if (!note.plan) return invalid(field('reason'), 'Vui lòng ghi lý do chuyển phiên.');
      } else if (!note.conclusion) {
        return invalid(field('conclusion'), 'Vui lòng ghi nhận kết luận của phiên họp.');
      }
      if (follow() && (!note.nextDay || note.nextDay <= c.day || note.nextDay < minNext)) {
        return invalid(field('nextDay'), 'Chọn ngày hội chẩn sau phiên hiện tại, từ hôm nay trở đi.');
      }
      for (const input of tasks.querySelectorAll('input')) {
        if (!input.value.trim() || !input.validity.valid) {
          return invalid(input, 'Ghi đủ công việc, người phụ trách và hạn hợp lệ, hoặc xóa dòng này.');
        }
      }
      showPreview(note);
    };
    function showPreview(note) {
      const deferred = note.outcome === 'deferred';
      const confirmable = !note.final && allowed;
      const row = (k, v) => v ? `<dt>${k}</dt><dd>${escape(v)}</dd>` : '';
      form.hidden = true;
      preview.hidden = false;
      preview.innerHTML = `
        <h3 tabindex="-1">${note.final ? 'Đã ghi nhận' : 'Xem trước'} · ${escape(outcomes[note.outcome])}</h3>
        <dl>
          ${row('Chẩn đoán', note.dx)}
          ${row('Giai đoạn', note.stage)}
          ${row('Ý kiến tham gia', note.opinions)}
          ${row(note.outcome === 'review' ? 'Kết luận tạm thời' : 'Kết luận hội chẩn', note.conclusion)}
          ${row(deferred ? 'Lý do chuyển phiên' : 'Hướng xử trí đề xuất', note.plan)}
          ${row('Hội chẩn lại', date(note.nextDay))}
          ${(note.tasks || []).map((t, i) => row('Việc ' + (i + 1), [t.text, t.who, date(t.due)].join(' · '))).join('')}
        </dl>
        ${confirmable ? `<label class="hcn-check"><input type="checkbox">${live
          ? 'Tôi xác nhận nội dung trên với tư cách chủ trì.'
          : 'Chủ trì xác nhận nội dung trên (mô phỏng)'}</label>` : ''}
        ${live && note.final && chair ? `<p>Chủ trì đã xác nhận · ${escape(chair)}</p>` : ''}
        <p>${live ? 'Xác nhận này chỉ dùng trong nội bộ khoa và không thay thế việc ký hồ sơ bệnh án.'
                  : 'Phiếu thử nghiệm chưa được lưu vào hồ sơ bệnh án.'}</p>
        <div class="hcn-message" role="status" hidden></div>
        <div class="hcn-bar">
          <button type="button" data-edit>${note.final ? 'Quay lại' : 'Sửa nội dung'}</button>
          ${live && !note.final ? `<button type="button" data-preview-draft class="${allowed ? '' : 'hcn-primary'}">Lưu nháp</button>` : ''}
          ${confirmable ? `<button type="button" class="hcn-primary" data-final disabled>${deferred ? 'Xác nhận chuyển phiên' : 'Chốt kết luận'}</button>` : ''}
        </div>`;
      preview.querySelector('h3').focus();
      find('[data-edit]').onclick = () => {
        if (saving) return;
        if (note.final) return cancel();
        preview.hidden = true;
        form.hidden = false;
        find('[data-preview]').focus();
      };
      const draft = find('[data-preview-draft]');
      if (draft) draft.onclick = () => persist(read());
      if (confirmable) {
        const check = preview.querySelector('input');
        const finish = find('[data-final]');
        check.onchange = () => { finish.disabled = !check.checked; };
        finish.onclick = () => { if (check.checked) persist({ ...note, final: true }); };
      }
    }
    if (old.final) showPreview(old);
  }
  window.HCNote = { mount };
})();
