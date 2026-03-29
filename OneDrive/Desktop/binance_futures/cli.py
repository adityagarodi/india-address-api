#!/usr/bin/env python3
"""
CLI entry point for Binance Futures Testnet order placement.

Example:
  python cli.py place --symbol BTCUSDT --side BUY --type MARKET --quantity 0.001
  python cli.py place --symbol BTCUSDT --side BUY --type LIMIT --quantity 0.001 --price 50000
  python cli.py place --symbol ETHUSDT --side SELL --type STOP --quantity 0.01 --price 3000 --stop-price 3050
"""

from __future__ import annotations

import sys
from typing import Optional

import typer

from client import BinanceAPIError, BinanceFuturesClient, ping_testnet
from logging_config import setup_logging
from orders import execute_order, format_order_response, format_order_summary
from validators import (
    ValidationError,
    validate_limit_constraints,
    validate_order_type,
    validate_price,
    validate_quantity,
    validate_side,
    validate_stop_price,
    validate_symbol,
)

app = typer.Typer(
    name="binance-futures-testnet",
    help="Place USDT-M futures orders on Binance Testnet (testnet.binancefuture.com).",
    no_args_is_help=True,
)


@app.command("place")
def place_order(
    symbol: str = typer.Option(..., "--symbol", "-s", help="e.g. BTCUSDT"),
    side: str = typer.Option(..., "--side", help="BUY or SELL"),
    order_type: str = typer.Option(
        ...,
        "--type",
        "-t",
        help="MARKET, LIMIT, or STOP (stop-limit; requires --stop-price)",
    ),
    quantity: str = typer.Option(..., "--quantity", "-q", help="Order quantity (base asset)"),
    price: Optional[str] = typer.Option(
        None,
        "--price",
        "-p",
        help="Limit price (required for LIMIT and STOP)",
    ),
    stop_price: Optional[str] = typer.Option(
        None,
        "--stop-price",
        help="Trigger price for STOP (stop-limit) only",
    ),
    log_file: str = typer.Option(
        "binance_futures_bot.log",
        "--log-file",
        help="Path to log file",
    ),
) -> None:
    """Validate inputs, show summary, place order, print result."""
    setup_logging(log_file=log_file)
    try:
        sym = validate_symbol(symbol)
        sd = validate_side(side)
        ot = validate_order_type(order_type)
        qty = validate_quantity(quantity)

        needs_price = ot in ("LIMIT", "STOP")
        pr = validate_price(price, required=needs_price)
        sp = validate_stop_price(stop_price, ot)
        validate_limit_constraints(ot, pr, sp)

        summary = format_order_summary(sym, sd, ot, qty, pr, sp)
        typer.echo(summary)
        typer.echo()

        client = BinanceFuturesClient()
        result = execute_order(
            client,
            symbol=sym,
            side=sd,
            order_type=ot,
            quantity=qty,
            price=pr,
            stop_price=sp,
        )

        typer.secho("SUCCESS: Order accepted.", fg="green", bold=True)
        typer.echo(format_order_response(result))
        typer.echo()
        typer.echo(f"Raw response: {result}")

    except ValidationError as e:
        typer.secho(f"Validation error: {e}", fg="red", err=True)
        raise typer.Exit(code=2) from e
    except BinanceAPIError as e:
        typer.secho(f"API error: {e}", fg="red", err=True)
        if getattr(e, "payload", None):
            typer.echo(f"Details: {e.payload}", err=True)
        raise typer.Exit(code=1) from e
    except Exception as e:  # noqa: BLE001 — last-resort user feedback
        typer.secho(f"Unexpected error: {e}", fg="red", err=True)
        raise typer.Exit(code=3) from e


@app.command("ping")
def ping_cmd(
    log_file: str = typer.Option("binance_futures_bot.log", "--log-file"),
) -> None:
    """Test connectivity to Testnet REST API (unsigned ping)."""
    setup_logging(log_file=log_file)
    try:
        out = ping_testnet()
        typer.secho("SUCCESS: Testnet reachable.", fg="green")
        typer.echo(str(out))
    except BinanceAPIError as e:
        typer.secho(f"API error: {e}", fg="red", err=True)
        raise typer.Exit(code=1) from e


def main() -> None:
    app()


if __name__ == "__main__":
    main()
