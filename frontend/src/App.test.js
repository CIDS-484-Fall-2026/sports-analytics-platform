import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ games: [] }),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

/*
 * Tests: renders the complete dashboard and verifies that the heading, both
 * team selectors, and the empty-schedule state appear.
 * Expected output: the NFL heading and Team 1/Team 2 controls are present, and
 * the schedule shows "No NFL games are scheduled this week."
 * Why: these elements are the primary entry points for the app's core experience.
 */
test('renders the NFL prediction dashboard and team selectors', async () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /NFL Prediction Dashboard/i })
  ).toBeInTheDocument();
  expect(screen.getByLabelText('Team 1')).toBeInTheDocument();
  expect(screen.getByLabelText('Team 2')).toBeInTheDocument();
  expect(await screen.findByText('No NFL games are scheduled this week.')).toBeInTheDocument();
});

test('places Game Prediction and Team form together in the initial widget layout', async () => {
  render(<App />);

  const prediction = screen
    .getByRole('heading', { name: 'NFL Game Prediction' })
    .closest('.dashboard__form');
  const teamForm = screen
    .getByRole('heading', { name: 'Team form' })
    .closest('.dashboard__trend');
  const widgetLayout = prediction.parentElement;

  expect(
    await screen.findByText(/No completed games are available for Green Bay/)
  ).toBeInTheDocument();
  expect(widgetLayout).toHaveClass('dashboard__widgets');
  expect(teamForm.parentElement).toBe(widgetLayout);
  expect(Array.from(widgetLayout.children)).toEqual([prediction, teamForm]);
  expect(prediction.querySelector('.prediction-widget')).toHaveStyle({
    transform: 'translate(0px, 0px)',
  });
  expect(teamForm.querySelector('.team-trend')).toHaveStyle({
    transform: 'translate(0px, 0px)',
  });
});
