window.ocrCamera = function ocrCamera(video, frame, onError) {
  'use strict';
  let stream, track, timer, muteTimer, resolveReady, rejectReady;
  let running = false, stopped = false;
  const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  const remove = [];
  function listen(target, event, handler) {
    target.addEventListener(event, handler);
    remove.push(() => target.removeEventListener(event, handler));
  }
  function close(error) {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    clearTimeout(muteTimer);
    remove.forEach(off => off());
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      if (video.srcObject === stream) {
        video.pause();
        video.srcObject = null;
      }
      stream = track = null;
    }
    if (!running) rejectReady(error || new Error('Đã hủy mở camera.'));
    else if (error && onError) onError(error);
  }
  const stop = () => close();
  const hidden = () => close(new Error('Camera đã tắt khi rời trang. Hãy mở lại để tiếp tục.'));
  const interrupted = () => close(new Error('Camera bị gián đoạn. Hãy mở lại hoặc chọn ảnh có sẵn.'));
  function checkFrame() {
    if (stopped || running || video.srcObject !== stream || track.muted || video.paused ||
        video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    clearTimeout(timer);
    running = true;
    resolveReady();
  }
  async function start() {
    if (document.hidden) return hidden();
    if (window.isSecureContext === false)
      return close(new Error('Trình duyệt yêu cầu kết nối HTTPS để mở camera. Bạn có thể chọn ảnh có sẵn.'));
    if (!navigator.mediaDevices?.getUserMedia)
      return close(new Error('Trình duyệt này không hỗ trợ mở camera trực tiếp. Hãy chọn ảnh có sẵn.'));
    listen(document, 'visibilitychange', () => { if (document.hidden) hidden(); });
    listen(window, 'pagehide', hidden);
    try {
      // Không chờ vô hạn nếu hộp thoại xin quyền bị bỏ qua. Trình duyệt có
      // thể vẫn trả luồng sau khi hết hạn nên phải dừng cả trường hợp đó.
      timer = setTimeout(() => close(new Error('Chưa nhận được quyền dùng camera. Hãy thử lại hoặc chọn ảnh có sẵn.')), 30000);
      const facingMode = { ideal: 'environment' };
      let input;
      try {
        input = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode, width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 24 } }
        });
      } catch (error) {
        if (stopped || error?.name !== 'OverconstrainedError') throw error;
        input = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode } });
      }
      clearTimeout(timer);
      // Trình duyệt có thể trả luồng sau khi người dùng đã đóng màn hình xin quyền.
      if (stopped) return input.getTracks().forEach(track => track.stop());
      stream = input;
      if (document.hidden) return hidden();
      track = stream.getVideoTracks()[0];
      if (!track || track.readyState === 'ended') return interrupted();
      listen(track, 'ended', interrupted);
      listen(track, 'mute', () => {
        clearTimeout(muteTimer);
        if (running) muteTimer = setTimeout(interrupted, 3000);
      });
      listen(track, 'unmute', () => { clearTimeout(muteTimer); checkFrame(); });
      listen(stream, 'inactive', interrupted);
      listen(video, 'error', interrupted);
      listen(video, 'pause', () => { if (running && video.paused) interrupted(); });
      for (const event of ['loadeddata', 'canplay', 'playing', 'resize']) listen(video, event, checkFrame);
      video.muted = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute('webkit-playsinline', '');
      timer = setTimeout(() => close(new Error('Camera chưa có hình. Hãy mở lại hoặc chọn ảnh có sẵn.')), 10000);
      video.srcObject = stream;
      await video.play();
      checkFrame();
    } catch (error) {
      const messages = {
        NotAllowedError: 'Chưa được phép dùng camera. Hãy cấp quyền camera cho trang này hoặc chọn ảnh có sẵn.',
        SecurityError: 'Trình duyệt đã chặn camera. Hãy kiểm tra quyền truy cập hoặc chọn ảnh có sẵn.',
        NotFoundError: 'Không tìm thấy camera trên thiết bị. Hãy chọn ảnh có sẵn.',
        NotReadableError: 'Không thể dùng camera. Hãy đóng ứng dụng đang sử dụng camera rồi thử lại.',
        OverconstrainedError: 'Camera không hỗ trợ chế độ chụp này. Hãy chọn ảnh có sẵn.'
      };
      if (stream && error?.name === 'NotAllowedError')
        return close(new Error('Trình duyệt chặn hiển thị camera. Hãy bấm mở lại hoặc chọn ảnh có sẵn.'));
      close(new Error(messages[error?.name] || 'Không mở được camera. Hãy thử lại hoặc chọn ảnh có sẵn.'));
    }
  }
  function capture() {
    if (!running || stopped || document.hidden || track.muted || track.readyState === 'ended' ||
        video.paused || video.srcObject !== stream || video.readyState < 2)
      throw new Error('Camera chưa sẵn sàng. Hãy đợi hình ảnh hiện lên rồi chụp lại.');
    const v = video.getBoundingClientRect(), f = frame.getBoundingClientRect();
    const w = video.videoWidth, h = video.videoHeight;
    const x = Math.max(f.left, v.left), y = Math.max(f.top, v.top);
    const width = Math.min(f.right, v.right) - x, height = Math.min(f.bottom, v.bottom) - y;
    if (!(width > 0 && height > 0 && w > 0 && h > 0))
      throw new Error('Khung ngắm chưa nằm trong vùng camera. Hãy chỉnh lại rồi chụp.');
    // Đảo phép co giãn object-fit: cover, bù phần hình tràn ở hai cạnh.
    const scale = Math.max(v.width / w, v.height / h);
    const [px, py] = (getComputedStyle(video).objectPosition || '50% 50%').split(' ');
    const offset = (value, gap) => value?.endsWith('px') ? parseFloat(value)
      : gap * (value?.endsWith('%') ? parseFloat(value) / 100 : 0.5);
    const left = (x - v.left - offset(px, v.width - w * scale)) / scale;
    const top = (y - v.top - offset(py, v.height - h * scale)) / scale;
    const sx = Math.max(0, left), sy = Math.max(0, top);
    const sw = Math.min(w, left + width / scale) - sx, sh = Math.min(h, top + height / scale) - sy;
    if (!(sw > 0 && sh > 0)) throw new Error('Khung ngắm nằm ngoài ảnh. Hãy căn lại rồi chụp.');
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 2200 / sw);
    canvas.width = Math.max(1, Math.round(sw * ratio));
    canvas.height = Math.max(1, Math.round(sh * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Thiết bị chưa tạo được ảnh. Hãy chọn ảnh có sẵn.');
    if (ratio < 1) ctx.imageSmoothingQuality = 'high';
    try {
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    } catch {
      throw new Error('Không chụp được hình. Hãy mở lại camera hoặc chọn ảnh có sẵn.');
    }
    return canvas;
  }
  start();
  return { ready, capture, stop };
};
