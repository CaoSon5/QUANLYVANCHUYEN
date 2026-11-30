// Đặt vào: frontend\src\pages\Tracking\ShareLocationPage.jsx
// Shipper: bật/tắt chia sẻ vị trí của mình
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import LiveMap from '../../components/map/LiveMap';
import { locationSharing } from '../../utils/locationSharing';
import { timeAgo } from '../../utils/timeAgo';
import '../Accounts/accounts.css';
import '../Orders/orders.css';
import '../../components/map/map.css';

function useSharing() {
  const [s, setS] = useState(locationSharing.getState());
  useEffect(() => {
    setS(locationSharing.getState());
    return locationSharing.subscribe(() => setS(locationSharing.getState()));
  }, []);
  return s;
}

export default function ShareLocationPage() {
  const s = useSharing();
  const [, setTick] = useState(0);

  // Cho dòng "x giây trước" nhảy mỗi giây
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const markers = useMemo(
    () => (s.position
      ? [{
        id: 'me',
        lat: s.position.latitude,
        lng: s.position.longitude,
        tone: 'live',
        title: 'Vị trí của bạn',
        lines: s.position.accuracyMeters != null ? [`Độ chính xác khoảng ${s.position.accuracyMeters} m`] : [],
      }]
      : []),
    [s.position],
  );

  return (
    <>
      <PageHeader
        title="Chia sẻ vị trí"
        subtitle="Cho điều phối viên và người bán biết bạn đang ở đâu khi đang lấy hoặc giao hàng."
      />

      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">
              {s.active ? 'Đang chia sẻ vị trí' : 'Chưa chia sẻ vị trí'}
              <span className={`st ${s.active ? 'st-green' : 'st-gray'}`} style={{ marginLeft: 10 }}>{s.active ? 'Đang bật' : 'Đang tắt'}</span>
            </div>
            <div className="card-sub">
              {s.active
                ? 'Vị trí được gửi lên hệ thống mỗi 10 giây. Bạn có thể chuyển sang các trang khác trong web, nhưng đừng đóng tab hoặc tải lại trang.'
                : 'Bấm nút bên cạnh, trình duyệt sẽ hỏi quyền truy cập vị trí. Hãy chọn "Cho phép".'}
            </div>
          </div>
          {s.active ? (
            <button className="btn" onClick={() => locationSharing.stop(true)}>Tắt chia sẻ</button>
          ) : (
            <button className="btn btn-primary" onClick={() => locationSharing.start()}>Bật chia sẻ vị trí</button>
          )}
        </div>

        {s.error && <div className="acc-banner">{s.error}</div>}

        {s.active && (
          <div className="map-info">
            <div>Lần gửi gần nhất: <b>{s.lastSentAt ? timeAgo(s.lastSentAt) : 'đang chờ vị trí đầu tiên...'}</b></div>
            {s.position && (
              <div className="muted">
                Tọa độ: {s.position.latitude.toFixed(5)}, {s.position.longitude.toFixed(5)}
                {s.position.accuracyMeters != null ? ` · sai số khoảng ${s.position.accuracyMeters} m` : ''}
              </div>
            )}
          </div>
        )}

        {s.active && s.position && (
          <div style={{ marginTop: 16 }}>
            <LiveMap markers={markers} height={320} />
          </div>
        )}

        <div className="map-note" style={{ background: '#f8fafc', color: '#334155', borderColor: 'var(--border)' }}>
          <b>Lưu ý</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
            <li>Vị trí của bạn chỉ hiển thị cho Quản lý, Điều phối viên và người bán có đơn đang do bạn lấy hoặc giao.</li>
            <li>Tắt chia sẻ bất cứ lúc nào, vị trí của bạn sẽ biến mất khỏi bản đồ.</li>
            <li>Nên dùng điện thoại, mở web bằng https và giữ màn hình sáng. Trình duyệt sẽ ngừng gửi vị trí khi tắt màn hình hoặc chuyển sang ứng dụng khác.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
