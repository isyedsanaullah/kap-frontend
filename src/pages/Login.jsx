import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft01Icon,
  CreditCardIcon,
  LockPasswordIcon,
  Mail01Icon,
  Moon02Icon,
  PackageIcon,
  SecurityCheckIcon,
  SparklesIcon,
  Sun03Icon,
  ViewIcon,
  ViewOffSlashIcon,
  Wifi01Icon,
} from '@hugeicons/core-free-icons';
import { API_URL } from '../config';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../providers/themeContext';
import { Button, Card, Field } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { HugeIcon } from '../components/icons/HugeIcon';

const HIGHLIGHTS = [
  {
    icon: PackageIcon,
    title: 'Real-Time Stock Control',
    desc: 'Track low-stock alerts, unit additions, and warehouse valuation across your catalog.',
  },
  {
    icon: CreditCardIcon,
    title: 'Invoices, Receipts & Dues',
    desc: 'Generate clean customer statements, record batch payments, and monitor overdue accounts.',
  },
  {
    icon: Wifi01Icon,
    title: 'Offline-First Operations',
    desc: 'Queue sales, stock updates, and new customers offline and sync automatically online.',
  },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [brand, setBrand] = useState({ companyName: '', shortcut: '', logo: '' });

  const { login, sessionEndedMessage, clearSessionMessage } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    axios
      .get(`${API_URL}/profile/company/public`, { timeout: 3000 })
      .then((res) => {
        if (!active || !res?.data) return;
        setBrand({
          companyName: res.data.companyName || '',
          shortcut: res.data.shortcut || '',
          logo: res.data.logo || '',
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const brandName = brand.companyName?.trim() || 'POS Workspace';
  const brandShortcut = (
    brand.shortcut?.trim() ||
    (brand.companyName?.trim()
      ? brand.companyName
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
      : 'POS')
  )
    .slice(0, 3)
    .toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionMessage();
    setSubmitting(true);

    try {
      // Detect client device information
      const ua = navigator.userAgent || '';
      let deviceType = 'desktop';
      if (/mobile|android|iphone|ipod|blackberry|iemobile/i.test(ua)) deviceType = 'mobile';
      else if (/ipad|tablet|silk/i.test(ua)) deviceType = 'tablet';

      let os = 'Device';
      if (/windows nt 10/i.test(ua)) os = 'Windows 10/11';
      else if (/windows/i.test(ua)) os = 'Windows';
      else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
      else if (/android/i.test(ua)) os = 'Android';
      else if (/iphone/i.test(ua)) os = 'iPhone';
      else if (/ipad/i.test(ua)) os = 'iPad';
      else if (/linux/i.test(ua)) os = 'Linux';

      let browser = 'Web Browser';
      if (/edg\//i.test(ua)) browser = 'Edge';
      else if (/chrome/i.test(ua)) browser = 'Chrome';
      else if (/firefox/i.test(ua)) browser = 'Firefox';
      else if (/safari/i.test(ua)) browser = 'Safari';

      const deviceName = `${browser} on ${os}`;

      const { data } = await api.post('/auth/login', {
        email,
        password,
        deviceName,
        deviceType,
      });

      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err) {
      const code = err.response?.data?.code;
      const message = err.response?.data?.message;

      if (code === 'DATABASE_UNAVAILABLE' || code === 'DATABASE_TIMEOUT') {
        setError(message || 'Database connection failed. Please try again later.');
      } else if (code === 'INVALID_CREDENTIALS' || code === 'VALIDATION_ERROR') {
        setError(message || 'Invalid credentials.');
      } else if (code === 'INTERNAL_SERVER_ERROR') {
        setError('Something went wrong. Please try again later.');
      } else {
        setError(err.response?.data?.message || 'Unable to connect. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex bg-b-surface1 text-t-primary">
      {/* Left Brand Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#0B4D94] via-[#083B74] to-[#041E3E] text-white p-12 flex-col justify-between">
        <div className="absolute -top-32 -right-32 size-96 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 size-96 rounded-full bg-[#3DBE63]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          {brand.logo ? (
            <div className="flex items-center justify-center size-11 rounded-2xl bg-white p-1.5 border border-white/25 overflow-hidden">
              <img src={brand.logo} alt={brandShortcut} className="size-full object-contain" />
            </div>
          ) : (
            <div className="flex items-center justify-center size-11 rounded-2xl bg-white/15 border border-white/25 font-bold text-base tracking-tight">
              {brandShortcut}
            </div>
          )}
          <div>
            <p className="text-sub-title-1 font-bold text-white leading-tight">{brandName}</p>
            <p className="text-caption text-white/70">Wholesale Inventory & Accounts</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-8 my-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-caption font-semibold text-white/90">
              <HugeIcon icon={SparklesIcon} size={14} tone="inherit" />
              Core Operations Suite
            </span>
            <h1 className="text-h3 font-bold text-white leading-tight">
              Manage inventory, sales, and collections in one fast workspace.
            </h1>
            <p className="text-body-2 text-white/75 leading-relaxed">
              Built for rapid counter billing, accurate receivable ledgers, and reliable offline synchronization.
            </p>
          </div>

          <div className="space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-4 rounded-3xl bg-white/[0.08] border border-white/15 backdrop-blur-xs"
              >
                <div className="flex items-center justify-center size-10 rounded-2xl bg-white/15 shrink-0">
                  <HugeIcon icon={item.icon} size={20} tone="inherit" />
                </div>
                <div>
                  <p className="text-sub-title-2 font-bold text-white">{item.title}</p>
                  <p className="text-caption text-white/75 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-caption text-white/70">
          <HugeIcon icon={SecurityCheckIcon} size={16} tone="inherit" />
          <span>Device-tracked sessions & role-based access control</span>
        </div>
      </aside>

      {/* Right Login Form Panel */}
      <main className="flex-1 flex flex-col justify-between p-5 sm:p-10 min-w-0">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-b-surface2 border border-s-subtle text-caption font-semibold text-t-secondary hover:text-t-primary hover:border-s-highlight transition-colors"
          >
            <HugeIcon icon={ArrowLeft01Icon} size={15} tone="inherit" />
            <span>Company Profile</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
            className="flex items-center justify-center size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget cursor-pointer transition-colors"
          >
            <HugeIcon icon={isDark ? Sun03Icon : Moon02Icon} size={18} tone="inherit" />
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <Card className="p-7 sm:p-8">
            <div className="space-y-6">
              <div className="flex items-center gap-3.5">
                {brand.logo ? (
                  <div className="flex items-center justify-center size-12 rounded-2xl bg-b-surface1 border border-s-subtle p-1.5 shrink-0 shadow-widget overflow-hidden">
                    <img src={brand.logo} alt={brandShortcut} className="size-full object-contain" />
                  </div>
                ) : (
                  <div className="flex items-center justify-center size-12 rounded-2xl bg-primary-01 text-white font-bold text-base shrink-0 shadow-widget">
                    {brandShortcut}
                  </div>
                )}
                <div>
                  <h2 className="text-h5 font-bold text-t-primary">Sign In</h2>
                  <p className="text-caption text-t-secondary mt-0.5">
                    Enter your credentials to access the dashboard
                  </p>
                </div>
              </div>

              {sessionEndedMessage && (
                <AlertBox
                  variant="warning"
                  title="Session Ended"
                  description={sessionEndedMessage}
                />
              )}

              {error && (
                <AlertBox
                  variant="danger"
                  title="Sign In Failed"
                  description={error}
                />
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Field
                  label="Email Address"
                  type="email"
                  required
                  autoComplete="email"
                  icon={Mail01Icon}
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                />

                <div className="relative">
                  <Field
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    icon={LockPasswordIcon}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 bottom-2.5 flex items-center justify-center size-7 rounded-full text-t-secondary hover:text-t-primary hover:bg-b-surface1 transition-colors cursor-pointer"
                  >
                    <HugeIcon icon={showPassword ? ViewOffSlashIcon : ViewIcon} size={17} tone="inherit" />
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={submitting}
                  className="mt-2"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>
            </div>
          </Card>
        </div>

        <p className="text-center text-caption text-t-tertiary">
          Need assistance with your account? Contact your administrator.
        </p>
      </main>
    </div>
  );
};

export default Login;
