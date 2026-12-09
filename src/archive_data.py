"""Read the site's JSON-in-JavaScript data without executing JavaScript."""
import json
import math
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

DATASETS = {'noto', 'shinsai', 'yahoo'}
PRECISIONS = {'building', 'area-centroid', 'uncertain'}
URL_FIELDS = ('link', 'image_thumb', 'image_full')
TEXT_FIELDS = ('title', 'desc', 'spot', 'phase', 'category', 'category_norm')


def http_url(value):
    if not isinstance(value, str) or any(c.isspace() or ord(c) < 32 for c in value):
        return False
    try:
        url = urlsplit(value)
        return (url.scheme in {'http', 'https'} and bool(url.hostname)
                and not url.username and not url.password
                and url.port in {None, 80, 443})
    except ValueError:
        return False


def valid_coordinates(lat, lon):
    return (type(lat) in (int, float) and type(lon) in (int, float)
            and math.isfinite(lat) and math.isfinite(lon)
            and -90 <= lat <= 90 and -180 <= lon <= 180)


def read_data_file(path):
    path = Path(path)
    part = re.fullmatch(r'disaster_data_(\d+)\.js', path.name)
    if not part:
        raise ValueError(f'Unexpected data filename: {path.name}')
    text = path.read_text(encoding='utf-8')
    prefix = re.match(r'\s*var\s+DATA_' + part[1] + r'\s*=\s*', text)
    if not prefix:
        raise ValueError(f'{path.name}: expected var DATA_{part[1]} assignment')
    payload = text[prefix.end():].strip()
    if payload.endswith(';'):
        payload = payload[:-1]
    data = json.loads(payload)
    if not isinstance(data, list):
        raise ValueError(f'{path.name}: expected a JSON array')
    return data


def iter_records(root):
    """Hold one data chunk at a time, not the entire archive."""
    for part in range(1, 5):
        yield from read_data_file(Path(root) / f'disaster_data_{part}.js')


def validate_records(records):
    errors, warnings = [], []
    ids, datasets, precision = set(), Counter(), Counter()
    total = with_coord = 0
    for number, record in enumerate(records, 1):
        total += 1
        if not isinstance(record, dict):
            errors.append(f'#{number}: expected an object')
            continue
        rid = record.get('id')
        label = rid if isinstance(rid, str) else f'#{number}'
        if not isinstance(rid, str) or not re.fullmatch(r'[A-Za-z0-9_-]+', rid):
            errors.append(f'{label}: invalid id')
        elif rid in ids:
            errors.append(f'{label}: duplicate id')
        else:
            ids.add(rid)
        dataset = record.get('dataset')
        if not isinstance(dataset, str) or dataset not in DATASETS:
            errors.append(f'{label}: unknown dataset')
        else:
            datasets[dataset] += 1
            if isinstance(rid, str) and not rid.startswith(dataset + '_'):
                errors.append(f'{label}: id/dataset mismatch')
        prec = record.get('loc_precision')
        if not isinstance(prec, str) or prec not in PRECISIONS:
            errors.append(f'{label}: unknown loc_precision')
        else:
            precision[prec] += 1
        for field in TEXT_FIELDS:
            if not isinstance(record.get(field), str):
                errors.append(f'{label}: {field} must be a string')
        for field in URL_FIELDS:
            value = record.get(field)
            if not isinstance(value, str) or (value and not http_url(value)):
                errors.append(f'{label}: {field} must be empty or an HTTP(S) URL')
        lat, lon, has = record.get('lat'), record.get('lon'), record.get('has_coord')
        if type(has) is not bool:
            errors.append(f'{label}: has_coord must be boolean')
        if has is True:
            with_coord += 1
            if not valid_coordinates(lat, lon):
                errors.append(f'{label}: invalid latitude/longitude')
            elif not (24 <= lat <= 46 and 122 <= lon <= 146):
                warnings.append(f'{label}: coordinates outside broad Japan bounds; review source')
        elif lat is not None or lon is not None:
            errors.append(f'{label}: coordinates present while has_coord is false')
        if has is False and prec != 'uncertain':
            errors.append(f'{label}: no coordinates requires uncertain precision')
        if 'tags' in record and (not isinstance(record['tags'], list)
                                or not all(isinstance(t, str) for t in record['tags'])):
            errors.append(f'{label}: tags must be a string array')
    if not total:
        errors.append('Archive contains no records')
    return {'total': total, 'datasets': dict(sorted(datasets.items())),
            'precision': dict(sorted(precision.items())), 'with_coordinates': with_coord,
            'errors': errors, 'warnings': warnings}
