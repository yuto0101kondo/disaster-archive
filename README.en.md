# Disaster Archive Map

[日本語](README.md) | English

An unofficial map and list interface for discovering photographs and records relating to the Noto Peninsula earthquake and the Great East Japan Earthquake. The project aims to help people trace disaster impacts and recovery while keeping links to the original records.

**[Open the site](https://yuto0101kondo.github.io/disaster-archive/)** · [Contribute](CONTRIBUTING.md) · [Sources and rights](DATA_SOURCES.md) · [License scope](LICENSE_SCOPE.md)

> Original software and documentation are MIT-licensed. Archive records, photographs, geographic data and other third-party materials are excluded. Check each source's terms before reuse.
> Descriptions and coordinates include AI interpretation and subsequent corrections. They may be wrong. Consult primary sources; do not use this site for emergency evacuation decisions.

## Purpose and possible uses

The project supports discovery of disaster records, comparison of places and recovery stages, and source-based learning for research, education and disaster preparedness. These are intended uses, not evidence of adoption. No verified visitor totals, institutional deployments or research outcomes are claimed.

Metadata checks, source identifiers, checksums and link audits can help identify deterioration over time. The current site references external images; it is **not** a permanent preservation service for the photographs themselves.

## Collection

Counts verified against the four committed files on **2026-12-09**, not the providers' entire collections:

| Dataset | Source | Records |
| --- | --- | ---: |
| `noto` | Ishikawa Prefecture's Noto earthquake archive | 8,872 |
| `shinsai` | MLIT Tohoku's Earthquake Memorial Museum | 8,479 |
| `yahoo` | Yahoo! JAPAN Great East Japan Earthquake photo project | 35,969 |
| Total | | **53,320** |

52,614 records have coordinates; 706 do not. 35,889 Yahoo-derived records include a Hinagiku identifier and rights flags. Hinagiku is a metadata source; photograph URLs can still point to a different provider.

Location precision classifications are `building` (40,472), `area-centroid` (11,666) and `uncertain` (1,182, including records without coordinates). `building` is a classification, not a guarantee of GPS accuracy or the camera position. The default “all” view includes uncertain records. See the [data contract](docs/data_format.md) and [sources and rights](DATA_SOURCES.md).

## Features and architecture

- Search titles, descriptions and places; filter by dataset, category and location precision; display list results in batches of 50.
- Combine a place and a topic, for example `輪島市 避難所` (Wajima City and evacuation shelters). Each term must appear somewhere in the title, description or place. Both standard and full-width spaces separate terms.
- Clustered map, records sharing a location, GSI standard maps and current/year-specific aerial imagery, optional current location.
- Static HTML/CSS/JavaScript; no build step, application server or database. GitHub Pages serves the root of `main`.
- CDN libraries: Leaflet **1.9.4**, Leaflet.markercluster **1.4.1**, Leaflet.Locate **0.79.0**, with pinned versions and Subresource Integrity.
- Four JSON-in-JavaScript files, approximately 55.5 MB combined. Progressive loading, lazy images, deferred map initialization, batched marker work and popup creation on demand.
- Python **3.11+** standard library for core ingestion and validation. pytest is a development dependency; tqdm is optional. Shapely is only needed by polygon repair tools, and google-cloud-storage only by the GCS transfer tool.
- The existing Google search widget configuration is retained. Availability, account configuration and charges need separate review for a fork. Local search works without it.

The site and archive text are currently Japanese. This English guide does not imply that the whole interface or collection has been translated.

## Run locally

```bash
git clone https://github.com/yuto0101kondo/disaster-archive.git
cd disaster-archive
python -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765/index.html>. Substitute `python3` or `py` if needed. No API key is required. External imagery, maps, CDN libraries and the search widget require internet access. If map libraries fail, list search remains available.

## Test and validate

```bash
python -m venv .venv
# macOS / Linux; on Windows use .venv\Scripts\python.exe
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q
.venv/bin/python tools/validate_data.py
node --test tests/archive-core.test.cjs
```

Use Node.js **24** for JavaScript tests. Unit tests and data validation make no network requests after dependencies are installed. See [browser smoke test instructions](CONTRIBUTING.md#ブラウザ検証--browser-smoke-test). CI covers Python 3.11/3.13 on Ubuntu, 3.12 on Windows and Chromium integration checks.

```bash
# Network operation: 12 unique URLs by default, at least one second apart.
python tools/check_links.py --limit 12 --output reports/links.json
```

404/410 responses are `broken`; 403/429/timeouts are `review`. Both require review and produce exit code 1. HTTP 200 does not prove content integrity. `--limit 0` checks all URLs and can create substantial traffic: review provider terms and agree on scope first. The separate manual GitHub Actions workflow runs a bounded sample; normal PR tests do not crawl provider images.

## Pipeline, reuse and contribution

`src/hinagiku/` already implements API throttling/retries, normalization, exact photo-ID mapping, download manifests and JSONL output. See the [integration guide](docs/hinagiku_integration.md). The internal API is not a stable public contract; incomplete or truncated harvesting fails before final snapshots are overwritten. Checkpoints remain for diagnosis and recovery. Historical reports are not claims about the current upstream service.

Coordinate repair tools in `tools/` can rewrite the data. Use a separate branch, a backup and `--dry-run` where available; review primary evidence before applying changes. Some dry runs still contact APIs. These tools are not needed to run the site.

**The public Nominatim service is not intended for large-scale harvesting.** Read its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) first. Use one machine, one thread and cached results; recurring or long-running jobs are restricted to four requests per minute. The code uses at least 15 seconds between public Nominatim calls. Consider a self-hosted or otherwise appropriate service for large workloads.

Original code is reusable under [MIT](LICENSE), within the [explicit scope](LICENSE_SCOPE.md). Mixed-source records and embedded geographic reference values are not relicensed. Existing item-level permissions and full coordinate provenance still need review. See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and the [dated review and roadmap (Japanese)](docs/quality_review_2026-12-09.md).
