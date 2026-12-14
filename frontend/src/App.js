import { useState } from "react";
import PredictionForm from "./PredictionForm";
import GameTicker from "./GameTicker";
import TeamTrend from "./TeamTrend";
import "./App.css";

const themes = [
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "purple", label: "Purple" },
  { id: "red", label: "Red" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
 
];

function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("dashboard-theme");
    return themes.some(({ id }) => id === savedTheme) ? savedTheme : "green";
  });

  function changeTheme(event) {
    const nextTheme = event.target.value;
    setTheme(nextTheme);
    window.localStorage.setItem("dashboard-theme", nextTheme);
  }

  return (
    <div className="dashboard" data-theme={theme}>
      <GameTicker />
      <main className="dashboard__content">
<<<<<<< HEAD
        <label className="theme-picker">
          <svg className="theme-picker__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18h1.2a2.3 2.3 0 0 0 1.7-3.8c-.6-.7-.1-1.8.9-1.8H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z" />
            <circle cx="7.5" cy="10" r="1" />
            <circle cx="11" cy="6.8" r="1" />
            <circle cx="15.5" cy="7.8" r="1" />
          </svg>
          <select
            aria-label="Website theme"
            className="theme-picker__select"
            value={theme}
            onChange={changeTheme}
          >
            {themes.map(({ id, label }) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
        <div className="dashboard__intro">
          <div>
            <p className="dashboard__eyebrow">Game-day insights</p>
            <h1 className="dashboard__title">NFL Prediction Dashboard</h1>
            <p className="dashboard__subtitle">
              Compare two teams and explore projected win probabilities.
            </p>
          </div>

        </div>
=======
        {/* Introduce the dashboard and explain what the prediction tool does. */}
        <p className="dashboard__eyebrow">Game-day insights</p>
        <h1 className="dashboard__title">NFL Prediction Dashboard</h1>
        <p className="dashboard__subtitle">
          Compare two teams and explore the model’s projected win probability.
        </p>
        {/* Keep the main widgets together in a responsive, draggable layout. */}
>>>>>>> 9328c0ed70b995ee14687483e9c483f699932559
        <div className="dashboard__widgets">
          <div className="dashboard__form">
            <PredictionForm />
          </div>
          <div className="dashboard__trend">
            <TeamTrend />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
