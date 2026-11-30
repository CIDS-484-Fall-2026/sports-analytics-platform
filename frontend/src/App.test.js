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
