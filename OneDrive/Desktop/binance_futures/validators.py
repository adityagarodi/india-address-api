"""Input validation for CLI and order parameters (USDT-M futures)."""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation
from enum import Enum
from typing import Any


class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class OrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"
    STOP = "STOP"  # Stop-Limit (advanced)


SYMBOL_PATTERN = re.compile(r"^[A-Z0-9]{6,20}$")


class ValidationError(ValueError):
    """Raised when user or API inputs fail validation."""


def validate_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if not s:
        raise ValidationError("Symbol cannot be empty.")
    if not SYMBOL_PATTERN.match(s):
        raise ValidationError(
            "Symbol must be alphanumeric uppercase (e.g., BTCUSDT), 6-20 characters."
        )
    if not s.endswith("USDT"):
        raise ValidationError("This bot targets USDT-M futures; symbol must end with USDT.")
    return s


def validate_side(side: str) -> str:
    u = side.strip().upper()
    if u not in OrderSide._value2member_map_:
        raise ValidationError(f"Side must be one of: {', '.join(OrderSide)}")
    return u


def validate_order_type(order_type: str) -> str:
    u = order_type.strip().upper()
    if u not in OrderType._value2member_map_:
        raise ValidationError(
            f"Order type must be one of: {', '.join(OrderType)}. "
            "Use STOP for stop-limit (requires --stop-price)."
        )
    return u


def validate_quantity(quantity: str | float | Decimal) -> str:
    raw = str(quantity).strip()
    if not raw:
        raise ValidationError("Quantity cannot be empty.")
    try:
        q = Decimal(raw)
    except InvalidOperation as exc:
        raise ValidationError(f"Invalid quantity: {quantity!r}") from exc
    if q <= 0:
        raise ValidationError("Quantity must be positive.")
    # Preserve user precision; API accepts string quantities
    return format(q.normalize(), "f")


def validate_price(price: str | float | Decimal | None, required: bool) -> str | None:
    if price is None or (isinstance(price, str) and not price.strip()):
        if required:
            raise ValidationError("Price is required for LIMIT and STOP orders.")
        return None
    raw = str(price).strip()
    try:
        p = Decimal(raw)
    except InvalidOperation as exc:
        raise ValidationError(f"Invalid price: {price!r}") from exc
    if p <= 0:
        raise ValidationError("Price must be positive.")
    return format(p.normalize(), "f")


def validate_stop_price(stop_price: str | float | Decimal | None, order_type: str) -> str | None:
    if order_type != OrderType.STOP.value:
        if stop_price is not None and str(stop_price).strip():
            raise ValidationError("--stop-price is only used with order type STOP.")
        return None
    if stop_price is None or (isinstance(stop_price, str) and not stop_price.strip()):
        raise ValidationError("Stop price is required for STOP (stop-limit) orders.")
    raw = str(stop_price).strip()
    try:
        sp = Decimal(raw)
    except InvalidOperation as exc:
        raise ValidationError(f"Invalid stop price: {stop_price!r}") from exc
    if sp <= 0:
        raise ValidationError("Stop price must be positive.")
    return format(sp.normalize(), "f")


def validate_limit_constraints(order_type: str, price: str | None, stop_price: str | None) -> None:
    if order_type == OrderType.LIMIT.value and price is None:
        raise ValidationError("LIMIT orders require --price.")
    if order_type == OrderType.STOP.value:
        if price is None or stop_price is None:
            raise ValidationError("STOP orders require both --price (limit) and --stop-price.")
    if order_type == OrderType.MARKET.value and price is not None:
        raise ValidationError("MARKET orders must not include --price.")


def summarize_params(params: dict[str, Any]) -> dict[str, Any]:
    """Return a copy safe for logging (no secrets)."""
    return {k: v for k, v in params.items() if k.lower() not in ("signature", "apikey")}
