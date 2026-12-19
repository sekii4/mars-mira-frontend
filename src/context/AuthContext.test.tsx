// Testovi prijave preko HttpOnly cookieja: frontend ne vidi i ne čuva token, sesiju provjerava preko /auth/me.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { useAuth } from '@/hooks/useAuth';
import { AuthProvider } from './AuthContext';
import apiClient from '@/api/client';
import * as authApi from '@/api/auth';
import type { UserProfile } from '@/types/user';
import type { RegisterPayload } from '@/types/auth';

vi.mock('@/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/auth')>();
  return {
    ...actual,
    getMe: vi.fn(),
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    logoutUser: vi.fn(),
  };
});

const api = vi.mocked(authApi);

const user: UserProfile = {
  uid: 1,
  first_name: 'Amra',
  last_name: 'Hodžić',
  email: 'amra@example.test',
  role: 'participant',
} as UserProfile;

let auth: ReturnType<typeof useAuth>;
const captureAuth = (value: ReturnType<typeof useAuth>) => {
  auth = value;
};
const Probe = ({ onAuth }: { onAuth: typeof captureAuth }) => {
  const auth = useAuth();
  onAuth(auth);
  return <div>{auth.isLoading ? 'učitavanje' : auth.user ? `prijavljen: ${auth.user.email}` : 'odjavljen'}</div>;
};

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe onAuth={captureAuth} />
    </AuthProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('apiClient', () => {
  it('šalje cookie uz svaki zahtjev (withCredentials)', () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
  });

  it('ne dodaje Authorization zaglavlje', async () => {
    localStorage.setItem('mm_token', 'stari.token');
    let sentHeaders: Record<string, unknown> = {};
    const adapter = vi.fn(async (config) => {
      sentHeaders = config.headers;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    });
    await apiClient.get('/auth/me', { adapter });
    expect(sentHeaders.Authorization).toBeUndefined();
  });
});

describe('AuthProvider', () => {
  it('pri pokretanju pita backend za sesiju i prijavljuje korisnika', async () => {
    api.getMe.mockResolvedValue({ success: true, user });
    renderProvider();

    expect(await screen.findByText('prijavljen: amra@example.test')).toBeInTheDocument();
    expect(api.getMe).toHaveBeenCalledTimes(1);
  });

  it('kad /auth/me vrati 401, korisnik je odjavljen', async () => {
    api.getMe.mockRejectedValue(Object.assign(new Error('401'), { response: { status: 401 } }));
    renderProvider();

    expect(await screen.findByText('odjavljen')).toBeInTheDocument();
  });

  it('briše stari token iz localStorage', async () => {
    localStorage.setItem('mm_token', 'stari.token');
    api.getMe.mockRejectedValue(new Error('401'));
    renderProvider();

    await screen.findByText('odjavljen');
    expect(localStorage.getItem('mm_token')).toBeNull();
  });

  it('prijava postavlja korisnika i ništa ne sprema u localStorage', async () => {
    api.getMe.mockRejectedValue(new Error('401'));
    api.loginUser.mockResolvedValue({ success: true, message: 'Uspješna prijava!', user });
    renderProvider();
    await screen.findByText('odjavljen');

    await act(() => auth.login({ email: 'amra@example.test', password: 'sigurna123' }));

    expect(screen.getByText('prijavljen: amra@example.test')).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
  });

  it('registracija postavlja korisnika i ništa ne sprema u localStorage', async () => {
    api.getMe.mockRejectedValue(new Error('401'));
    api.registerUser.mockResolvedValue({ success: true, message: 'Registracija uspješna!', user });
    renderProvider();
    await screen.findByText('odjavljen');

    await act(() => auth.register({} as RegisterPayload));

    expect(screen.getByText('prijavljen: amra@example.test')).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
  });

  it('odjava zove /auth/logout i odjavljuje korisnika', async () => {
    api.getMe.mockResolvedValue({ success: true, user });
    api.logoutUser.mockResolvedValue();
    renderProvider();
    await screen.findByText('prijavljen: amra@example.test');

    await act(() => auth.logout());

    expect(api.logoutUser).toHaveBeenCalledTimes(1);
    expect(screen.getByText('odjavljen')).toBeInTheDocument();
  });

  it('odjava radi i kad backend nije dostupan', async () => {
    api.getMe.mockResolvedValue({ success: true, user });
    api.logoutUser.mockRejectedValue(new Error('Network Error'));
    renderProvider();
    await screen.findByText('prijavljen: amra@example.test');

    await act(() => auth.logout());

    await waitFor(() => expect(screen.getByText('odjavljen')).toBeInTheDocument());
  });
});
