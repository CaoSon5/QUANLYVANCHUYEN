// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Controllers\
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SpreeExpress.Api.DTOs;
using SpreeExpress.Api.Services.Interfaces;

namespace SpreeExpress.Api.Controllers;

// Sổ địa chỉ của người bán: địa chỉ lấy hàng và địa chỉ khách quen
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Seller")]
public class AddressesController : ControllerBase
{
    private readonly IAddressService _addresses;

    public AddressesController(IAddressService addresses) => _addresses = addresses;

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // kind = pickup | receiver (bỏ trống = tất cả)
    [HttpGet]
    public async Task<ActionResult<List<SavedAddressDto>>> List([FromQuery] string? kind, [FromQuery] string? search) =>
        Ok(await _addresses.ListAsync(UserId, kind, search));

    [HttpPost]
    public async Task<ActionResult<SavedAddressDto>> Create(SaveAddressRequest request) =>
        Ok(await _addresses.CreateAsync(UserId, request));

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<SavedAddressDto>> Update(Guid id, SaveAddressRequest request) =>
        Ok(await _addresses.UpdateAsync(UserId, id, request));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await _addresses.DeleteAsync(UserId, id);
        return NoContent();
    }

    // Đặt làm địa chỉ lấy hàng mặc định
    [HttpPost("{id:guid}/default")]
    public async Task<ActionResult<SavedAddressDto>> SetDefault(Guid id) =>
        Ok(await _addresses.SetDefaultAsync(UserId, id));
}
