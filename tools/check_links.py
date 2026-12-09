#!/usr/bin/env python3
"""Sample external links with bounded requests. No images are saved or rehosted."""
import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from itertools import zip_longest
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from archive_data import URL_FIELDS, http_url, iter_records  # noqa: E402

# Explicit allowlist prevents a contributed record from probing arbitrary hosts in CI.
HOSTS = {'noto-archive.pref.ishikawa.lg.jp', 'infra-archive311.thr.mlit.go.jp',
         'www.infra-archive311.thr.mlit.go.jp', 'kn.ndl.go.jp',
         'archive-shinsai-photo.west.edge.storage-yahoo.jp'}
USER_AGENT = 'disaster-archive-link-check/1.0 (+https://github.com/yuto0101kondo/disaster-archive)'


def allowed_url(url):
    return http_url(url) and urlsplit(url).hostname in HOSTS


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed_url(newurl):
            raise ValueError('Redirect outside the provider allowlist; review manually')
        time.sleep(1)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def request(url, method, timeout):
    headers = {'User-Agent': USER_AGENT}
    if method == 'GET':
        headers['Range'] = 'bytes=0-0'
    req = urllib.request.Request(url, headers=headers, method=method)
    with urllib.request.build_opener(SafeRedirect()).open(req, timeout=timeout) as response:
        # Closing without reading the body avoids downloading full images if Range is ignored.
        return response.status, response.geturl(), response.headers.get('Content-Type', '')


def check_url(url, timeout=15, fetch=request):
    if not allowed_url(url):
        return {'url': url, 'state': 'review', 'error': 'URL outside provider allowlist'}
    try:
        try:
            status, final, content_type = fetch(url, 'HEAD', timeout)
        except urllib.error.HTTPError as error:
            if error.code not in {405, 501}:
                raise
            time.sleep(1)
            status, final, content_type = fetch(url, 'GET', timeout)
        return {'url': url, 'state': 'ok', 'status': status, 'final_url': final,
                'content_type': content_type}
    except urllib.error.HTTPError as error:
        return {'url': url, 'status': error.code,
                'state': 'broken' if error.code in {404, 410} else 'review'}
    except (OSError, ValueError) as error:
        return {'url': url, 'state': 'review', 'error': str(error)[:200]}


def select_urls(records, limit):
    """Round-robin by dataset and URL field so the first dataset cannot monopolize a sample."""
    groups, seen = defaultdict(list), set()
    for record in records:
        for field in URL_FIELDS:
            url = record.get(field)
            if url and url not in seen:
                seen.add(url)
                group = groups[record['dataset'], field]
                if limit == 0 or len(group) < limit:
                    group.append(url)
    result = []
    for row in zip_longest(*groups.values()):
        for url in row:
            if url:
                result.append(url)
                if limit and len(result) >= limit:
                    return result
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, default=12, help='Maximum unique URLs (0 = all)')
    parser.add_argument('--timeout', type=float, default=15)
    parser.add_argument('--delay', type=float, default=1, help='Seconds between requests (minimum 1)')
    parser.add_argument('--output', type=Path, default=ROOT / 'reports' / 'links.json')
    args = parser.parse_args()
    if args.limit < 0 or args.timeout <= 0 or args.delay < 1:
        parser.error('limit must be >= 0, timeout > 0, delay >= 1')
    urls = select_urls(iter_records(ROOT), args.limit)
    results = []
    for url in urls:
        if results:
            time.sleep(args.delay)
        result = check_url(url, args.timeout)
        results.append(result)
        print(f"{result['state']}: {url}", flush=True)
    summary = dict(Counter(row['state'] for row in results))
    report = {'checked_at': datetime.now(timezone.utc).isoformat(), 'limit': args.limit,
              'summary': summary, 'results': results,
              'note': 'HTTP reachability only; 200 does not prove the image or metadata is intact.'}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(summary))
    return int(any(row['state'] != 'ok' for row in results))


if __name__ == '__main__':
    sys.exit(main())
