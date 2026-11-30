// Đặt vào: backend\SpreeExpress.Api\Repositories\Interfaces\
using SpreeExpress.Api.Entities;

namespace SpreeExpress.Api.Repositories.Interfaces;

public class ShipperLocationRow
{
    public Guid ShipperId { get; set; }
    public string ShipperName { get; set; } = string.Empty;
    public string ShipperPhone { get; set; } = string.Empty;
    public string? WarehouseCode { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double? AccuracyMeters { get; set; }
    public bool IsSimulated { get; set; }
    public DateTime UpdatedAt { get; set; }
}

// Thông tin tối thiểu của đơn để kiểm tra quyền xem vị trí
public class OrderLocationInfo
{
    public Guid SellerId { get; set; }
    public OrderStatus Status { get; set; }
    public Guid? PickupShipperId { get; set; }
    public Guid? DeliveryShipperId { get; set; }
}

public class ShipperRef
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public interface ILocationRepository
{
    Task UpsertAsync(Guid shipperId, double latitude, double longitude, double? accuracyMeters, bool simulated);
    Task RemoveAsync(Guid shipperId);
    Task<int> RemoveSimulatedAsync();

    Task<List<ShipperLocationRow>> ListAsync();
    Task<ShipperLocationRow?> GetAsync(Guid shipperId);

    // Mã các đơn mỗi shipper đang xử lý (đang đi lấy hoặc đang giao)
    Task<Dictionary<Guid, List<string>>> ActiveOrderCodesAsync(IEnumerable<Guid> shipperIds);

    Task<OrderLocationInfo?> GetOrderInfoAsync(Guid orderId);

    // Danh sách shipper đang hoạt động, dùng cho chế độ giả lập
    Task<List<ShipperRef>> ListActiveShippersAsync(int take);
}
