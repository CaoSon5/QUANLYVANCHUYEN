// Đặt vào: backend\SpreeExpress.Api\Data\Configurations\
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SpreeExpress.Api.Entities;

namespace SpreeExpress.Api.Data.Configurations;

public class ShipperLocationConfiguration : IEntityTypeConfiguration<ShipperLocation>
{
    public void Configure(EntityTypeBuilder<ShipperLocation> b)
    {
        b.ToTable("shipper_locations");
        b.HasKey(x => x.Id);

        // Mỗi shipper chỉ có một dòng vị trí
        b.HasIndex(x => x.ShipperId).IsUnique();

        b.HasOne(x => x.Shipper).WithMany().HasForeignKey(x => x.ShipperId).OnDelete(DeleteBehavior.Cascade);
    }
}
