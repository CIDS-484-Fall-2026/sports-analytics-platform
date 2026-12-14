import { useEffect, useState } from "react";
import { TEAMS } from "./teams";

const API_URL = "http://127.0.0.1:8000/nfl/team-form";

function TeamTrend() {
  const [team, setTeam] = useState("GB");
  const [trend, setTrend] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestNumber, setRequestNumber] = useState(0);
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

  useEffect(() => {
    const controller = new AbortController();

    async function loadTrend() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}?team=${encodeURIComponent(team)}`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          throw new Error(`Team trend request failed (${response.status}).`);
        }

        const data = await response.json();
        if (!data || !Array.isArray(data.games)) {
          throw new Error("The team trend response was invalid.");
        }
        setTrend(data);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError("Could not load recent results. Please try again.");
          setTrend(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTrend();
    return () => controller.abort();
  }, [team, requestNumber]);

  const selectedTeam = TEAMS.find((item) => item.abbr === team);
  const maxDiff = Math.max(
    1,
    ...(trend?.games || []).map((game) => Math.abs(game.point_diff))
  );

  return (
    <section
      className={`team-trend${dragging ? " team-trend--dragging" : ""}`}
      aria-labelledby="team-trend-title"
      aria-busy={loading}
      onMouseDown={startDrag}
      onMouseMove={onDrag}
      onMouseUp={stopDrag}
      onMouseLeave={stopDrag}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
    >
      <header className="team-trend__header">
        <div>
          <p className="team-trend__eyebrow">Recent performance</p>
          <h2 className="team-trend__title" id="team-trend-title">
            Team form
          </h2>
        </div>
        <label className="team-trend__select-label">
          <span>Team</span>
          <select
            className="team-trend__select"
            aria-label="Team for recent form"
            value={team}
            onChange={(event) => setTeam(event.target.value)}
          >
            {TEAMS.map((item) => (
              <option key={item.abbr} value={item.abbr}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <p className="team-trend__description">
        Point differential across the latest completed regular-season and
        postseason games.
      </p>

      {loading && (
        <p className="team-trend__message" role="status">
          Loading {selectedTeam?.name} results…
        </p>
      )}
      {!loading && error && (
        <div className="team-trend__error" role="alert">
          <span>{error}</span>
          <button
            className="team-trend__retry"
            type="button"
            onClick={() => setRequestNumber((number) => number + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {!loading && !error && trend?.games.length === 0 && (
        <p className="team-trend__message" role="status">
          No completed games are available for {selectedTeam?.name} this season.
        </p>
      )}
      {!loading && !error && trend?.games.length > 0 && (
        <>
          <p className="team-trend__season">
            {selectedTeam?.name} · {trend.season} season · Most recent{" "}
            {trend.games.length} {trend.games.length === 1 ? "game" : "games"}
          </p>
          <ul className="team-trend__games" aria-label="Recent game results">
            {trend.games.map((game, index) => {
              const width = (Math.abs(game.point_diff) / maxDiff) * 50;
              const positive = game.point_diff >= 0;
              const resultName =
                game.result === "W"
                  ? "win"
                  : game.result === "L"
                    ? "loss"
                    : "tie";
              return (
                <li
                  className="team-trend__game"
                  key={`${game.date}-${game.opponent}-${index}`}
                  aria-label={`${game.date}, ${resultName} against ${game.opponent}, ${game.point_diff > 0 ? "+" : ""}${game.point_diff} points`}
                >
                  <span className="team-trend__game-info">
                    <span className="team-trend__opponent">vs {game.opponent}</span>
                    <span className="team-trend__date">{game.date}</span>
                  </span>
                  <span className="team-trend__bar" aria-hidden="true">
                    <span
                      className={`team-trend__bar-fill ${
                        positive
                          ? "team-trend__bar-fill--positive"
                          : "team-trend__bar-fill--negative"
                      }`}
                      style={{
                        left: positive ? "50%" : `${50 - width}%`,
                        width: `${width}%`,
                      }}
                    />
                  </span>
                  <span
                    className={`team-trend__result team-trend__result--${game.result.toLowerCase()}`}
                  >
                    {game.result}
                  </span>
                  <span className="team-trend__diff">
                    {game.point_diff > 0 ? "+" : ""}
                    {game.point_diff}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="team-trend__legend" aria-hidden="true">
            <span>− Points</span>
            <span>+ Points</span>
          </div>
        </>
      )}
    </section>
  );
}

export default TeamTrend;
