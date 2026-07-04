import React from 'react';
import { Settings, ShieldCheck, User, CalendarCheck, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <section className="glass-panel rounded-[32px] border border-emerald-100 p-6 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-emerald-600">Doctor profile</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-800">Dr. Morgan</h2>
            <p className="mt-2 max-w-2xl text-slate-600">Personalize your portal and keep Curo AI ready for patient risk operations.</p>
          </div>
          <button 
            onClick={() => navigate('/settings')}
            className="inline-flex items-center gap-2 rounded-3xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400"
          >
            <Settings size={16} />
            Manage settings
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-panel rounded-[32px] border border-emerald-100 p-6 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)]">
          <p className="text-xs uppercase tracking-[0.26em] text-slate-500">Account</p>
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-3xl bg-white/80 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">Email</p>
                <p className="text-sm text-slate-600">dr.morgan@prchealth.ai</p>
              </div>
              <User size={20} className="text-emerald-600" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-3xl bg-white/80 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">Role</p>
                <p className="text-sm text-slate-600">Clinical Lead</p>
              </div>
              <ShieldCheck size={20} className="text-emerald-600" />
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-[32px] border border-emerald-100 p-6 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)]">
          <p className="text-xs uppercase tracking-[0.26em] text-slate-500">Notifications</p>
          <div className="mt-6 space-y-4">
            <div className="rounded-3xl bg-white/80 p-4">
              <p className="text-sm font-semibold text-slate-800">High-risk patient alerts</p>
              <p className="mt-1 text-sm text-slate-600">Enabled for tier 4-5 members and care gap escalation.</p>
            </div>
            <div className="rounded-3xl bg-white/80 p-4">
              <p className="text-sm font-semibold text-slate-800">Daily briefing</p>
              <p className="mt-1 text-sm text-slate-600">Delivered at 7:00 AM for population risk and outreach items.</p>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-[32px] border border-emerald-100 p-6 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)]">
          <p className="text-xs uppercase tracking-[0.26em] text-slate-500">Security</p>
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-3xl bg-white/80 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <ShieldAlert size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Trusted access</p>
                <p className="text-sm text-slate-600">Biometric or SSO integration recommended for enterprise deployment.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-3xl bg-white/80 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <CalendarCheck size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Session timeout</p>
                <p className="text-sm text-slate-600">Auto logout after 30 minutes of inactivity for security.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
