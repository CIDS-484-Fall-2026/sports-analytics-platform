import { fireEvent, render, screen } from "@testing-library/react";
import PredictionForm from "./PredictionForm";
import { TEAMS } from "./teams";

afterEach(() => {
  jest.restoreAllMocks();
  window.localStorage.clear();
});

/*
 * Tests: the shared team list contains all 32 teams and the select controls
 * expose a matching team option.
 * Expected output: 32 teams, every team has a logo code, and 66 options are
 * displayed across the placeholder and both team selectors.
 * Why: incomplete team or logo data would make predictions or results unusable.
 */
test("provides all 32 NFL teams with logo mappings", () => {
  render(<PredictionForm />);

  expect(TEAMS).toHaveLength(32);
  expect(TEAMS.every((team) => team.logo)).toBe(true);
  expect(screen.getAllByRole("option", { name: /.+/ })).toHaveLength(66);
});

/*
 * Tests: prediction history renders outside the prediction widget as its own
 * accessible region.
 * Expected output: the history region is not contained by the prediction card.
 * Why: separate widgets should remain visually and structurally independent.
 */
test("renders prediction history as a separate widget", () => {
  render(<PredictionForm />);

  const historyWidget = screen.getByRole("region", {
    name: "Prediction history",
  });
  const predictionWidget = screen
    .getByText("NFL Game Prediction")
    .closest(".prediction-widget");

  expect(predictionWidget).not.toContainElement(historyWidget);
});

/*
 * Tests: prediction history uses the same pointer-drag interaction as the
 * prediction card.
 * Expected output: dragging translates the history widget and releasing clears
 * its dragging state.
 * Why: users should be able to reposition the history widget independently.
 */
test("drags the prediction history widget", () => {
  render(<PredictionForm />);

  const historyWidget = screen.getByRole("region", {
    name: "Prediction history",
  });
  fireEvent.mouseDown(historyWidget, { clientX: 50, clientY: 70 });
  fireEvent.mouseMove(historyWidget, { clientX: 70, clientY: 100 });

  expect(historyWidget).toHaveStyle({
    transform: "translate(20px, 30px)",
  });
  expect(historyWidget).toHaveClass("prediction-history-widget--dragging");

  fireEvent.mouseUp(historyWidget);
  expect(historyWidget).not.toHaveClass("prediction-history-widget--dragging");
});

/*
 * Tests: a successful prediction maps abbreviations to names/logos and displays
 * the returned probability.
 * Expected output: Rams/Cardinals logos and full labels appear, a progress bar
 * names the Rams, and fetch is called once.
 * Why: users must be able to understand the API result instead of seeing raw
 * abbreviations or numbers.
 */
test("shows the selected teams' logos and full labels in the prediction", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    json: async () => ({
      team1: "LA",
      team2: "ARI",
      probability: 0.6,
    }),
  });

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  expect(
    await screen.findByRole("img", { name: "Los Angeles Rams logo" })
  ).toHaveAttribute(
    "src",
    "https://a.espncdn.com/i/teamlogos/nfl/500/lar.png"
  );
  expect(
    screen.getByRole("img", { name: "Arizona Cardinals logo" })
  ).toHaveAttribute(
    "src",
    "https://a.espncdn.com/i/teamlogos/nfl/500/ari.png"
  );
  expect(
    screen.getByText("Los Angeles Rams", {
      selector: ".prediction-result__team",
    })
  ).toBeInTheDocument();
  expect(
    screen.getByText("Arizona Cardinals", {
      selector: ".prediction-result__team",
    })
  ).toBeInTheDocument();
  expect(
    screen.getByRole("progressbar", {
      name: "Los Angeles Rams win probability",
    })
  ).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

/*
 * Tests: a Team 1 perspective spread of -3.5 is compared with a 60% model win.
 * Expected output: Vegas and the model both favor the Rams and the UI reports
 * agreement, 3.5 points, and 60.0% probability.
 * Why: a negative Team 1 spread and a model probability above 50% should have
 * matching interpretations.
 */
test("compares a manually entered Vegas spread with the model's favorite", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    json: async () => ({
      team1: "LA",
      team2: "ARI",
      probability: 0.6,
    }),
  });

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.change(screen.getByLabelText(/Vegas spread/), {
    target: { value: "-3.5" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  expect(
    await screen.findByText("The Vegas spread and model favor the same team.")
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Vegas favors Los Angeles Rams by 3.5 points/)
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Los Angeles Rams favored \(60.0% win probability\)/)
  ).toBeInTheDocument();
});

/*
 * Tests: the spread comparison is explained when the optional field is empty.
 * Expected output: an instruction says no spread was entered and how to add one.
 * Why: the empty optional field should not appear as a pick'em or produce invalid
 * comparison math.
 */
test("explains the comparison when no Vegas spread is supplied", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    json: async () => ({
      team1: "LA",
      team2: "ARI",
      probability: 0.6,
    }),
  });

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  expect(
    await screen.findByText(
      "No Vegas spread entered. Add one above to compare it with the model."
    )
  ).toBeInTheDocument();
});

/*
 * Tests: Predict is disabled until Team 1 and Team 2 both have values.
 * Expected output: disabled initially, disabled after one team, enabled afterward.
 * Why: submitting with a missing matchup can trigger avoidable backend errors.
 */
test("requires both teams before a prediction can be submitted", () => {
  render(<PredictionForm />);

  const predictButton = screen.getByRole("button", { name: "Predict" });
  expect(predictButton).toBeDisabled();

  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  expect(predictButton).toBeDisabled();

  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  expect(predictButton).toBeEnabled();
});

/*
 * Tests: a rejected fetch request produces a visible error and restores the button.
 * Expected output: "Failed to reach backend" is announced as an alert and Predict
 * is enabled again after the request finishes.
 * Why: users need clear network feedback and must be able to retry after failure.
 */
test("shows an alert and a stable button state when the backend fails", async () => {
  jest.spyOn(global, "fetch").mockRejectedValue(new Error("Network unavailable"));

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Failed to reach backend"
  );
  expect(screen.getByRole("button", { name: "Predict" })).toBeEnabled();
});

/*
 * Tests: a negative Vegas spread for Team 1 is compared with a 40% Team 1 model
 * probability.
 * Expected output: the UI says Vegas and the model favor different teams.
 * Why: this verifies disagreement logic instead of incorrectly showing agreement
 * whenever both values are present.
 */
test("identifies when Vegas and the model favor different teams", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    json: async () => ({
      team1: "LA",
      team2: "ARI",
      probability: 0.4,
    }),
  });

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.change(screen.getByLabelText(/Vegas spread/), {
    target: { value: "-3.5" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  expect(
    await screen.findByText("The Vegas spread and model favor different teams.")
  ).toBeInTheDocument();
});

/*
 * Tests: successful predictions are saved and can be restored from history.
 * Expected output: the matchup appears with the favorite and selecting it
 * restores both teams and the saved probability.
 * Why: history should provide a practical way to revisit earlier predictions.
 */
test("saves successful predictions and restores them from history", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    json: async () => ({
      team1: "LA",
      team2: "ARI",
      probability: 0.6,
    }),
  });

  render(<PredictionForm />);
  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "LA" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "ARI" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Predict" }));

  const historyButton = await screen.findByRole("button", {
    name: "Load Los Angeles Rams versus Arizona Cardinals prediction",
  });
  expect(historyButton).toHaveTextContent(
    "Los Angeles Rams favored"
  );

  fireEvent.change(screen.getByLabelText("Team 1"), {
    target: { value: "CHI" },
  });
  fireEvent.change(screen.getByLabelText("Team 2"), {
    target: { value: "GB" },
  });
  fireEvent.click(historyButton);

  expect(screen.getByLabelText("Team 1")).toHaveValue("LA");
  expect(screen.getByLabelText("Team 2")).toHaveValue("ARI");
  expect(
    screen.getByRole("progressbar", {
      name: "Los Angeles Rams win probability",
    })
  ).toHaveAttribute("aria-valuenow", "60");
});

/*
 * Tests: the clear control removes history from the interface and localStorage.
 * Expected output: the clear button disappears and the empty-state message
 * appears after a saved prediction is cleared.
 * Why: users should be able to remove prediction history they do not want kept.
 */
test("clears saved prediction history", async () => {
  window.localStorage.setItem(
    "nfl-prediction-history",
    JSON.stringify([
      {
        id: "saved-entry",
        team1: "LA",
        team2: "ARI",
        probability: 0.6,
        vegasSpread: "-3.5",
        createdAt: "2026-11-30T12:00:00.000Z",
      },
    ])
  );

  render(<PredictionForm />);
  expect(
    screen.getByRole("button", {
      name: "Load Los Angeles Rams versus Arizona Cardinals prediction",
    })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Clear" }));

  expect(
    screen.getByText("Completed predictions will appear here.")
  ).toBeInTheDocument();
  expect(window.localStorage.getItem("nfl-prediction-history")).toBeNull();
});

/*
 * Tests: keyboard arrows resize the widget in 20px steps.
 * Expected output: ArrowRight increases the rendered widget width by 20px.
 * Why: resizing should work for keyboard users as well as pointer users.
 */
test("resizes the prediction widget with keyboard arrow keys", () => {
  render(<PredictionForm />);

  const resizeButton = screen.getByRole("button", {
    name: "Resize prediction widget using arrow keys",
  });
  fireEvent.keyDown(resizeButton, { key: "ArrowRight" });

  expect(resizeButton.parentElement).toHaveStyle({ width: "540px" });
});

/*
 * Tests: dragging the resize grip updates both widget dimensions.
 * Expected output: a 20px horizontal and 30px vertical drag expands the widget
 * by the same amounts.
 * Why: pointer dragging is the primary interaction for resizing the widget.
 */
test("resizes the prediction widget by dragging its grip", () => {
  render(<PredictionForm />);

  const resizeButton = screen.getByRole("button", {
    name: "Resize prediction widget using arrow keys",
  });
  fireEvent(
    resizeButton,
    new MouseEvent("pointerdown", {
      bubbles: true,
      clientX: 100,
      clientY: 100,
    })
  );
  fireEvent(
    resizeButton,
    new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 120,
      clientY: 130,
    })
  );
  fireEvent(resizeButton, new MouseEvent("pointerup", { bubbles: true }));

  expect(resizeButton.parentElement).toHaveStyle({
    width: "540px",
    height: "670px",
  });
});
