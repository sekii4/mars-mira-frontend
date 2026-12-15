import { useState, type FormEvent } from 'react';
import { changePassword } from '@/api/participant';
import { getApiErrorMessage } from '@/api/errors';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/PasswordInput';
import { Label } from '@/components/ui/label';
import { MIN_PASSWORD_LENGTH } from '@/lib/password';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export const ChangePasswordCard = ({ language = 'bs' }: { language?: 'bs' | 'en' }) => {
  const bs = language === 'bs';
  const eyeLabels = bs
    ? { showLabel: 'Prikaži lozinku', hideLabel: 'Sakrij lozinku' }
    : { showLabel: 'Show password', hideLabel: 'Hide password' };
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMessage(bs ? 'Molimo popunite sva polja.' : 'Please fill in all fields.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(bs ? `Nova lozinka mora sadržavati najmanje ${MIN_PASSWORD_LENGTH} znakova.` : `The new password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage(bs ? 'Nove lozinke se ne podudaraju.' : 'The new passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await changePassword({ current_password: currentPassword, new_password: newPassword });
      setSuccessMessage(res.message || (bs ? 'Lozinka je promijenjena.' : 'Password changed.'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      setErrorMessage(getApiErrorMessage(err, bs ? 'Promjena lozinke nije uspjela. Pokušajte ponovo.' : 'Could not change the password. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="shadow-md rounded-3xl p-6 sm:p-8 [--card-spacing:0] space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-black tracking-tight text-foreground">{bs ? 'Promjena lozinke' : 'Change password'}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {bs
            ? `Ako vam je organizator resetovao lozinku, ovdje postavite novu. Lozinka mora imati najmanje ${MIN_PASSWORD_LENGTH} znakova.`
            : `If an organizer reset your password, set a new one here. It must be at least ${MIN_PASSWORD_LENGTH} characters long.`}
        </p>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
      {successMessage && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current-password" className="text-sm font-semibold text-foreground/90 block">{bs ? 'Trenutna lozinka' : 'Current password'}</Label>
          <PasswordInput {...eyeLabels} id="current-password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="h-12 rounded-xl px-4" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="new-password" className="text-sm font-semibold text-foreground/90 block">{bs ? 'Nova lozinka' : 'New password'}</Label>
            <PasswordInput {...eyeLabels} id="new-password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-12 rounded-xl px-4" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-new-password" className="text-sm font-semibold text-foreground/90 block">{bs ? 'Potvrda nove lozinke' : 'Confirm new password'}</Label>
            <PasswordInput {...eyeLabels} id="confirm-new-password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-12 rounded-xl px-4" />
          </div>
        </div>
        <Button type="submit" variant="outline" disabled={isSubmitting} className="w-full h-12 rounded-full cursor-pointer font-bold gap-2">
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isSubmitting ? (bs ? 'Spremanje...' : 'Saving...') : (bs ? 'Promijeni lozinku' : 'Change password')}</span>
        </Button>
      </form>
    </Card>
  );
};