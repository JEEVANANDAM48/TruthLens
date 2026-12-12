import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../hooks/useAuth';

function renderAt(route: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('TruthLens Phase 1 Frontend', () => {
  it('renders the landing page with primary headline and CTAs', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: /See Beyond What You See\./i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Start Free Analysis/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Example Investigation Report/i)).toBeInTheDocument();
  });

  it('switches forensic hero specimen modes interactively', () => {
    renderAt('/');
    const urlTab = screen.getByRole('tab', { name: /URL & Phishing/i });
    fireEvent.click(urlTab);
    expect(screen.getByText(/Critical Risk Specimen/i)).toBeInTheDocument();
  });

  it('renders honest empty states on the dashboard', () => {
    renderAt('/app/dashboard');
    expect(screen.getByText(/No investigations recorded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Threat Category Distribution/i)).toBeInTheDocument();
  });

  it('validates Intelligence Center inputs without silent transmission', () => {
    renderAt('/app/analyze');
    fireEvent.click(screen.getByRole('button', { name: /Submit Scam Message/i }));
    expect(
      screen.getByText(/Enter at least 10 characters of message content/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Suspicious URL/i }));
    fireEvent.change(screen.getByLabelText(/URL to inspect/i), {
      target: { value: 'ftp://not-allowed.example' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Suspicious URL/i }));
    expect(screen.getByText(/Only http:\/\/ and https:\/\/ URLs are permitted/i)).toBeInTheDocument();
  });

  it('displays separate Risk Score and Model Confidence on the specimen report', () => {
    renderAt('/app/reports/specimen-demo');
    expect(screen.getByText('Overall Risk Score')).toBeInTheDocument();
    expect(screen.getByText('Model Confidence')).toBeInTheDocument();
    expect(screen.getByText(/Illustrative Investigation Specimen/i)).toBeInTheDocument();
  });
});
