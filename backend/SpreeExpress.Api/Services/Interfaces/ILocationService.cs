// Đặt vào: backend\SpreeExpress.Api\Services\Interfaces\
using SpreeExpress.Api.DTOs;

namespace SpreeExpress.Api.Services.Interfaces;

public interface ILocationService
{
    // Shipper: gửi vị trí của mình, hoặc tắt chia sẻ
    Task UpdateMyAsync(Guid shipperId, LocationUpdateRequest request);
    Task StopSharingAsync(Guid shipperId);

    // Quản lý, Điều phối viên: xem mọi shipper đang chia sẻ vị trí
    Task<List<ShipperLocationDto>> ListAsync();

    // Người bán xem shipper của đơn mình (Quản lý, Điều phối viên xem được mọi đơn)
    Task<OrderLocationDto> GetForOrderAsync(Guid userId, string role, Guid orderId);

    // Chế độ giả lập (chỉ Quản lý): để demo khi chưa có shipper chạy thật
    Task<int> SimulateStepAsync();
    Task<int> ClearSimulationAsync();
}
