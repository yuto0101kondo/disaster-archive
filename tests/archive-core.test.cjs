const { test } = require('node:test');
const assert = require('node:assert/strict');
const { escapeHtml, safeUrl, validCoordinates, imageHtml } = require('../assets/archive-core.js');

test('untrusted metadata is escaped for HTML attributes and text', () => {
    assert.equal(escapeHtml(`<&"'>`), '&lt;&amp;&quot;&#39;&gt;');
    const html = imageHtml({
        title: '"><script>alert(1)</script>',
        image_full: `https://example.org/photo');alert(1);//`,
        image_thumb: `https://example.org/fallback'quote.jpg`,
        link: `https://example.org/');alert(1);//`
    }, 'card-img');
    assert.ok(!html.includes('<script>'));
    assert.ok(!/\son(?:error|click)=/i.test(html));
    assert.ok(html.includes('rel="noopener noreferrer"'));
    assert.ok(html.includes('data-fallback='));
});

test('URL validation rejects active schemes, credentials and malformed values', () => {
    for (const value of ['javascript:alert(1)', 'data:text/html,bad', '//example.org',
        'https://', 'https://user:password@example.org', 'https://example.org/\n', null]) {
        assert.equal(safeUrl(value), '');
    }
    assert.equal(safeUrl('https://example.org/p?a=1&b=2'), 'https://example.org/p?a=1&b=2');
});

test('valid zero coordinates are preserved; NaN and out of range pins are excluded', () => {
    assert.equal(validCoordinates({ has_coord: true, lat: 0, lon: 0 }), true);
    for (const record of [{ has_coord: true, lat: NaN, lon: 137 },
        { has_coord: true, lat: 37, lon: 181 }, { has_coord: false, lat: 37, lon: 137 }]) {
        assert.equal(validCoordinates(record), false);
    }
});

test('invalid source links never become empty clickable anchors', () => {
    const html = imageHtml({ image_thumb: 'https://example.org/photo.jpg', link: 'javascript:alert(1)' }, 'card-img');
    assert.ok(html.startsWith('<img'));
    assert.ok(!html.includes('<a'));
});
