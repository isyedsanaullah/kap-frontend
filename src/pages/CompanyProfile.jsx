// src/pages/CompanyProfile.jsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowRight01Icon,
  Building03Icon,
  CheckmarkBadge01Icon,
  DashboardSquare01Icon,
  FlashIcon,
  Login01Icon,
  Mail01Icon,
  Moon02Icon,
  Settings02Icon,
  Sun03Icon,
  TruckDeliveryIcon,
  WhatsappIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../providers/themeContext';
import { Button } from '../components/ui';
import { HugeIcon } from '../components/icons/HugeIcon';
import { PublicFooter } from '../components/layout/Footers';

const API_BASE = import.meta.env.VITE_API_URL || 'https://kap-new-backend.vercel.app/api';

/* ── Business categories ─────────────────────────────────── */
const CATEGORIES = [
  {
    name: 'Excavator Parts',
    icon: Wrench01Icon,
    description: 'Boom cylinders, bucket teeth, track links, rollers, and more',
  },
  {
    name: 'Heavy Machinery',
    icon: TruckDeliveryIcon,
    description: 'Complete parts for loaders, dozers, cranes, and industrial equipment',
  },
  {
    name: 'Hydraulic Components',
    icon: Settings02Icon,
    description: 'Pumps, valves, cylinders, hoses, seals, and hydraulic fittings',
  },
  {
    name: 'Engine Components',
    icon: FlashIcon,
    description: 'Filters, gaskets, turbochargers, injectors, and engine overhaul kits',
  },
  {
    name: 'Construction Equipment',
    icon: Building03Icon,
    description: 'Wear parts, ground engaging tools, and structural components',
  },
];

const TECH_STACK = [
  { name: 'React', color: '#61DAFB' },
  { name: 'Next.js', color: '#E2E8F0' },
  { name: 'Node.js', color: '#68A063' },
  { name: 'PostgreSQL', color: '#60A5FA' },
  { name: 'MongoDB', color: '#4DB33D' },
  { name: 'Tailwind', color: '#06B6D4' },
  { name: 'AWS', color: '#FF9900' },
];

/* ── Format number with commas ───────────────────────────── */
const formatNumber = (n) => {
  if (n == null || Number.isNaN(n)) return '0';
  return Number(n).toLocaleString('en-PK');
};

/* ── Format currency ─────────────────────────────────────── */
const formatCurrency = (n) => {
  if (n == null || Number.isNaN(n) || n === 0) return 'Rs. 0';
  return `Rs. ${Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
};

/* ── Animated counter hook ───────────────────────────────── */
const useCounter = (target, duration = 1200) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!target || target <= 0) {
      const resetTimer = setTimeout(() => setCount(0), 0);
      return () => clearTimeout(resetTimer);
    }
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
};

/* ── Fallback static data if API or DB is unavailable ──── */
const FALLBACK_COMPANY_DATA = {
  companyName: 'Karachi Auto Parts',
  shortcut: 'KAP',
  ownerName: 'Syed Latif Ullah Hairan',
  ownerImage:
    'https://res.cloudinary.com/dm1dxc98q/image/upload/v1786651866/WhatsApp_Image_2026-08-14_at_1.07.34_AM_fowbm9.jpg',
  logo: 'https://res.cloudinary.com/dm1dxc98q/image/upload/v1767645526/company/logo.png',
  businessDescription:
    'Karachi Auto Parts (KAP) specializes in high-quality parts and components for excavators, heavy machinery, construction equipment, and related heavy equipment. We provide reliable components including hydraulic parts, engine components, undercarriage parts, and more to keep your heavy machinery operating at peak performance.',
  statistics: {
    customers: 150,
    products: 1200,
    averageDailySales: 450000,
  },
};

/* ── Intersection Observer hook for scroll animations ── */
const useScrollAnimation = () => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(node);

    return () => {
      observer.unobserve(node);
    };
  }, []);

  return [ref, isVisible];
};

export default function CompanyProfile() {
  const [data, setData] = useState(FALLBACK_COMPANY_DATA);
  const [isFetchingStats, setIsFetchingStats] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    let isMounted = true;
    const fetchCompany = async () => {
      try {
        const res = await axios.get(`${API_BASE}/profile/company/public`, { timeout: 3000 });
        if (isMounted && res.data && res.data.companyName) {
          setData({
            ...FALLBACK_COMPANY_DATA,
            ...res.data,
            logo: res.data.logo || FALLBACK_COMPANY_DATA.logo,
            ownerImage: res.data.ownerImage || FALLBACK_COMPANY_DATA.ownerImage,
            statistics: res.data.statistics || FALLBACK_COMPANY_DATA.statistics,
          });
        }
      } catch {
        console.warn('[COMPANY] Public API timeout or unavailable — using static fallback profile');
      } finally {
        if (isMounted) setIsFetchingStats(false);
      }
    };
    fetchCompany();
    return () => {
      isMounted = false;
    };
  }, []);

  const customerCount = useCounter(data?.statistics?.customers || 0);
  const productCount = useCounter(data?.statistics?.products || 0);
  const avgSales = useCounter(data?.statistics?.averageDailySales || 0);

  const stats = [
    {
      label: 'Trusted Customers',
      value: formatNumber(customerCount),
      raw: data?.statistics?.customers,
    },
    {
      label: 'Products Available',
      value: formatNumber(productCount),
      raw: data?.statistics?.products,
    },
    {
      label: 'Avg. Daily Sales',
      value: formatCurrency(avgSales),
      raw: data?.statistics?.averageDailySales,
    },
  ];

  const [heroRef, heroVisible] = useScrollAnimation();
  const [statsRef, statsVisible] = useScrollAnimation();
  const [aboutRef, aboutVisible] = useScrollAnimation();
  const [categoriesRef, categoriesVisible] = useScrollAnimation();
  const [developerRef, developerVisible] = useScrollAnimation();

  return (
    <div className="min-h-screen bg-[#050d1a] text-white overflow-x-hidden relative">
      {/* ══════════════════════════════════════════════════════
          AMBIENT SHOWCASE BACKDROP (CSS GEOMETRIC RINGS)
      ══════════════════════════════════════════════════════ */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute -top-48 -right-40 size-[640px] rounded-full border border-[#1E75CC]/15" />
        <div className="absolute -top-28 -right-20 size-[480px] rounded-full border border-dashed border-[#3DBE63]/15" />
        <div className="absolute -bottom-44 -left-40 size-[560px] rounded-full border border-[#1E75CC]/10" />
        <div className="absolute top-1/4 -left-24 size-96 rounded-full bg-[#0B4D94]/20 blur-[120px]" />
        <div className="absolute bottom-1/4 -right-24 size-96 rounded-full bg-[#289A48]/15 blur-[120px]" />
      </div>

      {/* ══════════════════════════════════════════════════════
          TOP NAVIGATION BAR
      ══════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-50 bg-[#050d1a]/85 backdrop-blur-2xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-left group"
          >
            {data?.logo ? (
              <div className="size-10 rounded-2xl bg-white/[0.06] border border-white/10 p-1.5 flex items-center justify-center group-hover:border-[#3DBE63]/40 transition-colors">
                <img
                  src={data.logo}
                  alt="KAP Logo"
                  className="size-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            ) : (
              <span className="flex items-center justify-center size-10 rounded-2xl bg-[#0B4D94] text-white font-bold text-sm">
                {(data?.shortcut || 'KAP').slice(0, 3)}
              </span>
            )}
            <div className="min-w-0">
              <span className="font-bold text-lg sm:text-xl text-white tracking-tight">
                {data?.shortcut || 'KAP'}
              </span>
              <span className="hidden sm:inline ml-2 text-white/55 text-sm font-normal">
                · {data?.companyName || 'Karachi Auto Parts'}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center size-10 rounded-full border border-white/15 bg-white/[0.06] text-white/85 hover:bg-white/[0.12] hover:text-white transition-colors"
            >
              <HugeIcon icon={isDark ? Sun03Icon : Moon02Icon} size={18} tone="inherit" />
            </button>

            {user ? (
              <Button
                variant="primary"
                size="md"
                icon={DashboardSquare01Icon}
                iconRight={ArrowRight01Icon}
                onClick={() => navigate('/dashboard')}
              >
                Dashboard
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                icon={Login01Icon}
                iconRight={ArrowRight01Icon}
                onClick={() => navigate('/login')}
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════════════════ */}
      <section ref={heroRef} className="relative overflow-hidden py-16 sm:py-24 lg:py-28">
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={`
              flex flex-col items-center text-center space-y-6
              transition-all duration-700 ease-out
              ${heroVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
            `}
          >
            {data?.logo && (
              <div className="relative">
                <div className="absolute inset-0 bg-[#0B4D94]/30 rounded-3xl blur-2xl" />
                <div className="relative size-28 sm:size-40 rounded-3xl bg-white/[0.05] backdrop-blur-md flex items-center justify-center p-4 border border-white/15 shadow-2xl">
                  <img
                    src={data.logo}
                    alt={`${data.companyName || 'KAP'} logo`}
                    className="size-full object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              </div>
            )}

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B4D94]/25 border border-[#1E75CC]/40 text-xs font-semibold tracking-wider uppercase text-[#7EC0FF]">
              <HugeIcon icon={CheckmarkBadge01Icon} size={15} tone="inherit" />
              <span>Heavy Machinery &amp; Spare Parts</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] text-white">
              {data?.companyName || 'Karachi Auto Parts'}
            </h1>

            <p className="max-w-2xl text-base sm:text-lg lg:text-xl text-white/70 font-normal leading-relaxed">
              Your trusted partner for premium excavator parts, heavy machinery components,
              and construction equipment — keeping your operations running at peak performance.
            </p>

            {/* Core 2.0 accent divider */}
            <div className="flex items-center gap-2 pt-2" aria-hidden="true">
              <span className="h-1 w-12 rounded-full bg-[#0B4D94]" />
              <span className="size-2.5 rounded-full bg-[#3DBE63]" />
              <span className="h-1 w-12 rounded-full bg-[#289A48]" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          STATISTICS
      ══════════════════════════════════════════════════════ */}
      <section ref={statsRef} className="relative z-10 px-4 sm:px-6 lg:px-8 pb-12">
        <div
          className={`
            max-w-5xl mx-auto
            transition-all duration-700 ease-out delay-100
            ${statsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
          `}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="relative overflow-hidden bg-white/[0.04] backdrop-blur-xl border border-white/10 rounded-3xl p-6 text-center hover:border-[#1E75CC]/50 transition-all duration-300"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#0B4D94] via-[#3DBE63] to-[#0B4D94] opacity-70" />
                <p className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white tabular-nums">
                  {isFetchingStats ? (
                    <span className="text-lg sm:text-xl font-medium text-white/60 animate-pulse">
                      Loading…
                    </span>
                  ) : stat.raw > 0 ? (
                    stat.value
                  ) : (
                    '—'
                  )}
                </p>
                <p className="mt-2 text-sm text-white/65 font-medium">{stat.label}</p>
                {!isFetchingStats && stat.raw === 0 && (
                  <p className="mt-1 text-xs text-white/40">No data yet</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          ABOUT SECTION
      ══════════════════════════════════════════════════════ */}
      <section ref={aboutRef} className="py-16 sm:py-24 relative">
        <div
          className={`
            max-w-6xl mx-auto px-4 sm:px-6 lg:px-8
            transition-all duration-700 ease-out delay-150
            ${aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
          `}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-[#3DBE63] font-semibold text-xs uppercase tracking-[0.25em] flex items-center gap-3">
                  <span className="w-8 h-px bg-[#3DBE63]/60" />
                  About Us
                </p>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
                  Built for{' '}
                  <span className="text-[#7EC0FF]">Heavy Machinery</span>
                </h2>
              </div>
              <p className="text-white/70 leading-relaxed text-base lg:text-lg">
                {data?.businessDescription || FALLBACK_COMPANY_DATA.businessDescription}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {['Excavators', 'Loaders', 'Dozers', 'Cranes', 'Construction'].map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-1.5 text-xs font-medium text-white/80 rounded-full bg-white/[0.04] border border-white/10 hover:border-[#1E75CC]/50 transition-colors"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Owner card */}
            <div className="w-full">
              <div className="bg-white/[0.04] backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl">
                {data?.ownerImage && (
                  <div className="size-24 sm:size-28 mx-auto rounded-2xl overflow-hidden border-2 border-[#1E75CC]/50 shadow-lg mb-4">
                    <img
                      src={data.ownerImage}
                      alt={data.ownerName || 'Owner'}
                      className="size-full object-cover"
                      onError={(e) => {
                        e.currentTarget.parentElement.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <div className="text-center space-y-1">
                  <h3 className="text-lg font-bold text-white">
                    {data?.ownerName || 'Syed Latif Ullah Hairan'}
                  </h3>
                  <p className="text-xs text-[#7EC0FF] font-semibold">Founder &amp; Proprietor</p>
                </div>
                <div className="h-px bg-white/10 my-3" />
                <p className="text-xs text-white/60 text-center leading-relaxed">
                  Leading {data?.companyName || 'KAP'} with a commitment to quality parts and
                  trusted customer relationships.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          CATEGORIES
      ══════════════════════════════════════════════════════ */}
      <section
        ref={categoriesRef}
        className="py-16 sm:py-24 relative bg-white/[0.02] border-y border-white/[0.06]"
      >
        <div
          className={`
            max-w-6xl mx-auto px-4 sm:px-6 lg:px-8
            transition-all duration-700 ease-out delay-200
            ${categoriesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
          `}
        >
          <div className="text-center space-y-3 mb-12">
            <p className="text-[#3DBE63] font-semibold text-xs uppercase tracking-[0.25em] flex items-center justify-center gap-3">
              <span className="w-8 h-px bg-[#3DBE63]/60" />
              What We Offer
              <span className="w-8 h-px bg-[#3DBE63]/60" />
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
              Product Categories
            </h2>
            <p className="text-white/60 max-w-xl mx-auto">
              Comprehensive range of parts and components for all your heavy equipment needs
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.name}
                className="group relative overflow-hidden bg-white/[0.04] backdrop-blur-sm border border-white/10 rounded-3xl p-6 hover:border-[#1E75CC]/50 transition-all duration-300"
              >
                <div className="size-12 rounded-2xl bg-[#0B4D94]/25 border border-[#1E75CC]/30 flex items-center justify-center text-[#7EC0FF] mb-4 group-hover:scale-105 transition-transform">
                  <HugeIcon icon={cat.icon} size={24} tone="inherit" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{cat.name}</h3>
                <p className="text-sm text-white/60 leading-relaxed">{cat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          DEVELOPER PROMOTION CARD
      ══════════════════════════════════════════════════════ */}
      <section ref={developerRef} className="py-16 sm:py-20 relative">
        <div
          className={`
            max-w-4xl mx-auto px-4 sm:px-6 lg:px-8
            transition-all duration-700 ease-out delay-200
            ${developerVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
          `}
        >
          <div className="text-center mb-6 sm:mb-8">
            <p className="text-[#7EC0FF] font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3">
              <span className="w-8 h-px bg-[#7EC0FF]/40" />
              Development Services
              <span className="w-8 h-px bg-[#7EC0FF]/40" />
            </p>
          </div>

          <div className="relative bg-[#07152b] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
              <div className="shrink-0 relative">
                <div className="size-24 sm:size-28 md:size-32 rounded-2xl overflow-hidden border border-white/15 shadow-lg">
                  <img
                    src="https://res.cloudinary.com/dm1dxc98q/image/upload/v1786736056/WhatsApp_Image_2026-08-15_at_12.32.44_AM_o6y5qb.jpg"
                    alt="Syed Sana Ullah - Full Stack Developer"
                    className="size-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-1 -right-1 size-5 sm:size-6 bg-[#289A48] rounded-full border-2 border-[#07152b] flex items-center justify-center">
                  <div className="size-1.5 sm:size-2 bg-white rounded-full" />
                </div>
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1.5 justify-center md:justify-start">
                  <h3 className="text-lg sm:text-xl font-bold text-white">Syed Sana Ullah</h3>
                  <span className="px-2.5 py-0.5 text-[10px] font-semibold text-[#7EC0FF] bg-[#0B4D94]/25 rounded-full border border-[#1E75CC]/35">
                    Full Stack Developer
                  </span>
                  <span className="px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#3DBE63] bg-[#289A48]/15 rounded-full border border-[#289A48]/35">
                    Available
                  </span>
                </div>

                <p className="text-white/65 text-sm leading-relaxed mb-4 max-w-2xl mx-auto md:mx-0">
                  <span className="block text-white/90 font-medium text-base mb-1">
                    Custom systems &amp; web applications
                  </span>
                  I build high-performance, production-ready solutions tailored to your business needs.
                </p>

                <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start mb-5">
                  {TECH_STACK.map((tech) => (
                    <span
                      key={tech.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-white/80 bg-white/[0.05] rounded-full border border-white/10"
                    >
                      <span
                        className="size-2 rounded-full shrink-0"
                        style={{ backgroundColor: tech.color }}
                      />
                      {tech.name}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 justify-center md:justify-start">
                  <a
                    href="mailto:syyedsanaullah@gmail.com"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4D94] hover:bg-[#1E75CC] rounded-full transition-colors shadow-sm"
                  >
                    <HugeIcon icon={Mail01Icon} size={16} tone="inherit" />
                    Email
                  </a>

                  <a
                    href="https://wa.me/923135013303"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#289A48] hover:bg-[#3DBE63] rounded-full transition-colors shadow-sm"
                  >
                    <HugeIcon icon={WhatsappIcon} size={16} tone="inherit" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="hidden sm:block mt-6 pt-4 border-t border-white/10">
              <div className="flex justify-around text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45 font-medium">
                    Experience
                  </p>
                  <p className="text-sm font-semibold text-white">2+ Years</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45 font-medium">
                    Projects
                  </p>
                  <p className="text-sm font-semibold text-white">5+</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45 font-medium">
                    Support
                  </p>
                  <p className="text-sm font-semibold text-white">24/7</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════ */}
      <PublicFooter
        brandName={data?.companyName || 'Karachi Auto Parts'}
        shortcut={data?.shortcut || 'KAP'}
        description={
          data?.businessDescription || FALLBACK_COMPANY_DATA.businessDescription
        }
        email={data?.email || ''}
        phone={data?.phone || ''}
        location={data?.address || ''}
      />
    </div>
  );
}
