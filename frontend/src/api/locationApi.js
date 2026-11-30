// Đặt vào: frontend\src\api\
import axiosClient from './axiosClient';

export const locationApi = {
  // Shipper: gửi vị trí của mình / tắt chia sẻ
  update: (data) => axiosClient.put('/api/locations/me', data).then((r) => r.data),
  stop: () => axiosClient.delete('/api/locations/me').then((r) => r.data),

  // Quản lý, Điều phối viên: mọi shipper đang chia sẻ vị trí
  list: () => axiosClient.get('/api/locations').then((r) => r.data),

  // Người bán: vị trí shipper của một đơn
  forOrder: (orderId) => axiosClient.get(`/api/locations/order/${orderId}`).then((r) => r.data),

  // Chế độ giả lập (chỉ Quản lý)
  simulateStep: () => axiosClient.post('/api/locations/simulate/step').then((r) => r.data),
  clearSimulation: () => axiosClient.delete('/api/locations/simulate').then((r) => r.data),
};
