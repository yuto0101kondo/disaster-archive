let DISASTER_DATA = [];
let map, markerCluster;
let activeLayer = null;
let baseLayer = null;
let currentYear = 2011;
let filteredData = [];
let displayCount = 0;
const BATCH_SIZE = 50;
let currentDataset = 'all';
let currentCategory = 'all';
let currentPrecision = 'all';
let currentView = 'list';
let loadedParts = 0;
let mapRender = null;
let loaderTimer;
let searchTimer;
const markerCache = new WeakMap();

// XSS対策: データ由来の文字列は必ずエスケープして挿入する
const esc = ArchiveCore.escapeHtml;
const safeUrl = value => esc(ArchiveCore.safeUrl(value));

function reportStatus(message, error = false) {
    const status = document.getElementById('data-status');
    status.textContent = message;
    status.classList.toggle('status-error', error);
}

// Untrusted URLs/IDs are attributes, never executable inline event arguments.
document.addEventListener('error', event => {
    if (event.target.matches?.('img[data-fallback]')) {
        imgFail(event.target, event.target.dataset.fallback);
    }
}, true);
document.addEventListener('click', event => {
    const button = event.target.closest('button[data-desc-id]');
    if (button) toggleDesc(button.dataset.descId, button);
});

function syncChips(group) {
    document.querySelectorAll(`#${group} .chip`).forEach(button => {
        button.setAttribute('aria-pressed', String(button.classList.contains('active')));
    });
}

// 画像読み込み失敗時のフォールバック: サムネイル→案内表示の順に切替
// (提供元アーカイブの終了で画像が消えても壊れた画像アイコンを出さない)
window.imgFail = function (img, fallback) {
    if (fallback && img.src !== fallback && !img.dataset.fb) {
        img.dataset.fb = '1';
        img.src = fallback;
        return;
    }
    const ph = document.createElement('div');
    ph.className = 'img-missing';
    ph.innerHTML = '🖼️ 画像を読み込めませんでした<br>クリックで提供元アーカイブを開きます';
    img.replaceWith(ph);
};

function showLoader(mainText, subText) {
    const loader = document.getElementById('loading-screen');
    clearTimeout(loaderTimer);
    document.querySelector('.loading-text').innerHTML = `${esc(mainText)}<br><span class="loading-subtext">${esc(subText)}</span>`;
    loader.style.display = 'flex';
    loader.style.opacity = '1';
}

function hideLoader() {
    const loader = document.getElementById('loading-screen');
    loader.style.opacity = '0';
    clearTimeout(loaderTimer);
    loaderTimer = setTimeout(() => { loader.style.display = 'none'; }, 300);
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        const timer = setTimeout(() => {
            s.remove();
            reject(new Error(`Timed out loading ${src}`));
        }, 30000);
        s.src = src;
        s.onload = () => { clearTimeout(timer); resolve(); };
        s.onerror = () => { clearTimeout(timer); reject(new Error(`Failed to load ${src}`)); };
        document.head.appendChild(s);
    });
}

// データを1ファイルずつ段階的に読み込み、最初のチャンクで操作可能にする
async function loadData() {
    const parts = ['disaster_data_1.js', 'disaster_data_2.js', 'disaster_data_3.js', 'disaster_data_4.js'];
    for (let i = 0; i < parts.length; i++) {
        await loadScript(parts[i]);
        const key = 'DATA_' + (i + 1);
        if (!Array.isArray(window[key])) throw new Error(`Invalid data chunk: ${parts[i]}`);
        DISASTER_DATA = DISASTER_DATA.concat(window[key]);
        window[key] = undefined;
        loadedParts = i + 1;
        applyFilters();
        if (i === 0) hideLoader();  // 最初のチャンクで操作可能に。残りは背景で読み込む
        document.getElementById('btn-list').innerText =
            i < parts.length - 1 ? `📋 一覧 (${filteredData.length}件・読込中${i + 1}/4)`
                                 : `📋 一覧 (${filteredData.length}件)`;
        reportStatus(`データ読込 ${loadedParts}/4：${DISASTER_DATA.length.toLocaleString()}件`);
        updateMapMarkers();
    }
}

window.addEventListener('DOMContentLoaded', async () => {
    if (window.innerWidth <= 768) {
        document.getElementById('layer-control').classList.add('collapsed');
        document.getElementById('layer-control-toggle').setAttribute('aria-expanded', 'false');
    }
    try {
        await loadData();
    } catch (e) {
        hideLoader();
        reportStatus(`データの読み込みに失敗しました（${loadedParts}/4読込済み）。` +
            '読込済みの資料は利用できます。通信環境を確認してページを再読み込みしてください。', true);
        console.error(e);
    }
});

function executeSearch() {
    clearTimeout(searchTimer);
    if (currentView === 'list') showLoader('検索・絞り込み中...', 'データを抽出しています...');
    searchTimer = setTimeout(() => {
        applyFilters();
        hideLoader();
    }, 100);
}

function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        executeSearch();
    }
}

function toggleLayerControl() {
    const collapsed = document.getElementById('layer-control').classList.toggle('collapsed');
    document.getElementById('layer-control-toggle').setAttribute('aria-expanded', String(!collapsed));
}

function switchView(view) {
    currentView = view;
    document.getElementById('btn-map').classList.toggle('active', view === 'map');
    document.getElementById('btn-list').classList.toggle('active', view === 'list');
    document.getElementById('btn-map').setAttribute('aria-pressed', String(view === 'map'));
    document.getElementById('btn-list').setAttribute('aria-pressed', String(view === 'list'));
    document.getElementById('map-container').style.display = view === 'map' ? 'block' : 'none';
    document.getElementById('list-container').style.display = view === 'list' ? 'block' : 'none';

    if (view === 'map') {
        try {
            if (!map) initMap();
            setTimeout(() => { map.invalidateSize(); }, 100);
        } catch (error) {
            document.getElementById('map-status').textContent =
                '地図を読み込めませんでした。通信環境を確認するか、一覧表示をご利用ください。';
            console.error(error);
            return;
        }
    }
    updateMapMarkers();
}

window.toggleDesc = function(elementId, btn) {
    const el = document.getElementById(elementId);
    if (el.classList.contains('expanded')) {
        el.classList.remove('expanded');
        btn.innerText = '続きを読む';
        btn.setAttribute('aria-expanded', 'false');
    } else {
        el.classList.add('expanded');
        btn.innerText = '閉じる';
        btn.setAttribute('aria-expanded', 'true');
    }
};

// マーカーアイコンを明示定義（iconSize と iconAnchor を画像実寸に一致させる）
// marker-icon.png は 25x41px。アンカーは [横中央, 縦下端] = ピンの尖った先端。
const ICON_BASE = {
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],      // 横: 25/2≒12(中央), 縦: 41(下端=先端)
    popupAnchor: [0, -41],     // 吹き出しがピン先端の真上から出る
    shadowSize: [41, 41],
    shadowAnchor: [12, 41]     // 影もピン先端基準で揃える
};
// 位置精度(loc_precision)別のアイコン。色は CSS filter で変える(位置調整は iconAnchor に統一)
let MARKER_ICON, MARKER_ICON_AREA, MARKER_ICON_UNCERTAIN;
const PRECISION_META = {
    'building':      { icon: () => MARKER_ICON,           opacity: 1.0,  label: '🎯施設単位' },
    'area-centroid': { icon: () => MARKER_ICON_AREA,      opacity: 1.0,  label: '📍地区代表点' },
    'uncertain':     { icon: () => MARKER_ICON_UNCERTAIN, opacity: 0.65, label: '❓位置推定' }
};

function initMap() {
    if (!window.L || !L.markerClusterGroup || !L.control.locate) {
        throw new Error('Map dependencies unavailable');
    }
    MARKER_ICON = L.icon(ICON_BASE);
    MARKER_ICON_AREA = L.icon({ ...ICON_BASE, className: 'pin-area' });
    MARKER_ICON_UNCERTAIN = L.icon({ ...ICON_BASE, className: 'pin-uncertain' });
    map = L.map('map').setView([37.5, 138.5], 6);

    baseLayer = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', {
        attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">国土地理院</a>'
    });
    activeLayer = baseLayer;
    activeLayer.addTo(map);

    L.control.locate({ position: "bottomright", flyTo: true, showPopup: false, strings: { title: "現在地を表示" } }).addTo(map);

    markerCluster = L.markerClusterGroup({
        // updateMapMarkers owns the batches so changing filters can cancel all pending work.
        chunkedLoading: false,
        maxClusterRadius: 50,
        // 同一座標に数百件が積み重なるクラスタ(地区代表点への集約)では
        // スパイダー展開もズームも機能しないため、既定挙動を止めて
        // clusterclick で一覧ポップアップ/ズームを自前制御する
        spiderfyOnMaxZoom: false,
        zoomToBoundsOnClick: false,
        // クラスターアイコンも iconSize/iconAnchor を明示（40x40の円形バッジを
        // 座標の真上に中心合わせ。デフォルトの暗黙センタリングに頼らない）
        iconCreateFunction: function (cluster) {
            const count = cluster.getChildCount();
            let sizeClass = ' marker-cluster-';
            if (count < 10) sizeClass += 'small';
            else if (count < 100) sizeClass += 'medium';
            else sizeClass += 'large';
            return L.divIcon({
                html: '<div><span>' + count + '</span></div>',
                className: 'marker-cluster' + sizeClass,
                iconSize: [40, 40],
                iconAnchor: [20, 20]   // 円の中心 = クラスター重心
            });
        }
    });
    map.addLayer(markerCluster);

    markerCluster.on('clusterclick', function (e) {
        const cluster = e.layer;
        const b = cluster.getBounds();
        const spanM = b.getNorthEast().distanceTo(b.getSouthWest());
        // 地理的な広がりがあるクラスタは従来どおりズームで展開
        if (spanM > 80 && map.getZoom() < 17) {
            cluster.zoomToBounds({ padding: [20, 20] });
            return;
        }
        openClusterListPopup(cluster);
    });
}

// 同一(ほぼ同一)地点に集約されたクラスタの中身を一覧表示する
function openClusterListPopup(cluster) {
    const children = cluster.getAllChildMarkers();
    const total = children.length;
    const MAX_ITEMS = 80;
    const allAreaCentroid = children.every(m => m.recordData && m.recordData.loc_precision !== 'building');
    let html = `<div><h2 class="popup-title">この地点の記録 ${total}件</h2>`;
    if (allAreaCentroid) {
        html += `<div class="cluster-list-note">⚠️ この地点は地区・市町村の代表点です。個々の写真の実際の撮影場所は、この地区内の別々の場所です。</div>`;
    }
    html += '<div class="cluster-list">';
    children.slice(0, MAX_ITEMS).forEach(m => {
        const d = m.recordData;
        if (!d) return;
        const thumb = safeUrl(d.image_thumb || d.image_full);
        const link = safeUrl(d.link);
        const prec = PRECISION_META[d.loc_precision] || PRECISION_META['uncertain'];
        html += `
            <${link ? `a href="${link}" target="_blank" rel="noopener noreferrer"` : 'div'} class="cluster-list-item">
                ${thumb ? `<img src="${thumb}" alt="${esc(d.title)}" loading="lazy" data-fallback="">` : ''}
                <div>
                    <div class="cl-title">${esc(d.title)}</div>
                    <div class="cl-meta">📍 ${esc(d.spot)}　${prec.label}</div>
                </div>
            </${link ? 'a' : 'div'}>`;
    });
    html += '</div>';
    if (total > MAX_ITEMS) {
        const firstSpot = (children[0].recordData && children[0].recordData.spot) || '';
        html += `<div class="cluster-list-more">他 ${total - MAX_ITEMS} 件（検索タブで「${esc(firstSpot)}」を検索すると全件表示できます）</div>`;
    }
    html += '</div>';
    L.popup({ maxWidth: 320 })
        .setLatLng(cluster.getLatLng())
        .setContent(html)
        .openOn(map);
}

function createRecordMarker(d) {
    if (markerCache.has(d)) return markerCache.get(d);
    const prec = PRECISION_META[d.loc_precision] || PRECISION_META['uncertain'];
    const marker = L.marker([d.lat, d.lon], { icon: prec.icon(), opacity: prec.opacity,
        title: `${d.title} (${prec.label})`, alt: `${d.title} (${prec.label})` });
    marker.recordData = d;   // クラスタ一覧ポップアップで参照する
    // Build popup markup only when it is opened, rather than for all 52,614 points.
    marker.bindPopup(() => {
        let badgeHtml = '';
        if(d.dataset === 'noto') badgeHtml = '<span class="popup-tag" style="background:#b02a1c;color:white;">能登(石川県)</span>';
        else if(d.dataset === 'shinsai') badgeHtml = '<span class="popup-tag" style="background:#176599;color:white;">東日本(国交省)</span>';
        else badgeHtml = '<span class="popup-tag" style="background:#793599;color:white;">東日本(Yahoo)</span>';

        const safeDesc = esc(d.desc);
        const safeId = esc(d.id);
        const descBtn = safeDesc.length > 60 ? `<button class="toggle-desc-btn" data-desc-id="desc-popup-${safeId}" aria-controls="desc-popup-${safeId}" aria-expanded="false">続きを読む</button>` : '';

        return `
            <div>
                ${ArchiveCore.imageHtml(d, 'popup-img')}
                ${badgeHtml}<span class="popup-tag">${esc(d.category_norm || d.category)}</span><span class="popup-tag">${prec.label}</span>
                <h2 class="popup-title">${esc(d.title)}</h2>
                <div class="popup-desc" id="desc-popup-${safeId}">${safeDesc}</div>
                ${descBtn}
                <div class="popup-meta">📍 ${esc(d.spot)} <br> 🕐 ${esc(d.phase || '-')}</div>
            </div>`;
    });
    markerCache.set(d, marker);
    return marker;
}

function updateMapMarkers() {
    const status = document.getElementById('map-status');
    if (currentView !== 'map' || !markerCluster) {
        if (mapRender) {
            clearTimeout(mapRender.timer);
            mapRender = null;
            status.textContent = '';
        }
        return;
    }
    const mapDS = document.querySelector('input[name="map_dataset"]:checked').value;
    const signature = `${loadedParts}:${mapDS}:${currentPrecision}`;
    if (mapRender?.signature === signature) return;
    if (mapRender) clearTimeout(mapRender.timer);
    // Keep the current request as owner both during drawing and after completion.
    const render = { signature, timer: null };
    mapRender = render;
    markerCluster.clearLayers();
    status.textContent = '地図上の記録を準備しています…';

    const mapData = DISASTER_DATA.filter(d => {
        if (!ArchiveCore.validCoordinates(d)) return false;
        if (mapDS === 'noto' && d.dataset !== 'noto') return false;
        if (mapDS === 'higashinihon' && (d.dataset !== 'shinsai' && d.dataset !== 'yahoo')) return false;
        if (currentPrecision !== 'all' && (d.loc_precision || 'uncertain') !== currentPrecision) return false;
        return true;
    });

    let offset = 0;
    function addBatch() {
        if (mapRender !== render) return;
        const markers = mapData.slice(offset, offset + 500).map(createRecordMarker);
        markerCluster.addLayers(markers);
        offset += markers.length;
        if (offset < mapData.length) {
            render.timer = setTimeout(addBatch, 0);
        } else {
            render.timer = null;
            status.textContent = `地図上の記録：${mapData.length.toLocaleString()}件`;
        }
    }
    addBatch();
}

function changeLayer() {
    const mode = document.querySelector('input[name="map_layer"]:checked').value;
    document.getElementById('slider-container').style.display = (mode === 'yearly') ? 'block' : 'none';
    if (activeLayer) map.removeLayer(activeLayer);

    if (mode === 'std') {
        activeLayer = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', { attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">国土地理院</a>' });
    } else if (mode === 'seamless') {
        activeLayer = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg', { attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">国土地理院(最新シームレス)</a>', maxZoom: 18 });
    } else if (mode === 'yearly') {
        updateAerialYear(document.getElementById('year-slider').value); return;
    }
    activeLayer.addTo(map);
}

function updateAerialYear(year) {
    currentYear = year;
    document.getElementById('year-label').innerText = `${year}年`;
    const mode = document.querySelector('input[name="map_layer"]:checked').value;
    if (mode !== 'yearly') return;
    if (activeLayer) map.removeLayer(activeLayer);

    const url = `https://cyberjapandata.gsi.go.jp/xyz/nendophoto${year}/{z}/{x}/{y}.png`;
    activeLayer = L.tileLayer(url, {
        attribution: `<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">国土地理院 (${esc(year)}年)</a>`, minZoom: 14, maxZoom: 18,
        errorTileUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
    });
    activeLayer.addTo(map);
}

function toggleDataset(el, dataset) {
    document.querySelectorAll('#ds-filters .chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    currentDataset = dataset;
    syncChips('ds-filters');
    executeSearch();
}

function setPrecision(el, p) {
    currentPrecision = p;
    document.querySelectorAll('#precision-filters .chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    syncChips('precision-filters');
    const radio = document.querySelector(`input[name="map_precision"][value="${p}"]`);
    if (radio) radio.checked = true;
    executeSearch();
    updateMapMarkers();
}

function setPrecisionFromMap(p) {
    currentPrecision = p;
    document.querySelectorAll('#precision-filters .chip').forEach((c, i) => {
        c.classList.toggle('active', ['all', 'building', 'area-centroid', 'uncertain'][i] === p);
    });
    syncChips('precision-filters');
    executeSearch();
    updateMapMarkers();
}

function toggleCategory(el, cat) {
    document.querySelectorAll('#category-filters .chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    currentCategory = cat;
    syncChips('category-filters');
    executeSearch();
}

function applyFilters() {
    const terms = document.getElementById('local-search').value.toLowerCase().match(/\S+/gu) || [];
    filteredData = DISASTER_DATA.filter(d => {
        const matchDS = currentDataset === 'all' || d.dataset === currentDataset;
        const matchCat = currentCategory === 'all' || d.category_norm === currentCategory;
        const matchPrec = currentPrecision === 'all' || (d.loc_precision || 'uncertain') === currentPrecision;
        if (!matchDS || !matchCat || !matchPrec) return false;
        if (terms.length === 0) return true;
        const text = [d.title, d.desc, d.spot].join('\n').toLowerCase();
        return terms.every(term => text.includes(term));
    });
    renderList();
    document.getElementById('result-status').textContent =
        `${filteredData.length.toLocaleString()}件の検索結果（読込 ${loadedParts}/4）` +
        (loadedParts === 4 && filteredData.length === 0 ? '。キーワードや絞り込み条件を変更してください。' : '');
}

function renderList() {
    displayCount = 0;
    document.getElementById('card-grid').innerHTML = '';
    loadMoreCards();
}

function loadMoreCards() {
    const container = document.getElementById('card-grid');
    const fragment = document.createDocumentFragment();
    const nextBatch = filteredData.slice(displayCount, displayCount + BATCH_SIZE);

    nextBatch.forEach(d => {
        let badgeHtml = '';
        if(d.dataset === 'noto') badgeHtml = '<span class="popup-tag" style="background:#b02a1c;color:white;">能登(石川県)</span>';
        else if(d.dataset === 'shinsai') badgeHtml = '<span class="popup-tag" style="background:#176599;color:white;">東日本(国交省)</span>';
        else badgeHtml = '<span class="popup-tag" style="background:#793599;color:white;">東日本(Yahoo)</span>';

        const cardPrec = PRECISION_META[d.loc_precision] || PRECISION_META['uncertain'];
        const coordBadge = d.has_coord
            ? `<span class="popup-tag">${cardPrec.label}</span>`
            : '<span class="popup-tag" style="background:#8a4b00;color:white;">位置推定不可</span>';
        const safeDesc = esc(d.desc);
        const safeId = esc(d.id);
        const descBtn = safeDesc.length > 60 ? `<button class="toggle-desc-btn" data-desc-id="desc-card-${safeId}" aria-controls="desc-card-${safeId}" aria-expanded="false">続きを読む</button>` : '';

        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            ${ArchiveCore.imageHtml(d, 'card-img')}
            <div class="card-content">
                <div style="margin-bottom:5px;">${badgeHtml}${coordBadge}<span class="popup-tag">${esc(d.category_norm || d.category)}</span></div>
                <h2 class="card-title">${esc(d.title)}</h2>
                <div class="card-desc" id="desc-card-${safeId}">${safeDesc}</div>
                ${descBtn}
                <div class="card-meta">📍 ${esc(d.spot || '不明')} <br> 🕐 ${esc(d.phase || '-')}</div>
            </div>
        `;
        fragment.appendChild(card);
    });
    container.appendChild(fragment);
    displayCount += nextBatch.length;

    document.getElementById('load-more').style.display = displayCount >= filteredData.length ? 'none' : 'block';
    document.getElementById('btn-list').innerText = `📋 一覧 (${filteredData.length}件)`;
}
