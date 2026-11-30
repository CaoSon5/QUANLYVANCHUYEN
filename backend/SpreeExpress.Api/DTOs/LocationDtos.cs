// Đặt vào: backend\SpreeExpress.Api\DTOs\
using System.ComponentModel.DataAnnotations;

namespace SpreeExpress.Api.DTOs;

// Shipper gửi vị trí hiện tại lên máy chủ
public class LocationUpdateRequest
{
    [Range(-90, 90, ErrorMessage = "Vĩ độ không hợp lệ")]
    public double Latitude { get; set; }

    [Range(-180, 180, ErrorMessage = "Kinh độ không hợp lệ")]
    public double Longitude { get; set; }

    [Range(0, 100000, ErrorMessage = "Độ chính xác không hợp lệ")]
    public double? AccuracyMeters { get; set; }
}

// Một shipper trên bản đồ của Quản lý / Điều phối viên
public class ShipperLocationDto
{
    public Guid ShipperId { get; set; }
    public string ShipperName { get; set; } = string.Empty;
    public string ShipperPhone { get; set; } = string.Empty;
    public string? WarehouseCode { get; set; }

    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double? AccuracyMeters { get; set; }

    public bool IsSimulated { get; set; }
    public bool IsStale { get; set; }          // quá 90 giây chưa cập nhật (mất tín hiệu)
    public DateTime UpdatedAt { get; set; }

    // Mã các đơn shipper đang xử lý (đang đi lấy hoặc đang giao)
    public List<string> ActiveOrders { get; set; } = new();
}

// Vị trí shipper của một đơn, cho người bán xem
public class OrderLocationDto
{
    public bool Available { get; set; }
    public string? Message { get; set; }       // lý do chưa có vị trí

    public string? Purpose { get; set; }       // pickup (đang đến lấy hàng) | delivery (đang giao hàng)
    public string? ShipperName { get; set; }
    public string? ShipperPhone { get; set; }

    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public double? AccuracyMeters { get; set; }

    public bool IsSimulated { get; set; }
    public bool IsStale { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class SimulationResultDto
{
    public int Count { get; set; }
}
