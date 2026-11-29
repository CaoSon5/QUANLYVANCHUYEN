// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Repositories\Interfaces\
using SpreeExpress.Api.Entities;

namespace SpreeExpress.Api.Repositories.Interfaces;

public interface IAddressRepository
{
    // Toàn bộ sổ địa chỉ của một người bán (có theo dõi). Mỗi người tối đa vài chục địa chỉ nên lấy hết một lần.
    Task<List<SavedAddress>> ListByUserAsync(Guid userId);

    void Add(SavedAddress address);
    void Remove(SavedAddress address);
    Task SaveAsync();
}
