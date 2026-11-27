import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  BadgeCheck,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { updateProfileApi, UserProfile } from '@/services/api';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface SettingsPageProps {
  currentUser: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export default function SettingsPage({ currentUser, onUserUpdated }: SettingsPageProps) {
  const [fullName, setFullName] = useState(currentUser.full_name);
  const [email, setEmail] = useState(currentUser.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(currentUser.full_name);
    setEmail(currentUser.email);
  }, [currentUser.full_name, currentUser.email]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    if (!currentPassword.trim()) {
      setErrorMsg('Please enter your current password to confirm your identity.');
      return;
    }

    setSaving(true);

    try {
      const res = await updateProfileApi(
        currentUser.id,
        fullName,
        email,
        currentPassword,
        newPassword || undefined
      );
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg('Identity verified! Your profile & credentials have been updated.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Incorrect current password! Changes were rejected.';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6 md:p-8 space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal" className="font-mono tabular-nums">
            <BadgeCheck className="w-3.5 h-3.5" />
            <span>Account ID: {currentUser.user_code}</span>
          </Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Account Profile &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-[62ch]">
          To protect your clinical records, enter your current password before saving any identity or credential updates.
        </p>
      </header>

      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-[#047857] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs font-semibold text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Personal Identity */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <span>Personal Identity</span>
            </CardTitle>
            <CardDescription>
              Clinical profile metadata displayed across reports and scan archives.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs flex-1">
            <div className="space-y-1.5">
              <label htmlFor="settings-user-code" className="block font-semibold text-muted-foreground">
                Unique Clinical ID
              </label>
              <input
                id="settings-user-code"
                type="text"
                disabled
                readOnly
                value={currentUser.user_code}
                className="w-full min-h-[44px] rounded-xl border border-border bg-muted px-3.5 py-2.5 font-mono tabular-nums font-semibold text-foreground/80 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-full-name" className="block font-semibold text-foreground">
                Full Name (Displayed in Dashboard)
              </label>
              <input
                id="settings-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-input bg-surface px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-email" className="block font-semibold text-foreground">
                Email Address
              </label>
              <input
                id="settings-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-input bg-surface px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </CardContent>
        </Card>

        {/* Security Verification */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                <span>Security Verification</span>
              </CardTitle>
              <CardDescription>
                Confirm your current credentials and optionally rotate your password.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 text-xs">
              <div className="clinical-subcard rounded-2xl p-3.5 space-y-2 border-primary/30">
                <label
                  htmlFor="settings-current-password"
                  className="font-semibold text-primary flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>Current Password (Required)</span>
                </label>
                <input
                  id="settings-current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password to confirm..."
                  className="w-full min-h-[44px] rounded-xl border border-input bg-card px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-new-password" className="block font-semibold text-foreground">
                  New Password{' '}
                  <span className="font-normal text-muted-foreground">
                    (Optional — leave blank to keep current)
                  </span>
                </label>
                <input
                  id="settings-new-password"
                  type="password"
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 4 characters (leave blank to keep current)"
                  className="w-full min-h-[44px] rounded-xl border border-input bg-surface px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </CardContent>
          </div>

          <CardFooter className="pt-2">
            <Button type="submit" disabled={saving} className="w-full min-h-[44px]">
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Password...</span>
                </>
              ) : (
                <span>Verify &amp; Save Changes</span>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
