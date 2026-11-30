// Đặt vào: frontend\src\pages\Tracking\ShipperMapPage.jsx
// Quản lý, Điều phối viên: bản đồ xem các shipper đang ở đâu
import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import LiveMap from '../../components/map/LiveMap';
import { useAuth } from '../../context/AuthContext';
import { locationApi } from '../../api/locationApi';
import { getErrorMessage } from '../../api/authApi';
import { timeAgo } from '../../utils/timeAgo';
import '../Accounts/accounts.css';
import '../Orders/orders.css';
import '../../components/map/map.css';

const REFRESH_MS = 10000;   // tự tải lại danh sách
const SIMULATE_MS = 5000;   // chế độ giả lập: cập nhật vị trí mỗi 5 giây

export default function ShipperMapPage() {
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [auto, setAuto] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [fitSignal, setFitSignal] = useState(0);

  const load = useCallback(async () => {
    try {
      setItems(await locationApi.list());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!auto) return undefined;
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [auto, load]);

  // Chế độ giả lập: cứ vài giây đặt lại vị trí các shipper trên tuyến mẫu rồi tải lại
  useEffect(() => {
    if (!simulating) return undefined;
    let cancelled = false;
    const tick = async () => {
      try {
        await locationApi.simulateStep();
        if (!cancelled) await load();
      } catch (err) {
        if (!cancelled) { setError(getErrorMessage(err)); setSimulating(false); }
      }
    };
    tick();
    const t = setInterval(tick, SIMULATE_MS);
    return () => { cancelled = true; clearInterval(t); };
  }, [simulating, load]);

  const clearSimulation = async () => {
    setSimulating(false);
    try {
      await locationApi.clearSimulation();
      setSelectedId(null);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const markers = useMemo(
    () => items.map((s) => ({
      id: s.shipperId,
      lat: s.latitude,
      lng: s.longitude,
      tone: s.isStale ? 'stale' : s.isSimulated ? 'sim' : 'live',
      title: s.shipperName,
      lines: [
        s.shipperPhone,
        s.warehouseCode ? `Kho ${s.warehouseCode}` : 'Chưa gán kho',
        `Cập nhật ${timeAgo(s.updatedAt)}${s.isSimulated ? ' (giả lập)' : ''}`,
        s.activeOrders.length > 0 ? `Đang xử lý: ${s.activeOrders.join(', ')}` : 'Không có đơn đang xử lý',
      ],
    })),
    [items],
  );

  const online = items.filter((s) => !s.isStale).length;
  const stale = items.length - online;
  const busy = items.filter((s) => s.activeOrders.length > 0).length;
  const simulated = items.filter((s) => s.isSimulated).length;

  return (
    <>
      <PageHeader
        title="Bản đồ shipper"
        subtitle="Xem các shipper đang chia sẻ vị trí. Danh sách tự cập nhật mỗi 10 giây."
      />

      <div className="grid grid-4 section">
        <StatCard index={0} label="Đang trực tuyến" value={loading ? '—' : online} />
        <StatCard index={1} label="Mất tín hiệu" value={loading ? '—' : stale} />
        <StatCard index={2} label="Đang xử lý đơn" value={loading ? '—' : busy} />
        <StatCard index={3} label="Vị trí giả lập" value={loading ? '—' : simulated} />
      </div>

      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">Vị trí các shipper</div>
            <div className="card-sub">Chấm xanh: đang trực tuyến · Chấm xám: mất tín hiệu · Chấm tím: vị trí giả lập</div>
          </div>
          <div className="acc-tools">
            <button className="btn" onClick={() => setAuto(!auto)}>{auto ? 'Tạm dừng tự cập nhật' : 'Bật tự cập nhật'}</button>
            <button className="btn" onClick={load}>Làm mới</button>
            <button className="btn" onClick={() => setFitSignal(fitSignal + 1)} disabled={items.length === 0}>Căn lại bản đồ</button>
          </div>
        </div>

        {error && <div className="acc-banner">{error}</div>}

        {isAdmin && (
          <div className="map-tools">
            <button className={`btn ${simulating ? 'btn-primary' : ''}`} onClick={() => setSimulating(!simulating)}>
              {simulating ? 'Dừng giả lập' : 'Bật giả lập vị trí'}
            </button>
            <button className="btn" onClick={clearSimulation} disabled={simulated === 0 && !simulating}>Xóa dữ liệu giả lập</button>
          </div>
        )}

        {simulated > 0 && (
          <div className="map-note">
            Đang hiển thị {simulated} vị trí <b>giả lập</b> để minh họa vì hệ thống chưa có shipper vận hành thật. Các shipper này di chuyển theo tuyến mẫu, không phải vị trí thực tế.
          </div>
        )}

        <div className="map-layout" style={{ marginTop: 16 }}>
          <LiveMap markers={markers} selectedId={selectedId} fitSignal={fitSignal} height={560} />

          <div className="map-list">
            {items.map((s) => (
              <button
                key={s.shipperId}
                type="button"
                className={`map-item ${selectedId === s.shipperId ? 'selected' : ''}`}
                onClick={() => setSelectedId(s.shipperId)}
              >
                <div className="top">
                  <b>{s.shipperName}</b>
                  <span>
                    <span className={`st ${s.isStale ? 'st-gray' : 'st-green'}`}>{s.isStale ? 'Mất tín hiệu' : 'Trực tuyến'}</span>
                    {s.isSimulated && <span className="st st-purple" style={{ marginLeft: 6 }}>Giả lập</span>}
                  </span>
                </div>
                <div className="meta">
                  {s.shipperPhone}{s.warehouseCode ? ` · Kho ${s.warehouseCode}` : ''}
                  <br />
                  Cập nhật {timeAgo(s.updatedAt)}
                  <br />
                  {s.activeOrders.length > 0 ? `Đang xử lý: ${s.activeOrders.join(', ')}` : 'Không có đơn đang xử lý'}
                </div>
              </button>
            ))}
            {!loading && items.length === 0 && (
              <div className="acc-empty">
                Chưa có shipper nào chia sẻ vị trí.
                {isAdmin ? ' Bấm "Bật giả lập vị trí" để xem thử.' : ''}
              </div>
            )}
            {loading && items.length === 0 && <div className="acc-empty">Đang tải...</div>}
          </div>
        </div>
      </div>
    </>
  );
}
