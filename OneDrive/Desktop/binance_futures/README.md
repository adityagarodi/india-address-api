# Binance Futures Testnet Trading CLI

A small **Python 3** command-line tool for placing **USDT-M perpetual futures** orders on **Binance Futures Testnet** ([testnet.binancefuture.com](https://testnet.binancefuture.com)). It supports **MARKET** and **LIMIT** orders, plus an optional **STOP** (stop-limit) order type, with validation, structured logging, and clear success or error output.

## Features

- **Order types:** `MARKET`, `LIMIT`, and `STOP` (stop-limit; requires `--stop-price` and `--price`)
- **Sides:** `BUY`, `SELL`
- **Input validation** before any API call
- **Signed REST requests** (`requests` + HMAC SHA256) against `/fapi/v1/order`
- **Logging** to `binance_futures_bot.log` (API parameters without secrets, responses, errors)
- **Modular layout:** `client.py`, `orders.py`, `validators.py`, `logging_config.py`, `cli.py`

## Prerequisites

- Python **3.10+** (3.11+ recommended)
- A **Binance Futures Testnet** account and **API key + secret** from the Testnet site (not mainnet keys)

## Installation

```bash
cd path/to/Portffolio
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

## API key configuration

1. Open [Binance Futures Testnet](https://testnet.binancefuture.com) and log in (or register).
2. Create **API Key** credentials for the **Futures Testnet**.
3. Set environment variables (PowerShell example):

```powershell
$env:BINANCE_TESTNET_API_KEY = "your_key"
$env:BINANCE_TESTNET_API_SECRET = "your_secret"
```

Persistent user environment variables: Windows **Settings → System → About → Advanced system settings → Environment variables**, or use a `.env` file with a loader of your choice (this project reads **only** standard environment variables by default).

Optional:

- `BINANCE_FUTURES_TESTNET_URL` — defaults to `https://testnet.binancefuture.com`.

See `.env.example` for variable names.

## Connectivity check (no API keys)

```bash
python cli.py ping
```

This calls the public `GET /fapi/v1/ping` endpoint and does **not** require credentials.

## Example commands

**Market buy**

```bash
python cli.py place --symbol BTCUSDT --side BUY --type MARKET --quantity 0.001
```

**Limit sell**

```bash
python cli.py place --symbol BTCUSDT --side SELL --type LIMIT --quantity 0.001 --price 95000
```

**Stop-limit (bonus)**

Trigger at `--stop-price`, executes as a limit at `--price` (see Binance Futures docs for exact behavior):

```bash
python cli.py place --symbol ETHUSDT --side SELL --type STOP --quantity 0.01 --price 3000 --stop-price 3050
```

Short options:

```bash
python cli.py place -s BTCUSDT --side BUY -t LIMIT -q 0.001 -p 50000
```

Custom log file:

```bash
python cli.py place --symbol BTCUSDT --side BUY --type MARKET --quantity 0.001 --log-file my_run.log
```

## Output

- **Order summary** before submission (symbol, side, type, quantity, and prices when relevant).
- On success: **SUCCESS** message, then **orderId**, **status**, **executedQty**, **avgPrice** (or a placeholder if not yet filled), plus the **raw JSON** from the API.
- On validation failure: exit code **2**.
- On API failure: exit code **1**, with error message and payload when available.

## Project layout

| File | Role |
|------|------|
| `cli.py` | Typer CLI (`place`, `ping`) |
| `client.py` | REST client, HMAC signing, `ping_testnet()` |
| `orders.py` | Order parameter building and response formatting |
| `validators.py` | Symbol, side, type, quantity, price validation |
| `logging_config.py` | File + console logging |
| `requirements.txt` | Dependencies |

## Logging

Logs are written to **`binance_futures_bot.log`** in the current working directory by default. Signed requests log parameter keys and values **except** the `signature`. Errors and stack traces are recorded for network and unexpected failures.

## Notes and limitations

- **Testnet only:** Base URL is the official Futures Testnet host. Do not use mainnet keys with this tool as written.
- **Symbol rules:** Symbols must be **USDT-M** style (e.g. `BTCUSDT`), uppercase.
- **OCO:** Classic OCO is a **spot** concept; Binance Futures uses different algo and conditional orders. This project implements **STOP** (stop-limit) as the advanced futures order type instead.
- **Quantities and prices** must respect exchange **filters** (min qty, tick size, step size). The API will reject invalid combinations even if local validation passes.

## License

Use and modify freely for learning and testing on Testnet.
