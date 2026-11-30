// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\utils\
// Xuất file Excel (.xlsx) ngay trên trình duyệt bằng thư viện exceljs (cài: npm install exceljs).
// Thư viện chỉ được tải khi bấm nút xuất nên không làm chậm trang.

// Định dạng tiền: 1.250.000đ (Excel hiểu là số nên vẫn cộng trừ được), số âm màu đỏ
export const MONEY_FORMAT = '#,##0"đ";[Red]-#,##0"đ"';

// Định dạng các kiểu số dùng trong báo cáo
const FORMATS = {
  money: MONEY_FORMAT,
  int: '#,##0',
  decimal: '#,##0.0',
  percent: '0.0"%"',
};

const BLUE = 'FF1D4ED8';
const GREY = 'FFE2E8F0';
const MUTED = 'FF64748B';

// build(workbook): hàm do trang truyền vào để tạo các sheet
export async function downloadExcel(filename, build) {
  const mod = await import('exceljs');
  const ExcelJS = mod.default ?? mod;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Spree Express';
  workbook.created = new Date();
  build(workbook);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Thông báo lỗi dễ hiểu khi xuất Excel thất bại
export function excelErrorMessage(err) {
  const msg = err?.message ?? '';
  if (msg.includes('exceljs') || msg.includes('import')) {
    return 'Chưa cài thư viện xuất Excel. Hãy chạy "npm install exceljs" trong thư mục frontend rồi chạy lại.';
  }
  return 'Không xuất được file Excel. Vui lòng thử lại.';
}

// ---------- Báo cáo dạng bảng (dùng chung cho các trang báo cáo) ----------
// spec = {
//   title: 'BÁO CÁO ...',
//   subtitle: 'Kỳ báo cáo ...',
//   sheets: [{
//     name: 'Tên sheet',
//     columns: [{ header, key, width, format: 'money' | 'int' | 'decimal' | 'percent', wrap }],
//     rows: [{ key: giá trị, ... }],         // có thể thêm _formats: { key: 'percent' } để đổi định dạng riêng một dòng
//     total: { key: giá trị, ... },          // dòng tổng cộng (không bắt buộc)
//     notes: ['Ghi chú ...'],                // không bắt buộc
//   }],
// }
function styleHeader(row) {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
}

function addReportSheet(workbook, sheet, title, subtitle) {
  const cols = sheet.columns;
  const n = cols.length;
  const ws = workbook.addWorksheet(sheet.name);
  ws.columns = cols.map((c) => ({ key: c.key, width: c.width ?? 16 }));

  ws.mergeCells(1, 1, 1, n);
  ws.getCell(1, 1).value = sheet.title ?? title;
  ws.getCell(1, 1).font = { bold: true, size: 16 };

  ws.mergeCells(2, 1, 2, n);
  ws.getCell(2, 1).value = subtitle ?? '';

  ws.mergeCells(3, 1, 3, n);
  ws.getCell(3, 1).value = `Ngày xuất: ${new Date().toLocaleString('vi-VN')}`;
  ws.getCell(3, 1).font = { color: { argb: MUTED } };

  // Dòng tiêu đề cột
  const headerRowIndex = 5;
  cols.forEach((c, i) => { ws.getCell(headerRowIndex, i + 1).value = c.header; });
  styleHeader(ws.getRow(headerRowIndex));

  const writeRow = (rowIndex, data) => {
    cols.forEach((c, i) => {
      const cell = ws.getCell(rowIndex, i + 1);
      const v = data[c.key];
      cell.value = v === '' || v === undefined ? null : v;
      const fmt = data._formats?.[c.key] ?? c.format;
      if (fmt && FORMATS[fmt]) cell.numFmt = FORMATS[fmt];
      cell.alignment = { vertical: 'middle', wrapText: Boolean(c.wrap) };
      cell.border = { bottom: { style: 'thin', color: { argb: GREY } } };
    });
  };

  let r = headerRowIndex + 1;
  sheet.rows.forEach((row) => { writeRow(r, row); r += 1; });

  if (sheet.total) {
    writeRow(r, sheet.total);
    const totalRow = ws.getRow(r);
    totalRow.font = { bold: true };
    totalRow.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREY } }; });
    r += 1;
  }

  if (sheet.rows.length === 0 && !sheet.total) {
    ws.mergeCells(r, 1, r, n);
    ws.getCell(r, 1).value = 'Không có dữ liệu trong kỳ này.';
    ws.getCell(r, 1).font = { italic: true, color: { argb: MUTED } };
    r += 1;
  }

  (sheet.notes ?? []).forEach((text, i) => {
    r += i === 0 ? 1 : 0;
    ws.mergeCells(r, 1, r, n);
    const cell = ws.getCell(r, 1);
    cell.value = text;
    cell.font = { italic: true, color: { argb: MUTED } };
    cell.alignment = { wrapText: true, vertical: 'top' };
    ws.getRow(r).height = 36;
    r += 1;
  });

  ws.views = [{ state: 'frozen', ySplit: headerRowIndex }];
}

export function buildReportWorkbook(workbook, { title, subtitle, sheets }) {
  sheets.forEach((s) => addReportSheet(workbook, s, title, subtitle));
}

export function downloadReportExcel(filename, spec) {
  return downloadExcel(filename, (workbook) => buildReportWorkbook(workbook, spec));
}
