// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\pages\Reports\
import { useState } from 'react';
import StatCard from '../../components/common/StatCard';
import { reportApi } from '../../api/reportApi';
import { downloadReportExcel, excelErrorMessage } from '../../utils/excel';
import { formatDateOnly, formatDateTime, formatShortMoney, formatVnd } from '../../utils/format';
import useReport from './useReport';
import '../Accounts/accounts.css';
import './reports.css';

// FR18: báo cáo đối soát COD, theo dõi tiền từ khách -> shipper -> công ty -> người bán
export default function CodReport({ range }) {
  const { data, loading, error } = useReport(
    () => reportApi.cod({ from: range.from, to: range.to }),
    [range.from, range.to],
  );

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const exportExcel = async () => {
    if (!data) return;
    setExporting(true);
    setExportError('');
    try {
      await downloadReportExcel(`bao-cao-cod-${data.from}-${data.to}.xlsx`, {
        title: 'BÁO CÁO ĐỐI SOÁT COD',
        subtitle: `Kỳ báo cáo: ${formatDateOnly(data.from)} đến ${formatDateOnly(data.to)}`,
        sheets: [
          {
            name: 'Tổng quan',
            columns: [
              { header: 'Chỉ tiêu', key: 'label', width: 40 },
              { header: 'Giá trị', key: 'value', width: 20, format: 'money' },
              { header: 'Ghi chú', key: 'note', width: 46, wrap: true },
            ],
            rows: [
              { label: 'COD shipper đã thu', value: data.codCollected, note: `${data.codOrders} đơn, trong kỳ` },
              { label: 'Kế toán đã nhận từ shipper', value: data.confirmedReceived, note: 'trong kỳ' },
              { label: 'Chênh lệch khi nộp (âm = thiếu)', value: data.netDifference, note: `${data.shortRemittances} phiếu thiếu tiền, trong kỳ` },
              { label: 'Đã chuyển cho người bán', value: data.paidOut, note: `${data.paidSettlements} bảng, trong kỳ` },
              { label: 'Shipper chưa nộp', value: data.held, note: 'tại thời điểm xuất' },
              { label: 'Đã nộp, chờ kế toán xác nhận', value: data.pendingRemittanceAmount, note: `${data.pendingRemittances} phiếu, tại thời điểm xuất` },
              { label: 'Chờ chuyển cho người bán', value: data.pendingPayout, note: `${data.pendingSettlements} bảng, tại thời điểm xuất` },
            ],
          },
          {
            name: 'Shipper đang giữ tiền',
            title: 'SHIPPER ĐANG GIỮ TIỀN COD',
            columns: [
              { header: 'Shipper', key: 'name', width: 28 },
              { header: 'Số điện thoại', key: 'phone', width: 16 },
              { header: 'Số đơn chưa nộp', key: 'orders', width: 18, format: 'int' },
              { header: 'Số tiền đang giữ', key: 'amount', width: 22, format: 'money' },
              { header: 'Đơn cũ nhất giao lúc', key: 'oldest', width: 22 },
            ],
            rows: data.holdings.map((h) => ({
              name: h.shipperName, phone: h.shipperPhone, orders: h.orderCount, amount: h.amount,
              oldest: h.oldestDeliveredAt ? formatDateTime(h.oldestDeliveredAt) : '',
            })),
            total: data.holdings.length > 0 ? {
              name: 'Tổng cộng',
              orders: data.holdings.reduce((a, h) => a + h.orderCount, 0),
              amount: data.holdings.reduce((a, h) => a + h.amount, 0),
            } : null,
            notes: ['Chênh lệch khi nộp = tổng (thực nhận − khai nộp) của các phiếu được kế toán xác nhận trong kỳ; số âm nghĩa là shipper nộp thiếu.'],
          },
        ],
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

      <div className="sub-title">Trong kỳ đã chọn{data ? ` (${formatDateOnly(data.from)} đến ${formatDateOnly(data.to)})` : ''}</div>
      <div className="grid grid-4" style={{ marginTop: 12 }}>
        <StatCard index={0} label="COD shipper đã thu" value={data ? formatShortMoney(data.codCollected) : '—'} />
        <StatCard index={1} label="Kế toán đã nhận từ shipper" value={data ? formatShortMoney(data.confirmedReceived) : '—'} />
        <StatCard index={2} label="Chênh lệch khi nộp" value={data ? (data.netDifference === 0 ? '0đ' : formatShortMoney(data.netDifference)) : '—'} />
        <StatCard index={3} label="Đã chuyển cho người bán" value={data ? formatShortMoney(data.paidOut) : '—'} />
      </div>

      <div className="sub-title">Tại thời điểm xem</div>
      <div className="grid grid-4" style={{ marginTop: 12 }}>
        <StatCard index={0} label="Shipper chưa nộp" value={data ? formatShortMoney(data.held) : '—'} />
        <StatCard index={1} label="Đã nộp, chờ kế toán xác nhận" value={data ? formatShortMoney(data.pendingRemittanceAmount) : '—'} />
        <StatCard index={2} label="Chờ chuyển cho người bán" value={data ? formatShortMoney(data.pendingPayout) : '—'} />
        <StatCard index={3} label="Phiếu nộp thiếu tiền (trong kỳ)" value={data ? data.shortRemittances : '—'} />
      </div>

      <div className="card acc-card section">
        <div className="acc-head">
          <div>
            <div className="card-title">Shipper đang giữ tiền COD</div>
            <div className="card-sub">Tiền đã thu từ khách nhưng chưa nộp về công ty</div>
          </div>
          <button className="btn" disabled={!data || exporting} onClick={exportExcel}>{exporting ? 'Đang xuất...' : 'Xuất file Excel'}</button>
        </div>

        <div className="acc-scroll">
          <table className="data-table" style={{ minWidth: 560 }}>
            <thead><tr><th>SHIPPER</th><th>SỐ ĐƠN CHƯA NỘP</th><th>SỐ TIỀN ĐANG GIỮ</th><th>ĐƠN CŨ NHẤT</th></tr></thead>
            <tbody>
              {data?.holdings.map((h) => (
                <tr key={h.shipperId}>
                  <td><b>{h.shipperName}</b><div className="muted" style={{ fontSize: 13 }}>{h.shipperPhone}</div></td>
                  <td>{h.orderCount}</td>
                  <td><b>{formatVnd(h.amount)}</b></td>
                  <td>{formatDateTime(h.oldestDeliveredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.holdings.length === 0 && <div className="acc-empty">Không shipper nào đang giữ tiền COD chưa nộp.</div>}
          {loading && !data && <div className="acc-empty">Đang tải...</div>}
        </div>

        <div className="report-note">
          Chênh lệch khi nộp = tổng (thực nhận − khai nộp) của các phiếu được kế toán xác nhận trong kỳ; số âm nghĩa là shipper nộp thiếu.
          Muốn xử lý phiếu nộp hoặc bảng đối soát, vào mục <b>Đối soát COD</b>.
        </div>
      </div>
    </>
  );
}
