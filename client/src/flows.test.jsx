// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthContext } from './utils/auth';
import Result from './pages/Result';
import Assessment from './pages/Assessment';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('redirects signed out visitors', () => {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ ready: true, user: null }}>
        <Routes>
          <Route path="/" element={<ProtectedRoute>Dashboard</ProtectedRoute>} />
          <Route path="/login" element={<p>Login</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
  expect(screen.getByText('Login')).toBeTruthy();
});
it('shows urgent help without a routine', () => {
  const assessment = {
    triage: { level: 'emergency', message: 'Call emergency services' },
    parsed: { symptoms: [] },
    createdAt: new Date().toISOString(),
  };
  render(
    <MemoryRouter initialEntries={[{ pathname: '/', state: { assessment } }]}>
      <Result />
    </MemoryRouter>,
  );
  expect(screen.getByRole('alert').textContent).toContain('112');
  expect(screen.queryByText('Your daily schedule')).toBeNull();
});
it('keeps an empty symptom on step one', () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  );
  render(
    <MemoryRouter>
      <Assessment />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByText('Continue'));
  expect(screen.getByText(/Step 1/)).toBeTruthy();
});
