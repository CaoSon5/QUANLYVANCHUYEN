// Đặt vào: frontend\src\pages\Addresses\PickupAddressSection.jsx
import { useCallback, useEffect, useState } from 'react';
import { addressApi } from '../../api/addressApi';
import { getErrorMessage } from '../../api/authApi';
import AddressFormModal from './AddressFormModal';
import '../Accounts/accounts.css';
import '../Orders/orders.css';

// Mục "Địa chỉ lấy hàng" trong hồ sơ người bán. Địa chỉ mặc định sẽ tự điền khi tạo đơn.
export default function PickupAddressSection() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null); // { address | null } khi mở form
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await addressApi.list({ kind: 'pickup' });
      setItems(list.filter((a) => a.kind === 'pickup'));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (a) => {
    if (!window.confirm(`Xóa địa chỉ "${a.label || a.contactName}"?`)) return;
    setBusyId(a.id);
    setError('');
    try {
      await addressApi.remove(a.id);
      setMessage('Đã xóa địa chỉ.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const makeDefault = async (a) => {
    setBusyId(a.id);
    setError('');
    try {
      await addressApi.setDefault(a.id);
      setMessage(`Đã đặt "${a.label || a.contactName}" làm địa chỉ lấy hàng mặc định.`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">Địa chỉ lấy hàng</div>
            <div className="card-sub">Địa chỉ mặc định sẽ tự điền khi bạn tạo yêu cầu lấy hàng.</div>
          </div>
          <button className="btn btn-primary" onClick={() => setEditing({ address: null })}>Thêm địa chỉ</button>
        </div>

        {message && <div className="od-ok">{message}</div>}
        {error && <div className="acc-banner">{error}</div>}

        <div className="acc-scroll">
          {items.length > 0 && (
            <table className="data-table" style={{ minWidth: 760 }}>
              <thead><tr><th>TÊN / NGƯỜI GỬI</th><th>ĐỊA CHỈ LẤY HÀNG</th><th>KHO LẤY HÀNG</th><th /></tr></thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <b>{a.label || a.contactName}</b>{a.isDefault && <span className="st st-green" style={{ marginLeft: 8 }}>Mặc định</span>}
                      <div className="muted" style={{ fontSize: 13 }}>{a.label ? `${a.contactName} · ` : ''}{a.phone}</div>
                    </td>
                    <td>{a.address}</td>
                    <td>
                      <b>{a.pickupWarehouseCode}</b><div className="muted" style={{ fontSize: 13 }}>{a.pickupWarehouseName}</div>
                      {!a.pickupWarehouseActive && <div style={{ color: '#b45309', fontSize: 13 }}>Kho đã ngừng hoạt động, hãy sửa và chọn kho khác</div>}
                    </td>
                    <td>
                      <div className="row-actions">
                        {!a.isDefault && <button className="act-btn" disabled={busyId === a.id} onClick={() => makeDefault(a)}>Đặt mặc định</button>}
                        <button className="act-btn" onClick={() => setEditing({ address: a })}>Sửa</button>
                        <button className="act-btn danger" disabled={busyId === a.id} onClick={() => remove(a)}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && items.length === 0 && !error && (
            <div className="acc-empty">Chưa có địa chỉ lấy hàng nào. Thêm địa chỉ cửa hàng để tự điền khi tạo đơn.</div>
          )}
          {loading && items.length === 0 && <div className="acc-empty">Đang tải...</div>}
        </div>
      </div>

      {editing && (
        <AddressFormModal
          address={editing.address}
          onClose={() => setEditing(null)}
          onSaved={(saved, wasEdit) => {
            setEditing(null);
            setMessage(wasEdit ? 'Đã cập nhật địa chỉ.' : 'Đã thêm địa chỉ lấy hàng.');
            load();
          }}
        />
      )}
    </>
  );
}
