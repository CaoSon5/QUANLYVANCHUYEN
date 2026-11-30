// Đặt vào: backend\SpreeExpress.Api\Controllers\
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SpreeExpress.Api.DTOs;
using SpreeExpress.Api.Services.Interfaces;

namespace SpreeExpress.Api.Controllers;

[ApiController]
[Route("api/locations")]
[Authorize]
public class LocationsController : ControllerBase
{
    private readonly ILocationService _locations;

    public LocationsController(ILocationService locations) => _locations = locations;

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string Role => User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    // ----- Shipper: chia sẻ vị trí của mình -----

    [Authorize(Roles = "Shipper")]
    [HttpPut("me")]
    public async Task<IActionResult> UpdateMine(LocationUpdateRequest request)
    {
        await _locations.UpdateMyAsync(UserId, request);
        return NoContent();
    }

    [Authorize(Roles = "Shipper")]
    [HttpDelete("me")]
    public async Task<IActionResult> StopMine()
    {
        await _locations.StopSharingAsync(UserId);
        return NoContent();
    }

    // ----- Quản lý, Điều phối viên: bản đồ mọi shipper -----

    [Authorize(Roles = "Admin,Dispatcher")]
    [HttpGet]
    public async Task<ActionResult<List<ShipperLocationDto>>> List() =>
        Ok(await _locations.ListAsync());

    // ----- Người bán (đơn của mình), Quản lý, Điều phối viên -----

    [Authorize(Roles = "Seller,Admin,Dispatcher")]
    [HttpGet("order/{orderId:guid}")]
    public async Task<ActionResult<OrderLocationDto>> ForOrder(Guid orderId) =>
        Ok(await _locations.GetForOrderAsync(UserId, Role, orderId));

    // ----- Chế độ giả lập (chỉ Quản lý) -----

    [Authorize(Roles = "Admin")]
    [HttpPost("simulate/step")]
    public async Task<ActionResult<SimulationResultDto>> SimulateStep() =>
        Ok(new SimulationResultDto { Count = await _locations.SimulateStepAsync() });

    [Authorize(Roles = "Admin")]
    [HttpDelete("simulate")]
    public async Task<ActionResult<SimulationResultDto>> ClearSimulation() =>
        Ok(new SimulationResultDto { Count = await _locations.ClearSimulationAsync() });
}
