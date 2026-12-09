/* Shared pure helpers: browser global and Node's built-in test runner. */
(function (root) {
    'use strict';
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,
        char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

    function safeUrl(value) {
        if (typeof value !== 'string' || /[\s\x00-\x1f]/.test(value)) return '';
        try {
            const url = new URL(value);
            return ['https:', 'http:'].includes(url.protocol) && url.hostname &&
                !url.username && !url.password ? url.href : '';
        } catch {
            return '';
        }
    }

    function validCoordinates(record) {
        return record.has_coord === true && Number.isFinite(record.lat) && Number.isFinite(record.lon) &&
            record.lat >= -90 && record.lat <= 90 && record.lon >= -180 && record.lon <= 180;
    }

    function imageHtml(record, className) {
        const source = safeUrl(record.image_full) || safeUrl(record.image_thumb);
        if (!source) return '<div class="img-missing">画像なし</div>';
        const image = `<img src="${escapeHtml(source)}" class="${escapeHtml(className)}" ` +
            `alt="${escapeHtml(record.title || '資料画像')}" loading="lazy" decoding="async" ` +
            `data-fallback="${escapeHtml(safeUrl(record.image_thumb))}">`;
        const link = safeUrl(record.link);
        return link ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" ` +
            `title="提供元の資料を開く（新しいタブ）">${image}</a>` : image;
    }

    const api = { escapeHtml, safeUrl, validCoordinates, imageHtml };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.ArchiveCore = api;
})(typeof window === 'undefined' ? globalThis : window);
