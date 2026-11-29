// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Repositories\Implementations\
using Microsoft.EntityFrameworkCore;
using SpreeExpress.Api.Data;
using SpreeExpress.Api.Entities;
using SpreeExpress.Api.Repositories.Interfaces;

namespace SpreeExpress.Api.Repositories.Implementations;

public class AddressRepository : IAddressRepository
{
    private readonly AppDbContext _db;

    public AddressRepository(AppDbContext db) => _db = db;

    public Task<List<SavedAddress>> ListByUserAsync(Guid userId) =>
        _db.SavedAddresses.Where(a => a.UserId == userId).ToListAsync();

    public void Add(SavedAddress address) => _db.SavedAddresses.Add(address);

    public void Remove(SavedAddress address) => _db.SavedAddresses.Remove(address);

    public async Task SaveAsync() => await _db.SaveChangesAsync();
}
