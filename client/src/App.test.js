import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn((url) => {
    if (String(url).includes('/api/health')) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          status: 'ok',
          database: 'mongodb',
          cloudinaryConfigured: true,
        }),
      });
    }
    return Promise.resolve({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: true, count: 0, data: [] }),
    });
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders QR Studio heading and mode tabs', async () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /Turn Any Link or Photo into a Scannable QR Code/i })
  ).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Link to QR/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Photo to QR/i })).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByText(/MongoDB Connected/i)).toBeInTheDocument();
  });
});
