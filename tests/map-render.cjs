const assert = require('node:assert/strict');

// Called with the full archive and a completed, unfiltered map.
async function expectMap(page, dataset, precision) {
    await page.waitForFunction(() => document.getElementById('map-status').textContent.startsWith('地図上の記録：'),
        null, { timeout: 60000 });
    const result = await page.evaluate(({ dataset, precision }) => {
        const expected = new Set(DISASTER_DATA.filter(record => ArchiveCore.validCoordinates(record)
            && (dataset === 'all' || (dataset === 'noto' ? record.dataset === 'noto'
                : ['shinsai', 'yahoo'].includes(record.dataset)))
            && (precision === 'all' || (record.loc_precision || 'uncertain') === precision)));
        const count = expected.size;
        const markers = markerCluster.getLayers();
        return {
            dataset: document.querySelector('[name=map_dataset]:checked').value,
            precision: document.querySelector('[name=map_precision]:checked').value,
            exact: markers.length === count && markers.every(marker => expected.delete(marker.recordData)),
            status: document.getElementById('map-status').textContent,
            expectedStatus: `地図上の記録：${count.toLocaleString()}件`
        };
    }, { dataset, precision });
    assert.equal(result.dataset, dataset);
    assert.equal(result.precision, precision);
    assert.equal(result.status, result.expectedStatus);
    assert.ok(result.exact, 'Every matching record must have exactly one marker');
    await page.locator('#loading-screen').waitFor({ state: 'hidden' });
}

async function checkMapRenderRace(page) {
    // Dispatch real control clicks in one browser task to reliably interrupt the first batch.
    const intermediate = await page.evaluate(() => {
        document.querySelector('[name=map_dataset][value=noto]').click();
        const count = markerCluster.getLayers().length;
        const status = document.getElementById('map-status').textContent;
        document.querySelector('[name=map_dataset][value=all]').click();
        return { count, status };
    });
    assert.ok(intermediate.count > 0 && intermediate.count < 8872);
    assert.match(intermediate.status, /準備/);
    await expectMap(page, 'all', 'all');

    // Position accuracy is shared with list search and schedules a search during the draw.
    await page.evaluate(() => {
        document.querySelector('[name=map_precision][value=building]').click();
        document.querySelector('[name=map_dataset][value=noto]').click();
        document.querySelector('[name=map_dataset][value=higashinihon]').click();
        document.querySelector('[name=map_precision][value=area-centroid]').click();
        document.getElementById('btn-map').click(); // Duplicate request while the final draw is pending.
    });
    await expectMap(page, 'higashinihon', 'area-centroid');

    await page.evaluate(() => {
        document.querySelector('[name=map_precision][value=all]').click();
        document.getElementById('btn-list').click();
    });
    const countOnExit = await page.evaluate(() => markerCluster.getLayers().length);
    await page.locator('#local-search').fill('避難所');
    await page.locator('#local-search').press('Enter');
    await page.locator('#loading-screen').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#map-status').textContent(), '');
    assert.equal(await page.evaluate(() => markerCluster.getLayers().length), countOnExit);
    assert.ok(await page.evaluate(() => filteredData.length > 0 && filteredData.every(record =>
        [record.title, record.desc, record.spot].some(value => value?.includes('避難所')))));
    // Submit a new list query, then reopen the map before the deferred search runs.
    await page.locator('#local-search').fill('津波');
    await page.evaluate(() => {
        document.querySelector('.search-btn').click();
        document.getElementById('btn-map').click();
    });
    await expectMap(page, 'higashinihon', 'all');
    assert.ok(await page.evaluate(() => filteredData.length > 0 && filteredData.every(record =>
        [record.title, record.desc, record.spot].some(value => value?.includes('津波')))));
}

module.exports = { checkMapRenderRace };
