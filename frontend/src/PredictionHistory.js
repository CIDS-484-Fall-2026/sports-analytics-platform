import { useState } from "react";
import { TEAMS } from "./teams";

const getTeam = (teamValue) =>
  TEAMS.find((team) => team.abbr === teamValue || team.name === teamValue);

function PredictionHistory({ history, onClear, onSelect }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const startDrag = (event) => {
    setDragging(true);
    setOffset({
      x: event.clientX - pos.x,
      y: event.clientY - pos.y,
    });
  };

  const onDrag = (event) => {
    if (!dragging) return;
    setPos({
      x: event.clientX - offset.x,
      y: event.clientY - offset.y,
    });
  };

  const stopDrag = () => {
    setDragging(false);
  };

  return (
    <section
      className={`prediction-history-widget${dragging ? " prediction-history-widget--dragging" : ""}`}
      aria-labelledby="prediction-history-title"
      onMouseDown={startDrag}
      onMouseMove={onDrag}
      onMouseUp={stopDrag}
      onMouseLeave={stopDrag}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
    >
      <div className="prediction-history__header">
        <h3 className="prediction-history__title" id="prediction-history-title">
          Prediction history
        </h3>
        {history.length > 0 && (
          <button
            className="prediction-history__clear"
            type="button"
            onClick={onClear}
          >
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="prediction-history__empty">
          Completed predictions will appear here.
        </p>
      ) : (
        <ul className="prediction-history__list">
          {history.map((entry) => {
            const firstTeam = getTeam(entry.team1);
            const secondTeam = getTeam(entry.team2);
            const favorite =
              entry.probability > 0.5
                ? firstTeam?.name || entry.team1
                : secondTeam?.name || entry.team2;

            return (
              <li className="prediction-history__item" key={entry.id}>
                <button
                  className="prediction-history__select"
                  type="button"
                  onClick={() => onSelect(entry)}
                  aria-label={`Load ${firstTeam?.name || entry.team1} versus ${secondTeam?.name || entry.team2} prediction`}
                >
                  <span className="prediction-history__matchup">
                    {firstTeam?.name || entry.team1} vs.{" "}
                    {secondTeam?.name || entry.team2}
                  </span>
                  <span className="prediction-history__detail">
                    {favorite} favored · {(entry.probability * 100).toFixed(1)}%
                  </span>
                  <time
                    className="prediction-history__time"
                    dateTime={entry.createdAt}
                  >
                    {new Date(entry.createdAt).toLocaleString()}
                  </time>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default PredictionHistory;
