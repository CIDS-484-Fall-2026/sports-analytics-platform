import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import GameTicker from "./GameTicker";

const response = (games, ok = true) => ({
  ok,
  status: ok ? 200 : 503,
  json: async () => ({ games }),
});

afterEach(() => {
  jest.restoreAllMocks();
});

/*
 * Tests: GameTicker renders every returned current-week matchup.
 * Expected output: CAR @ GB and BAL @ BUF appear twice for the animated
 * duplicate track, and the region is no longer busy.
 * Why: users need to see all games for the week, while the duplicate track
 * keeps a multi-game ticker visually continuous.
 */
test("renders all current-week games from the schedule response", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(
    response([
      { away: "CAR", home: "GB", date: "Thu, Oct 29", time: "8:15 PM ET" },
      { away: "BAL", home: "BUF", date: "Sun, Nov 1", time: "1:00 PM ET" },
    ])
  );

  render(<GameTicker />);

  expect((await screen.findAllByText("CAR @ GB")).length).toBe(2);
  expect(screen.getAllByText("BAL @ BUF")).toHaveLength(2);
  expect(screen.getByRole("region", { name: "Current week NFL games" })).toHaveAttribute(
    "aria-busy",
    "false"
  );
});

/*
 * Tests: GameTicker exposes loading and empty states to assistive technology.
 * Expected output: it first announces "Loading...", then announces that no
 * games are scheduled after an empty successful response resolves.
 * Why: screen-reader users need clear feedback while data is loading or absent.
 */
test("announces loading and empty schedule states", async () => {
  let resolveResponse;
  jest.spyOn(global, "fetch").mockReturnValue(
    new Promise((resolve) => {
      resolveResponse = resolve;
    })
  );

  render(<GameTicker />);
  expect(screen.getByRole("status")).toHaveTextContent("Loading this week's NFL schedule");

  await act(async () => {
    resolveResponse(response([]));
  });
  expect(screen.getByRole("status")).toHaveTextContent("No NFL games are scheduled this week.");
});

/*
 * Tests: an unsuccessful schedule request shows an alert and the Retry action
 * performs a second successful request.
 * Expected output: a "Could not load..." alert is shown first; after Retry,
 * CAR @ GB appears and replaces the error.
 * Why: backend/network outages should be understandable and recoverable without
 * reloading the entire dashboard.
 */
test("shows a retryable error when the schedule cannot be loaded", async () => {
  jest.spyOn(global, "fetch")
    .mockResolvedValueOnce(response([], false))
    .mockResolvedValueOnce(response([{ away: "CAR", home: "GB", date: "Thu, Oct 29", time: "8:15 PM ET" }]));

  render(<GameTicker />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load this week's NFL schedule."
  );

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() => expect(screen.getAllByText("CAR @ GB")).toHaveLength(1));
});
