/* Optional integration test: npm install --prefix .browser-tools --no-save playwright@1.62.1
 * NODE_PATH=.browser-tools/node_modules node tools/browser_smoke.cjs
 * Installs no runtime dependencies; tests never fetch third-party photos or write source data.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' };
const fixture = {
    id: 'noto_test', dataset: 'noto', title: '輪島市 <Test>', desc: 'Description '.repeat(20),
    spot: '輪島市', category: 'Test', category_norm: '📦その他', phase: 'test',
    has_coord: true, lat: 37.3, lon: 136.9, loc_precision: 'building',
    link: "https://kn.ndl.go.jp/item/quote');window.injected=true;//",
    image_full: "https://noto-archive.pref.ishikawa.lg.jp/missing'quote.jpg",
    image_thumb: 'https://noto-archive.pref.ishikawa.lg.jp/thumbnail.jpg'
};

(async () => {
    await fs.mkdir(path.join(root, 'reports'), { recursive: true });
    const html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
    for (const match of html.matchAll(/(?:src|href)="(https:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net)\/[^\"]+)"/g)) {
        const response = await fetch(match[1], { signal: AbortSignal.timeout(30000) });
        assert.equal(response.status, 200, `Map dependency: ${match[1]}`);
        cdn.set(match[1], { body: Buffer.from(await response.arrayBuffer()),
            headers: { 'content-type': response.headers.get('content-type'), 'access-control-allow-origin': '*' } });
    }
    const server = http.createServer(async (req, res) => {
        try {
            const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
            if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
            const target = file.endsWith(path.sep) ? file + 'index.html' : file;
            res.setHeader('Content-Type', types[path.extname(target)] || 'application/octet-stream');
            res.end(await fs.readFile(target));
        } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ headless: true,
        ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
    try {
        const base = `http://127.0.0.1:${server.address().port}/index.html`;
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', async route => {
            const url = route.request().url();
            if (url.startsWith('http://127.0.0.1:')) return route.continue();
            // CDN responses are cached once below; photos/tiles/cloud widget are never requested.
            if (cdn.has(url)) return route.fulfill(cdn.get(url));
            if (url.endsWith('/thumbnail.jpg')) return route.fulfill({ contentType: 'image/png',
                body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64') });
            return route.abort();
        });
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('data-status').textContent.includes('53,320'));
        assert.equal(await page.locator('.card').count(), 50);
        assert.equal(await page.evaluate(() => typeof map), 'undefined');
        await page.locator('#load-more').click();
        assert.equal(await page.locator('.card').count(), 100);
        await page.locator('#local-search').fill('輪島市');
        await page.locator('#local-search').press('Enter');
        await page.waitForFunction(() => document.getElementById('result-status').textContent.includes('検索結果'));
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        assert.ok(await page.locator('.card').count() > 0);
        assert.equal(await page.locator('#local-search').evaluate(el => el === document.activeElement), true);
        const chip = page.locator('#ds-filters button').nth(2);
        await chip.focus();
        await chip.press('Space');
        assert.equal(await chip.getAttribute('aria-pressed'), 'true');
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        await page.locator('#btn-map').click();
        await page.waitForFunction(() => document.getElementById('map-status').textContent.includes('52,614'), null, { timeout: 60000 });
        assert.equal(await page.evaluate(() => markerCluster.getLayers().length), 52614);
        await page.screenshot({ path: path.join(root, 'reports', 'map.png') });
        await page.locator('input[name="map_dataset"][value="noto"]').check();
        await page.locator('input[name="map_precision"][value="building"]').check();
        await page.waitForFunction(() => document.getElementById('map-status').textContent.startsWith('地図上の記録：'));
        assert.equal(await page.evaluate(() => markerCluster.getLayers().every(m => m.recordData.dataset === 'noto' && m.recordData.loc_precision === 'building')), true);
        console.log('Full archive, keyboard search and map filters passed.');
        await page.locator('#btn-list').click();
        await page.locator('#local-search').fill('');
        await page.locator('#ds-filters button').first().click();
        await page.locator('#precision-filters button').first().click();
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        assert.equal(await page.locator('.card').count(), 50);
        await page.screenshot({ path: path.join(root, 'reports', 'desktop.png') });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.screenshot({ path: path.join(root, 'reports', 'mobile.png'), fullPage: true });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
        assert.deepEqual(errors, []);

        // A separate, small fixture checks untrusted URL quoting and image fallback in a real DOM.
        await page.route('**/disaster_data_*.js', route => {
            const part = route.request().url().match(/_(\d)\.js/)[1];
            return route.fulfill({ contentType: 'application/javascript',
                body: `var DATA_${part} = ${JSON.stringify(part === '1' ? [fixture] : [])};` });
        });
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('data-status').textContent.includes('4/4'));
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        const more = page.locator('.card .toggle-desc-btn');
        await more.click();
        assert.equal(await more.getAttribute('aria-expanded'), 'true');
        assert.equal(await page.locator('.card img').getAttribute('alt'), fixture.title);
        await page.waitForFunction(() => document.querySelector('.card img')?.dataset.fb === '1');
        assert.equal(await page.evaluate(() => window.injected), undefined);
        assert.equal(await page.locator('.card [onclick], .card [onerror]').count(), 0);
        await page.locator('#btn-map').click();
        await page.waitForFunction(() => document.getElementById('map-status').textContent.startsWith('地図上の記録：'));
        await page.evaluate(() => { const marker = markerCluster.getLayers()[0]; map.setView(marker.getLatLng(), 16); marker.openPopup(); });
        await page.locator('.leaflet-popup .toggle-desc-btn').click();
        assert.equal(await page.locator('.leaflet-popup .toggle-desc-btn').getAttribute('aria-expanded'), 'true');
        await page.evaluate(() => openClusterListPopup({
            getAllChildMarkers: () => markerCluster.getLayers(),
            getLatLng: () => markerCluster.getLayers()[0].getLatLng()
        }));
        assert.equal(await page.locator('.cluster-list-item').count(), 1);
        assert.equal(await page.locator('.cluster-list-item[onclick]').count(), 0);
        assert.equal(await page.evaluate(() => window.injected), undefined);

        // Partial loading and CDN outages keep the list usable and report the failure.
        await page.route('**/disaster_data_2.js', route => route.abort());
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('data-status').classList.contains('status-error'));
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        assert.equal(await page.locator('.card').count(), 1);
        await page.locator('#btn-map').click();
        await page.waitForFunction(() => document.getElementById('map-status').textContent.startsWith('地図上の記録：'));
        await page.unroute('**/*');
        await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:') ? route.continue() : route.abort());
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.querySelectorAll('.card').length > 0);
        await page.locator('#loading-screen').waitFor({ state: 'hidden' });
        await page.locator('#btn-map').click();
        await page.waitForFunction(() => document.getElementById('map-status').textContent.includes('一覧表示'));
        await page.locator('#btn-list').click();
        assert.ok(await page.locator('.card').count() > 0);
        assert.deepEqual(errors, []);
        console.log('Browser smoke passed: full archive, keyboard/search, map filters/popup, mobile, URL injection, image fallback, partial data and CDN failure.');
    } finally {
        await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exit(1); });

// Fetch only the exact, version-pinned map libraries for integration testing.
const cdn = new Map();
