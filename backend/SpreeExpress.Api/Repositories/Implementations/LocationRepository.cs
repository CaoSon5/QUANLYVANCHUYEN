// Đặt vào: backend\SpreeExpress.Api\Repositories\Implementations\
using Microsoft.EntityFrameworkCore;
using SpreeExpress.Api.Data;
using SpreeExpress.Api.Entities;
using SpreeExpress.Api.Repositories.Interfaces;

namespace SpreeExpress.Api.Repositories.Implementations;

public class LocationRepository : ILocationRepository
{
    private readonly AppDbContext _db;

    public LocationRepository(AppDbContext db) => _db = db;

    public async Task UpsertAsync(Guid shipperId, double latitude, double longitude, double? accuracyMeters, bool simulated)
    {
        var now = DateTime.UtcNow;

        // Cập nhật dòng có sẵn; chưa có thì thêm mới
        var updated = await _db.ShipperLocations
            .Where(x => x.ShipperId == shipperId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(x => x.Latitude, latitude)
                .SetProperty(x => x.Longitude, longitude)
                .SetProperty(x => x.AccuracyMeters, accuracyMeters)
                .SetProperty(x => x.IsSimulated, simulated)
                .SetProperty(x => x.UpdatedAt, now));

        if (updated > 0) return;

        _db.ShipperLocations.Add(new ShipperLocation
        {
            ShipperId = shipperId,
            Latitude = latitude,
            Longitude = longitude,
            AccuracyMeters = accuracyMeters,
            IsSimulated = simulated,
            UpdatedAt = now,
        });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Hai yêu cầu cùng thêm một lúc: yêu cầu kia đã ghi, lần gửi kế tiếp sẽ cập nhật bình thường
            _db.ChangeTracker.Clear();
        }
    }

    public Task RemoveAsync(Guid shipperId) =>
        _db.ShipperLocations.Where(x => x.ShipperId == shipperId).ExecuteDeleteAsync();

    public Task<int> RemoveSimulatedAsync() =>
        _db.ShipperLocations.Where(x => x.IsSimulated).ExecuteDeleteAsync();

    private IQueryable<ShipperLocationRow> Rows() =>
        _db.ShipperLocations.AsNoTracking()
            .Where(l => l.Shipper!.IsActive)
            .Select(l => new ShipperLocationRow
            {
                ShipperId = l.ShipperId,
                ShipperName = l.Shipper!.FullName,
                ShipperPhone = l.Shipper.Phone,
                WarehouseCode = l.Shipper.Warehouse != null ? l.Shipper.Warehouse.Code : null,
                Latitude = l.Latitude,
                Longitude = l.Longitude,
                AccuracyMeters = l.AccuracyMeters,
                IsSimulated = l.IsSimulated,
                UpdatedAt = l.UpdatedAt,
            });

    public Task<List<ShipperLocationRow>> ListAsync() =>
        Rows().OrderBy(r => r.ShipperName).ToListAsync();

    public Task<ShipperLocationRow?> GetAsync(Guid shipperId) =>
        Rows().FirstOrDefaultAsync(r => r.ShipperId == shipperId);

    public async Task<Dictionary<Guid, List<string>>> ActiveOrderCodesAsync(IEnumerable<Guid> shipperIds)
    {
        var ids = shipperIds.ToList();
        var result = new Dictionary<Guid, List<string>>();
        if (ids.Count == 0) return result;

        var rows = await _db.Orders.AsNoTracking()
            .Where(o =>
                (o.PickupShipperId != null && ids.Contains(o.PickupShipperId.Value) && o.Status == OrderStatus.PickupAccepted) ||
                (o.DeliveryShipperId != null && ids.Contains(o.DeliveryShipperId.Value) &&
                    (o.Status == OrderStatus.DeliveryAccepted || o.Status == OrderStatus.OutForDelivery)))
            .Select(o => new { o.Code, o.Status, o.PickupShipperId, o.DeliveryShipperId })
            .ToListAsync();

        foreach (var r in rows)
        {
            var shipperId = r.Status == OrderStatus.PickupAccepted ? r.PickupShipperId : r.DeliveryShipperId;
            if (shipperId is null) continue;
            if (!result.TryGetValue(shipperId.Value, out var list))
                result[shipperId.Value] = list = new List<string>();
            list.Add(r.Code);
        }

        return result;
    }

    public Task<OrderLocationInfo?> GetOrderInfoAsync(Guid orderId) =>
        _db.Orders.AsNoTracking()
            .Where(o => o.Id == orderId)
            .Select(o => new OrderLocationInfo
            {
                SellerId = o.SellerId,
                Status = o.Status,
                PickupShipperId = o.PickupShipperId,
                DeliveryShipperId = o.DeliveryShipperId,
            })
            .FirstOrDefaultAsync();

    public Task<List<ShipperRef>> ListActiveShippersAsync(int take) =>
        _db.Users.AsNoTracking()
            .Where(u => u.Role == UserRole.Shipper && u.IsActive)
            .OrderBy(u => u.FullName)
            .Select(u => new ShipperRef { Id = u.Id, Name = u.FullName })
            .Take(take)
            .ToListAsync();
}
