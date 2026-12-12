import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../hooks/useAuth';

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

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

describe('TruthLens Full MVP UI', () => {
  it('renders the clean light landing page with required headline and CTAs', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: /Know What You Can Trust\./i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Start Free Analysis/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Explore Features/i })).toBeInTheDocument();
  });

  it('switches verification workflow preview modes cleanly', () => {
    renderAt('/');
    fireEvent.click(screen.getByRole('tab', { name: /Message/i }));
    expect(screen.getByText(/Urgency pattern scan/i)).toBeInTheDocument();
  });

  it('renders friendly empty state on dashboard with Start your first analysis CTA', () => {
    renderAt('/app/dashboard');
    expect(screen.getByText(/No investigations yet/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Start your first analysis/i }),
    ).toBeInTheDocument();
  });

  it('activates Image, Video, Audio, Message, and Website/URL on New Analysis with file & input validation', () => {
    renderAt('/app/analyze');
    expect(screen.getByRole('heading', { name: /New Analysis/i })).toBeInTheDocument();
    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();

    // Image upload validation (reject unsupported extension)
    const fileInput = document.querySelector('#fileInput') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const badFile = new File(['hello'], 'script.exe', { type: 'application/octet-stream' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(screen.getByText(/Unsupported file format/i)).toBeInTheDocument();

    // Video & Audio selectable and active
    fireEvent.click(screen.getByRole('tab', { name: /^Video$/i }));
    expect(screen.getByText('Video check')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /^Audio$/i }));
    expect(screen.getByText('Audio check')).toBeInTheDocument();

    // Message validation
    fireEvent.click(screen.getByRole('tab', { name: /^Message$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Analyze$/i }));
    expect(screen.getByText(/Please paste at least 10 characters/i)).toBeInTheDocument();

    // URL validation
    fireEvent.click(screen.getByRole('tab', { name: /Website \/ URL/i }));
    fireEvent.change(screen.getByLabelText(/Enter a website address/i), {
      target: { value: 'ftp://invalid.example' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Analyze$/i }));
    expect(
      screen.getByText(/Only http:\/\/ and https:\/\/ addresses are supported/i),
    ).toBeInTheDocument();
  });

  it('renders downloadable report and collapses technical details by default', () => {
    renderAt('/app/reports/specimen-demo');
    expect(screen.getByText('Risk score')).toBeInTheDocument();
    expect(screen.queryByText('Engine results')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Technical details, model confidence & engine results/i }),
    );
    expect(screen.getByText('Model confidence')).toBeInTheDocument();
    expect(screen.getByText('Engine results')).toBeInTheDocument();
  });
});
