// PLU Scanner Application

// Current product data (set after search)
let currentProduct = null;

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
}

function showError(message) {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('error').classList.remove('hidden');
    document.getElementById('errorMessage').textContent = message;
    document.getElementById('result').classList.add('hidden');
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

// Fetch PLU data using a CORS proxy
async function fetchPLUData(plu) {
    const url = `https://plufinder.com/plu/${plu}`;

    // Try multiple CORS proxies with their specific response formats
    const proxies = [
        {
            url: `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
            parseResponse: async (r) => (await r.json()).contents
        },
        {
            url: `https://corsproxy.io/?${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
            parseResponse: async (r) => await r.text()
        },
        {
            url: `https://thingproxy.freeboard.io/fetch/${url}`,
            parseResponse: async (r) => await r.text()
        }
    ];

    for (const proxy of proxies) {
        try {
            console.log(`Trying proxy: ${proxy.url}`);
            const response = await fetch(proxy.url, {
                method: 'GET',
                headers: {
                    'Accept': 'text/html,application/json'
                }
            });

            if (response.ok) {
                const html = await proxy.parseResponse(response);

                if (html && html.length > 100) {
                    console.log('Fetch successful, parsing HTML...');
                    const result = parsePLUData(html, plu);
                    if (result && result.name !== `PLU ${plu}`) {
                        return result;
                    }
                }
            } else {
                console.log(`Proxy returned status: ${response.status}`);
            }
        } catch (e) {
            console.log(`Proxy failed: ${proxy.url}`, e.message);
            continue;
        }
    }

    throw new Error('Unable to fetch PLU data. Please try again later.');
}

// Render product data to UI
function renderProduct(data) {
    // Update header
    document.getElementById('productEmoji').textContent = getProductEmoji(data.name);
    document.getElementById('pluBadge').textContent = data.plu;
    document.getElementById('pluBadge').className = 'plu-badge' + (data.isOrganic ? ' organic' : '');
    document.getElementById('productName').textContent = data.name;
    document.getElementById('productCategory').textContent = data.category;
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

    // Source link
    document.getElementById('sourceLink').href = `https://plufinder.com/plu/${data.plu}`;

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

    if (!/^\d{4,5}$/.test(plu)) {
        showError('PLU codes must be 4 or 5 digits');
        return;
    }

    // Update input if using override
    if (pluOverride) {
        input.value = plu;
    }

    showLoading();

    try {
        const data = await fetchPLUData(plu);

        if (!data) {
            showError(`PLU ${plu} not found. Please check the code and try again.`);
            return;
        }

        currentProduct = data;
        addRecentSearch(plu, data.name);
        renderProduct(data);
        document.getElementById('quantityInput').value = 1;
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
