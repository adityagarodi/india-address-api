"""Centralized logging configuration for the Binance Futures Testnet bot."""

from __future__ import annotations

import logging
import sys
from pathlib import Path


def setup_logging(
    log_file: str | Path = "binance_futures_bot.log",
    level: int = logging.INFO,
) -> logging.Logger:
    """
    Configure root logger with console and rotating-style file handler.

    Logs API-related activity, errors, and CLI events to ``log_file``.
    """
    log_path = Path(log_file)
    logger = logging.getLogger("binance_futures_bot")
    if logger.handlers:
        return logger

    logger.setLevel(level)
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    console = logging.StreamHandler(sys.stdout)
    console.setLevel(level)
    console.setFormatter(formatter)

    file_handler = logging.FileHandler(log_path, encoding="utf-8")
    file_handler.setLevel(level)
    file_handler.setFormatter(formatter)

    logger.addHandler(console)
    logger.addHandler(file_handler)
    logger.propagate = False
    return logger


def get_logger(name: str | None = None) -> logging.Logger:
    """Return a child logger under the application namespace."""
    base = "binance_futures_bot"
    return logging.getLogger(f"{base}.{name}" if name else base)
