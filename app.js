// PLU Scanner Application

// Current product data (set after search)
let currentProduct = null;

// Barcode scanner instance
let codeReader = null;

// Start barcode scanner
async function startBarcodeScanner() {
    const modal = document.getElementById('scannerModal');
    const video = document.getElementById('scannerVideo');

    modal.classList.remove('hidden');

    try {
        // Initialize ZXing code reader
        codeReader = new ZXing.BrowserMultiFormatReader();

        // Get available cameras
        const devices = await codeReader.listVideoInputDevices();

        if (devices.length === 0) {
            alert('No camera found. Please ensure camera access is allowed.');
            stopBarcodeScanner();
            return;
        }

        // Prefer back camera on mobile devices
        let selectedDevice = devices[0];
        for (const device of devices) {
            if (device.label.toLowerCase().includes('back') ||
                device.label.toLowerCase().includes('rear')) {
                selectedDevice = device;
                break;
            }
        }

        // Start decoding from video stream
        await codeReader.decodeFromVideoDevice(selectedDevice.deviceId, video, (result, error) => {
            if (result) {
                // Barcode detected - extract the text
                const barcodeValue = result.getText();
                console.log('Barcode detected:', barcodeValue);

                // Put the value in the search input
                document.getElementById('pluInput').value = barcodeValue;

                // Stop the scanner
                stopBarcodeScanner();

                // Automatically search
                searchPLU();
            }

            if (error && !(error instanceof ZXing.NotFoundException)) {
                console.error('Scanner error:', error);
            }
        });

    } catch (err) {
        console.error('Failed to start scanner:', err);
        alert('Failed to access camera. Please ensure camera permissions are granted.');
        stopBarcodeScanner();
    }
}

// Stop barcode scanner
function stopBarcodeScanner() {
    const modal = document.getElementById('scannerModal');
    modal.classList.add('hidden');

    if (codeReader) {
        codeReader.reset();
        codeReader = null;
    }
}

// Search local PLU data first
function searchLocalPLUData(plu) {
    const pluData = pluCodes.find(item => item.plu_code === plu.toString());
    if (pluData) {
        return {
            plu: plu,
            name: pluData.product_name || `PLU ${plu}`,
            variety: pluData.variety && pluData.variety !== "n/a" ? pluData.variety : null,
            description: pluData.description || 'Produce item.',
            category: pluData.category || 'Produce',
            origin: pluData.origin || null,
            isOrganic: isOrganic(plu),
            botanical: pluData.botanical_name || null,
            storage: {
                temperature: pluData.storage?.temperature || null,
                humidity: pluData.storage?.humidity || null,
                packaging: null,
                shelfLife: pluData.storage?.shelf_life || null
            },
            nutrition: {
                calories: pluData.nutrition?.calories || null,
                carbs: pluData.nutrition?.carbohydrates || null,
                protein: pluData.nutrition?.protein || null,
                fat: pluData.nutrition?.fat || null,
                fiber: pluData.nutrition?.fiber || null,
                sugar: pluData.nutrition?.sugar || null,
                description: pluData.nutrition?.description || null
            },
            rating: pluData.rating || null,
            alternateNames: pluData.alternate_names || null,
            url: pluData.url || null,
            source: 'Local Database'
        };
    }
    return null;
}

// Product emoji mapping for common produce
const productEmojis = {
    'banana': '🍌',
    'apple': '🍎',
    'orange': '🍊',
    'lemon': '🍋',
    'lime': '🍋',
    'grape': '🍇',
    'watermelon': '🍉',
    'melon': '🍈',
    'cantaloupe': '🍈',
    'honeydew': '🍈',
    'peach': '🍑',
    'pear': '🍐',
    'cherry': '🍒',
    'strawberry': '🍓',
    'blueberry': '🫐',
    'kiwi': '🥝',
    'mango': '🥭',
    'pineapple': '🍍',
    'coconut': '🥥',
    'avocado': '🥑',
    'tomato': '🍅',
    'potato': '🥔',
    'carrot': '🥕',
    'corn': '🌽',
    'pepper': '🌶️',
    'cucumber': '🥒',
    'lettuce': '🥬',
    'broccoli': '🥦',
    'garlic': '🧄',
    'onion': '🧅',
    'mushroom': '🍄',
    'eggplant': '🍆',
    'default': '🥬'
};

// Get emoji for product
function getProductEmoji(productName) {
    const name = productName.toLowerCase();
    for (const [key, emoji] of Object.entries(productEmojis)) {
        if (name.includes(key)) {
            return emoji;
        }
    }
    return productEmojis.default;
}

// Determine if PLU is organic (starts with 9)
function isOrganic(plu) {
    return plu.toString().startsWith('9') && plu.toString().length === 5;
}

// Tab switching
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (tabName === 'scanner') {
        document.getElementById('scannerTab').classList.add('active');
    } else if (tabName === 'inventory') {
        document.getElementById('inventoryTab').classList.add('active');
    }
}

function updateInventoryBadge() {
    const inventory = getInventory();
    const totalQuantity = Object.values(inventory).reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.getElementById('inventoryBadge');
    badge.textContent = totalQuantity;
    badge.style.display = totalQuantity > 0 ? 'inline-flex' : 'none';
}

// Inventory management
function getInventory() {
    const stored = localStorage.getItem('pluInventory');
    return stored ? JSON.parse(stored) : {};
}

function saveInventory(inventory) {
    localStorage.setItem('pluInventory', JSON.stringify(inventory));
    renderInventory();
    updateInventoryBadge();
}

function updateQuantity(delta) {
    const input = document.getElementById('quantityInput');
    let value = parseInt(input.value) || 0;
    value = Math.max(0, value + delta);
    input.value = value;
}

function addToInventory() {
    if (!currentProduct) {
        alert('Please search for a product first');
        return;
    }

    const quantity = parseInt(document.getElementById('quantityInput').value) || 0;
    if (quantity <= 0) {
        alert('Please enter a quantity greater than 0');
        return;
    }

    const inventory = getInventory();
    const plu = currentProduct.plu;

    if (inventory[plu]) {
        inventory[plu].quantity += quantity;
    } else {
        inventory[plu] = {
            plu: plu,
            name: currentProduct.name,
            emoji: getProductEmoji(currentProduct.name),
            category: currentProduct.category,
            quantity: quantity,
            addedAt: new Date().toISOString()
        };
    }

    saveInventory(inventory);
    document.getElementById('quantityInput').value = 1;
}

function updateInventoryItem(plu, delta) {
    const inventory = getInventory();
    if (inventory[plu]) {
        inventory[plu].quantity += delta;
        if (inventory[plu].quantity <= 0) {
            delete inventory[plu];
        }
        saveInventory(inventory);
    }
}

function removeInventoryItem(plu) {
    if (confirm('Remove this item from inventory?')) {
        const inventory = getInventory();
        delete inventory[plu];
        saveInventory(inventory);
    }
}

function clearInventory() {
    if (confirm('Clear all inventory? This cannot be undone.')) {
        localStorage.removeItem('pluInventory');
        renderInventory();
        updateInventoryBadge();
    }
}

function exportInventory() {
    const inventory = getInventory();
    const items = Object.values(inventory);

    if (items.length === 0) {
        alert('No inventory to export');
        return;
    }

    const headers = ['PLU', 'Name', 'Category', 'Quantity', 'Added'];
    const rows = items.map(item => [
        item.plu,
        `"${item.name}"`,
        `"${item.category}"`,
        item.quantity,
        item.addedAt ? new Date(item.addedAt).toLocaleDateString() : ''
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

function renderInventory() {
    const inventory = getInventory();
    const items = Object.values(inventory);
    const container = document.getElementById('inventoryList');

    // Update summary
    const totalItems = items.length;
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('totalItems').textContent = `${totalItems} item${totalItems !== 1 ? 's' : ''}`;
    document.getElementById('totalQuantity').textContent = `${totalQuantity} total unit${totalQuantity !== 1 ? 's' : ''}`;

    if (items.length === 0) {
        container.innerHTML = '<div class="inventory-empty">No items in inventory. Search for a product and add it!</div>';
        return;
    }

    // Sort by name
    items.sort((a, b) => a.name.localeCompare(b.name));

    container.innerHTML = items.map(item => `
        <div class="inventory-item">
            <span class="item-emoji">${item.emoji}</span>
            <div class="item-info">
                <div class="item-name">${item.name}</div>
                <div class="item-plu">PLU: ${item.plu}</div>
            </div>
            <div class="item-quantity">
                <div class="item-actions">
                    <button class="item-btn decrease" onclick="updateInventoryItem('${item.plu}', -1)">-</button>
                </div>
                <span class="qty-value">${item.quantity}</span>
                <div class="item-actions">
                    <button class="item-btn increase" onclick="updateInventoryItem('${item.plu}', 1)">+</button>
                    <button class="item-btn delete" onclick="removeInventoryItem('${item.plu}')">×</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Recent searches management
function getRecentSearches() {
    const stored = localStorage.getItem('pluRecentSearches');
    return stored ? JSON.parse(stored) : [];
}

function addRecentSearch(plu, name) {
    let recent = getRecentSearches();
    // Remove if already exists
    recent = recent.filter(item => item.plu !== plu);
    // Add to beginning
    recent.unshift({ plu, name, emoji: getProductEmoji(name) });
    // Keep only last 10
    recent = recent.slice(0, 10);
    localStorage.setItem('pluRecentSearches', JSON.stringify(recent));
    renderRecentSearches();
}

function renderRecentSearches() {
    const recent = getRecentSearches();
    const container = document.getElementById('recentList');
    const section = document.getElementById('recentSearches');

    if (recent.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    container.innerHTML = recent.map(item => `
        <button class="recent-item" onclick="searchPLU('${item.plu}')">
            <span class="emoji">${item.emoji}</span>
            <span>${item.plu}</span>
        </button>
    `).join('');
}

// Show/hide UI sections
function showLoading() {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('error').classList.add('hidden');
    document.getElementById('result').classList.add('hidden');
    // Clear error image
    document.getElementById('errorImage').innerHTML = '';
}

function showError(message) {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('error').classList.remove('hidden');
    document.getElementById('errorMessage').textContent = message;
    document.getElementById('result').classList.add('hidden');

    // Show lemon emoji in error state
    document.getElementById('errorImage').innerHTML = '🍋';
}

function showResult() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('error').classList.add('hidden');
    document.getElementById('result').classList.remove('hidden');
}

// Parse HTML response from PLU Finder
function parsePLUData(html, plu) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Check if PLU exists
    const title = doc.querySelector('title')?.textContent || '';
    if (title.includes('404') || title.includes('Not Found')) {
        return null;
    }

    // Extract product name from h1 or title
    let productName = '';
    const h1 = doc.querySelector('h1');
    if (h1) {
        productName = h1.textContent.trim();
    } else {
        // Try to get from title "PLU 4011 Banana"
        const match = title.match(/PLU \d+ (.+)/);
        if (match) {
            productName = match[1];
        }
    }

    // Extract any tabular data first (we need this for description filtering)
    const tableData = {};
    const tables = doc.querySelectorAll('table');
    for (const table of tables) {
        const rows = table.querySelectorAll('tr');
        for (const row of rows) {
            const cells = row.querySelectorAll('td, th');
            if (cells.length >= 2) {
                const key = cells[0].textContent.trim().toLowerCase();
                const value = cells[1].textContent.trim();
                tableData[key] = value;
            }
        }
    }

    // Extract data from definition lists
    const dls = doc.querySelectorAll('dl');
    for (const dl of dls) {
        const dts = dl.querySelectorAll('dt');
        const dds = dl.querySelectorAll('dd');
        for (let i = 0; i < dts.length && i < dds.length; i++) {
            const key = dts[i].textContent.trim().toLowerCase();
            const value = dds[i].textContent.trim();
            tableData[key] = value;
        }
    }

    // Also scan all text for key-value patterns
    const bodyText = doc.body?.textContent || '';

    // Normalize whitespace for better matching (newlines -> spaces)
    const normalizedText = bodyText.replace(/\s+/g, ' ');

    // Extract specific data patterns from page text
    // Temperature formats: "12-13.5°C (54-56.3°F)" or "+3°C to +7°C"
    const tempMatch = normalizedText.match(/Temperature\s*[:\s]?\s*([+\-]?[0-9.]+\s*°?C?\s*(?:[-–]|to)\s*[+\-]?[0-9.]+\s*°C(?:\s*\([^)]+\))?)/i);
    const humidityMatch = normalizedText.match(/Humidity\s*[:\s]?\s*([0-9]+\s*%?\s*(?:[-–]|to)\s*[0-9]+\s*%)/i);
    const shelfMatch = normalizedText.match(/Shelf\s*Life\s*[:\s]?\s*([0-9]+\s*(?:[-–]|to)\s*[0-9]+\s*days?)/i);
    const packagingMatch = normalizedText.match(/Packaging\s*[:\s]?\s*([A-Za-z][^.]+)/i);
    const caloriesMatch = normalizedText.match(/(?:contains?\s+)?(\d+)\s*calories/i);
    const proteinMatch = normalizedText.match(/(\d+\.?\d*)\s*g\s*protein/i);
    const fatMatch = normalizedText.match(/(\d+\.?\d*)\s*g\s*fat/i);
    const carbsMatch = normalizedText.match(/(\d+\.?\d*)\s*g\s*carbohydrates/i);
    const fiberMatch = normalizedText.match(/(\d+\.?\d*)\s*g\s*(?:dietary\s+)?fiber/i);
    const sugarMatch = normalizedText.match(/(\d+\.?\d*)\s*g\s*sugar/i);

    if (tempMatch) tableData['temperature'] = tempMatch[1].trim();
    if (humidityMatch) tableData['humidity'] = humidityMatch[1].trim();
    if (shelfMatch) tableData['shelf life'] = shelfMatch[1].trim();
    if (packagingMatch) tableData['packaging'] = packagingMatch[1].trim();
    if (caloriesMatch) tableData['calories'] = caloriesMatch[1];
    if (proteinMatch) tableData['protein'] = proteinMatch[1] + 'g';
    if (fatMatch) tableData['fat'] = fatMatch[1] + 'g';
    if (carbsMatch) tableData['carbohydrates'] = carbsMatch[1] + 'g';
    if (fiberMatch) tableData['fiber'] = fiberMatch[1] + 'g';
    if (sugarMatch) tableData['sugar'] = sugarMatch[1] + 'g';

    // Debug: log extracted data
    console.log('Extracted tableData:', tableData);

    // Look for structured data (JSON-LD)
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
    let structuredDescription = '';
    for (const script of scripts) {
        try {
            const data = JSON.parse(script.textContent);

            // Handle array of JSON-LD objects
            const items = Array.isArray(data) ? data : [data];

            for (const item of items) {
                if (item.name && !productName) {
                    productName = item.name;
                }
                if (item.description) {
                    structuredDescription = item.description;
                }

                // Extract from additionalProperty array (PLU Finder uses this)
                if (item.additionalProperty && Array.isArray(item.additionalProperty)) {
                    for (const prop of item.additionalProperty) {
                        if (prop.name && prop.value) {
                            const key = prop.name.toLowerCase();
                            tableData[key] = prop.value;
                        }
                    }
                }

                // Also check for nutrition property
                if (item.nutrition) {
                    if (item.nutrition.calories) tableData['calories'] = item.nutrition.calories;
                    if (item.nutrition.carbohydrateContent) tableData['carbohydrates'] = item.nutrition.carbohydrateContent;
                    if (item.nutrition.proteinContent) tableData['protein'] = item.nutrition.proteinContent;
                    if (item.nutrition.fatContent) tableData['fat'] = item.nutrition.fatContent;
                    if (item.nutrition.fiberContent) tableData['fiber'] = item.nutrition.fiberContent;
                    if (item.nutrition.sugarContent) tableData['sugar'] = item.nutrition.sugarContent;
                }
            }
        } catch (e) {
            // Ignore parsing errors
        }
    }

    // Additional text pattern matching for nutrition in prose format
    // e.g., "contains 51 calories... 0.3g protein, 0.4g fat, 14.4g carbohydrates, and 2.6g dietary fiber"
    if (!tableData['calories']) {
        const calMatch = bodyText.match(/contains?\s+(\d+)\s*calories/i);
        if (calMatch) tableData['calories'] = calMatch[1];
    }
    if (!tableData['protein']) {
        const protMatch = bodyText.match(/(\d+\.?\d*)\s*g\s*protein/i);
        if (protMatch) tableData['protein'] = protMatch[1] + 'g';
    }
    if (!tableData['fat']) {
        const fatMatch2 = bodyText.match(/(\d+\.?\d*)\s*g\s*fat/i);
        if (fatMatch2) tableData['fat'] = fatMatch2[1] + 'g';
    }
    if (!tableData['carbohydrates']) {
        const carbMatch2 = bodyText.match(/(\d+\.?\d*)\s*g\s*carbohydrates/i);
        if (carbMatch2) tableData['carbohydrates'] = carbMatch2[1] + 'g';
    }
    if (!tableData['fiber']) {
        const fiberMatch2 = bodyText.match(/(\d+\.?\d*)\s*g\s*(?:dietary\s+)?fiber/i);
        if (fiberMatch2) tableData['fiber'] = fiberMatch2[1] + 'g';
    }

    // Extract description - prefer structured data, then meta, then clean paragraph
    let description = structuredDescription;

    if (!description) {
        const descMeta = doc.querySelector('meta[name="description"]');
        if (descMeta) {
            description = descMeta.getAttribute('content') || '';
        }
    }

    // Try to find description in page content if still empty
    if (!description) {
        const paragraphs = doc.querySelectorAll('p');
        for (const p of paragraphs) {
            const text = p.textContent.trim();
            // Filter out navigation/menu text and copyright
            const isNavText = text.includes('Categories') && text.includes('About') && text.includes('FAQ');
            const isCopyright = text.includes('©');
            const isTooShort = text.length < 30;
            const isTooLong = text.length > 500;

            if (!isNavText && !isCopyright && !isTooShort && !isTooLong) {
                description = text;
                break;
            }
        }
    }

    // Clean up description - remove navigation patterns
    if (description) {
        // Remove all variations of nav text patterns
        description = description.replace(/(?:Database|Categories|FAQ|Get Started|About)\s*>\s*/gi, '');
        description = description.replace(/>\s*(?:Database|Categories|FAQ|Get Started|About)/gi, '');
        description = description.replace(/^\s*>\s*/g, '');
        description = description.trim();
    }

    // Extract category from structured data or breadcrumbs
    let category = tableData['category'] || tableData['subcategory'] || 'Produce';

    // Clean up category - remove navigation patterns
    const navWords = ['Database', 'Categories', 'FAQ', 'Get Started', 'About', 'Home'];
    if (category) {
        // Remove nav words and clean up
        for (const word of navWords) {
            category = category.replace(new RegExp(word + '\\s*>\\s*', 'gi'), '');
            category = category.replace(new RegExp('>\\s*' + word, 'gi'), '');
            category = category.replace(new RegExp('^' + word + '$', 'gi'), '');
        }
        category = category.replace(/^\s*>\s*/, '').replace(/\s*>\s*$/, '').trim();
        if (!category) category = 'Produce';
    }

    return {
        plu: plu,
        name: productName || `PLU ${plu}`,
        description: description || 'No description available.',
        category: category,
        isOrganic: isOrganic(plu),
        botanical: tableData['botanical name'] || tableData['botanical'] || null,
        origin: tableData['origin'] || tableData['native to'] || null,
        storage: {
            temperature: tableData['storage temperature'] || tableData['temperature'] || tableData['storage temp'] || null,
            humidity: tableData['humidity'] || null,
            packaging: tableData['packaging'] || null,
            shelfLife: tableData['shelf life'] || tableData['shelflife'] || null
        },
        nutrition: {
            calories: tableData['calories'] || tableData['energy'] || null,
            carbs: tableData['carbohydrates'] || tableData['carbs'] || null,
            protein: tableData['protein'] || null,
            fat: tableData['fat'] || tableData['total fat'] || null,
            fiber: tableData['fiber'] || tableData['dietary fiber'] || null,
            sugar: tableData['sugar'] || tableData['sugars'] || null
        },
        rawData: tableData
    };
}

// Multiple PLU data sources for comprehensive coverage (no API keys required)
const pluDataSources = [
    {
        name: 'PLU Finder',
        baseUrl: 'https://plufinder.com/plu/',
        parser: parsePLUData
    },
    {
        name: 'Alternative PLU Lookup',
        baseUrl: 'https://www.plu-codes.com/lookup/',
        parser: parseAlternativePLUData
    },
    {
        name: 'Produce Code Database',
        baseUrl: 'https://producecodes.com/lookup.php?code=',
        parser: parseProduceCodesData
    }
];

// Fetch PLU data from multiple sources with extensive fallback
async function fetchPLUData(plu) {
    // Try each data source in sequence
    for (const source of pluDataSources) {
        try {
            console.log(`Trying ${source.name} for PLU ${plu}`);
            const data = await fetchPLUFromSource(plu, source);
            if (data && data.name && data.name !== `PLU ${plu}`) {
                console.log(`Success from ${source.name}: ${data.name}`);
                return data;
            }
        } catch (e) {
            console.log(`${source.name} failed for PLU ${plu}:`, e.message);
            continue;
        }
    }

    // If all sources fail, throw error
    throw new Error(`Unacceptable PLU code - ${plu} not found from any online source. Please verify the code exists.`);
}

// Fetch from a specific source using multiple CORS proxies
async function fetchPLUFromSource(plu, source) {
    const url = `${source.baseUrl}${plu}`;

    // Extensive list of free CORS proxies (no API keys required)
    const proxies = [
        // Established CORS proxies
        {
            name: 'All Origins',
            url: `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
            parseResponse: async (r) => (await r.json()).contents
        },
        {
            name: 'CORS Anywhere',
            url: `https://cors-anywhere.herokuapp.com/${url}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'CORS Proxy IO',
            url: `https://corsproxy.io/?${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'Codetabs Proxy',
            url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'Thing Proxy',
            url: `https://thingproxy.freeboard.io/fetch/${url}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'Proxy CORS SH',
            url: `https://proxy.cors.sh/${url}`,
            parseResponse: async (r) => await r.text()
        },
        // Additional free proxy services
        {
            name: 'Cors Proxy Org',
            url: `https://cors-proxy.org/?${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'API CORS Proxy',
            url: `https://api.cors.lol/cors-proxy/?url=${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            name: 'Cors Fix',
            url: `https://cors-fix.vercel.app/${url}`,
            parseResponse: async (r) => await r.text()
        }
    ];

    // Try each proxy for this source
    for (const proxy of proxies) {
        try {
            console.log(`Trying ${proxy.name} for ${source.name} PLU ${plu}`);
            const response = await fetch(proxy.url, {
                method: 'GET',
                headers: {
                    'Accept': 'text/html,application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                // Add timeout to avoid hanging
                signal: AbortSignal.timeout(10000)
            });

            if (response.ok) {
                const html = await proxy.parseResponse(response);

                if (html && html.length > 50) { // Lower threshold for more sources
                    console.log(`Got response from ${proxy.name}, length: ${html.length}`);
                    const result = source.parser(html, plu);
                    if (result && result.name && result.name !== `PLU ${plu}`) {
                        result.source = source.name; // Track which source worked
                        return result;
                    }
                } else {
                    console.log(`${proxy.name} returned short response`);
                }
            } else {
                console.log(`${proxy.name} returned status ${response.status}`);
            }
        } catch (e) {
            console.log(`${proxy.name} failed:`, e.message.substring(0, 50));
            continue;
        }
    }

    throw new Error(`All proxies failed for ${source.name}`);
}

// Alternative parsers for different PLU data sources
function parseAlternativePLUData(html, plu) {
    // Parse data from alternative PLU sources
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Check if this is actually a PLU result page
    const title = doc.querySelector('title')?.textContent || '';
    const body = doc.body?.textContent || '';

    // Reject error responses
    if (title.includes('404') || title.includes('Not Found') ||
        body.includes('not found') || body.includes('Not Acceptable') ||
        body.includes('Not Acceptable!') || body.includes('unacceptable') ||
        html.length < 200) {  // Too short = probably an error page
        return null;
    }

    // Extract product name (custom parsing for alternative sites)
    let productName = '';
    const h1 = doc.querySelector('h1, .product-name, .title');
    if (h1) {
        productName = h1.textContent.trim();

        // Reject if the "product name" is obviously an error message
        if (productName.includes('Not Acceptable') || productName.includes('unacceptable') ||
            productName.includes('Not Found') || productName.includes('Error') ||
            productName.length < 3) {
            return null;
        }
    }

    // Additional check: scan body text for error patterns
    if (body && (body.includes('Not Acceptable') || body.includes('unacceptable') || body.includes('error'))) {
        return null;
    }

    // If we can't parse this format or it's too short, return null so it tries other sources
    if (!productName || productName.length < 2) {
        return null;
    }

    return {
        plu: plu,
        name: productName,
        description: 'Data retrieved from alternative PLU source.',
        category: 'Produce',
        isOrganic: isOrganic(plu),
        storage: {
            temperature: 'Check product documentation.',
            humidity: 'Check product documentation.',
            shelfLife: 'Check product documentation.'
        },
        nutrition: {
            calories: 'Check nutritional information.',
            carbs: 'Check nutritional information.',
            protein: 'Check nutritional information.',
            fat: 'Check nutritional information.'
        }
    };
}

function parseProduceCodesData(html, plu) {
    // Similar fallback parsing for produce codes sites
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const title = doc.querySelector('title')?.textContent || '';
    const body = doc.body?.textContent || '';

    if (title.includes('404') || body.includes('not found')) {
        return null;
    }

    // Try to extract product name
    let productName = '';
    const headings = doc.querySelectorAll('h1, h2, .product-name');
    for (const h of headings) {
        const text = h.textContent.trim();
        if (text.length > 2) {
            productName = text;
            break;
        }
    }

    if (!productName) {
        return null;
    }

    return {
        plu: plu,
        name: productName,
        description: 'Retrieved from produce database.',
        category: 'Produce',
        isOrganic: isOrganic(plu),
        storage: {
            temperature: 'Consult packaging guidelines.',
            humidity: 'Consult packaging guidelines.',
            shelfLife: 'Consult packaging guidelines.'
        },
        nutrition: {
            calories: 'Refer to Nutrition Facts label.',
            carbs: 'Refer to Nutrition Facts label.',
            protein: 'Refer to Nutrition Facts label.',
            fat: 'Refer to Nutrition Facts label.'
        }
    };
}

// Toggle details modal functionality removed

// Close modal functionality removed

// Render PLU details functionality removed

// Render product data to UI
function renderProduct(data) {
    // Update header
    document.getElementById('productEmoji').textContent = getProductEmoji(data.name);
    document.getElementById('pluBadge').textContent = data.plu;
    document.getElementById('pluBadge').className = 'plu-badge' + (data.isOrganic ? ' organic' : '');
    document.getElementById('productName').textContent = data.name;
    document.getElementById('productVariety').textContent = data.variety ? `Variety: ${data.variety}` : '';
    document.getElementById('productCategory').textContent = data.category;
    document.getElementById('productOrigin').textContent = data.origin ? `Origin: ${data.origin}` : '';
    document.getElementById('productDescription').textContent = data.description;

    // Storage info (packaging at bottom as least important)
    const storage = [];
    if (data.storage.temperature) storage.push({ icon: '🌡️', text: `Temperature: ${data.storage.temperature}` });
    if (data.storage.humidity) storage.push({ icon: '💧', text: `Humidity: ${data.storage.humidity}` });
    if (data.storage.shelfLife) storage.push({ icon: '📅', text: `Shelf Life: ${data.storage.shelfLife}` });
    if (data.storage.packaging) storage.push({ icon: '📦', text: `Packaging: ${data.storage.packaging}` });

    if (storage.length === 0) {
        storage.push({ icon: '❄️', text: 'Store in cool, dry place' });
    }

    document.getElementById('storageInfo').innerHTML = storage.map(s => `
        <div class="storage-item">
            <span class="storage-icon">${s.icon}</span>
            <span>${s.text}</span>
        </div>
    `).join('');

    // Botanical info
    const botanicalCard = document.getElementById('botanicalCard');
    const botanicalInfo = document.getElementById('botanicalInfo');
    if (data.botanical) {
        botanicalCard.classList.remove('hidden');
        botanicalInfo.innerHTML = `
            <div class="botanical-item">
                <span class="botanical-icon">🌿</span>
                <span><strong>Botanical Name:</strong> ${data.botanical}</span>
            </div>
        `;
    } else {
        botanicalCard.classList.add('hidden');
    }

    // Nutrition info - only show description
    const nutritionCard = document.getElementById('nutritionCard');
    const nutritionInfo = document.getElementById('nutritionInfo');

    if (data.nutrition.description) {
        nutritionCard.classList.remove('hidden');
        nutritionInfo.innerHTML = `<div class="nutrition-description">${data.nutrition.description}</div>`;
    } else {
        nutritionCard.classList.add('hidden');
    }

    // Rating info
    const ratingCard = document.getElementById('ratingCard');
    const ratingInfo = document.getElementById('ratingInfo');
    if (data.rating && data.rating.value) {
        ratingCard.classList.remove('hidden');
        const stars = '⭐'.repeat(Math.floor(parseFloat(data.rating.value)));
        ratingInfo.innerHTML = `
            <div class="rating-item">
                <span class="rating-stars">${stars}</span>
                <span class="rating-value">${data.rating.value}/5</span>
                <span class="rating-count">(${data.rating.count} reviews)</span>
            </div>
        `;
    } else {
        ratingCard.classList.add('hidden');
    }

    // Alternate names
    const alternatesCard = document.getElementById('alternatesCard');
    const alternatesInfo = document.getElementById('alternatesInfo');
    if (data.alternateNames && Array.isArray(data.alternateNames) && data.alternateNames.length > 0) {
        alternatesCard.classList.remove('hidden');
        alternatesInfo.innerHTML = data.alternateNames.map(name => `
            <div class="alternate-item">
                <span class="alternate-icon">🏷️</span>
                <span>${name}</span>
            </div>
        `).join('');
    } else {
        alternatesCard.classList.add('hidden');
    }

    // Iframe removed - now opens in new tab

    showResult();
}

// Main search function
async function searchPLU(pluOverride) {
    const input = document.getElementById('pluInput');
    const plu = pluOverride || input.value.trim();

    if (!plu) {
        showError('Please enter a PLU code');
        return;
    }

    if (!/^\d{4,15}$/.test(plu)) {
        showError(`Unacceptable!\nPLU code must be 4-15 digits.`);
        return;
    }

    // Update input if using override
    if (pluOverride) {
        input.value = plu;
    }

    showLoading();

    try {
        // Try local PLU data first
        let data = searchLocalPLUData(plu);

        if (data) {
            console.log(`Found local PLU data for ${plu}: ${data.name}`);
            currentProduct = data;
            addRecentSearch(plu, data.name);
            renderProduct(data);
            document.getElementById('quantityInput').value = 1;
        } else {
            // PLU not found in local database - show unacceptable message
            showError(`Unacceptable!\nPLU code - ${plu} not found.`);
        }
    } catch (error) {
        console.error('Search error:', error);
        showError(error.message || 'An error occurred while searching. Please try again.');
    }
}



// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Render any existing recent searches and inventory
    renderRecentSearches();
    renderInventory();
    updateInventoryBadge();

    // Handle Enter key in input
    document.getElementById('pluInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchPLU();
        }
    });

    // Only allow numbers in input
    document.getElementById('pluInput').addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // Only allow numbers in quantity input
    document.getElementById('quantityInput').addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });
});
