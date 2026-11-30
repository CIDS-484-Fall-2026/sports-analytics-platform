import { Fragment, useRef, useState } from "react";
import PredictionHistory from "./PredictionHistory";
import { TEAMS } from "./teams";

const getTeam = (teamValue) =>
  TEAMS.find((team) => team.abbr === teamValue || team.name === teamValue);

const HISTORY_KEY = "nfl-prediction-history";
const HISTORY_LIMIT = 10;

const loadHistory = () => {
  try {
    const savedHistory = window.localStorage.getItem(HISTORY_KEY);
    const history = savedHistory ? JSON.parse(savedHistory) : [];
    return Array.isArray(history) ? history : [];
  } catch (error) {
    return [];
  }
};

function PredictionForm() {
  // Remember which teams the user selected and the latest prediction response.
  const [team1, setTeam1] = useState("");
  const [team2, setTeam2] = useState("");
  const [vegasSpread, setVegasSpread] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  // Use this flag to show progress and prevent another request while loading.
  const [loading, setLoading] = useState(false);

  // Track the card's small drag offset and where the pointer first grabbed it.
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState(null);
  const [resizeStart, setResizeStart] = useState(null);
  const widgetRef = useRef(null);

  // Start moving the card and remember the pointer's position inside it.
  const startDrag = (event) => {
    setDragging(true);
    setOffset({
      x: event.clientX - pos.x,
      y: event.clientY - pos.y
    });
  };

  // Move the card with the pointer while it is being dragged.
  const onDrag = (event) => {
    if (!dragging) return;
    setPos({
      x: event.clientX - offset.x,
      y: event.clientY - offset.y
    });
  };

  // Stop dragging when the pointer is released or leaves the card.
  const stopDrag = () => {
    setDragging(false);
  };

  const getWidgetSize = () => {
    const bounds = widgetRef.current.getBoundingClientRect();
    return {
      width:
        size?.width ||
        bounds.width ||
        Math.min(520, Math.max(280, window.innerWidth - 48)),
      height:
        size?.height ||
        bounds.height ||
        Math.min(640, Math.max(360, window.innerHeight - 48)),
    };
  };

  const resizeByKeyboard = (event) => {
    const adjustments = {
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
    };
    const adjustment = adjustments[event.key];
    if (!adjustment) return;

    event.preventDefault();
    const currentSize = getWidgetSize();
    setSize({
      width: adjustment[0]
        ? Math.min(
            Math.max(280, window.innerWidth - 32),
            Math.max(280, currentSize.width + adjustment[0])
          )
        : currentSize.width,
      height: adjustment[1]
        ? Math.min(
            Math.max(360, window.innerHeight - 32),
            Math.max(360, currentSize.height + adjustment[1])
          )
        : currentSize.height,
    });
  };

  const startResize = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const currentSize = getWidgetSize();
    setSize(currentSize);
    setResizeStart({
      x: event.clientX,
      y: event.clientY,
      ...currentSize,
    });
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const resizeWidget = (event) => {
    if (!resizeStart) return;

    const widthChange = event.clientX - resizeStart.x;
    const heightChange = event.clientY - resizeStart.y;
    setSize({
      width: widthChange
        ? Math.min(
            Math.max(280, window.innerWidth - 32),
            Math.max(280, resizeStart.width + widthChange)
          )
        : resizeStart.width,
      height: heightChange
        ? Math.min(
            Math.max(360, window.innerHeight - 32),
            Math.max(360, resizeStart.height + heightChange)
          )
        : resizeStart.height,
    });
  };

  const stopResize = () => {
    setResizeStart(null);
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch (error) {
      // The visible history can still be cleared if storage is unavailable.
    }
  };

  const selectHistoryEntry = (entry) => {
    setTeam1(entry.team1);
    setTeam2(entry.team2);
    setVegasSpread(entry.vegasSpread || "");
    setResult({
      team1: entry.team1,
      team2: entry.team2,
      probability: entry.probability,
    });
  };

  // Ask the backend for a prediction using the two selected teams.
  const getPrediction = async () => {
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/nfl/predict?team1=${team1}&team2=${team2}`
      );

      const data = await response.json();
      setResult(data);

      if (!data.error) {
        const entry = {
          id: `${Date.now()}-${team1}-${team2}`,
          team1,
          team2,
          probability: data.probability,
          vegasSpread: vegasSpread,
          createdAt: new Date().toISOString(),
        };
        setHistory((currentHistory) => {
          const nextHistory = [entry, ...currentHistory].slice(0, HISTORY_LIMIT);
          try {
            window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
          } catch (error) {
            // The prediction can still be shown if browser storage is unavailable.
          }
          return nextHistory;
        });
      }
    } catch (error) {
      // Show a readable message if the backend cannot be reached.
      setResult({ error: "Failed to reach backend" });
    }

    setLoading(false);
  };

  return (
    <>
      <div
        ref={widgetRef}
        className={`prediction-widget${dragging ? " prediction-widget--dragging" : ""}`}
        onMouseDown={startDrag}
        onMouseMove={onDrag}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px)`,
          width: size ? `${size.width}px` : undefined,
          height: size ? `${size.height}px` : undefined,
          overflowY: size ? "auto" : undefined,
        }}
      >
        <h2 className="prediction-widget__title">NFL Game Prediction</h2>

        {/* Let the user choose the first team from the shared team list. */}
        <label className="prediction-field" htmlFor="team1">
          <span className="prediction-field__label">Team 1</span>
          <select
            id="team1"
            className="prediction-field__select"
            value={team1}
            onChange={(event) => {
              setTeam1(event.target.value);
              setVegasSpread("");
            }}
          >
            <option value="">Select Team 1</option>
            {TEAMS.map((team) => (
              <option key={team.abbr} value={team.abbr}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        {/* Let the user choose the opponent. */}
        <label className="prediction-field" htmlFor="team2">
          <span className="prediction-field__label">Team 2</span>
          <select
            id="team2"
            className="prediction-field__select"
            value={team2}
            onChange={(event) => {
              setTeam2(event.target.value);
              setVegasSpread("");
            }}
          >
            <option value="">Select Team 2</option>
            {TEAMS.map((team) => (
              <option key={team.abbr} value={team.abbr}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <label className="prediction-field" htmlFor="vegas-spread">
          <span className="prediction-field__label">Vegas spread (Team 1 perspective)</span>
          <input
            id="vegas-spread"
            className="prediction-field__input"
            type="number"
            step="0.5"
            value={vegasSpread}
            onChange={(event) => setVegasSpread(event.target.value)}
            placeholder="Optional, e.g. -3.5"
            aria-describedby="vegas-spread-help"
          />
          <span className="prediction-field__help" id="vegas-spread-help">
            Optional. A negative number favors Team 1; a positive number favors Team 2.
          </span>
        </label>

        {/* The button is enabled only after both teams are selected. */}
        <button
          className="prediction-button"
          onClick={getPrediction}
          disabled={loading || !team1 || !team2}
        >
          {loading ? "Predicting..." : "Predict"}
        </button>

        {/* Display the matchup, probability bar, and favored team on success. */}
        {result && !result.error && (
          <section className="prediction-result" aria-live="polite">
            <div className="prediction-result__matchup">
              {[result.team1, result.team2].map((teamValue, index) => {
                const team = getTeam(teamValue);
                return (
                  <Fragment key={`${teamValue}-${index}`}>
                    {index === 1 && (
                      <div className="prediction-result__versus">VS</div>
                    )}
                    <div className="prediction-result__team">
                      {team ? team.name : teamValue}
                      <div className="prediction-result__badge">
                        {team ? (
                          <img
                            className="prediction-result__logo"
                            src={`https://a.espncdn.com/i/teamlogos/nfl/500/${team.logo}.png`}
                            alt={`${team.name} logo`}
                          />
                        ) : (
                          teamValue
                        )}
                      </div>
                    </div>
                  </Fragment>
                );
              })}
            </div>

            <p className="prediction-result__label">
              Win Probability ({getTeam(result.team1)?.name || result.team1})
            </p>
            <div
              className="prediction-result__track"
              role="progressbar"
              aria-label={`${getTeam(result.team1)?.name || result.team1} win probability`}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={result.probability * 100}
            >
              <div
                className="prediction-result__fill"
                style={{ width: `${result.probability * 100}%` }}
              />
            </div>
            <p className="prediction-result__percentage">
              {(result.probability * 100).toFixed(1)}%
            </p>
            <p className="prediction-result__favorite">
              {result.probability > 0.5
                ? `${getTeam(result.team1)?.name || result.team1} are favored`
                : `${getTeam(result.team2)?.name || result.team2} are favored`}
            </p>

            <section className="prediction-comparison" aria-labelledby="prediction-comparison-title">
              <h3 className="prediction-comparison__title" id="prediction-comparison-title">
                Vegas spread vs. model
              </h3>
              {vegasSpread === "" || !Number.isFinite(Number(vegasSpread)) ? (
                <p className="prediction-comparison__detail">
                  No Vegas spread entered. Add one above to compare it with the model.
                </p>
              ) : (
                (() => {
                  const spread = Number(vegasSpread);
                  const firstTeam = getTeam(result.team1)?.name || result.team1;
                  const secondTeam = getTeam(result.team2)?.name || result.team2;
                  const modelSide =
                    result.probability > 0.5 ? 1 : result.probability < 0.5 ? -1 : 0;
                  const vegasSide = spread < 0 ? 1 : spread > 0 ? -1 : 0;
                  const vegasFavorite = vegasSide === 1 ? firstTeam : secondTeam;
                  const modelFavorite = modelSide === 1 ? firstTeam : secondTeam;

                  return (
                    <>
                      <p className="prediction-comparison__detail">
                        Vegas line: {spread > 0 ? "+" : ""}
                        {spread} points for Team 1.{" "}
                        {vegasSide === 0
                          ? "The line is pick'em."
                          : `Vegas favors ${vegasFavorite} by ${Math.abs(spread)} points.`}
                      </p>
                      <p className="prediction-comparison__detail">
                        Model:{" "}
                        {modelSide === 0
                          ? `even at ${(result.probability * 100).toFixed(1)}%`
                          : `${modelFavorite} favored (${(result.probability * 100).toFixed(1)}% win probability).`}
                      </p>
                      {vegasSide !== 0 && modelSide !== 0 && (
                        <p className="prediction-comparison__verdict" role="status">
                          {vegasSide === modelSide
                            ? "The Vegas spread and model favor the same team."
                            : "The Vegas spread and model favor different teams."}
                        </p>
                      )}
                    </>
                  );
                })()
              )}
            </section>
          </section>
        )}

        {/* Announce backend errors so they are visible to all users. */}
        {result && result.error && (
          <div className="prediction-error" role="alert">
            {result.error}
          </div>
        )}

        <button
          className="prediction-widget__resize"
          type="button"
          aria-label="Resize prediction widget using arrow keys"
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
          onPointerDown={startResize}
          onPointerMove={resizeWidget}
          onPointerUp={stopResize}
          onPointerCancel={stopResize}
          onMouseDown={(event) => event.stopPropagation()}
          onKeyDown={resizeByKeyboard}
        >
          <span className="prediction-widget__resize-grip" aria-hidden="true" />
        </button>
      </div>
      <PredictionHistory
        history={history}
        onClear={clearHistory}
        onSelect={selectHistoryEntry}
      />
    </>
  );
}

export default PredictionForm;
