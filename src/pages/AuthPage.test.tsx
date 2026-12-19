import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthPage } from './AuthPage';
import { AuthContext } from '@/context/authContextDef';
import type { AuthContextType } from '@/types/auth';
import type { UserProfile } from '@/types/user';

const participant: UserProfile = {
  uid: 1,
  first_name: 'Amra',
  last_name: 'Hodžić',
  email: 'amra@example.test',
  role: 'participant',
};

const renderAuthPage = (tab: 'login' | 'register' = 'login', overrides: Partial<AuthContextType> = {}) => {
  const auth: AuthContextType = {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    login: vi.fn().mockResolvedValue(participant),
    register: vi.fn().mockResolvedValue(participant),
    logout: vi.fn(),
    updateUser: vi.fn(),
    ...overrides,
  };

  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[tab === 'register' ? '/auth?tab=register' : '/auth']}>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={<p>Stranica: dashboard</p>} />
          <Route path="/admin" element={<p>Stranica: admin</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

  return { auth, user: userEvent.setup({ delay: null }) };
};

/** Šalje formu direktno, mimo HTML provjere (required, minLength), da se testira provjera u kodu. */
const submitForm = (field: HTMLElement) => {
  fireEvent.submit(field.closest('form')!);
};

const fillRegistration = async (
  user: ReturnType<typeof userEvent.setup>,
  values: Partial<Record<'first' | 'last' | 'email' | 'country' | 'city' | 'gender' | 'birthYear' | 'password' | 'confirm', string>> = {}
) => {
  const v = {
    first: 'Amra',
    last: 'Hodžić',
    email: 'amra@example.test',
    country: 'BA',
    city: 'Tuzla',
    gender: 'female',
    birthYear: '1990',
    password: 'sigurna123',
    confirm: 'sigurna123',
    ...values,
  };
  if (v.first) await user.type(screen.getByLabelText('Ime *'), v.first);
  if (v.last) await user.type(screen.getByLabelText('Prezime *'), v.last);
  if (v.email) await user.type(screen.getByLabelText('Email adresa *'), v.email);
  if (v.country) await user.selectOptions(screen.getByLabelText('Država *'), v.country);
  if (v.city) await user.type(screen.getByLabelText('Grad *'), v.city);
  if (v.gender) await user.selectOptions(screen.getByLabelText('Spol *'), v.gender);
  if (v.birthYear) await user.selectOptions(screen.getByLabelText('Godište *'), v.birthYear);
  if (v.password) await user.type(screen.getByLabelText('Lozinka *'), v.password);
  if (v.confirm) await user.type(screen.getByLabelText('Potvrda lozinke *'), v.confirm);
};

const errorAlert = () => screen.queryByText(/./, { selector: '.text-red-700 span' });

describe('Prikaz lozinke', () => {
  it('na prijavi je lozinka skrivena dok je korisnik ne otkrije', async () => {
    const { user } = renderAuthPage('login');
    const input = screen.getByLabelText('Lozinka');
    await user.type(input, 'tajna123');

    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('tajna123');
    expect(screen.getByRole('button', { name: 'Sakrij lozinku' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Sakrij lozinku' }));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('tajna123');
  });

  it('lozinka se može otkriti i prije nego što je išta upisano, i ostaje vidljiva dok se tipka', async () => {
    const { user } = renderAuthPage('login');
    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));
    const input = screen.getByLabelText('Lozinka');
    await user.type(input, 'vidim sve');

    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('vidim sve');
  });

  it('klik na "oko" ne šalje formu za prijavu', async () => {
    const { user, auth } = renderAuthPage('login');
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.type(screen.getByLabelText('Lozinka'), 'tajna123');
    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));

    expect(auth.login).not.toHaveBeenCalled();
  });

  it('na registraciji lozinka i potvrda imaju svako svoje "oko"', async () => {
    const { user } = renderAuthPage('register');
    const password = screen.getByLabelText('Lozinka *');
    const confirm = screen.getByLabelText('Potvrda lozinke *');
    await user.type(password, 'sigurna123');
    await user.type(confirm, 'sigurna123');

    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(confirm).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Prikaži potvrdu lozinke' }));
    expect(confirm).toHaveAttribute('type', 'text');
    expect(confirm).toHaveValue('sigurna123');
  });

  it('klik na "oko" ne šalje formu za registraciju', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user);
    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));
    await user.click(screen.getByRole('button', { name: 'Prikaži potvrdu lozinke' }));

    expect(auth.register).not.toHaveBeenCalled();
  });

  it('otkrivena lozinka se šalje tačno onakva kakva je upisana', async () => {
    const { user, auth } = renderAuthPage('login');
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.click(screen.getByRole('button', { name: 'Prikaži lozinku' }));
    await user.type(screen.getByLabelText('Lozinka'), 'Tajna 123!');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(auth.login).toHaveBeenCalledWith({ email: 'amra@example.test', password: 'Tajna 123!' });
  });
});

describe('Prijava', () => {
  it('učesnik se prijavljuje i ide na dashboard', async () => {
    const { user, auth } = renderAuthPage('login');
    await user.type(screen.getByLabelText('Email adresa'), '  amra@example.test ');
    await user.type(screen.getByLabelText('Lozinka'), 'tajna123');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(auth.login).toHaveBeenCalledWith({ email: 'amra@example.test', password: 'tajna123' });
    expect(await screen.findByText('Stranica: dashboard')).toBeInTheDocument();
  });

  it('admin se prijavljuje i ide na admin panel', async () => {
    const { user } = renderAuthPage('login', {
      login: vi.fn().mockResolvedValue({ ...participant, role: 'admin' }),
    });
    await user.type(screen.getByLabelText('Email adresa'), 'admin@example.test');
    await user.type(screen.getByLabelText('Lozinka'), 'adminlozinka');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(await screen.findByText('Stranica: admin')).toBeInTheDocument();
  });

  it('lozinka se ne skraćuje (razmaci su dio lozinke)', async () => {
    const { user, auth } = renderAuthPage('login');
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.type(screen.getByLabelText('Lozinka'), ' tajna123 ');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(auth.login).toHaveBeenCalledWith({ email: 'amra@example.test', password: ' tajna123 ' });
  });

  it.each([
    ['bez emaila', '', 'tajna123'],
    ['email od samih razmaka', '   ', 'tajna123'],
    ['bez lozinke', 'amra@example.test', ''],
  ])('%s: prikazuje grešku i ne šalje zahtjev', async (_name, email, password) => {
    const { user, auth } = renderAuthPage('login');
    if (email) await user.type(screen.getByLabelText('Email adresa'), email);
    if (password) await user.type(screen.getByLabelText('Lozinka'), password);
    submitForm(screen.getByLabelText('Email adresa'));

    expect(await screen.findByText('Molimo unesite email adresu i lozinku.')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('prikazuje poruku servera kad su podaci pogrešni i ostaje na prijavi', async () => {
    const { user } = renderAuthPage('login', {
      login: vi.fn().mockRejectedValue({ response: { data: { message: 'Neispravna email adresa ili lozinka.' } } }),
    });
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.type(screen.getByLabelText('Lozinka'), 'pogresna1');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(await screen.findByText('Neispravna email adresa ili lozinka.')).toBeInTheDocument();
    expect(screen.queryByText('Stranica: dashboard')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Lozinka')).toHaveValue('pogresna1');
  });

  it('prikazuje opštu poruku kad server ne odgovori (nema mreže)', async () => {
    const { user } = renderAuthPage('login', { login: vi.fn().mockRejectedValue(new Error('Network Error')) });
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.type(screen.getByLabelText('Lozinka'), 'tajna123');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    expect(
      await screen.findByText('Greška prilikom prijave. Provjerite podatke i pokušajte ponovo.')
    ).toBeInTheDocument();
  });

  it('dok prijava traje dugme je onemogućeno (nema dvostrukog slanja)', async () => {
    let finish!: (u: UserProfile) => void;
    const login = vi.fn().mockReturnValue(new Promise<UserProfile>((resolve) => (finish = resolve)));
    const { user } = renderAuthPage('login', { login });
    await user.type(screen.getByLabelText('Email adresa'), 'amra@example.test');
    await user.type(screen.getByLabelText('Lozinka'), 'tajna123');
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }));

    const button = screen.getByRole('button', { name: /Prijavljivanje/ });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(login).toHaveBeenCalledTimes(1);

    finish(participant);
    expect(await screen.findByText('Stranica: dashboard')).toBeInTheDocument();
  });

  it('već prijavljen korisnik se odmah preusmjerava', async () => {
    renderAuthPage('login', { isAuthenticated: true, user: participant });
    expect(await screen.findByText('Stranica: dashboard')).toBeInTheDocument();
  });

  it('"Zaboravili ste lozinku?" objašnjava reset preko organizatora', async () => {
    const { user } = renderAuthPage('login');
    await user.click(screen.getByRole('button', { name: 'Zaboravili ste lozinku?' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Zaboravljena lozinka')).toBeInTheDocument();
    expect(within(dialog).getByText(/organizator/)).toBeInTheDocument();
  });

  it('polje za lozinku na prijavi ima autocomplete za upravitelja lozinki', () => {
    renderAuthPage('login');
    expect(screen.getByLabelText('Lozinka')).toHaveAttribute('autocomplete', 'current-password');
  });
});

describe('Registracija', () => {
  it('ispravna registracija šalje očišćene podatke i vodi na dashboard', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { first: '  Amra ', last: ' Hodžić ', email: ' amra@example.test ', city: ' Tuzla ' });
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(auth.register).toHaveBeenCalledWith({
      first_name: 'Amra',
      last_name: 'Hodžić',
      email: 'amra@example.test',
      password: 'sigurna123',
      country: 'BA',
      city: 'Tuzla',
      gender: 'female',
      birth_year: 1990,
    });
    expect(await screen.findByText('Stranica: dashboard')).toBeInTheDocument();
  });

  it('strani učesnik šalje kod svoje države', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { country: 'DE', city: 'Berlin' });
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ country: 'DE', city: 'Berlin' }));
  });

  it('država nije unaprijed odabrana', () => {
    renderAuthPage('register');
    expect(screen.getByLabelText('Država *')).toHaveValue('');
  });

  it('spol i godište nisu unaprijed odabrani', () => {
    renderAuthPage('register');
    expect(screen.getByLabelText('Spol *')).toHaveValue('');
    expect(screen.getByLabelText('Godište *')).toHaveValue('');
  });

  it('spol nudi tačno četiri opcije', () => {
    renderAuthPage('register');
    const options = within(screen.getByLabelText('Spol *'))
      .getAllByRole('option')
      .filter((o) => !(o as HTMLOptionElement).disabled)
      .map((o) => o.textContent);
    expect(options).toEqual(['Muško', 'Žensko', 'Ostalo', 'Ne želim navesti']);
  });

  it.each([
    ['male', 'Muško'],
    ['other', 'Ostalo'],
    ['prefer_not_to_say', 'Ne želim navesti'],
  ])('šalje odabrani spol (%s)', async (code) => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { gender: code });
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ gender: code }));
  });

  it('godište se šalje kao broj, a ponuđena su od tekuće godine do 110 godina unazad', async () => {
    const thisYear = new Date().getFullYear();
    const { user, auth } = renderAuthPage('register');
    const years = within(screen.getByLabelText('Godište *'))
      .getAllByRole('option')
      .filter((o) => !(o as HTMLOptionElement).disabled)
      .map((o) => Number((o as HTMLOptionElement).value));
    expect(years[0]).toBe(thisYear);
    expect(years.at(-1)).toBe(thisYear - 110);
    expect(years).toHaveLength(111);

    await fillRegistration(user, { birthYear: '1948' });
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));
    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ birth_year: 1948 }));
  });

  it.each([
    ['ime', { first: '' }],
    ['prezime', { last: '' }],
    ['email', { email: '' }],
    ['država', { country: '' }],
    ['grad', { city: '' }],
    ['lozinka', { password: '' }],
    ['potvrda lozinke', { confirm: '' }],
    ['ime od samih razmaka', { first: '   ' }],
    ['grad od samih razmaka', { city: '   ' }],
    ['spol', { gender: '' }],
    ['godište', { birthYear: '' }],
  ])('bez polja "%s": greška i nema slanja', async (_name, values) => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, values);
    submitForm(screen.getByLabelText('Ime *'));

    expect(await screen.findByText('Molimo popunite sva obavezna polja.')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('lozinka kraća od 8 znakova: greška i nema slanja', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { password: '1234567', confirm: '1234567' });
    submitForm(screen.getByLabelText('Ime *'));

    expect(await screen.findByText('Lozinka mora sadržavati najmanje 8 znakova.')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('lozinka od tačno 8 znakova je dovoljna', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { password: '12345678', confirm: '12345678' });
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ password: '12345678' }));
  });

  it('lozinke se ne podudaraju: greška i nema slanja', async () => {
    const { user, auth } = renderAuthPage('register');
    await fillRegistration(user, { password: 'sigurna123', confirm: 'sigurna124' });
    submitForm(screen.getByLabelText('Ime *'));

    expect(await screen.findByText('Lozinke se ne podudaraju. Molimo provjerite unos.')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('pravila za lozinku se označavaju dok korisnik tipka', async () => {
    const { user } = renderAuthPage('register');
    const rules = screen.getByRole('list');
    const lengthRule = within(rules).getByText('Najmanje 8 znakova').closest('li')!;
    const matchRule = within(rules).getByText('Obje lozinke su iste').closest('li')!;

    expect(lengthRule).not.toHaveClass('text-emerald-700');
    expect(matchRule).not.toHaveClass('text-emerald-700');

    await user.type(screen.getByLabelText('Lozinka *'), 'sigurna123');
    expect(lengthRule).toHaveClass('text-emerald-700');
    expect(matchRule).not.toHaveClass('text-emerald-700');

    await user.type(screen.getByLabelText('Potvrda lozinke *'), 'sigurna123');
    expect(matchRule).toHaveClass('text-emerald-700');
  });

  it('prikazuje poruku servera (npr. email već postoji)', async () => {
    const { user } = renderAuthPage('register', {
      register: vi
        .fn()
        .mockRejectedValue({ response: { data: { message: 'Korisnik sa ovom email adresom već postoji.' } } }),
    });
    await fillRegistration(user);
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(await screen.findByText('Korisnik sa ovom email adresom već postoji.')).toBeInTheDocument();
    expect(screen.queryByText('Stranica: dashboard')).not.toBeInTheDocument();
  });

  it('prikazuje opštu poruku kad server ne odgovori', async () => {
    const { user } = renderAuthPage('register', { register: vi.fn().mockRejectedValue(new Error('Network Error')) });
    await fillRegistration(user);
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    expect(
      await screen.findByText('Došlo je do greške prilikom registracije. Pokušajte ponovo.')
    ).toBeInTheDocument();
  });

  it('dok registracija traje dugme je onemogućeno', async () => {
    const register = vi.fn().mockReturnValue(new Promise(() => {}));
    const { user } = renderAuthPage('register', { register });
    await fillRegistration(user);
    await user.click(screen.getByRole('button', { name: 'Kreiraj račun i nastavi' }));

    const button = screen.getByRole('button', { name: /Kreiranje računa/ });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(register).toHaveBeenCalledTimes(1);
  });

  it('prelazak na prijavu briše prethodnu grešku', async () => {
    const { user } = renderAuthPage('register');
    submitForm(screen.getByLabelText('Ime *'));
    expect(await screen.findByText('Molimo popunite sva obavezna polja.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Prijavite se ovdje' }));
    expect(screen.queryByText('Molimo popunite sva obavezna polja.')).not.toBeInTheDocument();
    expect(errorAlert()).toBeNull();
    expect(screen.getByLabelText('Lozinka')).toBeInTheDocument();
  });

  it('polja za lozinku imaju new-password autocomplete i minimalnu dužinu', () => {
    renderAuthPage('register');
    const password = screen.getByLabelText('Lozinka *');
    expect(password).toHaveAttribute('autocomplete', 'new-password');
    expect(password).toHaveAttribute('minlength', '8');
    expect(screen.getByLabelText('Potvrda lozinke *')).toHaveAttribute('autocomplete', 'new-password');
  });
});
