import json
from urllib.error import HTTPError

import pytest

import hinagiku.api as api
from hinagiku.download import ImageDownloader
from hinagiku.utils import read_jsonl, write_jsonl


@pytest.mark.parametrize('body', [{}, [], {'hit': 2}, {'hit': '2', 'list': []},
                                 {'hit': 1, 'list': [None]}])
def test_changed_api_schema_does_not_become_empty_archive(body):
    client = api.HinagikuClient(fetch=lambda *_: (200, json.dumps(body).encode()), throttle=0)
    with pytest.raises(api.HinagikuError, match='schema'):
        client.search()


@pytest.mark.parametrize('offset,size', [(-1, 10), (0, 0), (False, 10), (0, True)])
def test_pagination_rejects_invalid_input(offset, size):
    with pytest.raises(ValueError):
        api.HinagikuClient(throttle=0).search(from_=offset, size=size)


def test_missing_ids_prevent_complete_harvest():
    client = api.HinagikuClient(fetch=lambda *_: (200, b'{"hit":2,"list":[{"id":"same"}]}'),
                                throttle=0)
    with pytest.raises(api.HinagikuError, match='expected 2, got 1'):
        client.harvest({})


def test_window_overflow_requires_slicing():
    client = api.HinagikuClient(fetch=lambda *_: (200, b'{"hit":2001,"list":[]}'), throttle=0)
    with pytest.raises(api.HinagikuError, match='slicing'):
        client.harvest({})


def test_permanent_http_errors_are_not_retried():
    calls = []

    def fetch(url, timeout):
        calls.append(url)
        raise HTTPError(url, 403, 'Forbidden', {}, None)

    with pytest.raises(api.HinagikuError):
        api.HinagikuClient(fetch=fetch, throttle=0).search()
    assert len(calls) == 1


def test_timeout_retries_are_bounded(monkeypatch):
    monkeypatch.setattr(api, 'RETRY_BACKOFF', (0, 0))
    calls = []

    def fetch(*_):
        calls.append(1)
        raise TimeoutError('offline')

    with pytest.raises(api.HinagikuError):
        api.HinagikuClient(fetch=fetch, throttle=0).search()
    assert len(calls) == 3


@pytest.mark.parametrize('compressed', [False, True])
def test_jsonl_failed_write_keeps_previous_snapshot(tmp_path, compressed):
    path = tmp_path / ('records.jsonl.gz' if compressed else 'records.jsonl')
    write_jsonl(str(path), [{'id': 'old'}], gzip_out=compressed)
    original = path.read_bytes()

    def interrupted():
        yield {'id': 'new'}
        raise RuntimeError('interrupted')

    with pytest.raises(RuntimeError):
        write_jsonl(str(path), interrupted(), gzip_out=compressed)
    assert path.read_bytes() == original
    assert list(read_jsonl(str(path))) == [{'id': 'old'}]
    assert not list(tmp_path.glob('*.part'))


@pytest.mark.parametrize('pid,variant', [('../escape', 'sr'), ('1', '../../escape'),
                                       ('/tmp/escape', 'tn'), ('1', 'invalid')])
def test_downloader_rejects_path_traversal(tmp_path, pid, variant):
    downloader = ImageDownloader(str(tmp_path), throttle=0,
                                 fetch=lambda *_: pytest.fail('must not make a request'))
    with pytest.raises(ValueError):
        downloader.download_one(pid, variant, 'https://example.org/image.jpg')


def test_downloader_checks_resume_checksum(tmp_path):
    calls = []

    def fetch(*_):
        calls.append(1)
        return b'original-image', 'image/jpeg'

    downloader = ImageDownloader(str(tmp_path), throttle=0, fetch=fetch)
    url = 'https://example.org/image.jpg'
    assert downloader.download_one('1', 'sr', url)
    # Same length corruption must not be accepted as a completed download.
    from pathlib import Path
    Path(downloader.target_path('1', 'sr')).write_bytes(b'corrupted-data')
    resumed = ImageDownloader(str(tmp_path), throttle=0, fetch=fetch)
    assert resumed.download_one('1', 'sr', url)
    assert len(calls) == 2
    assert resumed.stats['downloaded'] == 1
    assert resumed.download_one('1', 'sr', url)
    assert resumed.stats['skipped'] == 1


def test_failed_cli_slice_is_not_marked_done_or_published(tmp_path, monkeypatch):
    import harvest_hinagiku as cli

    class Client:
        n_requests = 0

        def __init__(self, **kwargs):
            pass

        def count(self, **kwargs):
            return 2

        def facet(self, *args, **kwargs):
            return {}

        def fetch_window(self, **kwargs):
            return {'a': {'id': 'a'}}

    monkeypatch.setattr(cli, 'HinagikuClient', Client)
    monkeypatch.setattr('sys.argv', ['harvest_hinagiku.py', '--out-dir', str(tmp_path)])
    with pytest.raises(api.HinagikuError):
        cli.main()
    checkpoint = (tmp_path / 'yahoo_shinsai_state.jsonl').read_text(encoding='utf-8')
    assert '"id": "a"' in checkpoint
    assert '_slice_done' not in checkpoint
    assert not (tmp_path / 'yahoo_shinsai_meta.jsonl.gz').exists()
