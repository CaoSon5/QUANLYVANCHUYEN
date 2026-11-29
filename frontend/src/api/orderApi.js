// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\api\
import axiosClient from './axiosClient';

export const orderApi = {
  // Người bán
  pickupWarehouses: () => axiosClient.get('/api/orders/pickup-warehouses').then((r) => r.data),
  destinations: () => axiosClient.get('/api/orders/destinations').then((r) => r.data),
  fee: (weightKg, direct = false) => axiosClient.get('/api/orders/fee', { params: { weightKg, direct } }).then((r) => r.data),
  create: (data) => axiosClient.post('/api/orders', data).then((r) => r.data),
  update: (id, data) => axiosClient.put(`/api/orders/${id}`, data).then((r) => r.data),
  cancel: (id, reason) => axiosClient.post(`/api/orders/${id}/cancel`, { reason }).then((r) => r.data),
  listMine: (params) => axiosClient.get('/api/orders/mine', { params }).then((r) => r.data),
  byCode: (code) => axiosClient.get(`/api/orders/by-code/${encodeURIComponent(code)}`).then((r) => r.data),

  // Admin, Điều phối viên: xem mọi đơn
  listAll: (params) => axiosClient.get('/api/orders', { params }).then((r) => r.data),

  // Ảnh minh chứng: cần gửi kèm token nên tải về dạng blob rồi mới hiển thị
  photoBlob: (orderId, photoId) =>
    axiosClient.get(`/api/orders/${orderId}/photos/${photoId}`, { responseType: 'blob' }).then((r) => r.data),
  // Admin, Điều phối viên: các đơn đang nằm trong một kho (FR09)
  listByWarehouse: (warehouseId, params) =>
    axiosClient.get(`/api/orders/by-warehouse/${warehouseId}`, { params }).then((r) => r.data),

  // Điều phối viên, Admin phân công shipper thủ công (FR27)
  assignableShippers: (id) => axiosClient.get(`/api/orders/${id}/assignable-shippers`).then((r) => r.data),
  assign: (id, shipperId) => axiosClient.post(`/api/orders/${id}/assign`, { shipperId }).then((r) => r.data),

  // Người bán xác nhận đã nhận lại hàng hoàn (FR68)
  confirmReturn: (id) => axiosClient.post(`/api/orders/${id}/confirm-return`).then((r) => r.data),

  // Dùng chung
  get: (id) => axiosClient.get(`/api/orders/${id}`).then((r) => r.data),
  summary: () => axiosClient.get('/api/orders/summary').then((r) => r.data),
};

export const pickupApi = {
  available: (params) => axiosClient.get('/api/pickups/available', { params }).then((r) => r.data),
  mine: (params) => axiosClient.get('/api/pickups/mine', { params }).then((r) => r.data),
  accept: (id) => axiosClient.post(`/api/pickups/${id}/accept`).then((r) => r.data),
  confirm: (id, data) => axiosClient.post(`/api/pickups/${id}/confirm`, data).then((r) => r.data),
};

// Nhân viên kho: nhập hàng vào kho và xem hàng của kho mình
export const warehouseOrderApi = {
  // scope: 'incoming' (đang trên đường về kho) | 'inventory' (đang lưu kho)
  list: (scope, params) =>
    axiosClient.get('/api/warehouse-orders', { params: { scope, ...params } }).then((r) => r.data),
  receive: (data) => axiosClient.post('/api/warehouse-orders/receive', data).then((r) => r.data),
  // Xuất hàng cho shipper đã nhận giao
  dispatch: (data) => axiosClient.post('/api/warehouse-orders/dispatch', data).then((r) => r.data),
  // Bàn giao hàng hoàn cho người bán (FR68)
  handOverReturn: (data) => axiosClient.post('/api/warehouse-orders/return-handover', data).then((r) => r.data),
};

// Shipper: nhận giao hàng tại kho mình phụ trách
export const deliveryApi = {
  available: (params) => axiosClient.get('/api/deliveries/available', { params }).then((r) => r.data),
  // status: 'accepted' (đã nhận, chờ lấy ở kho) | 'out_for_delivery' (đang đi giao)
  mine: (params) => axiosClient.get('/api/deliveries/mine', { params }).then((r) => r.data),
  // Lịch sử giao hàng (result: 'delivered' | 'failed' | bỏ trống là tất cả)
  // Thống kê cho Tổng quan (days: 7 | 30)
  stats: (params) => axiosClient.get('/api/deliveries/stats', { params }).then((r) => r.data),
  history: (params) => axiosClient.get('/api/deliveries/history', { params }).then((r) => r.data),
  accept: (id) => axiosClient.post(`/api/deliveries/${id}/accept`).then((r) => r.data),
  // Kết quả giao: gửi FormData (có thể kèm ảnh)
  deliver: (id, formData) => axiosClient.post(`/api/deliveries/${id}/delivered`, formData).then((r) => r.data),
  fail: (id, formData) => axiosClient.post(`/api/deliveries/${id}/failed`, formData).then((r) => r.data),
};
