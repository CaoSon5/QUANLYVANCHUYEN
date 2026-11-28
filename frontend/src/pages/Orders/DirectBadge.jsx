// Đặt vào: D:\spreeexpress_supabase\spreeexpress\frontend\src\pages\Orders\
import './orders.css';

// Nhãn "Giao thẳng": đơn cùng khu vực kho phụ trách, shipper lấy hàng xong giao luôn, không qua kho
export default function DirectBadge({ order }) {
  if (!order?.isDirect) return null;
  return (
    <span className="st st-purple" title="Người gửi và người nhận cùng khu vực: shipper lấy hàng xong giao thẳng, không qua kho">
      Giao thẳng
    </span>
  );
}
