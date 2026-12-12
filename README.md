# BTC Chart – install guide

A TradingView-style Bitcoin chart app: live BTC/USDT candles (1h, 4h, 8h, 12h, 1D, 1W, 1M, 3M),
rainbow bands, volume, MA 50/200, RSI 14 and 12 auto-detected patterns.
Prices come straight from Binance's public API and refresh every 60 seconds while the app is open.

## 1. Put it online (once, free)

A web app can only be installed from an `https://` address. Pick one:

**Netlify (easiest)**
1. Create a free account at https://app.netlify.com
2. Open https://app.netlify.com/drop
3. Drag this whole `btc-chart` folder onto the page.
4. You get an address like `https://something.netlify.app`. Rename it under Site settings if you like.

**GitHub Pages**
1. Create a new repository and upload all files in this folder.
2. Settings → Pages → Branch: `main`, folder `/ (root)` → Save.
3. Your app is at `https://<user>.github.io/<repo>/`.

**Laptop only (no hosting)**: in this folder run `python -m http.server 8080` and open
http://localhost:8080 in Chrome or Edge.

## 2. Install it

- **Android (Chrome):** open the address → menu ⋮ → *Install app* / *Add to Home screen*.
- **iPhone (Safari):** open the address → Share → *Add to Home Screen*.
- **Windows / Mac (Chrome or Edge):** open the address → click the install icon in the address bar,
  or the *Install* button in the app's top bar.

Phone and laptop load the same live data, so the charts and detected patterns are identical.
Your settings (timeframe, toggles) are saved on each device separately.

## Using it

- Drag to pan, pinch or scroll to zoom, drag the price axis to stretch it, double-click the axis to auto-fit.
- *Patterns* opens the list; tap an entry to jump to it on the chart.
- Older intraday candles load automatically when you scroll left (back to Aug 2017).
- Daily history before Aug 2017 comes from Coin Metrics (close prices only, so no candlestick patterns there).

## Updating the app

Replace the files on your host. If an installed copy looks old, close and reopen it twice
(the service worker updates on the next launch).

Patterns are found with fixed rules and are not trading advice.
