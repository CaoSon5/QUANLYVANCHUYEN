// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\pages\Reports\
import { useState } from 'react';
import StatCard from '../../components/common/StatCard';
import { reportApi } from '../../api/reportApi';
import { downloadReportExcel, excelErrorMessage } from '../../utils/excel';
import { formatDateOnly, formatShortMoney, formatVnd } from '../../utils/format';
import useReport from './useReport';
import '../Accounts/accounts.css';
import './reports.css';

// Màu tỉ lệ: từ 90% trở lên tốt, dưới 70% cần chú ý
const rateClass = (v) => (v == null ? '' : v >= 90 ? 'rate-good' : v < 70 ? 'rate-bad' : 'rate-mid');

// FR16: hiệu suất làm việc của từng shipper
export default function ShipperReport({ range }) {
  const { data, loading, error } = useReport(
    () => reportApi.shippers({ from: range.from, to: range.to }),
    [range.from, range.to],
  );

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const exportExcel = async () => {
    if (!data) return;
    setExporting(true);
    setExportError('');
    try {
      await downloadReportExcel(`bao-cao-shipper-${data.from}-${data.to}.xlsx`, {
        title: 'BÁO CÁO HIỆU SUẤT SHIPPER',
        subtitle: `Từ ${formatDateOnly(data.from)} đến ${formatDateOnly(data.to)}, xếp theo số đơn giao thành công`,
        sheets: [{
          name: 'Hiệu suất shipper',
          columns: [
            { header: 'Shipper', key: 'name', width: 26 },
            { header: 'Số điện thoại', key: 'phone', width: 16 },
            { header: 'Kho', key: 'warehouse', width: 12 },
            { header: 'Đơn đã lấy', key: 'pickups', width: 14, format: 'int' },
            { header: 'Giao thành công', key: 'delivered', width: 16, format: 'int' },
            { header: 'Giao thất bại', key: 'failed', width: 14, format: 'int' },
            { header: 'Tỉ lệ thành công', key: 'rate', width: 16, format: 'percent' },
            { header: 'COD đã thu', key: 'cod', width: 20, format: 'money' },
            { header: 'Giờ giao trung bình', key: 'hours', width: 20, format: 'decimal' },
          ],
          rows: data.shippers.map((s) => ({
            name: s.isActive ? s.fullName : `${s.fullName} (đã khóa)`,
            phone: s.phone, warehouse: s.warehouseCode ?? '', pickups: s.pickups, delivered: s.delivered,
            failed: s.failed, rate: s.successRate ?? '', cod: s.codCollected, hours: s.averageDeliveryHours ?? '',
          })),
          total: data.shippers.length > 0 ? {
            name: 'Tổng cộng', pickups: data.totalPickups, delivered: data.totalDelivered,
            failed: data.totalFailed, cod: data.totalCod,
          } : null,
          notes: ['Số liệu đếm theo từng lần thao tác của shipper trong lịch sử đơn. Giờ giao trung bình tính từ lúc kho xuất hàng đến lúc giao thành công.'],
        }],
      });
    } catch (err) {
      setExportError(excelErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      {(error || exportError) && <div className="acc-banner">{error || exportError}</div>}

      <div className="grid grid-4 section">
        <StatCard index={0} label="Đơn đã lấy hàng" value={data ? data.totalPickups : '—'} />
        <StatCard index={1} label="Giao thành công" value={data ? data.totalDelivered : '—'} />
        <StatCard index={2} label="Giao thất bại" value={data ? data.totalFailed : '—'} />
        <StatCard index={3} label="COD đã thu" value={data ? formatShortMoney(data.totalCod) : '—'} />
      </div>

      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">Hiệu suất từng shipper</div>
            <div className="card-sub">
              {data ? `Từ ${formatDateOnly(data.from)} đến ${formatDateOnly(data.to)}, xếp theo số đơn giao thành công` : 'Đang tải...'}
            </div>
          </div>
          <button className="btn" disabled={!data || exporting} onClick={exportExcel}>{exporting ? 'Đang xuất...' : 'Xuất file Excel'}</button>
        </div>

        <div className="acc-scroll">
          <table className="data-table" style={{ minWidth: 860 }}>
            <thead>
              <tr>
                <th>SHIPPER</th><th>KHO</th><th>ĐÃ LẤY</th><th>GIAO THÀNH CÔNG</th><th>GIAO THẤT BẠI</th>
                <th>TỈ LỆ THÀNH CÔNG</th><th>COD ĐÃ THU</th><th>GIỜ GIAO TB</th>
              </tr>
            </thead>
            <tbody>
              {data?.shippers.map((s) => (
                <tr key={s.shipperId}>
                  <td>
                    <b>{s.fullName}</b>{!s.isActive && <span className="muted"> (đã khóa)</span>}
                    <div className="muted" style={{ fontSize: 13 }}>{s.phone}</div>
                  </td>
                  <td>{s.warehouseCode ?? <span className="muted">—</span>}</td>
                  <td>{s.pickups}</td>
                  <td><b>{s.delivered}</b></td>
                  <td>{s.failed}</td>
                  <td className={rateClass(s.successRate)}>{s.successRate == null ? '—' : `${s.successRate}%`}</td>
                  <td>{s.codCollected > 0 ? formatVnd(s.codCollected) : <span className="muted">—</span>}</td>
                  <td>{s.averageDeliveryHours == null ? <span className="muted">—</span> : `${s.averageDeliveryHours} giờ`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.shippers.length === 0 && <div className="acc-empty">Chưa có shipper nào hoạt động trong kỳ này.</div>}
          {loading && !data && <div className="acc-empty">Đang tải...</div>}
        </div>

        <div className="report-note">
          Số liệu đếm theo từng lần thao tác của shipper trong lịch sử đơn. Giờ giao trung bình tính từ lúc kho xuất hàng đến lúc giao thành công.
          Hiệu suất <b>tài xế</b> xem ở thẻ riêng "Hiệu suất tài xế".
        </div>
      </div>
    </>
  );
}
