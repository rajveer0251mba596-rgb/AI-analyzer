import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function SettingsView() {
  const { user, profile, updateFullName, resendVerification, refreshProfile } = useAuth();
  const [nameInput, setNameInput] = useState(profile?.fullName || user?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateFullName(nameInput);
      setSaveMsg('Profile display name updated.');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Could not update name.');
    } finally {
      setSaving(false);
    }
  };

  const handleResend = async () => {
    setVerifyMsg(null);
    try {
      await resendVerification();
      setVerifyMsg('Verification email sent. Check your inbox, then click Refresh Status.');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">Account &amp; Setup Guide</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your profile details and review the Firebase, Firestore, and Gemini configuration architecture.
        </p>
      </div>

      {/* User Account Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-950 flex items-center gap-2">
          <User className="w-4 h-4 text-blue-900" />
          Profile Information
        </h2>

        <form onSubmit={handleSaveName} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={120}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Email Address</label>
            <input
              type="text"
              disabled
              value={user?.email || profile?.email || ''}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500"
            />
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-slate-500">
              Auth Provider: <strong className="text-slate-800">{profile?.authProvider || 'firebase'}</strong> ·
              Account Created:{' '}
              <strong className="text-slate-800">
                {profile?.createdAtIso ? new Date(profile.createdAtIso).toLocaleDateString() : 'Active'}
              </strong>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Update Name'}
            </button>
          </div>
        </form>

        {saveMsg && <p className="text-xs text-emerald-700 font-medium">{saveMsg}</p>}

        {/* Email Verification Status */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {user?.emailVerified ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-800 font-medium">Email verified</span>
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 text-amber-600" />
                <span className="text-amber-800 font-medium">Email not yet verified</span>
              </>
            )}
          </div>
          {!user?.emailVerified && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleResend()}
                className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Status
              </button>
            </div>
          )}
        </div>
        {verifyMsg && <p className="text-xs text-slate-600">{verifyMsg}</p>}
      </div>

      {/* Firebase & Deployment Setup Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-950 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-900" />
          Firebase &amp; Cloud Firestore Setup Guide
        </h2>
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <p>
            <strong>1. Authentication Providers:</strong> Google Sign-In is provisioned automatically. To enable Email &amp; Password registration/login on any custom Firebase project, open <strong>Firebase Console → Authentication → Sign-in method</strong> and enable both <strong>Email/Password</strong> and <strong>Google</strong>, and add your deployment domain under <strong>Authorized domains</strong>.
          </p>
          <p>
            <strong>2. Firestore Security Rules &amp; Data Privacy:</strong> User profiles are stored at <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">users/{'{userId}'}</code> and analysis summaries at <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">users/{'{userId}'}/analyses/{'{analysisId}'}</code>. Security rules enforce strict owner-only access (<code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">request.auth.uid == userId</code>) and schema validation. Raw uploaded datasets stay in browser memory unless explicitly saved as a 20-row sample preview.
          </p>
          <p>
            <strong>3. Server-Side Gemini API Security:</strong> All Gemini requests execute exclusively through the Express backend endpoint <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">POST /api/analyze</code> using <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">process.env.GEMINI_API_KEY</code>. The API key is never included in frontend code.
          </p>
        </div>

        <div className="pt-3 border-t border-slate-200">
          <div className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-blue-900" />
            Environment &amp; Deployment Reference
          </div>
          <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto">
{`# .env.example
GEMINI_API_KEY="YOUR_SERVER_GEMINI_API_KEY"
APP_URL="https://your-production-domain"

# Build & Start Production Server
npm run build
npm start`}
          </pre>
        </div>
      </div>
    </div>
  );
}
