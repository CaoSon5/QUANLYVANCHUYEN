// Đặt vào: backend\SpreeExpress.Api\Services\Implementations\
using SpreeExpress.Api.DTOs;
using SpreeExpress.Api.Entities;
using SpreeExpress.Api.Helpers;
using SpreeExpress.Api.Repositories.Interfaces;
using SpreeExpress.Api.Services.Interfaces;

namespace SpreeExpress.Api.Services.Implementations;

public class LocationService : ILocationService
{
    // Quá thời gian này chưa có vị trí mới thì coi là mất tín hiệu
    private static readonly TimeSpan StaleAfter = TimeSpan.FromSeconds(90);

    private readonly ILocationRepository _repo;

    public LocationService(ILocationRepository repo) => _repo = repo;

    public Task UpdateMyAsync(Guid shipperId, LocationUpdateRequest r) =>
        _repo.UpsertAsync(shipperId, r.Latitude, r.Longitude, r.AccuracyMeters, simulated: false);

    public Task StopSharingAsync(Guid shipperId) => _repo.RemoveAsync(shipperId);

    public async Task<List<ShipperLocationDto>> ListAsync()
    {
        var rows = await _repo.ListAsync();
        var codes = await _repo.ActiveOrderCodesAsync(rows.Select(r => r.ShipperId));
        var now = DateTime.UtcNow;

        return rows.Select(r => new ShipperLocationDto
        {
            ShipperId = r.ShipperId,
            ShipperName = r.ShipperName,
            ShipperPhone = r.ShipperPhone,
            WarehouseCode = r.WarehouseCode,
            Latitude = r.Latitude,
            Longitude = r.Longitude,
            AccuracyMeters = r.AccuracyMeters,
            IsSimulated = r.IsSimulated,
            IsStale = now - r.UpdatedAt > StaleAfter,
            UpdatedAt = r.UpdatedAt,
            ActiveOrders = codes.TryGetValue(r.ShipperId, out var list) ? list : new List<string>(),
        }).ToList();
    }

    public async Task<OrderLocationDto> GetForOrderAsync(Guid userId, string role, Guid orderId)
    {
        var order = await _repo.GetOrderInfoAsync(orderId)
            ?? throw new AppException("Không tìm thấy đơn hàng", 404);

        // Người bán chỉ xem được đơn của chính mình (trả 404 để không lộ đơn của người khác)
        if (role == nameof(UserRole.Seller) && order.SellerId != userId)
            throw new AppException("Không tìm thấy đơn hàng", 404);

        Guid? shipperId;
        string purpose;
        if (order.Status == OrderStatus.PickupAccepted)
        {
            shipperId = order.PickupShipperId;
            purpose = "pickup";
        }
        else if (order.Status == OrderStatus.OutForDelivery)
        {
            shipperId = order.DeliveryShipperId;
            purpose = "delivery";
        }
        else
        {
            return new OrderLocationDto { Available = false, Message = "Đơn hiện chưa có shipper đang di chuyển." };
        }

        if (shipperId is null)
            return new OrderLocationDto { Available = false, Message = "Đơn chưa có shipper." };

        var loc = await _repo.GetAsync(shipperId.Value);
        if (loc is null)
            return new OrderLocationDto { Available = false, Purpose = purpose, Message = "Shipper chưa bật chia sẻ vị trí." };

        return new OrderLocationDto
        {
            Available = true,
            Purpose = purpose,
            ShipperName = loc.ShipperName,
            ShipperPhone = loc.ShipperPhone,
            Latitude = loc.Latitude,
            Longitude = loc.Longitude,
            AccuracyMeters = loc.AccuracyMeters,
            IsSimulated = loc.IsSimulated,
            IsStale = DateTime.UtcNow - loc.UpdatedAt > StaleAfter,
            UpdatedAt = loc.UpdatedAt,
        };
    }

    // Mỗi lần gọi đặt các shipper đang hoạt động vào đúng vị trí trên tuyến theo thời gian hiện tại
    public async Task<int> SimulateStepAsync()
    {
        var shippers = await _repo.ListActiveShippersAsync(12);
        var now = DateTime.UtcNow;

        // Không đè lên shipper đang chia sẻ vị trí thật
        var real = (await _repo.ListAsync())
            .Where(l => !l.IsSimulated && now - l.UpdatedAt < StaleAfter)
            .Select(l => l.ShipperId)
            .ToHashSet();

        var moved = 0;
        for (var i = 0; i < shippers.Count; i++)
        {
            if (real.Contains(shippers[i].Id)) continue;
            var (lat, lng) = SimulatedRoutes.PositionAt(i, now);
            await _repo.UpsertAsync(shippers[i].Id, lat, lng, 15, simulated: true);
            moved++;
        }

        return moved;
    }

    public Task<int> ClearSimulationAsync() => _repo.RemoveSimulatedAsync();
}

// Các tuyến mẫu quanh TP. Hồ Chí Minh cho chế độ giả lập (vòng khép kín, một vòng khoảng 3 phút)
internal static class SimulatedRoutes
{
    private const double PeriodSeconds = 180;

    private static readonly (double Lat, double Lng)[][] Routes =
    {
        new[] { (10.7798, 106.6990), (10.7769, 106.6954), (10.7725, 106.6980), (10.7716, 106.7044), (10.7769, 106.7058), (10.7830, 106.7010) }, // Quận 1
        new[] { (10.7870, 106.6830), (10.7920, 106.6770), (10.7990, 106.6800), (10.8010, 106.6880), (10.7950, 106.6930), (10.7890, 106.6890) }, // Quận 3, Phú Nhuận
        new[] { (10.7300, 106.7060), (10.7330, 106.7200), (10.7240, 106.7230), (10.7160, 106.7130), (10.7200, 106.7020), (10.7280, 106.7000) }, // Quận 7
        new[] { (10.8050, 106.7120), (10.8120, 106.7000), (10.8080, 106.6910), (10.8000, 106.6960), (10.7990, 106.7080) },                     // Bình Thạnh
        new[] { (10.8500, 106.7650), (10.8600, 106.7800), (10.8520, 106.7900), (10.8420, 106.7800), (10.8440, 106.7680) },                     // Thủ Đức
        new[] { (10.8350, 106.6700), (10.8450, 106.6600), (10.8400, 106.6500), (10.8280, 106.6580), (10.8300, 106.6680) },                     // Gò Vấp
    };

    public static (double Lat, double Lng) PositionAt(int shipperIndex, DateTime utcNow)
    {
        var route = Routes[shipperIndex % Routes.Length];
        var n = route.Length;

        // Vị trí trong vòng (0..1). Mỗi shipper lệch pha nhau để không chồng lên nhau trên cùng một tuyến.
        var seconds = (utcNow - DateTime.UnixEpoch).TotalSeconds;
        var t = (seconds % PeriodSeconds) / PeriodSeconds + shipperIndex * 0.17;
        t -= Math.Floor(t);

        var lengths = new double[n];
        double total = 0;
        for (var i = 0; i < n; i++)
        {
            var a = route[i];
            var b = route[(i + 1) % n];
            lengths[i] = Math.Sqrt(Math.Pow(b.Lat - a.Lat, 2) + Math.Pow(b.Lng - a.Lng, 2));
            total += lengths[i];
        }

        var d = t * total;
        for (var i = 0; i < n; i++)
        {
            if (d <= lengths[i] || i == n - 1)
            {
                var a = route[i];
                var b = route[(i + 1) % n];
                var f = lengths[i] == 0 ? 0 : Math.Min(1, d / lengths[i]);
                return (a.Lat + (b.Lat - a.Lat) * f, a.Lng + (b.Lng - a.Lng) * f);
            }
            d -= lengths[i];
        }

        return route[0];
    }
}
