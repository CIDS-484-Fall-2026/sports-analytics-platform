# Sports Analytics Platform (NFL)

A full-stack NFL game prediction project. It combines historical NFL data and
engineered team statistics with a scikit-learn model, a FastAPI backend, and a
React dashboard.

## Table of contents

- [Alpha release: working features](#alpha-release-working-features)
- [Project progress](#project-progress)
- [Technology and architecture](#technology-and-architecture)
- [Setup and local run](#setup-and-local-run)
- [API](#api)
- [Tests](#tests)
- [Future improvements](#future-improvements)
- [Author](#author)

## Alpha release: working features

- **Game predictions:** Select two NFL teams in the dashboard and request a
  model-generated win probability from the FastAPI backend.
- **Prediction display:** View the matchup, probability, favored team, team
  logos, and a visual probability bar.
- **Vegas spread comparison:** Enter a spread manually to compare the line's
  favorite with the model's favorite. The project does not currently fetch
  betting odds automatically.
- **Prediction history:** Recent predictions are saved in browser storage and
  can be revisited from the dashboard.
- **Current-week game ticker:** View schedule matchups with dates and kickoff
  times. Schedule data comes from nflverse; the backend caches it for up to six
  hours. An internet connection is required to retrieve schedule data.
- **Team form:** Compare a team's point differential across its five latest
  completed regular-season or postseason games in the current NFL season.
  Results are derived from nflverse final scores.
- **NFL model pipeline:** Load historical schedules and scores, engineer team
  win percentage, home-field, and rolling point-differential features, and
  train a logistic regression model.
- **Loading and error states:** The dashboard reports prediction and schedule
  loading/errors, with a retry option for schedule failures.

The dashboard offers all 32 NFL teams. Team logos are loaded from ESPN's
external logo CDN.

## Project progress

The alpha release connects the analytics pipeline, prediction and schedule API
endpoints, and React dashboard. The trained model is included in the repository
for local use. Automated tests are included for the API schedule logic and
frontend components.

Project milestone videos:

- [Milestone 1](https://youtu.be/Wqn1CApZlu8)
- [Milestone 2](https://youtu.be/Nl2JEWxRAVQ)
- [Milestone 3](https://www.youtube.com/watch?v=w-oUB8RshzI)

## Technology and architecture

- **Analytics:** Python, pandas, scikit-learn, nflverse schedule data
- **Backend:** FastAPI, Uvicorn
- **Frontend:** React 19, Create React App

The application flow is:

1. The analytics pipeline loads historical NFL schedules and final scores.
2. Feature engineering prepares team statistics for the logistic regression
   model.
3. FastAPI serves game predictions and current-week schedule data.
4. The React dashboard calls the API and presents predictions and matchups.

See [ARCHITECTURE.md](ARCHITECTURE.md) for diagrams and request flows.

## Setup and local run

### Requirements

- Python 3.11
- Node.js and npm (a current Node.js LTS release is recommended)
- Git and an internet connection for schedule data

### 1. Get the project

```powershell
git clone https://github.com/CIDS-484-Fall-2026/sports-analytics-platform.git
cd sports-analytics-platform
```

### 2. Install and start the backend

From the project root, create and activate a virtual environment in Windows
PowerShell:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the backend packages and start the API:

```powershell
python -m pip install --upgrade pip
python -m pip install fastapi uvicorn pandas scikit-learn joblib
python -m uvicorn backend.main:app --reload
```

Keep this terminal open. The API runs at `http://127.0.0.1:8000`; interactive
API documentation is available at `http://127.0.0.1:8000/docs`.

The trained model is included at `analytics/nfl_model.pkl`. To train it again,
run this from the project root with the virtual environment active:

```powershell
py -3.11 -m analytics.train
```

On macOS or Linux, create and activate the environment with
`python3.11 -m venv .venv` and `source .venv/bin/activate`; use `python` in
place of `py -3.11` for the commands above.

### 3. Install and start the frontend

Open a second terminal and run these commands from the project root:

```powershell
cd frontend
npm ci
npm start
```

The dashboard opens at `http://localhost:3000`. Keep both the frontend and
backend running while using it.

## API

- `GET /nfl/predict?team1=Packers&team2=Bears` returns a prediction.
- `GET /nfl/current-week` returns the current upcoming schedule week.
- `GET /nfl/team-form?team=GB` returns up to five recent completed game
  results, including the opponent, score, outcome, and point differential.
- `GET /docs` opens the interactive FastAPI documentation.

Example prediction response:

```json
{
  "team1": "Packers",
  "team2": "Bears",
  "probability": 0.6421
}
```

## Tests

Run the frontend tests and production build from the `frontend` directory:

```powershell
npm test
npm run build
```

Run the project test script from the repository root:

```powershell
.\run-tests.bat
```

## Future improvements

- Integrate a live Vegas odds feed.
- Add support for other sports, such as MLB.
- Continue improving and validating model performance.

## Author

**Jack D**
Computer Science Student — University of Wisconsin–River Falls
