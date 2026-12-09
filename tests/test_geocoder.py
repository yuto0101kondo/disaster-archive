import regeocode


def test_failed_geocoding_is_not_cached_forever(tmp_path, monkeypatch):
    monkeypatch.setattr(regeocode, 'CACHE_PATH', str(tmp_path / 'cache.json'))
    geo = regeocode.Geocoder()
    waits = []
    monkeypatch.setattr(geo, '_throttle', waits.append)
    calls = []

    def fetch(url):
        calls.append(url)
        if len(calls) == 1:
            raise TimeoutError('offline')
        return [{'lat': '37', 'lon': '137'}]

    monkeypatch.setattr(regeocode, 'http_json', fetch)
    assert geo.nominatim('test') is None
    assert 'osm:test' not in geo.cache
    assert geo.nominatim('test') == [{'lat': '37', 'lon': '137'}]
    assert len(calls) == 2
    assert all(wait >= 15 for wait in waits)
    assert geo.nominatim('test') == [{'lat': '37', 'lon': '137'}]
    assert len(calls) == 2
