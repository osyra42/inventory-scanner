# PLU Scanner

![Type](https://img.shields.io/badge/type-web%20app-2d5a27)
![Stack](https://img.shields.io/badge/stack-vanilla%20JS-f7df1e)
![Build](https://img.shields.io/badge/build-none-6b7280)
![Database](https://img.shields.io/badge/PLU%20codes-1162-2563eb)
![License](https://img.shields.io/badge/license-MIT-16a34a)

Look up produce by PLU code, then track it in a simple inventory. A single-page, no-build web app: open `index.html` and it runs. All produce data ships in the page, and your inventory and recent searches live in the browser's `localStorage`.

## Features

### 🔍 PLU Lookup
- Enter a 4-15 digit PLU code and get the produce record from the bundled local database (1162 entries in `plu_codes.js`)
- Result card shows product name, variety, category, origin, and description
- Conventional vs. organic detection: 5-digit codes starting with `9` are flagged organic
- A produce emoji is matched to the product name for a quick visual cue
- Numeric-only input with Enter-to-search

### 📷 Barcode Scanning
- "Scan" button opens a camera modal powered by the ZXing library
- Prefers the rear/back camera on mobile devices when available
- On a successful decode, the value drops into the search box and the lookup runs automatically

### 🗂️ Rich Product Info Cards
- Storage & handling (temperature, humidity, shelf life, packaging) with a sensible fallback
- Botanical name
- Nutrition description
- Star rating with review count
- Alternate names

### 📦 Inventory Tracking
- Add any looked-up product to inventory with a quantity stepper
- Inventory tab shows every item, a live badge count, and totals (item count + total units)
- Increase, decrease, or remove items inline; quantities persist in `localStorage`
- Export the whole inventory to a CSV file (PLU, name, category, quantity, date added)
- Clear-all with confirmation

### 🕘 Recent Searches
- Keeps your last 10 lookups as one-tap chips, stored in `localStorage`

## Architecture

```
inventory-scanner/
├── index.html      # Markup: tabs, search box, result cards, inventory list, scanner modal
├── app.js          # All logic: search, inventory, recent searches, barcode scanner, rendering
├── plu_codes.js    # Local PLU database — const pluCodes = [...] (1162 produce records)
└── styles.css      # Glassmorphism produce theme, fully responsive (320px → ultra-wide)
```

Load order in `index.html`: the ZXing library and `plu_codes.js` load before `app.js`, so the database global (`pluCodes`) and the scanner are ready when the app initializes.

Data flow: `searchPLU()` validates the code, looks it up in `pluCodes` via `searchLocalPLUData()`, and renders the result. Inventory and recent-search state are read from and written to `localStorage` (keys `pluInventory` and `pluRecentSearches`).

## Tech Stack

| Layer      | Technology                                                        |
|------------|-------------------------------------------------------------------|
| Markup     | HTML5                                                              |
| Styling    | Vanilla CSS (glassmorphism, CSS variables, responsive media queries) |
| Logic      | Vanilla JavaScript (no framework)                                 |
| Barcode    | [ZXing](https://github.com/zxing-js/library) (loaded via CDN)     |
| Data       | Static JS array (`plu_codes.js`, 1162 records)                    |
| Persistence| Browser `localStorage`                                            |
| Fonts      | Inter (Google Fonts)                                              |
| Build      | None — static files                                               |

## Usage / Local Development

No build step, no dependencies to install.

```bash
git clone https://github.com/osyra42/inventory-scanner.git
cd inventory-scanner
```

Then either open `index.html` directly, or serve the folder so the camera scanner works (browsers require a secure/local origin for camera access):

```bash
# Python
python -m http.server 8000

# or Node
npx serve
```

Visit `http://localhost:8000` and start entering PLU codes (try `4011` for a banana or `4047` for a grapefruit).

## License

MIT
