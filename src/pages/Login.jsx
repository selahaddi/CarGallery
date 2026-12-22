import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Loader2 } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate('/', { replace: true });
      }
    });
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f6f4] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-border-subtle shadow-xl">
          <div className="text-center mb-8">
            <div className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold text-base shadow-sm">
              AR
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-accent-indigo/10 text-accent-indigo text-[11px] font-semibold uppercase tracking-wider mb-3">
              Yönetim Paneli
            </span>
            <h1 className="text-2xl font-semibold text-primary tracking-tight">
              {t('login_title')}
            </h1>
            <p className="text-secondary text-xs mt-1.5">
              {t('login_subtitle')}
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            {errorMsg && (
              <div className="bg-error/10 text-error p-3.5 rounded-xl text-xs text-center border border-error/20 font-medium">
                {errorMsg}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1.5" htmlFor="email">
                  {t('login_email_label')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-secondary/50" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-4 py-3 border border-border-subtle rounded-xl focus:outline-none focus:border-accent-indigo focus:ring-2 focus:ring-accent-indigo/15 text-sm bg-[#fafaf8] focus:bg-white text-primary placeholder:text-secondary/40 transition-all"
                    placeholder="admin"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1.5" htmlFor="password">
                  {t('login_password_label')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-secondary/50" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-4 py-3 border border-border-subtle rounded-xl focus:outline-none focus:border-accent-indigo focus:ring-2 focus:ring-accent-indigo/15 text-sm bg-[#fafaf8] focus:bg-white text-primary placeholder:text-secondary/40 transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3.5 px-4 rounded-xl text-white bg-primary hover:bg-secondary focus:outline-none transition-all shadow-sm text-sm font-semibold disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t('login_btn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
