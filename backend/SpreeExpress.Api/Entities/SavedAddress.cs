// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Entities\
namespace SpreeExpress.Api.Entities;

// Loại địa chỉ trong sổ địa chỉ của người bán
public enum AddressKind
{
    Pickup,    // Địa chỉ lấy hàng (cửa hàng, kho của người bán)
    Receiver   // Địa chỉ nhận hàng (khách quen)
}

// Một địa chỉ người bán lưu sẵn để chọn lại khi tạo đơn, khỏi phải nhập lại
public class SavedAddress
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public AddressKind Kind { get; set; }
    public string? Label { get; set; }                    // tên gợi nhớ, ví dụ "Cửa hàng chính", "Chị Lan"

    public string ContactName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? District { get; set; }                 // chỉ dùng cho địa chỉ nhận hàng
    public string? Province { get; set; }                 // chỉ dùng cho địa chỉ nhận hàng

    // Chỉ dùng cho địa chỉ lấy hàng: kho địa phương sẽ đến lấy hàng
    public Guid? PickupWarehouseId { get; set; }
    public Warehouse? PickupWarehouse { get; set; }

    public bool IsDefault { get; set; }                   // địa chỉ lấy hàng mặc định

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
