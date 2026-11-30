from datetime import date

import pandas as pd


NFLVERSE_SCHEDULES_URL = (
    "https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv"
)


def load_nfl_schedules(seasons):
    """Load selected seasons from nflverse's maintained public schedule file."""
    schedules = pd.read_csv(NFLVERSE_SCHEDULES_URL)
    return schedules[schedules["season"].isin(seasons)].copy()


def get_recent_nfl_seasons(today=None):
    today = today or date.today()
    current_season = today.year - 1 if today.month <= 2 else today.year
    return list(range(current_season - 2, current_season + 1))


def load_nfl_games(today=None):
    games = load_nfl_schedules(get_recent_nfl_seasons(today))
    return games.dropna(subset=["home_score", "away_score"]).copy()


def home_team_win(df):
    # Add a home_win column to DataFrame
    df['home_win'] = (df['home_score'] > df['away_score']).astype(int)
    return df


def add_team_win_pct(df):
    home_wins = df.groupby('home_team')['home_win'].sum()
    away_wins = df.assign(away_win=(1 - df['home_win'])).groupby('away_team')['away_win'].sum()

    team_wins = home_wins.add(away_wins, fill_value=0)
    team_games = df['home_team'].value_counts().add(df['away_team'].value_counts(), fill_value=0)
    win_pct = team_wins / team_games

    df['home_win_pct'] = df['home_team'].map(win_pct)
    df['away_win_pct'] = df['away_team'].map(win_pct)

    return df

 
def add_home_indicator(df):
    df['is_home'] = 1
    return df


def add_rolling_point_diff(df):
    # Compute point differential for each game
    df['point_diff'] = df['home_score'] - df['away_score']

    # Keep both home- and away-team rolling features in game order.
    df = df.sort_values(['gameday', 'game_id'])

    # Rolling average for home team
    df['home_point_diff_last3'] = (
        df.groupby('home_team')['point_diff']
        .rolling(3)
        .mean()
        .reset_index(level=0, drop=True)
    )

    # Rolling average for away team
    df['away_point_diff_last3'] = (
        df.groupby('away_team')['point_diff']
        .rolling(3)
        .mean()
        .reset_index(level=0, drop=True)
    )

    return df
