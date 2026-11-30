// Đặt vào: frontend\src\pages\Tracking\OrderLiveMap.jsx
// Người bán: xem shipper của đơn đang ở đâu. Chỉ hiện khi shipper đang đến lấy hàng hoặc đang giao.
import { useEffect, useMemo, useState } from 'react';
import LiveMap from '../../components/map/LiveMap';
import { locationApi } from '../../api/locationApi';
import { getErrorMessage } from '../../api/authApi';
import { timeAgo } from '../../utils/timeAgo';
import '../Accounts/accounts.css';
import '../../components/map/map.css';

const ACTIVE_STATUSES = ['pickup_accepted', 'out_for_delivery'];
const REFRESH_MS = 10000;

const PURPOSE_TEXT = {
  pickup: 'Shipper đang trên đường đến lấy hàng của bạn',
  delivery: 'Shipper đang giao hàng đến người nhận',
};

export default function OrderLiveMap({ order }) {
  const active = ACTIVE_STATUSES.includes(order.status);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    setData(null);

    const load = () => locationApi
      .forOrder(order.id)
      .then((d) => { if (!cancelled) { setData(d); setError(''); } })
      .catch((err) => { if (!cancelled) setError(getErrorMessage(err)); });

    load();
    const t = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(t); };
  }, [order.id, order.status, active]);

  const markers = useMemo(() => {
    if (!data?.available) return [];
    return [{
      id: 'shipper',
      lat: data.latitude,
      lng: data.longitude,
      tone: data.isStale ? 'stale' : data.isSimulated ? 'sim' : 'order',
      title: data.shipperName,
      lines: [data.shipperPhone, `Cập nhật ${timeAgo(data.updatedAt)}`],
    }];
  }, [data]);

  if (!active) return null;

  return (
    <div className="card section">
      <div className="card-title">Vị trí shipper</div>
      <div className="card-sub">Tự cập nhật mỗi 10 giây</div>

      {error && <div className="acc-banner">{error}</div>}

      {data && !data.available && <div className="acc-empty">{data.message}</div>}
      {!data && !error && <div className="acc-empty">Đang tìm vị trí shipper...</div>}

      {data?.available && (
        <>
          <LiveMap markers={markers} height={320} />
          <div className="map-info">
            <div><b>{PURPOSE_TEXT[data.purpose] ?? 'Shipper của đơn'}</b></div>
            <div>
              {data.shipperName} · <a href={`tel:${data.shipperPhone}`}>{data.shipperPhone}</a> · cập nhật {timeAgo(data.updatedAt)}
            </div>
            {data.isStale && <div className="muted">Đã hơn 1 phút chưa nhận được vị trí mới, đây là vị trí cuối cùng của shipper.</div>}
            {data.isSimulated && <div className="muted">Vị trí giả lập để minh họa, không phải vị trí thực tế.</div>}
          </div>
        </>
      )}
    </div>
  );
}
