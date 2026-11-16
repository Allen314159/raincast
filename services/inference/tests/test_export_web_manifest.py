from scripts.export_web_manifest import export_web_events


def test_export_web_events_builds_factual_description() -> None:
    manifest = [
        {
            "slug": "2023-05-26-0813",
            "name": "Nha Be radar, May 2023, window w3647",
            "startTime": "2023-05-26T08:13:03Z",
            "localTime": "2023-05-26T15:13:03+07:00",
            "startIndex": 3647,
            "timeBasis": "raw-verified",
            "heavyFraction": 0.062763214111,
            "radarProduct": "nhb_2023_05.npz",
        }
    ]

    assert export_web_events(manifest) == [
        {
            "slug": "2023-05-26-0813",
            "name": "Nha Be radar, May 2023, window w3647",
            "startTime": "2023-05-26T08:13:03Z",
            "description": (
                "Radar product nhb_2023_05.npz; UTC 2023-05-26T08:13:03Z; "
                "local UTC+7 2023-05-26T15:13:03+07:00; archive start index 3647; "
                "time basis raw-verified; measured heavy-rain fraction 0.062763214111."
            ),
        }
    ]
