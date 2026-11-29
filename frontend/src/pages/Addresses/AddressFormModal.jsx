// Đặt vào: frontend\src\pages\Addresses\AddressFormModal.jsx
import { useEffect, useState } from 'react';
import Modal from '../../components/common/Modal';
import { addressApi } from '../../api/addressApi';
import { orderApi } from '../../api/orderApi';
import { getErrorMessage } from '../../api/authApi';

const PHONE_REGEX = /^(0|\+84)\d{9}$/;
const cleanPhone = (v) => v.replace(/[\s.\-()]/g, '');

// Thêm hoặc sửa một địa chỉ lấy hàng của người bán. address có giá trị = đang sửa.
export default function AddressFormModal({ address, onClose, onSaved }) {
  const isEdit = Boolean(address);

  const [form, setForm] = useState({
    label: address?.label ?? '',
    contactName: address?.contactName ?? '',
    phone: address?.phone ?? '',
    address: address?.address ?? '',
    pickupWarehouseId: address?.pickupWarehouseActive ? address.pickupWarehouseId : '',
    isDefault: address?.isDefault ?? false,
  });
  const [warehouses, setWarehouses] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  useEffect(() => {
    orderApi.pickupWarehouses().then(setWarehouses).catch(() => {});
  }, []);

  const validate = () => {
    if (!form.contactName.trim()) return 'Vui lòng nhập tên người gửi';
    if (!PHONE_REGEX.test(cleanPhone(form.phone))) return 'Số điện thoại không hợp lệ';
    if (!form.address.trim()) return 'Vui lòng nhập địa chỉ';
    if (!form.pickupWarehouseId) return 'Vui lòng chọn kho sẽ đến lấy hàng';
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const msg = validate();
    if (msg) return setError(msg);

    setError('');
    setLoading(true);
    try {
      const body = {
        kind: 'pickup',
        label: form.label.trim() || null,
        contactName: form.contactName.trim(),
        phone: cleanPhone(form.phone),
        address: form.address.trim(),
        district: null,
        province: null,
        pickupWarehouseId: form.pickupWarehouseId,
        isDefault: form.isDefault,
      };
      const saved = isEdit ? await addressApi.update(address.id, body) : await addressApi.create(body);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <Modal title={`${isEdit ? 'Sửa' : 'Thêm'} địa chỉ lấy hàng`} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="form-label">Tên gợi nhớ (không bắt buộc)</label>
        <input className="form-input" value={form.label} onChange={set('label')} maxLength={60} placeholder="Ví dụ: Cửa hàng chính" autoFocus />

        <label className="form-label">Họ tên người gửi</label>
        <input className="form-input" value={form.contactName} onChange={set('contactName')} maxLength={100} />

        <label className="form-label">Số điện thoại</label>
        <input className="form-input" value={form.phone} onChange={set('phone')} placeholder="0901234567" />

        <label className="form-label">Địa chỉ lấy hàng</label>
        <input className="form-input" value={form.address} onChange={set('address')} maxLength={300} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />

        <label className="form-label">Kho sẽ đến lấy hàng</label>
        <select className="form-input" value={form.pickupWarehouseId} onChange={set('pickupWarehouseId')}>
          <option value="">— Chọn kho —</option>
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} - {w.name}</option>)}
        </select>
        {isEdit && !address.pickupWarehouseActive && (
          <div className="form-hint" style={{ color: '#b45309' }}>Kho trước đây ({address.pickupWarehouseCode}) đã ngừng hoạt động, hãy chọn kho khác.</div>
        )}

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
          Đặt làm địa chỉ lấy hàng mặc định (tự điền khi tạo đơn)
        </label>

        {error && <div className="form-error">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu địa chỉ'}</button>
        </div>
      </form>
    </Modal>
  );
}
