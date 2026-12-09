import json

import pytest

from archive_data import read_data_file, validate_records, valid_coordinates
from check_links import check_url, select_urls


def record(**changes):
    value = dict(id='noto_example', dataset='noto', title='Example', desc='', spot='',
                 phase='', category='', category_norm='', link='https://kn.ndl.go.jp/item/example',
                 image_thumb='', image_full='', lat=37, lon=137, has_coord=True,
                 loc_precision='area-centroid')
    return value | changes


def test_data_is_parsed_not_executed(tmp_path):
    path = tmp_path / 'disaster_data_1.js'
    path.write_text('var DATA_1 = ' + json.dumps([record()]) + ';', encoding='utf-8')
    assert read_data_file(path) == [record()]
    path.write_text('var DATA_1 = []; alert(1);', encoding='utf-8')
    with pytest.raises(ValueError):
        read_data_file(path)
    path.write_text('var DATA_2 = [];', encoding='utf-8')
    with pytest.raises(ValueError):
        read_data_file(path)


@pytest.mark.parametrize('lat,lon', [(True, 137), (float('nan'), 137), (91, 137),
                                     (37, float('inf')), (37, 181), ('37', 137)])
def test_invalid_coordinates(lat, lon):
    assert not valid_coordinates(lat, lon)


def test_zero_coordinates_are_valid():
    assert valid_coordinates(0, 0)


@pytest.mark.parametrize('change', [dict(has_coord=False), dict(loc_precision='GPS'),
    dict(dataset=[]), dict(title=None), dict(link='javascript:alert(1)'), dict(tags='bad'),
    dict(link='https://user:password@kn.ndl.go.jp/'), dict(lat=999)])
def test_metadata_errors(change):
    assert validate_records([record(**change)])['errors']


def test_duplicate_and_empty_archives_fail():
    assert any('duplicate' in e for e in validate_records([record(), record()])['errors'])
    assert validate_records([])['errors']
    assert not validate_records([record()])['errors']


def test_link_sample_covers_datasets_and_deduplicates():
    records = [record(), record(id='yahoo_1_sr', dataset='yahoo',
                               link='https://kn.ndl.go.jp/item/other')]
    assert len(select_urls(records, 2)) == 2
    assert len(select_urls(records * 2, 0)) == 2


def test_link_checker_restricts_requests_and_falls_back(monkeypatch):
    from urllib.error import HTTPError
    calls = []
    monkeypatch.setattr('check_links.time.sleep', lambda _: None)

    def fetch(url, method, timeout):
        calls.append(method)
        if method == 'HEAD':
            raise HTTPError(url, 405, 'no HEAD', {}, None)
        return 206, url, 'image/jpeg'

    assert check_url('https://kn.ndl.go.jp/item/example', fetch=fetch)['state'] == 'ok'
    assert calls == ['HEAD', 'GET']
    assert check_url('http://127.0.0.1/secret', fetch=fetch)['state'] == 'review'
    assert calls == ['HEAD', 'GET']


@pytest.mark.parametrize('status,state', [(404, 'broken'), (410, 'broken'), (403, 'review'),
                                         (429, 'review'), (500, 'review')])
def test_link_failures_are_not_all_called_broken(status, state):
    from urllib.error import HTTPError

    def fetch(url, method, timeout):
        raise HTTPError(url, status, 'error', {}, None)

    assert check_url('https://kn.ndl.go.jp/item/example', fetch=fetch)['state'] == state
