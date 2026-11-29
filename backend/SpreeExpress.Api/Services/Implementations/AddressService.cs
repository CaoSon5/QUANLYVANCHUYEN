// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Services\Implementations\
using SpreeExpress.Api.DTOs;
using SpreeExpress.Api.Entities;
using SpreeExpress.Api.Helpers;
using SpreeExpress.Api.Repositories.Interfaces;
using SpreeExpress.Api.Services.Interfaces;

namespace SpreeExpress.Api.Services.Implementations;

// Sổ địa chỉ của người bán: lưu sẵn địa chỉ lấy hàng và địa chỉ khách quen để chọn lại khi tạo đơn
public class AddressService : IAddressService
{
    private const int MaxPerKind = 50;

    private readonly IAddressRepository _addresses;
    private readonly IWarehouseRepository _warehouses;
    private readonly IUserRepository _users;

    public AddressService(IAddressRepository addresses, IWarehouseRepository warehouses, IUserRepository users)
    {
        _addresses = addresses;
        _warehouses = warehouses;
        _users = users;
    }

    public async Task<List<SavedAddressDto>> ListAsync(Guid userId, string? kind, string? search)
    {
        await GetSellerAsync(userId);

        var list = (await _addresses.ListByUserAsync(userId)).AsEnumerable();

        if (!string.IsNullOrWhiteSpace(kind))
        {
            var k = ParseKind(kind) ?? throw new AppException("Loại địa chỉ không hợp lệ", 400);
            list = list.Where(a => a.Kind == k);
        }

        var text = search?.Trim();
        if (!string.IsNullOrEmpty(text))
        {
            list = list.Where(a =>
                Has(a.Label, text) || Has(a.ContactName, text) || Has(a.Phone, text)
                || Has(a.Address, text) || Has(a.District, text) || Has(a.Province, text));
        }

        var ordered = list
            .OrderBy(a => a.Kind)
            .ThenByDescending(a => a.IsDefault)
            .ThenBy(a => a.Label ?? a.ContactName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();

        return await ToDtosAsync(ordered);
    }

    public async Task<SavedAddressDto> CreateAsync(Guid userId, SaveAddressRequest request)
    {
        await GetSellerAsync(userId);

        var kind = ParseKind(request.Kind) ?? throw new AppException("Vui lòng chọn loại địa chỉ", 400);
        var all = await _addresses.ListByUserAsync(userId);

        if (all.Count(a => a.Kind == kind) >= MaxPerKind)
            throw new AppException($"Sổ địa chỉ đã đầy (tối đa {MaxPerKind} địa chỉ mỗi loại). Hãy xóa bớt địa chỉ cũ", 409);

        var clean = await ValidateAsync(kind, request);
        if (all.Any(a => a.Kind == kind && IsSame(a, clean)))
            throw new AppException("Địa chỉ này đã có trong sổ", 409);

        var address = new SavedAddress { UserId = userId, Kind = kind };
        Apply(address, clean);

        // Địa chỉ lấy hàng đầu tiên tự thành mặc định; chọn mặc định thì bỏ mặc định của các địa chỉ khác
        if (kind == AddressKind.Pickup)
        {
            var first = !all.Any(a => a.Kind == AddressKind.Pickup);
            if (first || request.IsDefault)
            {
                foreach (var other in all.Where(a => a.Kind == AddressKind.Pickup)) other.IsDefault = false;
                address.IsDefault = true;
            }
        }

        _addresses.Add(address);
        await _addresses.SaveAsync();
        return (await ToDtosAsync(new List<SavedAddress> { address }))[0];
    }

    public async Task<SavedAddressDto> UpdateAsync(Guid userId, Guid id, SaveAddressRequest request)
    {
        await GetSellerAsync(userId);

        var all = await _addresses.ListByUserAsync(userId);
        var address = all.FirstOrDefault(a => a.Id == id)
                      ?? throw new AppException("Không tìm thấy địa chỉ", 404);

        // Loại địa chỉ không đổi được, muốn đổi thì xóa và thêm lại
        if (!string.IsNullOrWhiteSpace(request.Kind) && ParseKind(request.Kind) != address.Kind)
            throw new AppException("Không đổi được loại địa chỉ", 400);

        var clean = await ValidateAsync(address.Kind, request);
        if (all.Any(a => a.Id != id && a.Kind == address.Kind && IsSame(a, clean)))
            throw new AppException("Địa chỉ này đã có trong sổ", 409);

        Apply(address, clean);
        address.UpdatedAt = DateTime.UtcNow;

        if (address.Kind == AddressKind.Pickup && request.IsDefault && !address.IsDefault)
        {
            foreach (var other in all.Where(a => a.Kind == AddressKind.Pickup && a.Id != id)) other.IsDefault = false;
            address.IsDefault = true;
        }

        await _addresses.SaveAsync();
        return (await ToDtosAsync(new List<SavedAddress> { address }))[0];
    }

    public async Task DeleteAsync(Guid userId, Guid id)
    {
        await GetSellerAsync(userId);

        var all = await _addresses.ListByUserAsync(userId);
        var address = all.FirstOrDefault(a => a.Id == id)
                      ?? throw new AppException("Không tìm thấy địa chỉ", 404);

        _addresses.Remove(address);

        // Xóa địa chỉ mặc định thì chuyển mặc định sang địa chỉ lấy hàng được cập nhật gần nhất
        if (address.Kind == AddressKind.Pickup && address.IsDefault)
        {
            var next = all
                .Where(a => a.Kind == AddressKind.Pickup && a.Id != id)
                .OrderByDescending(a => a.UpdatedAt)
                .FirstOrDefault();
            if (next is not null) next.IsDefault = true;
        }

        await _addresses.SaveAsync();
    }

    public async Task<SavedAddressDto> SetDefaultAsync(Guid userId, Guid id)
    {
        await GetSellerAsync(userId);

        var all = await _addresses.ListByUserAsync(userId);
        var address = all.FirstOrDefault(a => a.Id == id)
                      ?? throw new AppException("Không tìm thấy địa chỉ", 404);
        if (address.Kind != AddressKind.Pickup)
            throw new AppException("Chỉ đặt mặc định được cho địa chỉ lấy hàng", 400);

        foreach (var other in all.Where(a => a.Kind == AddressKind.Pickup)) other.IsDefault = false;
        address.IsDefault = true;

        await _addresses.SaveAsync();
        return (await ToDtosAsync(new List<SavedAddress> { address }))[0];
    }

    // ================= helpers =================

    private async Task<User> GetSellerAsync(Guid userId)
    {
        var user = await _users.GetByIdAsync(userId) ?? throw new AppException("Tài khoản không tồn tại", 401);
        if (user.Role != UserRole.Seller)
            throw new AppException("Chỉ người bán mới dùng được sổ địa chỉ", 403);
        return user;
    }

    private static AddressKind? ParseKind(string? text) =>
        (text ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "pickup" => AddressKind.Pickup,
            "receiver" => AddressKind.Receiver,
            _ => null,
        };

    private static bool Has(string? source, string text) =>
        source is not null && source.Contains(text, StringComparison.OrdinalIgnoreCase);

    private sealed record Clean(
        string? Label, string ContactName, string Phone, string Address,
        string? District, string? Province, Guid? WarehouseId);

    // Kiểm tra và chuẩn hóa dữ liệu theo loại địa chỉ, cùng quy tắc với form tạo đơn để chọn từ sổ không bị từ chối
    private async Task<Clean> ValidateAsync(AddressKind kind, SaveAddressRequest r)
    {
        var name = (r.ContactName ?? string.Empty).Trim();
        var address = (r.Address ?? string.Empty).Trim();
        if (name.Length == 0) throw new AppException("Vui lòng nhập tên", 400);
        if (address.Length == 0) throw new AppException("Vui lòng nhập địa chỉ", 400);

        var phone = PublicMask.NormalizePhone(r.Phone)
                    ?? throw new AppException("Số điện thoại không hợp lệ", 400);

        var label = string.IsNullOrWhiteSpace(r.Label) ? null : r.Label.Trim();

        if (kind == AddressKind.Receiver)
        {
            var district = (r.District ?? string.Empty).Trim();
            var province = (r.Province ?? string.Empty).Trim();
            if (district.Length == 0) throw new AppException("Vui lòng nhập quận/huyện", 400);
            if (province.Length == 0) throw new AppException("Vui lòng nhập tỉnh/thành", 400);
            return new Clean(label, name, phone, address, district, province, null);
        }

        // Địa chỉ lấy hàng: phải chọn một kho địa phương đang hoạt động sẽ đến lấy hàng
        if (r.PickupWarehouseId is null)
            throw new AppException("Vui lòng chọn kho sẽ đến lấy hàng", 400);
        var active = await _warehouses.GetActiveAsync();
        var warehouse = active.FirstOrDefault(w => w.Id == r.PickupWarehouseId && w.Type == WarehouseType.Local)
                        ?? throw new AppException("Kho lấy hàng không hợp lệ hoặc đã ngừng hoạt động", 400);

        return new Clean(label, name, phone, address, null, null, warehouse.Id);
    }

    // Trùng khi cùng số điện thoại và cùng địa chỉ (không phân biệt hoa thường)
    private static bool IsSame(SavedAddress a, Clean c) =>
        a.Phone == c.Phone && string.Equals(a.Address.Trim(), c.Address, StringComparison.OrdinalIgnoreCase);

    private static void Apply(SavedAddress a, Clean c)
    {
        a.Label = c.Label;
        a.ContactName = c.ContactName;
        a.Phone = c.Phone;
        a.Address = c.Address;
        a.District = c.District;
        a.Province = c.Province;
        a.PickupWarehouseId = c.WarehouseId;
    }

    private async Task<List<SavedAddressDto>> ToDtosAsync(List<SavedAddress> list)
    {
        var rows = new Dictionary<Guid, WarehouseRow>();
        foreach (var id in list.Where(a => a.PickupWarehouseId.HasValue).Select(a => a.PickupWarehouseId!.Value).Distinct())
        {
            var row = await _warehouses.GetRowAsync(id);
            if (row is not null) rows[id] = row;
        }

        return list.Select(a =>
        {
            rows.TryGetValue(a.PickupWarehouseId ?? Guid.Empty, out var w);
            return new SavedAddressDto
            {
                Id = a.Id,
                Kind = a.Kind == AddressKind.Pickup ? "pickup" : "receiver",
                Label = a.Label,
                ContactName = a.ContactName,
                Phone = a.Phone,
                Address = a.Address,
                District = a.District,
                Province = a.Province,
                PickupWarehouseId = a.PickupWarehouseId,
                PickupWarehouseCode = w?.Code,
                PickupWarehouseName = w?.Name,
                PickupWarehouseActive = w?.IsActive ?? false,
                IsDefault = a.IsDefault,
                CreatedAt = a.CreatedAt,
                UpdatedAt = a.UpdatedAt,
            };
        }).ToList();
    }
}
