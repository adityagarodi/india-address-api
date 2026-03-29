"""Order construction and execution for USDT-M futures (Testnet)."""

from __future__ import annotations

from typing import Any

from client import BinanceAPIError, BinanceFuturesClient
from logging_config import get_logger
from validators import OrderType

logger = get_logger("orders")

# Default time in force for limit-style orders
DEFAULT_TIF = "GTC"


def build_order_params(
    symbol: str,
    side: str,
    order_type: str,
    quantity: str,
    price: str | None = None,
    stop_price: str | None = None,
) -> dict[str, Any]:
    """Build signed parameter dict for POST /fapi/v1/order."""
    params: dict[str, Any] = {
        "symbol": symbol,
        "side": side,
        "type": order_type,
        "quantity": quantity,
    }

    if order_type == OrderType.MARKET.value:
        return params

    if order_type == OrderType.LIMIT.value:
        params["price"] = price
        params["timeInForce"] = DEFAULT_TIF
        return params

    if order_type == OrderType.STOP.value:
        params["price"] = price
        params["stopPrice"] = stop_price
        params["timeInForce"] = DEFAULT_TIF
        return params

    raise BinanceAPIError(f"Unsupported order type: {order_type}")


def execute_order(
    client: BinanceFuturesClient,
    symbol: str,
    side: str,
    order_type: str,
    quantity: str,
    price: str | None = None,
    stop_price: str | None = None,
) -> dict[str, Any]:
    """Place order and return raw API response dict."""
    params = build_order_params(
        symbol=symbol,
        side=side,
        order_type=order_type,
        quantity=quantity,
        price=price,
        stop_price=stop_price,
    )
    logger.info("Placing order: %s", params)
    return client.place_order(params)


def format_order_summary(
    symbol: str,
    side: str,
    order_type: str,
    quantity: str,
    price: str | None,
    stop_price: str | None,
) -> str:
    lines = [
        "Order summary",
        "-------------",
        f"  Symbol:      {symbol}",
        f"  Side:        {side}",
        f"  Type:        {order_type}",
        f"  Quantity:    {quantity}",
    ]
    if price is not None:
        lines.append(f"  Price:       {price}")
    if stop_price is not None:
        lines.append(f"  Stop price:  {stop_price}")
    return "\n".join(lines)


def format_order_response(result: dict[str, Any]) -> str:
    """Human-readable execution details from API response."""
    order_id = result.get("orderId")
    status = result.get("status", "N/A")
    executed = result.get("executedQty", "0")
    avg = result.get("avgPrice") or result.get("averagePrice") or "—"
    if avg in ("0", "0.00", ""):
        avg = "— (pending or not filled yet)"
    lines = [
        "Execution result",
        "----------------",
        f"  orderId:      {order_id}",
        f"  status:       {status}",
        f"  executedQty:  {executed}",
        f"  avgPrice:     {avg}",
    ]
    if "clientOrderId" in result:
        lines.append(f"  clientOrderId: {result['clientOrderId']}")
    return "\n".join(lines)
