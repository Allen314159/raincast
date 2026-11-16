"""Export the local inference manifest into the web seed format."""

from __future__ import annotations

import json
from pathlib import Path


def export_web_events(manifest: list[dict[str, object]]) -> list[dict[str, str]]:
    events: list[dict[str, str]] = []
    for entry in manifest:
        start_time = str(entry["startTime"])
        local_time = str(entry["localTime"])
        description = (
            f"Radar product {entry['radarProduct']}; UTC {start_time}; "
            f"local UTC+7 {local_time}; archive start index {entry['startIndex']}; "
            f"time basis {entry['timeBasis']}; measured heavy-rain fraction "
            f"{float(entry['heavyFraction']):.12f}."
        )
        events.append(
            {
                "slug": str(entry["slug"]),
                "name": str(entry["name"]),
                "startTime": start_time,
                "description": description,
            }
        )
    return events


def main() -> None:
    root = Path(__file__).parents[3]
    manifest_path = root / "services" / "inference" / "data" / "events" / "manifest.json"
    output_path = root / "apps" / "web" / "prisma" / "events.json"
    with manifest_path.open(encoding="utf-8") as file:
        manifest = json.load(file)
    events = export_web_events(manifest)
    with output_path.open("w", encoding="utf-8") as file:
        json.dump(events, file, indent=2)
        file.write("\n")


if __name__ == "__main__":
    main()
