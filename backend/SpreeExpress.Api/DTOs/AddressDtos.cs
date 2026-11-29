// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\DTOs\
using System.ComponentModel.DataAnnotations;

namespace SpreeExpress.Api.DTOs;

public class SavedAddressDto
{
    public Guid Id { get; set; }
    public string Kind { get; set; } = string.Empty;            // pickup | receiver
    public string? Label { get; set; }
    public string ContactName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? District { get; set; }
    public string? Province { get; set; }

    public Guid? PickupWarehouseId { get; set; }
    public string? PickupWarehouseCode { get; set; }
    public string? PickupWarehouseName { get; set; }
    public bool PickupWarehouseActive { get; set; }             // false nếu kho đã ngừng hoạt động, cần chọn kho khác

    public bool IsDefault { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

// Dùng chung cho thêm mới và sửa. Loại địa chỉ (Kind) chỉ cần khi thêm mới và không đổi được sau đó.
public class SaveAddressRequest
{
    public string? Kind { get; set; }                           // pickup | receiver

    [StringLength(60, ErrorMessage = "Tên gợi nhớ tối đa 60 ký tự")]
    public string? Label { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập tên")]
    [StringLength(100, ErrorMessage = "Tên tối đa 100 ký tự")]
    public string ContactName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại")]
    [StringLength(20, ErrorMessage = "Số điện thoại không hợp lệ")]
    public string Phone { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập địa chỉ")]
    [StringLength(300, ErrorMessage = "Địa chỉ tối đa 300 ký tự")]
    public string Address { get; set; } = string.Empty;

    [StringLength(100, ErrorMessage = "Quận/huyện tối đa 100 ký tự")]
    public string? District { get; set; }

    [StringLength(100, ErrorMessage = "Tỉnh/thành tối đa 100 ký tự")]
    public string? Province { get; set; }

    public Guid? PickupWarehouseId { get; set; }

    public bool IsDefault { get; set; }
}
