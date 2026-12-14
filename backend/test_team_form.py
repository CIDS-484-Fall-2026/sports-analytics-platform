import unittest
from datetime import date, timedelta

import pandas as pd

from backend.team_form import get_team_recent_form


class TeamRecentFormTests(unittest.TestCase):
    def setUp(self):
        today = date(2026, 12, 1)
        rows = []
        for index in range(7):
            game_date = today - timedelta(days=14 - index * 2)
            rows.append(
                [
                    f"2026_{index:02}_GB",
                    game_date.isoformat(),
                    "REG",
                    "GB" if index % 2 else "CHI",
                    "CHI" if index % 2 else "GB",
                    24 + index,
                    17 + index,
                ]
            )
        rows.extend(
            [
                ["future", "2026-12-10", "REG", "GB", "CHI", 20, 10],
                ["unplayed", "2026-11-30", "REG", "GB", "CHI", None, None],
                ["preseason", "2026-08-10", "PRE", "GB", "CHI", 21, 7],
            ]
        )
        self.games = pd.DataFrame(
            rows,
            columns=[
                "game_id",
                "gameday",
                "game_type",
                "home_team",
                "away_team",
                "home_score",
                "away_score",
            ],
        )

    def test_returns_latest_five_completed_regular_games_in_date_order(self):
        result = get_team_recent_form(
            "GB", date(2026, 12, 1), lambda seasons: self.games
        )

        self.assertEqual(result["season"], 2026)
        self.assertEqual(len(result["games"]), 5)
        self.assertEqual(result["games"][0]["date"], "Nov 21")
        self.assertEqual(result["games"][-1]["date"], "Nov 29")
        self.assertEqual(
            [game["result"] for game in result["games"]],
            ["L", "W", "L", "W", "L"],
        )
        self.assertEqual(result["games"][-1]["point_diff"], -7)
        self.assertNotIn("Dec 10", [game["date"] for game in result["games"]])

    def test_january_uses_prior_season_and_empty_team_has_no_fabricated_games(self):
        loaded_seasons = []
        result = get_team_recent_form(
            "NO",
            date(2027, 1, 3),
            lambda seasons: loaded_seasons.append(seasons) or self.games,
        )

        self.assertEqual(loaded_seasons, [2026])
        self.assertEqual(result["season"], 2026)
        self.assertEqual(result["games"], [])


if __name__ == "__main__":
    unittest.main()
