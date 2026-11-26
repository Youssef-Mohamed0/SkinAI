import React, { useState, useEffect } from 'react';
import { User, Lock, BadgeCheck, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { updateProfileApi, UserProfile } from '../services/api';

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
    } catch (err: any) {
      setErrorMsg(err.message || 'Incorrect current password! Changes were rejected.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-cyan-400 mb-1">
          <BadgeCheck className="w-3.5 h-3.5" /> Account ID: {currentUser.user_code}
        </div>
        <h1 className="text-2xl font-black text-white">Account Profile & Security</h1>
        <p className="text-xs text-slate-400 mt-1">
          To protect your medical records, you must enter your current password to save any changes.
        </p>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* معلومات الحساب */}
        <div className="p-6 rounded-3xl medvolve-card space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-teal-400" /> Personal Identity
          </h3>
          <div className="space-y-3.5 text-xs">
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Unique Clinical ID</label>
              <input
                type="text"
                disabled
                value={currentUser.user_code}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-2.5 text-cyan-400 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Full Name (Displayed in Dashboard)</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl p-2.5 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl p-2.5 text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* تأكيد الباسورد الحالي + تغيير الباسورد */}
        <div className="p-6 rounded-3xl medvolve-card flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-400" /> Security Verification
            </h3>
            <div className="space-y-3.5 text-xs">
              {/* الخانة الإجبارية للباسورد الحالي */}
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-cyan-500/30 space-y-1.5">
                <label className="text-cyan-400 font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> Current Password (Required *)
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password to confirm..."
                  className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-xl p-2.5 text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">
                  New Password <span className="text-[10px] font-normal">(Optional - leave blank to keep current)</span>
                </label>
                <input
                  type="password"
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 4 characters (leave blank to keep current)"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl p-2.5 text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full glow-btn text-slate-950 font-black py-3 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            {saving ? 'Verifying Password...' : 'Verify & Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}