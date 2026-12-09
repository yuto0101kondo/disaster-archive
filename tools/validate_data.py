#!/usr/bin/env python3
"""Validate archive metadata offline; never modify source data."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from archive_data import iter_records, validate_records  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--output', type=Path, help='Optional JSON report')
    args = parser.parse_args()
    try:
        result = validate_records(iter_records(args.root))
    except (OSError, ValueError) as error:
        print(f'Validation failed: {error}', file=sys.stderr)
        return 1
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n',
                               encoding='utf-8')
    print(json.dumps({k: v for k, v in result.items() if k not in {'errors', 'warnings'}}))
    print(f"Errors: {len(result['errors'])}; warnings: {len(result['warnings'])}")
    for message in (result['errors'] + result['warnings'])[:30]:
        print(message)
    return int(bool(result['errors']))


if __name__ == '__main__':
    sys.exit(main())
