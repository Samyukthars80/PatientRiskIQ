import React, { useState } from 'react';
import { ShieldCheck, User, Lock } from 'lucide-react';
import { loginUser } from '../api';

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter your credentials.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await loginUser(username, password);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      onLogin(res.user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_#f7fcfb,_#eef4f5_55%,_#e8f0f4)] px-4 py-10 text-slate-700">
      <div className="w-full max-w-xl space-y-8 rounded-[32px] border border-emerald-100 bg-white/85 p-8 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)] backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
            <ShieldCheck size={28} />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-emerald-600">Physician Access</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-800">Doctor Login</h1>
          </div>
        </div>

        <div className="rounded-[28px] border border-emerald-100 bg-white/90 p-6">
          <p className="mb-4 text-sm text-slate-600">
            Secure physician workspace for clinical risk triage, patient analytics, and care recommendation workflows.
          </p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-sm font-medium text-slate-700">
              Username
              <div className="relative mt-2">
                <User size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-3xl border border-emerald-100 bg-white px-12 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-200"
                  placeholder="doctor"
                  autoFocus
                />
              </div>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Password
              <div className="relative mt-2">
                <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-3xl border border-emerald-100 bg-white px-12 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-200"
                  placeholder="password123"
                />
              </div>
            </label>

            {error && (
              <p className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-3xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign in as Doctor'}
            </button>
          </form>
        </div>

        <div className="rounded-[24px] border border-emerald-100 bg-white/90 p-4 text-sm text-slate-600">
          <p className="font-semibold text-slate-800">Demo credentials</p>
          <p>Username: <span className="text-emerald-600">doctor</span></p>
          <p>Password: <span className="text-emerald-600">password123</span></p>
        </div>
      </div>
    </div>
  );
}
