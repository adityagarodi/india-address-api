"""Binance USDT-M Futures Testnet REST client with HMAC signing."""

from __future__ import annotations

import hashlib
import hmac
import os
import time
from typing import Any
from urllib.parse import urlencode

import requests

from logging_config import get_logger

logger = get_logger("client")

DEFAULT_BASE_URL = "https://testnet.binancefuture.com"
DEFAULT_RECV_WINDOW = 5000
DEFAULT_TIMEOUT = 30


class BinanceAPIError(Exception):
    """Raised when the API returns a business or HTTP error."""

    def __init__(self, message: str, code: int | None = None, payload: dict[str, Any] | None = None):
        super().__init__(message)
        self.code = code
        self.payload = payload or {}


def ping_testnet(base_url: str | None = None, timeout: int = DEFAULT_TIMEOUT) -> dict[str, Any]:
    """
    Public connectivity check — no API keys required.
    GET /fapi/v1/ping
    """
    base = (base_url or os.environ.get("BINANCE_FUTURES_TESTNET_URL") or DEFAULT_BASE_URL).rstrip("/")
    url = f"{base}/fapi/v1/ping"
    logger.info("HTTP GET %s (public ping)", url)
    try:
        response = requests.get(url, timeout=timeout)
    except requests.RequestException as exc:
        logger.exception("Network error during ping: %s", exc)
        raise BinanceAPIError(f"Network error: {exc}") from exc

    if response.status_code >= 400:
        logger.error("Ping failed status=%s body=%s", response.status_code, response.text[:500])
        raise BinanceAPIError(f"Ping failed (HTTP {response.status_code})")

    if not response.text.strip():
        return {}
    try:
        body: dict[str, Any] = response.json()
    except ValueError as exc:
        raise BinanceAPIError("Invalid JSON from ping endpoint") from exc
    logger.info("Ping OK keys=%s", list(body.keys()) if isinstance(body, dict) else "non-dict")
    return body


class BinanceFuturesClient:
    """
    Minimal signed REST client for Binance Futures Testnet.

    Reads ``BINANCE_TESTNET_API_KEY`` and ``BINANCE_TESTNET_API_SECRET`` from the environment.
    """

    def __init__(
        self,
        api_key: str | None = None,
        api_secret: str | None = None,
        base_url: str | None = None,
        recv_window: int = DEFAULT_RECV_WINDOW,
        timeout: int = DEFAULT_TIMEOUT,
    ) -> None:
        self.api_key = api_key or os.environ.get("BINANCE_TESTNET_API_KEY", "").strip()
        self.api_secret = api_secret or os.environ.get("BINANCE_TESTNET_API_SECRET", "").strip()
        self.base_url = (base_url or os.environ.get("BINANCE_FUTURES_TESTNET_URL") or DEFAULT_BASE_URL).rstrip("/")
        self.recv_window = recv_window
        self.timeout = timeout

        if not self.api_key or not self.api_secret:
            raise BinanceAPIError(
                "Missing API credentials. Set BINANCE_TESTNET_API_KEY and "
                "BINANCE_TESTNET_API_SECRET (see README.md)."
            )

    def _sign(self, query_string: str) -> str:
        return hmac.new(
            self.api_secret.encode("utf-8"),
            query_string.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

    def _post_signed(self, path: str, params: dict[str, Any]) -> dict[str, Any]:
        """
        POST with HMAC SHA256 signature.

        Query string for signing: alphabetically sorted key=value pairs (excluding signature),
        then append ``&signature=...`` to the request body per Binance Futures rules.
        """
        params = dict(params)
        params["timestamp"] = int(time.time() * 1000)
        params["recvWindow"] = self.recv_window
        filtered = {k: v for k, v in params.items() if v is not None}
        query_string = urlencode(sorted(filtered.items()))
        signature = self._sign(query_string)
        body = query_string + "&signature=" + signature
        url = f"{self.base_url}{path}"

        log_params = {k: v for k, v in filtered.items()}
        logger.info("HTTP POST %s signed_params=%s", path, log_params)

        try:
            response = requests.post(
                url,
                data=body,
                headers={
                    "X-MBX-APIKEY": self.api_key,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                timeout=self.timeout,
            )
        except requests.RequestException as exc:
            logger.exception("Network error calling POST %s: %s", path, exc)
            raise BinanceAPIError(f"Network error: {exc}") from exc

        text = response.text
        try:
            parsed: dict[str, Any] = response.json()
        except ValueError:
            logger.error("Non-JSON response status=%s body=%s", response.status_code, text[:2000])
            raise BinanceAPIError(f"Invalid JSON response (HTTP {response.status_code})")

        logger.info(
            "HTTP POST %s -> status=%s keys=%s",
            path,
            response.status_code,
            list(parsed.keys()) if isinstance(parsed, dict) else type(parsed).__name__,
        )
        logger.debug("Response body: %s", parsed)

        if response.status_code >= 400:
            code = parsed.get("code")
            msg = parsed.get("msg", str(parsed))
            logger.error("API error HTTP %s code=%s msg=%s", response.status_code, code, msg)
            raise BinanceAPIError(msg, code=code if isinstance(code, int) else None, payload=parsed)

        return parsed

    def place_order(self, order_params: dict[str, Any]) -> dict[str, Any]:
        """POST /fapi/v1/order with signed parameters."""
        return self._post_signed("/fapi/v1/order", order_params)
