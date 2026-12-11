import React, { useEffect, useState } from 'react';
import { CheckCircle2, MailCheck, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function ProfileView() {
  const { user, profile, saveProfileUpdates, resendVerification, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [organization, setOrganization] = useState(profile?.organization ?? '');
  const [roleTitle, setRoleTitle] = useState(profile?.roleTitle ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setName(profile?.name ?? '');
    setOrganization(profile?.organization ?? '');
    setRoleTitle(profile?.roleTitle ?? '');
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await saveProfileUpdates({ name, organization, roleTitle });
      setSavedMsg('Profile saved to Cloud Firestore.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">My Profile</h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your analyst identity and organization details stored privately in Firestore.
        </p>
      </div>

      {user && !user.emailVerified && (
        <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
          <div>
            <p className="font-semibold text-amber-100">Email Verification Pending</p>
            <p className="mt-0.5">Verify {user.email} to confirm account ownership.</p>
            {verifyMsg && <p className="mt-1 text-emerald-300">{verifyMsg}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await resendVerification();
                setVerifyMsg('Verification link dispatched.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
            >
              <MailCheck className="w-3.5 h-3.5" />
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void refreshProfile()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-800">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0">
            {!avatarFailed ? (
              <img
                src={user?.photoURL || '/src/assets/images/avatar_advisor_profile_1797012774926.jpg'}
                alt="Analyst profile avatar"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-lg font-bold text-blue-400">
                {(profile?.name || 'D').charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">{profile?.name || user?.displayName || 'Analyst'}</h2>
            <p className="text-xs text-slate-400">{user?.email}</p>
            <p className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">UID: {user?.uid}</p>
          </div>
        </div>

        {savedMsg && (
          <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800 flex items-center gap-2 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-org" className="block text-xs font-medium text-slate-300 mb-1.5">
                Organization / Real Estate Firm
              </label>
              <input
                id="prof-org"
                type="text"
                maxLength={160}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g., Summit Property Capital"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-role" className="block text-xs font-medium text-slate-300 mb-1.5">
                Role Title
              </label>
              <input
                id="prof-role"
                type="text"
                maxLength={120}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g., Portfolio Analytics Lead"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}

interface SettingsViewProps {
  maxFileSizeMb: number;
  maxRowsToProcess: number;
  aiSampleRows: number;
  consentGiven: boolean;
  onUpdateSettings: (next: {
    maxFileSizeMb: number;
    maxRowsToProcess: number;
    aiSampleRows: number;
    consentGiven: boolean;
  }) => Promise<void>;
}

export function SettingsView({
  maxFileSizeMb,
  maxRowsToProcess,
  aiSampleRows,
  consentGiven,
  onUpdateSettings,
}: SettingsViewProps) {
  const [fileMb, setFileMb] = useState(maxFileSizeMb);
  const [maxRows, setMaxRows] = useState(maxRowsToProcess);
  const [sampleRows, setSampleRows] = useState(aiSampleRows);
  const [consent, setConsent] = useState(consentGiven);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await onUpdateSettings({
        maxFileSizeMb: fileMb,
        maxRowsToProcess: maxRows,
        aiSampleRows: sampleRows,
        consentGiven: consent,
      });
      setSavedMsg('Workspace settings updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Workspace Settings</h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure dataset ingestion thresholds, Gemini representative sampling limits, and privacy consent.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800 flex items-center gap-2 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="set-mb" className="block text-xs font-medium text-slate-300 mb-1.5">
              Max Upload File Size (MB)
            </label>
            <input
              id="set-mb"
              type="number"
              min={1}
              max={50}
              value={fileMb}
              onChange={(e) => setFileMb(Math.min(50, Math.max(1, Number(e.target.value))))}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono-tabular text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="set-rows" className="block text-xs font-medium text-slate-300 mb-1.5">
              Local Profiling Row Limit
            </label>
            <input
              id="set-rows"
              type="number"
              min={500}
              max={200000}
              step={500}
              value={maxRows}
              onChange={(e) => setMaxRows(Math.min(200000, Math.max(500, Number(e.target.value))))}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono-tabular text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="set-sample" className="block text-xs font-medium text-slate-300 mb-1.5">
              Gemini Sample Rows (0–25)
            </label>
            <input
              id="set-sample"
              type="number"
              min={0}
              max={25}
              value={sampleRows}
              onChange={(e) => setSampleRows(Math.min(25, Math.max(0, Number(e.target.value))))}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono-tabular text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Gemini Processing &amp; Data Privacy</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your Gemini API key stays strictly on the server. When you invoke AI analysis, computed column profiles, statistical distributions, and up to {sampleRows} sample rows are forwarded for advisory generation.
          </p>
          <label className="flex items-center gap-2.5 text-xs text-slate-200 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-600"
            />
            <span>Allow sending computed profiling metadata and representative samples to Gemini</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
