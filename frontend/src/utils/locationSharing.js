// Đặt vào: frontend\src\utils\
// Chia sẻ vị trí của shipper. Chạy ngoài React nên khi shipper chuyển sang trang khác trong web
// (ví dụ "Đang giao hàng") thì việc gửi vị trí vẫn tiếp tục. Tải lại trang hoặc đóng tab thì dừng.
import { locationApi } from '../api/locationApi';
import { getErrorMessage } from '../api/authApi';

const SEND_EVERY_MS = 10000;

let state = { active: false, error: '', position: null, lastSentAt: null };
const listeners = new Set();

let watchId = null;
let timer = null;
let latest = null;
let wakeLock = null;

function emit(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function geoErrorMessage(err) {
  if (err.code === 1) return 'Bạn đã từ chối quyền vị trí. Hãy cho phép vị trí cho trang web trong cài đặt trình duyệt.';
  if (err.code === 2) return 'Không xác định được vị trí. Hãy bật GPS và thử lại.';
  return 'Lấy vị trí quá lâu, đang thử lại...';
}

async function send() {
  if (!latest || !state.active) return;
  try {
    await locationApi.update({
      latitude: latest.latitude,
      longitude: latest.longitude,
      accuracyMeters: latest.accuracyMeters,
    });
    emit({ lastSentAt: new Date(), error: '' });
  } catch (err) {
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      // Hết phiên đăng nhập hoặc không còn là shipper: dừng hẳn
      locationSharing.stop(false);
      return;
    }
    emit({ error: getErrorMessage(err) });
  }
}

async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch {
    // Trình duyệt không cho giữ sáng màn hình: bỏ qua
  }
}

function onVisibility() {
  if (document.visibilityState === 'visible' && state.active) requestWakeLock();
}

export const locationSharing = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getState() {
    return state;
  },

  start() {
    if (state.active) return;
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      emit({ error: 'Trình duyệt này không lấy được vị trí. Hãy mở web bằng địa chỉ https và dùng trình duyệt trên điện thoại.' });
      return;
    }

    latest = null;
    emit({ active: true, error: '', position: null, lastSentAt: null });

    let firstFix = true;
    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        latest = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null,
        };
        emit({ position: latest, error: '' });
        if (firstFix) { firstFix = false; send(); } // gửi ngay lần đầu, không đợi chu kỳ
      },
      (err) => {
        emit({ error: geoErrorMessage(err) });
        if (err.code === 1) locationSharing.stop(true); // bị từ chối quyền thì tắt luôn
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );

    timer = setInterval(send, SEND_EVERY_MS);
    document.addEventListener('visibilitychange', onVisibility);
    requestWakeLock();
  },

  // notifyServer = true: báo máy chủ xóa vị trí để shipper biến mất khỏi bản đồ
  stop(notifyServer = true) {
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    if (timer) clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    watchId = null;
    timer = null;
    latest = null;

    const wasActive = state.active;
    emit({ active: false, position: null });
    if (notifyServer && wasActive) locationApi.stop().catch(() => {});
  },
};
