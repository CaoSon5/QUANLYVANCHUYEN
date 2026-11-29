// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Data\Configurations\
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SpreeExpress.Api.Entities;

namespace SpreeExpress.Api.Data.Configurations;

public class SavedAddressConfiguration : IEntityTypeConfiguration<SavedAddress>
{
    public void Configure(EntityTypeBuilder<SavedAddress> b)
    {
        b.ToTable("saved_addresses");
        b.HasKey(x => x.Id);

        b.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.Label).HasMaxLength(60);
        b.Property(x => x.ContactName).IsRequired().HasMaxLength(100);
        b.Property(x => x.Phone).IsRequired().HasMaxLength(20);
        b.Property(x => x.Address).IsRequired().HasMaxLength(300);
        b.Property(x => x.District).HasMaxLength(100);
        b.Property(x => x.Province).HasMaxLength(100);

        b.HasIndex(x => new { x.UserId, x.Kind });

        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.PickupWarehouse).WithMany().HasForeignKey(x => x.PickupWarehouseId).OnDelete(DeleteBehavior.Restrict);
    }
}
