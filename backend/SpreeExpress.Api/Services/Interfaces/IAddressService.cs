// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Services\Interfaces\
using SpreeExpress.Api.DTOs;

namespace SpreeExpress.Api.Services.Interfaces;

public interface IAddressService
{
    Task<List<SavedAddressDto>> ListAsync(Guid userId, string? kind, string? search);
    Task<SavedAddressDto> CreateAsync(Guid userId, SaveAddressRequest request);
    Task<SavedAddressDto> UpdateAsync(Guid userId, Guid id, SaveAddressRequest request);
    Task DeleteAsync(Guid userId, Guid id);
    Task<SavedAddressDto> SetDefaultAsync(Guid userId, Guid id);
}
