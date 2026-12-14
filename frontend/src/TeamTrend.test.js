import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import TeamTrend from "./TeamTrend";

const response = (games, ok = true) => ({
  ok,
  status: ok ? 200 : 503,
  json: async () => ({ season: 2026, games }),
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("shows recent point differentials and requests the selected team", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(
    response([
      {
        date: "Nov 22",
        opponent: "CHI",
        result: "W",
        points_for: 28,
        points_against: 20,
        point_diff: 8,
      },
      {
        date: "Nov 29",
        opponent: "DET",
        result: "L",
        points_for: 17,
        points_against: 24,
        point_diff: -7,
      },
    ])
  );

  render(<TeamTrend />);

  expect(await screen.findByText("+8")).toBeInTheDocument();
  expect(screen.getByText("-7")).toBeInTheDocument();
  expect(screen.getByText("vs CHI")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("combobox", { name: "Team for recent form" }), {
    target: { value: "BUF" },
  });
  await waitFor(() =>
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://127.0.0.1:8000/nfl/team-form?team=BUF",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
  );
});

test("shows a clear empty state when the team has no completed games", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(response([]));

  render(<TeamTrend />);

  expect(
    await screen.findByText(/No completed games are available for Green Bay Packers this season/)
  ).toBeInTheDocument();
});

test("drags the recent performance widget", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(response([]));

  render(<TeamTrend />);

  const widget = screen.getByRole("region", { name: "Team form" });
  await screen.findByText(/No completed games are available/);

  fireEvent.mouseDown(widget, { clientX: 40, clientY: 60 });
  fireEvent.mouseMove(widget, { clientX: 65, clientY: 95 });

  expect(widget).toHaveStyle({ transform: "translate(25px, 35px)" });
  expect(widget).toHaveClass("team-trend--dragging");

  fireEvent.mouseUp(widget);
  expect(widget).not.toHaveClass("team-trend--dragging");
});

test("shows a retryable error when the trend request fails", async () => {
  jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(response([], false))
    .mockResolvedValueOnce(response([]));

  render(<TeamTrend />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load recent results."
  );

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(
    await screen.findByText(/No completed games are available/)
  ).toBeInTheDocument();
});
