import unittest
from datetime import date
from unittest.mock import patch

import pandas as pd

from analytics.nfl_data_loader import (
    add_home_indicator,
    add_rolling_point_diff,
    add_team_win_pct,
    get_recent_nfl_seasons,
    home_team_win,
    load_nfl_games,
    load_nfl_schedules,
)


class RollingPointDiffTests(unittest.TestCase):
    def test_recent_seasons_include_the_current_nfl_season(self):
        self.assertEqual(
            get_recent_nfl_seasons(date(2026, 11, 30)),
            [2024, 2025, 2026],
        )

    def test_recent_seasons_keep_january_in_the_prior_nfl_season(self):
        self.assertEqual(
            get_recent_nfl_seasons(date(2027, 1, 15)),
            [2024, 2025, 2026],
        )

    @patch("analytics.nfl_data_loader.pd.read_csv")
    def test_game_loader_uses_three_recent_seasons_and_excludes_unplayed_games(
        self, read_csv
    ):
        read_csv.return_value = pd.DataFrame(
            [
                [2023, "old", 20, 10],
                [2024, "2024", 20, 10],
                [2025, "2025", 20, 10],
                [2026, "played-2026", 20, 10],
                [2026, "upcoming-2026", None, None],
            ],
            columns=["season", "game_id", "home_score", "away_score"],
        )

        result = load_nfl_games(date(2026, 11, 30))

        self.assertEqual(
            result["game_id"].tolist(),
            ["2024", "2025", "played-2026"],
        )

    @patch("analytics.nfl_data_loader.pd.read_csv")
    def test_schedule_loader_filters_the_requested_seasons(self, read_csv):
        schedules = pd.DataFrame(
            [
                [2022, "2022_01_A_B"],
                [2023, "2023_01_C_D"],
                [2024, "2024_01_E_F"],
            ],
            columns=["season", "game_id"],
        )
        read_csv.return_value = schedules

        result = load_nfl_schedules([2023])

        self.assertEqual(result["game_id"].tolist(), ["2023_01_C_D"])
        self.assertEqual(schedules["game_id"].tolist(), [
            "2022_01_A_B",
            "2023_01_C_D",
            "2024_01_E_F",
        ])

    def test_home_team_win_adds_binary_result(self):
        """
        Tests: home_team_win() converts the score difference into a win/loss result.
        Expected output: [1, 0] for a 24-20 win and a 13-17 loss.
        Why: the model training and win-percentage calculations depend on numeric
        home-win labels.
        """
        games = pd.DataFrame(
            [
                [24, 20],
                [13, 17],
            ],
            columns=["home_score", "away_score"],
        )

        result = home_team_win(games)

        self.assertEqual(result["home_win"].tolist(), [1, 0])

    def test_team_win_percentage_uses_home_team_record(self):
        """
        Tests: add_team_win_pct() calculates each team's record across home and
        away games and applies the correct percentage to both feature columns.
        Expected output: KC is 2/3 and BUF is 1/3.
        Why: incorrect win percentages would give the prediction model inaccurate
        team strength features.
        """
        games = pd.DataFrame(
            [
                ["KC", "BUF", 1],
                ["BUF", "KC", 0],
                ["KC", "BUF", 0],
            ],
            columns=["home_team", "away_team", "home_win"],
        )

        result = add_team_win_pct(games)

        self.assertAlmostEqual(result["home_win_pct"].iloc[0], 2 / 3)
        self.assertAlmostEqual(result["away_win_pct"].iloc[0], 1 / 3)

    def test_home_indicator_marks_every_row_as_home(self):
        """
        Tests: add_home_indicator() marks all rows as home-team observations.
        Expected output: [1, 1] because both fixture rows are home-team rows.
        Why: the model feature needs a consistent home indicator for every input row.
        """
        result = add_home_indicator(pd.DataFrame({"team": ["KC", "DAL"]}))

        self.assertEqual(result["is_home"].tolist(), [1, 1])

    def test_away_rolling_features_follow_game_chronology(self):
        """
        Tests: add_rolling_point_diff() sorts games and calculates the away team's
        three-game point-differential average.
        Expected output: week 3 gets 20 and week 4 gets 30.
        Why: rolling features must use chronological games, not DataFrame insertion
        order, or predictions can be based on the wrong history.
        """
        games = pd.DataFrame(
            [
                ["2023-09-10", "2023_01_DAL_X", 1, "DAL", "X", 10, 0],
                ["2023-09-17", "2023_02_ARI_X", 2, "ARI", "X", 20, 0],
                ["2023-09-24", "2023_03_BUF_X", 3, "BUF", "X", 30, 0],
                ["2023-10-01", "2023_04_ATL_X", 4, "ATL", "X", 40, 0],
            ],
            columns=[
                "gameday",
                "game_id",
                "week",
                "home_team",
                "away_team",
                "home_score",
                "away_score",
            ],
        )

        result = add_rolling_point_diff(games).set_index("week")

        self.assertAlmostEqual(result.loc[3, "away_point_diff_last3"], 20)
        self.assertAlmostEqual(result.loc[4, "away_point_diff_last3"], 30)


if __name__ == "__main__":
    unittest.main()
