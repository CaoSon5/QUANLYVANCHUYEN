// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\pages\Reports\
import { useState } from 'react';
import StatCard from '../../components/common/StatCard';
import { reportApi } from '../../api/reportApi';
import { downloadReportExcel, excelErrorMessage } from '../../utils/excel';
import { formatDateTime } from '../../utils/format';
import useReport from './useReport';
import '../Accounts/accounts.css';
import './reports.css';

// FR17: tồn kho theo từng kho, tại thời điểm xem
export default function InventoryReport() {
  const { data, loading, error, reload } = useReport(() => reportApi.inventory(), []);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const exportExcel = async () => {
    if (!data) return;
    setExporting(true);
    setExportError('');
    try {
      const sum = (key) => data.warehouses.reduce((a, w) => a + (w[key] ?? 0), 0);
      await downloadReportExcel('bao-cao-ton-kho.xlsx', {
        title: 'BÁO CÁO TỒN KHO',
        subtitle: `Số liệu tại thời điểm ${formatDateTime(data.generatedAt)}`,
        sheets: [{
          name: 'Tồn kho theo kho',
          columns: [
            { header: 'Mã kho', key: 'code', width: 12 },
            { header: 'Tên kho', key: 'name', width: 30 },
            { header: 'Loại', key: 'type', width: 16 },
            { header: 'Đang về kho', key: 'incoming', width: 14, format: 'int' },
            { header: 'Đã nhập kho', key: 'inStock', width: 14, format: 'int' },
            { header: 'Đã gộp bao', key: 'bundled', width: 14, format: 'int' },
            { header: 'Chờ xuất', key: 'awaiting', width: 12, format: 'int' },
            { header: 'Chờ giao lại', key: 'retry', width: 14, format: 'int' },
            { header: 'Chờ hoàn', key: 'returning', width: 12, format: 'int' },
            { header: 'Tổng đơn', key: 'total', width: 12, format: 'int' },
            { header: 'Tổng kiện', key: 'pieces', width: 12, format: 'int' },
            { header: 'Quá 48 giờ', key: 'stale', width: 12, format: 'int' },
            { header: 'Giờ lưu trung bình', key: 'hours', width: 18, format: 'decimal' },
          ],
          rows: data.warehouses.map((w) => ({
            code: w.code, name: w.isActive ? w.name : `${w.name} (đã ngừng)`,
            type: w.type === 'regional' ? 'Kho vùng' : 'Kho địa phương',
            incoming: w.incoming, inStock: w.inStock, bundled: w.bundled, awaiting: w.awaitingDispatch,
            retry: w.retry, returning: w.returning, total: w.totalOrders, pieces: w.pieces,
            stale: w.stale48h, hours: w.averageStorageHours ?? '',
          })),
          total: data.warehouses.length > 0 ? {
            code: 'Tổng cộng', incoming: sum('incoming'), inStock: sum('inStock'), bundled: sum('bundled'),
            awaiting: sum('awaitingDispatch'), retry: sum('retry'), returning: sum('returning'),
            total: sum('totalOrders'), pieces: sum('pieces'), stale: sum('stale48h'),
          } : null,
          notes: ['"Đang về kho" là đơn shipper đã lấy hàng nhưng kho chưa nhập. "Quá 48 giờ" tính từ lúc nhập kho. Số liệu là ảnh chụp tại thời điểm xuất, không phụ thuộc khoảng ngày.'],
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
        <StatCard index={0} label="Đơn đang nằm trong kho" value={data ? data.totalOrders : '—'} />
        <StatCard index={1} label="Lưu quá 48 giờ" value={data ? data.totalStale : '—'} />
        <StatCard index={2} label="Đang trên đường về kho" value={data ? data.totalIncoming : '—'} />
        <StatCard index={3} label="Chờ xuất cho shipper" value={data ? data.totalAwaitingDispatch : '—'} />
      </div>

      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">Tồn kho theo từng kho</div>
            <div className="card-sub">{data ? `Cập nhật lúc ${formatDateTime(data.generatedAt)}` : 'Đang tải...'}</div>
          </div>
          <div className="acc-tools">
            <button className="btn" onClick={reload} disabled={loading}>{loading ? 'Đang tải...' : 'Làm mới'}</button>
            <button className="btn" disabled={!data || exporting} onClick={exportExcel}>{exporting ? 'Đang xuất...' : 'Xuất file Excel'}</button>
          </div>
        </div>

        <div className="acc-scroll">
          <table className="data-table" style={{ minWidth: 1060 }}>
            <thead>
              <tr>
                <th>KHO</th><th>ĐANG VỀ KHO</th><th>ĐÃ NHẬP KHO</th><th>ĐÃ GỘP BAO</th><th>CHỜ XUẤT</th><th>CHỜ GIAO LẠI</th>
                <th>CHỜ HOÀN</th><th>TỔNG ĐƠN</th><th>TỔNG KIỆN</th><th>QUÁ 48 GIỜ</th><th>GIỜ LƯU TB</th>
              </tr>
            </thead>
            <tbody>
              {data?.warehouses.map((w) => (
                <tr key={w.id}>
                  <td>
                    <b>{w.code}</b>{!w.isActive && <span className="muted"> (đã ngừng)</span>}
                    <div className="muted" style={{ fontSize: 13 }}>{w.name} · {w.type === 'regional' ? 'Kho vùng' : 'Kho địa phương'}</div>
                  </td>
                  <td>{w.incoming}</td>
                  <td>{w.inStock}</td>
                  <td>{w.bundled}</td>
                  <td>{w.awaitingDispatch}</td>
                  <td>{w.retry}</td>
                  <td>{w.returning}</td>
                  <td><b>{w.totalOrders}</b></td>
                  <td>{w.pieces}</td>
                  <td className={w.stale48h > 0 ? 'rate-bad' : ''}>{w.stale48h}</td>
                  <td>{w.averageStorageHours == null ? <span className="muted">—</span> : `${w.averageStorageHours} giờ`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.warehouses.length === 0 && <div className="acc-empty">Chưa có kho nào.</div>}
          {loading && !data && <div className="acc-empty">Đang tải...</div>}
        </div>

        <div className="report-note">
          "Đang về kho" là đơn shipper đã lấy hàng nhưng kho chưa nhập. "Quá 48 giờ" tính từ lúc nhập kho. Số liệu là ảnh chụp tại thời điểm xem, không phụ thuộc khoảng ngày.
        </div>
      </div>
    </>
  );
}
