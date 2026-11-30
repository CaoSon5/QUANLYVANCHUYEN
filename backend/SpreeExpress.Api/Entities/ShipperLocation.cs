// Đặt vào: backend\SpreeExpress.Api\Entities\
namespace SpreeExpress.Api.Entities;

// Vị trí mới nhất của mỗi shipper (mỗi shipper đúng một dòng, luôn được ghi đè bằng vị trí mới)
public class ShipperLocation
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ShipperId { get; set; }
    public User? Shipper { get; set; }

    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double? AccuracyMeters { get; set; }

    // true: vị trí do chế độ giả lập tạo ra (để demo), không phải vị trí thật
    public bool IsSimulated { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
