"""Recent completed-game results for NFL teams."""

from datetime import date, datetime

from backend.schedule import load_season_schedule


def _as_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value)[:10])


def get_team_recent_form(team, today=None, schedule_loader=None, limit=5):
    """Return a team's latest completed regular/postseason games this season."""
    today = today or date.today()
    season = today.year - 1 if today.month <= 2 else today.year
    schedule_loader = schedule_loader or load_season_schedule
    schedules = schedule_loader(season)

    completed = schedules[
        schedules["game_type"].isin(["REG", "POST"])
        & schedules["gameday"].notna()
        & schedules["home_score"].notna()
        & schedules["away_score"].notna()
        & (
            (schedules["home_team"] == team)
            | (schedules["away_team"] == team)
        )
    ].copy()
    completed["_game_date"] = completed["gameday"].map(_as_date)
    completed = completed[completed["_game_date"] <= today]
    completed = completed.sort_values(
        ["_game_date", "game_id"], kind="stable"
    ).tail(limit)

    results = []
    for _, game in completed.iterrows():
        is_home = game["home_team"] == team
        points_for = int(game["home_score"] if is_home else game["away_score"])
        points_against = int(game["away_score"] if is_home else game["home_score"])
        result = (
            "W"
            if points_for > points_against
            else "L"
            if points_for < points_against
            else "T"
        )
        results.append(
            {
                "date": f"{game['_game_date'].strftime('%b')} {game['_game_date'].day}",
                "opponent": str(game["away_team"] if is_home else game["home_team"]),
                "result": result,
                "points_for": points_for,
                "points_against": points_against,
                "point_diff": points_for - points_against,
            }
        )

    return {"team": team, "season": season, "games": results}
