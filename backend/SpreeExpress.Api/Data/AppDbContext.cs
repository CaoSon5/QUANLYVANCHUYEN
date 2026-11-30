// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Data\
using Microsoft.EntityFrameworkCore;
using SpreeExpress.Api.Entities;

namespace SpreeExpress.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderStatusHistory> OrderStatusHistory => Set<OrderStatusHistory>();
    public DbSet<OrderPhoto> OrderPhotos => Set<OrderPhoto>();
    public DbSet<Bundle> Bundles => Set<Bundle>();
    public DbSet<SavedAddress> SavedAddresses => Set<SavedAddress>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<TripStop> TripStops => Set<TripStop>();
    public DbSet<TripDiscrepancy> TripDiscrepancies => Set<TripDiscrepancy>();
    public DbSet<CodRemittance> CodRemittances => Set<CodRemittance>();
    public DbSet<Settlement> Settlements => Set<Settlement>();
    public DbSet<SettlementAdjustment> SettlementAdjustments => Set<SettlementAdjustment>();
    public DbSet<ShipperLocation> ShipperLocations => Set<ShipperLocation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Tự nạp mọi cấu hình trong thư mục Data/Configurations
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Bộ đếm sinh mã vận đơn: không bao giờ trùng dù nhiều người tạo đơn cùng lúc
        modelBuilder.HasSequence<long>("order_code_seq");
        modelBuilder.HasSequence<long>("remittance_code_seq");
        modelBuilder.HasSequence<long>("bundle_code_seq");
        modelBuilder.HasSequence<long>("trip_code_seq");
        modelBuilder.HasSequence<long>("settlement_code_seq");
    }
}
