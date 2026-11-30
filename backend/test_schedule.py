import unittest
from datetime import date

import pandas as pd

from backend.schedule import get_current_week_schedule


class CurrentWeekScheduleTests(unittest.TestCase):
    def setUp(self):
        self.games = pd.DataFrame(
            [
                ["2026-10-26", "REG", 7, "20:15", "DAL", "PHI"],
                ["2026-10-29", "REG", 8, "20:15", "CAR", "GB"],
                ["2026-11-01", "REG", 8, "13:00", "BAL", "BUF"],
                ["2026-11-05", "REG", 9, "20:15", "JAX", "BAL"],
            ],
            columns=[
                "gameday",
                "game_type",
                "week",
                "gametime",
                "away_team",
                "home_team",
            ],
        )

    def test_selects_all_games_in_upcoming_week(self):
        """
        Tests: get_current_week_schedule() chooses the upcoming week and returns
        every game in that week with display-ready dates and kickoff times.
        Expected output: season 2026, week 8, two games, with CAR/GB as the first
        matchup and "Thu, Oct 29" at "8:15 PM".
        Why: the dashboard must show the complete current week even when it is
        visited between several scheduled games.
        """
        calls = []

        def load(season):
            calls.append(season)
            return self.games

        result = get_current_week_schedule(date(2026, 10, 28), load)

        self.assertEqual(calls, [2026])
        self.assertEqual(result["week"], 8)
        self.assertEqual(len(result["games"]), 2)
        self.assertEqual(result["games"][0]["away"], "CAR")
        self.assertEqual(result["games"][0]["date"], "Thu, Oct 29")
        self.assertEqual(result["games"][0]["time"], "8:15 PM")

    def test_uses_prior_calendar_year_for_january_schedule(self):
        """
        Tests: a date in January is assigned to the NFL season that started in
        the prior calendar year.
        Expected output: the schedule loader receives 2026 for January 3, 2027.
        Why: NFL seasons cross calendar years; using 2027 would request a future
        or incorrect schedule.
        """
        calls = []
        get_current_week_schedule(date(2027, 1, 3), lambda season: calls.append(season) or self.games)
        self.assertEqual(calls, [2026])

    def test_returns_empty_schedule_when_season_has_no_future_games(self):
        """
        Tests: get_current_week_schedule() handles a date after the last game.
        Expected output: an empty game list and week set to None.
        Why: it prevents the API from displaying stale or no-longer-current games
        after the season ends.
        """
        result = get_current_week_schedule(
            date(2027, 2, 1),
            lambda season: self.games,
        )
        self.assertEqual(result["games"], [])
        self.assertIsNone(result["week"])


if __name__ == "__main__":
    unittest.main()
