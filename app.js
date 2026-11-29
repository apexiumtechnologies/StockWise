/* StockWise behaviour. Every app page loads this file and sets <body data-page="...">.
   The pattern on each page: read data -> build HTML -> put it in the page -> listen for events. */
(() => {
    'use strict';

    /* ---------- 1. DATA ----------
       Saved in localStorage so the Dashboard, Product and Sales pages share one set of numbers. */
    const KEY = 'stockwise:v1';
    const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime(); };
    const makeSeed = () => ({
        products: [
            { id: 1, name: 'Ceramic Coffee Mug', sku: 'CM-104', category: 'Home', price: 24, qty: 3, min: 10 },
            { id: 2, name: 'Linen Notebook', sku: 'LN-218', category: 'Stationery', price: 18, qty: 5, min: 12 },
            { id: 3, name: 'Cotton Gift Wrap', sku: 'GW-087', category: 'Packaging', price: 12, qty: 4, min: 10 },
            { id: 4, name: 'Amber Soy Candle', sku: 'AC-031', category: 'Home', price: 28, qty: 7, min: 15 },
            { id: 5, name: 'Canvas Tote Bag', sku: 'TB-052', category: 'Accessories', price: 32, qty: 41, min: 10 },
            { id: 6, name: 'Brass Bookmark', sku: 'BB-009', category: 'Stationery', price: 9, qty: 64, min: 20 },
            { id: 7, name: 'Linen Napkin Set', sku: 'NS-120', category: 'Home', price: 6, qty: 27, min: 8 }
        ],
        sales: [
            { id: 1044, name: 'Cotton Gift Wrap', qty: 1, total: 12, time: at(9, 5) },
            { id: 1045, name: 'Canvas Tote Bag', qty: 1, total: 32, time: at(9, 37) },
            { id: 1046, name: 'Linen Notebook', qty: 1, total: 18, time: at(10, 18) },
            { id: 1047, name: 'Ceramic Coffee Mug', qty: 1, total: 24, time: at(10, 56) },
            { id: 1048, name: 'Amber Soy Candle', qty: 1, total: 28, time: at(11, 42) }
        ]
    });
    const load = () => {
        try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.products && d.sales) return d; } catch (e) { }
        return makeSeed();
    };
    const db = load();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };

    /* ---------- 2. HELPERS ---------- */
    const $ = (sel) => document.querySelector(sel);
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    const money = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const money0 = (n) => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
    const time = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    // Escape text before putting it in HTML, so a product named "<b>" can't break the page.
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // LOW-STOCK RULE: an item is low when quantity has fallen to its reorder level or below.
    const isLow = (p) => p.qty <= p.min;
    const todays = () => db.sales.filter((s) => new Date(s.time).toDateString() === new Date().toDateString());
    const newest = () => [...db.sales].sort((a, b) => b.time - a.time);
    const totals = () => {
        const t = todays();
        return { orders: t.length, items: t.reduce((a, s) => a + s.qty, 0), revenue: t.reduce((a, s) => a + s.total, 0) };
    };

    // Orange count badge on the "Product" nav link whenever anything is low.
    function updateNav() {
        const link = $('a[href="products.html"].navlink');
        if (!link) return;
        const old = $('#nav-low'); if (old) old.remove();
        const n = db.products.filter(isLow).length;
        if (n) link.insertAdjacentHTML('beforeend', `<span id="nav-low" class="badge badge-warn ml-2">${n}<span class="sr-only"> low stock</span></span>`);
    }

    /* ---------- 3. DASHBOARD ---------- */
    function initDashboard() {
        const t = totals();
        const low = db.products.filter(isLow).sort((a, b) => a.qty / a.min - b.qty / b.min); // worst first
        set('stat-products', db.products.length);
        set('stat-low', low.length);
        set('stat-sales', money0(t.revenue));
        set('stat-items', t.items);
        set('stat-shown', Math.min(4, low.length));
        set('low-badge', plural(low.length, 'item'));
        document.querySelectorAll('[data-orders]').forEach((el) => { el.textContent = plural(t.orders, 'order'); });

        $('#low-list').innerHTML = low.length
            ? low.slice(0, 4).map((p) => `<li class="flex justify-between items-center py-4"><div><p class="font-semibold text-sm">${esc(p.name)}</p><p class="text-xs text-mute">SKU · ${esc(p.sku)}</p></div><div class="text-right"><p class="font-bold text-sm text-warn">${p.qty} left</p><p class="text-xs text-mute">Min. ${p.min}</p></div></li>`).join('')
            : '<li class="py-6 text-sm text-mute">Nothing is running low.</li>';

        $('#recent-body').innerHTML = newest().slice(0, 5).map((s) => `<tr><td class="td text-mute">#${s.id}</td><td class="td font-semibold">${esc(s.name)}</td><td class="td">${time(s.time)}</td><td class="td font-bold">${money(s.total)}</td><td class="td"><span class="badge">Completed</span></td></tr>`).join('')
            || '<tr><td class="td text-mute" colspan="5">No sales yet.</td></tr>';

        const w = low[0];
        $('#summary').innerHTML = `<strong class="text-brand">Sales today are ${money(t.revenue)} across ${plural(t.orders, 'order')}.</strong> `
            + (w ? `${low.length === 1 ? 'One product is' : low.length + ' products are'} running low. The ${esc(w.name)} has just ${w.qty} left against a minimum of ${w.min}, making it a good first item to review.`
                : 'Every product is above its minimum level.');
    }

    /* ---------- 4. PRODUCTS: add, search, filter ---------- */
    function initProducts() {
        const q = $('#q'), cat = $('#cat'), st = $('#st');
        const dlg = $('#add-dialog'), form = $('#add-form'), err = $('#add-error');

        // Category list (dropdown + suggestions in the add form) is built from the data.
        function fillCategories() {
            const cats = [...new Set(db.products.map((p) => p.category))].sort();
            const keep = cat.value;
            cat.innerHTML = '<option value="">All categories</option>' + cats.map((c) => `<option>${esc(c)}</option>`).join('');
            cat.value = cats.includes(keep) ? keep : '';
            $('#cats').innerHTML = cats.map((c) => `<option value="${esc(c)}">`).join('');
        }

        // Redraw the table from the data, applying the search box and both filters.
        function draw(prefix = '') {
            const term = q.value.trim().toLowerCase();
            const list = db.products
                .filter((p) => (!term || `${p.name} ${p.sku}`.toLowerCase().includes(term))
                    && (!cat.value || p.category === cat.value)
                    && (st.value === 'All stock' || (st.value === 'Low stock') === isLow(p)))
                .sort((a, b) => isLow(b) - isLow(a)); // low-stock first so warnings stand out
            $('#rows').innerHTML = list.length
                ? list.map((p) => `<tr><td class="td font-semibold">${esc(p.name)}</td><td class="td text-mute">${esc(p.sku)}</td><td class="td">${esc(p.category)}</td><td class="td">${money(p.price)}</td><td class="td font-bold ${isLow(p) ? 'text-warn' : ''}">${p.qty}</td><td class="td">${p.min}</td><td class="td"><span class="badge ${isLow(p) ? 'badge-warn' : ''}">${isLow(p) ? 'Low stock' : 'In stock'}</span></td></tr>`).join('')
                : '<tr><td class="td text-mute" colspan="7">No products match your search.</td></tr>';
            // This line sits in a role="status" region, so screen readers announce it.
            $('#count').textContent = `${prefix}Showing ${list.length} of ${db.products.length} products`;
            set('subtitle', `${db.products.length} products across your shop.`);
        }

        [q, cat, st].forEach((el) => el.addEventListener('input', () => draw()));

        $('#open-add').addEventListener('click', () => { form.reset(); err.textContent = ''; dlg.showModal(); $('#f-name').focus(); });
        $('#cancel-add').addEventListener('click', () => dlg.close());

        form.addEventListener('submit', (e) => {
            e.preventDefault(); // stop the page reloading; the browser has already checked required/min
            const f = new FormData(form);
            const name = f.get('name').trim(), category = f.get('category').trim();
            if (!name || !category) { err.textContent = 'Name and category cannot be blank.'; return; }
            if (db.products.some((p) => p.name.toLowerCase() === name.toLowerCase())) { err.textContent = `"${name}" is already in your list.`; $('#f-name').focus(); return; }
            const id = Math.max(0, ...db.products.map((p) => p.id)) + 1;
            const initials = (name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || 'PR').toUpperCase();
            db.products.push({ id, name, sku: `${initials}-${String(id).padStart(3, '0')}`, category, price: Number(f.get('price')), qty: parseInt(f.get('qty'), 10), min: parseInt(f.get('min'), 10) });
            save(); fillCategories(); draw(`Added ${name}. `); updateNav();
            dlg.close(); // focus returns to the "Add product" button automatically
        });

        fillCategories(); draw();
    }

    /* ---------- 5. SALES: record a sale ---------- */
    function initSales() {
        const sel = $('#p'), qty = $('#n'), tot = $('#t'), msg = $('#sale-msg');
        const current = () => db.products.find((p) => String(p.id) === sel.value);

        function fillSelect() {
            const keep = sel.value;
            sel.innerHTML = db.products.map((p) => `<option value="${p.id}"${p.qty < 1 ? ' disabled' : ''}>${esc(p.name)} · ${money(p.price)} · ${p.qty} in stock</option>`).join('');
            if (keep) sel.value = keep;
            if (!current() || current().qty < 1) { const ok = db.products.find((p) => p.qty > 0); if (ok) sel.value = ok.id; }
        }
        function calc() { // the Total box follows the product and quantity
            const p = current();
            if (p) { qty.max = p.qty; tot.value = money(p.price * (parseInt(qty.value, 10) || 0)); }
        }
        function stats() {
            const t = totals();
            set('st-sales', money0(t.revenue)); set('st-orders', t.orders); set('st-items', t.items);
            set('st-avg', t.orders ? money0(t.revenue / t.orders) : '$0');
        }
        function history() {
            $('#hist-body').innerHTML = newest().slice(0, 8).map((s) => `<tr><td class="td text-mute">#${s.id}</td><td class="td font-semibold">${esc(s.name)}</td><td class="td">${s.qty}</td><td class="td">${time(s.time)}</td><td class="td font-bold">${money(s.total)}</td></tr>`).join('')
                || '<tr><td class="td text-mute" colspan="5">No sales yet.</td></tr>';
        }
        function say(text, level) { // level: 'ok' | 'warn'
            msg.textContent = text;
            msg.className = 'min-h-6 text-sm font-semibold ' + (level === 'ok' ? 'text-brand' : 'text-warn');
        }

        sel.addEventListener('change', calc);
        qty.addEventListener('input', calc);

        $('#sale-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const p = current(), n = parseInt(qty.value, 10);
            if (!p || !(n >= 1)) { qty.setAttribute('aria-invalid', 'true'); qty.focus(); return say('Enter a quantity of 1 or more.', 'warn'); }
            if (n > p.qty) { qty.setAttribute('aria-invalid', 'true'); qty.focus(); return say(`Only ${p.qty} of ${p.name} in stock.`, 'warn'); }
            qty.removeAttribute('aria-invalid');
            p.qty -= n; // stock goes down automatically
            const id = Math.max(1043, ...db.sales.map((s) => s.id)) + 1;
            db.sales.push({ id, name: p.name, qty: n, total: p.price * n, time: Date.now() });
            save(); fillSelect(); qty.value = 1; calc(); stats(); history(); updateNav();
            // Feedback after the action, with a low-stock warning when the sale pushed an item under its level.
            say(`Sale #${id} recorded: ${n} × ${p.name} for ${money(p.price * n)}.` + (isLow(p) ? ` Low stock: only ${p.qty} left (reorder at ${p.min}).` : ''), isLow(p) ? 'warn' : 'ok');
        });

        fillSelect(); calc(); stats(); history();
    }

    /* ---------- 6. ACCESSIBILITY SELF-CHECK ----------
       Open the browser console (F12). This lists problems it can find automatically. */
    function a11yCheck() {
        const issues = [];
        document.querySelectorAll('input, select, textarea').forEach((el) => {
            if (!(el.labels && el.labels.length) && !el.getAttribute('aria-label')) issues.push(['Field has no label', el.id || el.name]);
        });
        document.querySelectorAll('a, button').forEach((el) => {
            if (!el.textContent.trim() && !el.getAttribute('aria-label')) issues.push(['No accessible name', el.outerHTML.slice(0, 60)]);
            if (el.offsetHeight > 1 && el.offsetHeight < 44) issues.push(['Target under 44px tall', el.textContent.trim().slice(0, 30)]);
        });
        document.querySelectorAll('img:not([alt])').forEach((el) => issues.push(['Image without alt', el.src]));
        if (document.querySelectorAll('h1').length !== 1) issues.push(['Page should have exactly one h1', document.querySelectorAll('h1').length]);
        if (!$('main')) issues.push(['No <main> landmark', '']);
        if (issues.length) { console.warn(`StockWise accessibility check: ${issues.length} issue(s)`); console.table(issues); }
        else console.info('StockWise accessibility check: no issues found');
    }

    /* ---------- 7. START ---------- */
    const pages = { dashboard: initDashboard, products: initProducts, sales: initSales };
    const start = pages[document.body.dataset.page];
    if (start) start();
    updateNav();
    a11yCheck();
    window.StockWise = { reset() { localStorage.removeItem(KEY); location.reload(); } }; // console helper: StockWise.reset()
})();