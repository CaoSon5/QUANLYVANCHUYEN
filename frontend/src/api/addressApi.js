// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\api\
import axiosClient from './axiosClient';

// Sổ địa chỉ của người bán: địa chỉ lấy hàng và địa chỉ khách quen
export const addressApi = {
  // params: { kind: 'pickup' | 'receiver', search }
  list: (params) => axiosClient.get('/api/addresses', { params }).then((r) => r.data),
  create: (body) => axiosClient.post('/api/addresses', body).then((r) => r.data),
  update: (id, body) => axiosClient.put(`/api/addresses/${id}`, body).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/api/addresses/${id}`),
  setDefault: (id) => axiosClient.post(`/api/addresses/${id}/default`).then((r) => r.data),
};
