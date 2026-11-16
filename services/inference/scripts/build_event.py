"""Build one local event from a streaming Nha Be archive.

The event index convention is start = the first input frame. Input frames are
start..start+5 and target frames are start+6..start+11.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import numpy as np

INFERENCE_ROOT = Path(__file__).parents[1]
if str(INFERENCE_ROOT) not in sys.path:
    sys.path.insert(0, str(INFERENCE_ROOT))

from event_data import build_event_arrays, stream_radar_frames

from app.preprocess import SINGAPORE, heavy_rain_mask

BASE_TIME = datetime(2023, 5, 26, 0, 3, 3, tzinfo=UTC)
RAW_LAST_INDEX = 3741


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--archive", type=Path, required=True)
    parser.add_argument("--start", type=int, required=True)
    parser.add_argument("--slug", required=True)
    parser.add_argument("--channel", type=int, default=0)
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).parents[1] / "data" / "events",
    )
    parser.add_argument("--manifest", type=Path)
    return parser.parse_args()


def event_metadata(
    slug: str,
    start: int,
    target_frames: np.ndarray,
    radar_product: str,
) -> dict[str, object]:
    start_time = BASE_TIME + timedelta(minutes=10 * (start - 3598))
    local_time = start_time.astimezone(timezone(timedelta(hours=7)))
    heavy_fraction = float(np.count_nonzero(heavy_rain_mask(target_frames, z_r_pair=SINGAPORE))) / target_frames.size
    return {
        "slug": slug,
        "name": f"Nha Be radar, May 2023, window w{start}",
        "startTime": start_time.isoformat().replace("+00:00", "Z"),
        "localTime": local_time.isoformat(),
        "startIndex": start,
        "timeBasis": "raw-verified" if start <= RAW_LAST_INDEX else "derived from frame-count consistency",
        "heavyFraction": heavy_fraction,
        "radarProduct": radar_product,
    }


def update_manifest(
    manifest_path: Path, entry: dict[str, object]
) -> None:
    if manifest_path.exists():
        with manifest_path.open(encoding="utf-8") as file:
            entries = json.load(file)
    else:
        entries = []
    entries = [item for item in entries if item.get("slug") != entry["slug"]]
    entries.append(entry)
    entries.sort(key=lambda item: item["startIndex"])
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    with manifest_path.open("w", encoding="utf-8") as file:
        json.dump(entries, file, indent=2)
        file.write("\n")


def main() -> None:
    args = parse_args()
    if args.start < 0:
        raise SystemExit("--start must be non-negative")
    started = time.perf_counter()
    frames: list[np.ndarray] = []
    for index, frame in enumerate(stream_radar_frames(args.archive)):
        if index >= args.start:
            frames.append(frame)
        if len(frames) == 12:
            break
    if len(frames) != 12:
        raise SystemExit("archive does not contain twelve frames at --start")
    input_frames, target_frames = build_event_arrays(
        np.stack(frames), args.channel, expected_grid=(512, 512)
    )
    output_dir = args.output_dir
    output = output_dir / f"{args.slug}.npz"
    output.parent.mkdir(parents=True, exist_ok=True)
    np.savez(output, input=input_frames, target=target_frames)
    manifest_path = args.manifest or output_dir / "manifest.json"
    update_manifest(
        manifest_path,
        event_metadata(args.slug, args.start, target_frames, args.archive.name),
    )
    elapsed = time.perf_counter() - started
    print(f"{args.slug}\t{output.stat().st_size} bytes\t{elapsed:.3f} seconds")


if __name__ == "__main__":
    main()
