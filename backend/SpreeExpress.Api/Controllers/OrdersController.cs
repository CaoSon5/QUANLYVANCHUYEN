// Đặt vào: D:\spreeexpress_supabase\spreeexpress\backend\SpreeExpress.Api\Controllers\
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SpreeExpress.Api.DTOs;
using SpreeExpress.Api.Services.Interfaces;

namespace SpreeExpress.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orders;

    public OrdersController(IOrderService orders) => _orders = orders;

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // ----- Người bán -----

    [Authorize(Roles = "Seller")]
    [HttpGet("pickup-warehouses")]
    public async Task<ActionResult<List<WarehouseOptionDto>>> PickupWarehouses() =>
        Ok(await _orders.GetPickupWarehousesAsync());

    // Danh sách quận/huyện (kho địa phương) nhóm theo kho vùng, để người bán chọn địa chỉ nhận
    [Authorize(Roles = "Seller")]
    [HttpGet("destinations")]
    public async Task<ActionResult<List<ReceiverAreaDto>>> Destinations() =>
        Ok(await _orders.GetDestinationOptionsAsync());

    [Authorize(Roles = "Seller")]
    [HttpGet("fee")]
    public ActionResult Fee([FromQuery] decimal weightKg, [FromQuery] bool direct = false) =>
        Ok(new { fee = _orders.EstimateFee(weightKg, direct) });

    [Authorize(Roles = "Seller")]
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(OrderRequest request) =>
        Ok(await _orders.CreateAsync(UserId, request));

    [Authorize(Roles = "Seller")]
    [HttpGet("mine")]
    public async Task<ActionResult<PagedResult<OrderDto>>> Mine(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10) =>
        Ok(await _orders.ListMineAsync(UserId, search, status, page, pageSize));

    [Authorize(Roles = "Seller")]
    [HttpGet("by-code/{code}")]
    public async Task<ActionResult<OrderDto>> ByCode(string code) =>
        Ok(await _orders.GetByCodeAsync(UserId, code));

    [Authorize(Roles = "Seller")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<OrderDto>> Update(Guid id, OrderRequest request) =>
        Ok(await _orders.UpdateAsync(UserId, id, request));

    [Authorize(Roles = "Seller")]
    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<OrderDto>> Cancel(Guid id, CancelOrderRequest request) =>
        Ok(await _orders.CancelAsync(UserId, id, request.Reason));

    // FR27: shipper có thể được phân công cho đơn này (cùng kho)
    [Authorize(Roles = "Admin,Dispatcher")]
    [HttpGet("{id:guid}/assignable-shippers")]
    public async Task<ActionResult<List<AssignableShipperDto>>> AssignableShippers(Guid id) =>
        Ok(await _orders.ListAssignableShippersAsync(UserId, id));

    // FR27: phân công shipper thủ công
    [Authorize(Roles = "Admin,Dispatcher")]
    [HttpPost("{id:guid}/assign")]
    public async Task<ActionResult<OrderDto>> Assign(Guid id, AssignOrderRequest request) =>
        Ok(await _orders.ManualAssignAsync(UserId, id, request.ShipperId!.Value));

    // FR09: đơn đang nằm trong một kho (xem chi tiết kho)
    [Authorize(Roles = "Admin,Dispatcher")]
    [HttpGet("by-warehouse/{warehouseId:guid}")]
    public async Task<ActionResult<PagedResult<OrderDto>>> ByWarehouse(
        Guid warehouseId,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10) =>
        Ok(await _orders.ListWarehouseStockAsync(warehouseId, search, page, pageSize));

    // FR68: xác nhận đã nhận lại hàng hoàn
    [Authorize(Roles = "Seller")]
    [HttpPost("{id:guid}/confirm-return")]
    public async Task<ActionResult<OrderDto>> ConfirmReturn(Guid id) =>
        Ok(await _orders.ConfirmReturnReceivedAsync(UserId, id));

    // ----- Admin, Điều phối viên: xem mọi đơn -----

    [Authorize(Roles = "Admin,Dispatcher")]
    [HttpGet]
    public async Task<ActionResult<PagedResult<OrderDto>>> All(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10) =>
        Ok(await _orders.ListAllAsync(search, status, page, pageSize));

    // ----- Dùng chung -----

    [Authorize(Roles = "Seller,Shipper,Warehouse,Admin,Dispatcher")]
    [HttpGet("summary")]
    public async Task<ActionResult<OrderSummaryDto>> Summary() =>
        Ok(await _orders.GetSummaryAsync(UserId));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OrderDto>> Get(Guid id) =>
        Ok(await _orders.GetDetailAsync(UserId, id));

    // Ảnh minh chứng giao hàng (cần đăng nhập và có quyền xem đơn)
    [HttpGet("{id:guid}/photos/{photoId:guid}")]
    public async Task<IActionResult> Photo(Guid id, Guid photoId)
    {
        var (data, contentType) = await _orders.GetPhotoAsync(UserId, id, photoId);
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        return File(data, contentType);
    }
}
