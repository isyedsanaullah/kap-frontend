// src/pages/CompanyProfile.jsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  AnalyticsUpIcon,
  ArrowRight01Icon,
  Building03Icon,
  CheckmarkBadge01Icon,
  DashboardSquare01Icon,
  FlashIcon,
  Login01Icon,
  Mail01Icon,
  PackageIcon,
  Settings02Icon,
  Shield01Icon,
  TruckDeliveryIcon,
  UserMultipleIcon,
  WhatsappIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui';
import { HugeIcon } from '../components/icons/HugeIcon';
import { PublicFooter } from '../components/layout/Footers';

import { API_URL, BRAND_MODE } from '../config';

const API_BASE = API_URL;

/* ── Business categories ─────────────────────────────────── */
const CATEGORIES = [
  {
    name: 'Excavator Parts',
    icon: Wrench01Icon,
    badgeBg: 'bg-[#0B4D94]/[0.09] text-[#0B4D94] border-[#0B4D94]/15',
    description: 'Boom cylinders, bucket teeth, track links, rollers, and more',
  },
  {
    name: 'Heavy Machinery',
    icon: TruckDeliveryIcon,
    badgeBg: 'bg-[#289A48]/[0.10] text-[#1E7B3A] border-[#289A48]/20',
    description: 'Complete parts for loaders, dozers, cranes, and industrial equipment',
  },
  {
    name: 'Hydraulic Components',
    icon: Settings02Icon,
    badgeBg: 'bg-[#0369A1]/[0.09] text-[#0369A1] border-[#0369A1]/15',
    description: 'Pumps, valves, cylinders, hoses, seals, and hydraulic fittings',
  },
  {
    name: 'Engine Components',
    icon: FlashIcon,
    badgeBg: 'bg-[#F97316]/[0.10] text-[#B45309] border-[#F97316]/20',
    description: 'Filters, gaskets, turbochargers, injectors, and engine overhaul kits',
  },
  {
    name: 'Construction Equipment',
    icon: Building03Icon,
    badgeBg: 'bg-[#0B4D94]/[0.09] text-[#0B4D94] border-[#0B4D94]/15',
    description: 'Wear parts, ground engaging tools, and structural components',
  },
];

const EQUIPMENT_TAGS = ['Excavators', 'Loaders', 'Dozers', 'Cranes', 'Construction'];

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'About', href: '#about' },
  { label: 'Categories', href: '#categories' },
  { label: 'Developer', href: '#developer' },
  { label: 'Contact', href: '#contact' },
];

const TECH_STACK = [
  { name: 'React', color: '#0891B2' },
  { name: 'Next.js', color: '#101010' },
  { name: 'Node.js', color: '#289A48' },
  { name: 'PostgreSQL', color: '#0B4D94' },
  { name: 'MongoDB', color: '#1E7B3A' },
  { name: 'Tailwind', color: '#0284C7' },
  { name: 'AWS', color: '#D97706' },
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
const FALLBACK_COMPANY_DATA =
  BRAND_MODE === 'kap'
    ? {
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
      }
    : {
        companyName: 'Shop Profile',
        shortcut: '',
        ownerName: '',
        ownerImage: '',
        logo: '',
        businessDescription: 'Inventory, sales and customer management.',
        statistics: {
          customers: 0,
          products: 0,
          averageDailySales: 0,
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

  useEffect(() => {
    let isMounted = true;
    const fetchCompany = async () => {
      try {
        const res = await axios.get(`${API_BASE}/profile/company/public`, { timeout: 3000 });
        if (isMounted && res.data && res.data.companyName) {
          setData({
            ...FALLBACK_COMPANY_DATA,
            ...res.data,
            logo: res.data.logo || '',
            ownerImage: res.data.ownerImage || '',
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

  const [heroRef, heroVisible] = useScrollAnimation();
  const [aboutRef, aboutVisible] = useScrollAnimation();
  const [categoriesRef, categoriesVisible] = useScrollAnimation();
  const [developerRef, developerVisible] = useScrollAnimation();

  const companyName = data?.companyName || 'Shop';
  const shortcut =
    data?.shortcut?.trim() ||
    companyName
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase() ||
    'POS';

  const scrollToCategories = () => {
    const target = document.getElementById('categories');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      data-app="kap"
      data-theme="light"
      className="min-h-screen bg-b-surface1 text-t-primary overflow-x-hidden relative"
    >
      {/* ══════════════════════════════════════════════════════
          AMBIENT LIGHT SHOWCASE BACKDROP
      ══════════════════════════════════════════════════════ */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute -top-48 -right-40 size-[640px] rounded-full border border-[#0B4D94]/[0.06]" />
        <div className="absolute -top-28 -right-20 size-[480px] rounded-full border border-dashed border-[#289A48]/[0.08]" />
        <div className="absolute -bottom-44 -left-40 size-[560px] rounded-full border border-[#0B4D94]/[0.05]" />
        <div className="absolute top-1/4 -left-24 size-96 rounded-full bg-[#0B4D94]/[0.05] blur-[120px]" />
        <div className="absolute bottom-1/4 -right-24 size-96 rounded-full bg-[#289A48]/[0.05] blur-[120px]" />
      </div>

      {/* ══════════════════════════════════════════════════════
          STICKY LIGHT NAVIGATION BAR
      ══════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-50 bg-b-surface2/90 backdrop-blur-xl border-b border-s-subtle shadow-widget">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-left group cursor-pointer"
          >
            {data?.logo ? (
              <div className="size-10 rounded-2xl bg-b-depth2 border border-s-subtle p-1.5 flex items-center justify-center group-hover:border-[#0B4D94]/40 transition-colors">
                <img
                  src={data.logo}
                  alt={`${shortcut || companyName} Logo`}
                  className="size-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            ) : (
              <span className="flex items-center justify-center size-10 rounded-2xl bg-[#0B4D94] text-white font-bold text-sm shadow-widget">
                {shortcut.slice(0, 3)}
              </span>
            )}
            <div className="min-w-0">
              <span className="font-bold text-lg sm:text-xl text-t-primary tracking-tight">
                {shortcut}
              </span>
              <span className="hidden sm:inline ml-2 text-t-secondary text-sm font-medium">
                · {companyName}
              </span>
            </div>
          </button>

          <nav
            aria-label="Section navigation"
            className="hidden md:flex items-center gap-1 bg-b-surface1 border border-s-subtle rounded-full p-1"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-t-secondary hover:text-t-primary hover:bg-b-surface2 transition-all"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            {user ? (
              <Button
                variant="primary"
                size="sm"
                icon={DashboardSquare01Icon}
                iconRight={ArrowRight01Icon}
                onClick={() => navigate('/dashboard')}
              >
                Dashboard
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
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
          HERO BENTO SHOWCASE & LIVE METRICS
      ══════════════════════════════════════════════════════ */}
      <section
        id="overview"
        ref={heroRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14"
      >
        <div
          className={`
            grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch
            transition-all duration-700 ease-out
            ${heroVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}
          `}
        >
          {/* Left Hero Story Card */}
          <div className="lg:col-span-7 bg-b-surface2 rounded-4xl border border-s-subtle shadow-widget p-7 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B4D94] via-[#1A5CA6] to-[#289A48]" />

            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B4D94]/[0.08] border border-[#0B4D94]/15 text-xs font-semibold tracking-wide text-[#0B4D94]">
                <HugeIcon icon={CheckmarkBadge01Icon} size={15} tone="inherit" />
                <span>Heavy Machinery &amp; Spare Parts</span>
              </div>

              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.06] text-t-primary">
                  {companyName}
                </h1>

                <div className="flex items-center gap-2" aria-hidden="true">
                  <span className="h-1.5 w-14 rounded-full bg-[#0B4D94]" />
                  <span className="size-2 rounded-full bg-[#289A48]" />
                  <span className="h-1.5 w-8 rounded-full bg-[#289A48]/50" />
                </div>
              </div>

              <p className="max-w-xl text-base sm:text-lg text-t-secondary leading-relaxed">
                Your trusted partner for premium excavator parts, heavy machinery components,
                and construction equipment — keeping your operations running at peak performance.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <Button
                    variant="primary"
                    size="md"
                    icon={DashboardSquare01Icon}
                    iconRight={ArrowRight01Icon}
                    onClick={() => navigate('/dashboard')}
                  >
                    Open Dashboard
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    icon={Login01Icon}
                    iconRight={ArrowRight01Icon}
                    onClick={() => navigate('/login')}
                  >
                    Sign In to Portal
                  </Button>
                )}

                <Button variant="white" size="md" onClick={scrollToCategories}>
                  Explore Categories
                </Button>
              </div>
            </div>

            <div className="border-t border-s-subtle pt-6 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-3 rounded-2xl bg-b-depth2 border border-s-subtle px-3.5 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0B4D94]/[0.09] text-[#0B4D94]">
                  <HugeIcon icon={Shield01Icon} size={18} tone="inherit" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-t-primary">Genuine Quality</p>
                  <p className="text-[11px] text-t-tertiary">Tested components</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-b-depth2 border border-s-subtle px-3.5 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#289A48]/[0.10] text-[#1E7B3A]">
                  <HugeIcon icon={TruckDeliveryIcon} size={18} tone="inherit" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-t-primary">Fast Dispatch</p>
                  <p className="text-[11px] text-t-tertiary">Ready inventory</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-b-depth2 border border-s-subtle px-3.5 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0B4D94]/[0.09] text-[#0B4D94]">
                  <HugeIcon icon={CheckmarkBadge01Icon} size={18} tone="inherit" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-t-primary">Reliable Support</p>
                  <p className="text-[11px] text-t-tertiary">Dedicated guidance</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Metrics Bento Card */}
          <div className="lg:col-span-5 bg-b-surface2 rounded-4xl border border-s-subtle shadow-dropdown p-6 sm:p-8 flex flex-col justify-between gap-5">
            {/* Brand Identity Tray */}
            <div className="rounded-3xl bg-b-depth2 border border-s-subtle p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {data?.logo ? (
                  <div className="size-16 sm:size-18 rounded-2xl bg-b-surface2 border border-s-subtle shadow-widget p-2.5 flex items-center justify-center shrink-0">
                    <img
                      src={data.logo}
                      alt={`${companyName} logo`}
                      className="size-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <span className="flex items-center justify-center size-16 rounded-2xl bg-[#0B4D94] text-white font-bold text-lg shrink-0">
                    {shortcut.slice(0, 3)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0B4D94]">
                    {shortcut}
                  </p>
                  <p className="text-base font-bold text-t-primary truncate">{companyName}</p>
                  <p className="text-xs text-t-tertiary">Operations Snapshot</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#289A48]/10 border border-[#289A48]/20 text-[11px] font-semibold text-[#1E7B3A] shrink-0">
                <span className="size-1.5 rounded-full bg-[#289A48]" />
                Live Metrics
              </span>
            </div>

            {/* Live KPI Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
              <div className="rounded-3xl bg-b-depth2 border border-s-subtle p-5 flex flex-col justify-between hover:border-[#0B4D94]/30 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-semibold text-t-secondary">Trusted Customers</span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#0B4D94]/[0.09] text-[#0B4D94]">
                    <HugeIcon icon={UserMultipleIcon} size={18} tone="inherit" />
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-bold tracking-tight text-t-primary tabular-nums">
                    {isFetchingStats ? (
                      <span className="text-base font-medium text-t-tertiary animate-pulse">
                        Loading…
                      </span>
                    ) : data?.statistics?.customers > 0 ? (
                      formatNumber(customerCount)
                    ) : (
                      '—'
                    )}
                  </p>
                  {!isFetchingStats && data?.statistics?.customers === 0 && (
                    <p className="mt-1 text-xs text-t-tertiary">No data yet</p>
                  )}
                </div>
              </div>

              <div className="rounded-3xl bg-b-depth2 border border-s-subtle p-5 flex flex-col justify-between hover:border-[#289A48]/35 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-semibold text-t-secondary">
                    Products Available
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#289A48]/[0.10] text-[#1E7B3A]">
                    <HugeIcon icon={PackageIcon} size={18} tone="inherit" />
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-bold tracking-tight text-t-primary tabular-nums">
                    {isFetchingStats ? (
                      <span className="text-base font-medium text-t-tertiary animate-pulse">
                        Loading…
                      </span>
                    ) : data?.statistics?.products > 0 ? (
                      formatNumber(productCount)
                    ) : (
                      '—'
                    )}
                  </p>
                  {!isFetchingStats && data?.statistics?.products === 0 && (
                    <p className="mt-1 text-xs text-t-tertiary">No data yet</p>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 rounded-3xl bg-gradient-to-br from-[#0B4D94]/[0.06] via-b-depth2 to-[#289A48]/[0.05] border border-s-subtle border-l-4 border-l-[#0B4D94] p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-t-secondary">Avg. Daily Sales</span>
                  <p className="mt-1.5 text-3xl sm:text-[34px] font-bold tracking-tight text-t-primary tabular-nums">
                    {isFetchingStats ? (
                      <span className="text-base font-medium text-t-tertiary animate-pulse">
                        Loading…
                      </span>
                    ) : data?.statistics?.averageDailySales > 0 ? (
                      formatCurrency(avgSales)
                    ) : (
                      '—'
                    )}
                  </p>
                  {!isFetchingStats && data?.statistics?.averageDailySales === 0 && (
                    <p className="mt-1 text-xs text-t-tertiary">No data yet</p>
                  )}
                </div>

                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B4D94] text-white shadow-widget">
                  <HugeIcon icon={AnalyticsUpIcon} size={22} tone="inherit" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          ABOUT & FOUNDER BENTO SECTION
      ══════════════════════════════════════════════════════ */}
      <section
        id="about"
        ref={aboutRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
      >
        <div
          className={`
            grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch
            transition-all duration-700 ease-out delay-100
            ${aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}
          `}
        >
          {/* About Us Card */}
          <div className="lg:col-span-7 bg-b-surface2 rounded-4xl border border-s-subtle shadow-widget p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#289A48]/10 border border-[#289A48]/20 text-xs font-semibold uppercase tracking-wider text-[#1E7B3A]">
                <span className="size-1.5 rounded-full bg-[#289A48]" />
                About Us
              </span>

              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-t-primary leading-tight">
                Built for <span className="text-[#0B4D94]">Heavy Machinery</span>
              </h2>

              <p className="text-t-secondary leading-relaxed text-base lg:text-[17px]">
                {data?.businessDescription || FALLBACK_COMPANY_DATA.businessDescription}
              </p>
            </div>

            <div className="pt-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-t-tertiary mb-3">
                Equipment Coverage
              </p>
              <div className="flex flex-wrap gap-2">
                {EQUIPMENT_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-1.5 text-xs font-semibold text-t-primary rounded-full bg-b-depth2 border border-s-stroke2 hover:border-[#0B4D94]/40 hover:text-[#0B4D94] transition-colors"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Founder Card */}
          <div className="lg:col-span-5 bg-b-surface2 rounded-4xl border border-s-subtle shadow-widget p-7 sm:p-9 relative overflow-hidden flex flex-col items-center justify-center text-center">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B4D94] via-[#1A5CA6] to-[#289A48]" />

            {data?.ownerImage && (
              <div className="size-28 sm:size-32 rounded-3xl overflow-hidden border-4 border-b-surface2 ring-2 ring-[#0B4D94]/25 shadow-dropdown mb-5">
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

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-t-primary">
                {data?.ownerName || 'Syed Latif Ullah Hairan'}
              </h3>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#0B4D94]/[0.08] border border-[#0B4D94]/15 text-xs font-semibold text-[#0B4D94]">
                Founder &amp; Proprietor
              </span>
            </div>

            <div className="w-full mt-6 rounded-2xl bg-b-depth2 border border-s-subtle p-4">
              <p className="text-xs sm:text-sm text-t-secondary leading-relaxed">
                Leading {companyName} with a commitment to quality parts and trusted customer
                relationships.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRODUCT CATEGORIES GRID
      ══════════════════════════════════════════════════════ */}
      <section
        id="categories"
        ref={categoriesRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16"
      >
        <div
          className={`
            transition-all duration-700 ease-out delay-150
            ${categoriesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}
          `}
        >
          <div className="text-center space-y-3 mb-10 sm:mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B4D94]/[0.08] border border-[#0B4D94]/15 text-xs font-semibold uppercase tracking-wider text-[#0B4D94]">
              <span className="size-1.5 rounded-full bg-[#0B4D94]" />
              What We Offer
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-t-primary">
              Product Categories
            </h2>
            <p className="text-t-secondary max-w-xl mx-auto text-sm sm:text-base">
              Comprehensive range of parts and components for all your heavy equipment needs
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat, idx) => (
              <div
                key={cat.name}
                className="group bg-b-surface2 border border-s-subtle rounded-3xl p-6 shadow-widget hover:-translate-y-0.5 hover:border-[#0B4D94]/35 hover:shadow-dropdown transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div
                      className={`size-12 rounded-2xl border flex items-center justify-center group-hover:scale-105 transition-transform ${cat.badgeBg}`}
                    >
                      <HugeIcon icon={cat.icon} size={23} tone="inherit" />
                    </div>
                    <span className="text-xs font-bold text-t-tertiary tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-t-primary mb-2">{cat.name}</h3>
                  <p className="text-sm text-t-secondary leading-relaxed">{cat.description}</p>
                </div>
              </div>
            ))}

            {/* Portal Quick Access Card to balance 2x3 Bento Grid */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0B4D94] to-[#083B74] text-white p-6 shadow-dropdown flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold uppercase tracking-wider text-white">
                  Management Portal
                </span>
                <h3 className="text-xl font-bold leading-snug text-white">
                  Manage Inventory, Sales &amp; Customer Accounts
                </h3>
                <p className="text-sm text-white/80 leading-relaxed">
                  Access real-time stock levels, billing, and customer ledgers from anywhere.
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/dashboard' : '/login')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0B4D94] font-semibold text-sm hover:bg-white/90 transition-colors cursor-pointer"
                >
                  <HugeIcon
                    icon={user ? DashboardSquare01Icon : Login01Icon}
                    size={16}
                    tone="inherit"
                  />
                  <span>{user ? 'Open Dashboard' : 'Portal Sign In'}</span>
                  <HugeIcon icon={ArrowRight01Icon} size={15} tone="inherit" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          DEVELOPER PROMOTION CARD
      ══════════════════════════════════════════════════════ */}
      <section
        id="developer"
        ref={developerRef}
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pb-20"
      >
        <div
          className={`
            transition-all duration-700 ease-out delay-150
            ${developerVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}
          `}
        >
          <div className="text-center mb-6 sm:mb-8">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B4D94]/[0.08] border border-[#0B4D94]/15 text-xs font-semibold uppercase tracking-wider text-[#0B4D94]">
              <span className="size-1.5 rounded-full bg-[#0B4D94]" />
              Development Services
            </span>
          </div>

          <div className="bg-b-surface2 border border-s-subtle rounded-4xl p-6 sm:p-8 lg:p-10 shadow-widget">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
              <div className="shrink-0 relative">
                <div className="size-24 sm:size-28 md:size-32 rounded-3xl overflow-hidden border border-s-subtle shadow-widget">
                  <img
                    src="https://res.cloudinary.com/dm1dxc98q/image/upload/v1786736056/WhatsApp_Image_2026-08-15_at_12.32.44_AM_o6y5qb.jpg"
                    alt="Syed Sana Ullah - Full Stack Developer"
                    className="size-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-1 -right-1 size-6 bg-[#289A48] rounded-full border-2 border-b-surface2 flex items-center justify-center shadow-sm">
                  <div className="size-2 bg-white rounded-full" />
                </div>
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-2 justify-center md:justify-start">
                  <h3 className="text-xl font-bold text-t-primary">Syed Sana Ullah</h3>
                  <span className="px-3 py-0.5 text-[11px] font-semibold text-[#0B4D94] bg-[#0B4D94]/[0.08] rounded-full border border-[#0B4D94]/15">
                    Full Stack Developer
                  </span>
                  <span className="px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E7B3A] bg-[#289A48]/10 rounded-full border border-[#289A48]/20">
                    Available
                  </span>
                </div>

                <p className="text-t-secondary text-sm leading-relaxed mb-4 max-w-2xl mx-auto md:mx-0">
                  <span className="block text-t-primary font-semibold text-base mb-1">
                    Custom systems &amp; web applications
                  </span>
                  I build high-performance, production-ready solutions tailored to your business
                  needs.
                </p>

                <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start mb-6">
                  {TECH_STACK.map((tech) => (
                    <span
                      key={tech.name}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-t-primary bg-b-depth2 rounded-full border border-s-stroke2"
                    >
                      <span
                        className="size-2 rounded-full shrink-0"
                        style={{ backgroundColor: tech.color }}
                      />
                      {tech.name}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                  <a
                    href="mailto:syyedsanaullah@gmail.com"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4D94] hover:bg-[#093E78] rounded-full transition-colors shadow-widget"
                  >
                    <HugeIcon icon={Mail01Icon} size={16} tone="inherit" />
                    Email
                  </a>

                  <a
                    href="https://wa.me/923135013303"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#289A48] hover:bg-[#1E7B3A] rounded-full transition-colors shadow-widget"
                  >
                    <HugeIcon icon={WhatsappIcon} size={16} tone="inherit" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="hidden sm:grid grid-cols-3 gap-3 mt-7 rounded-3xl bg-b-depth2 border border-s-subtle p-4 text-center">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-t-tertiary font-semibold">
                  Experience
                </p>
                <p className="mt-0.5 text-base font-bold text-t-primary">2+ Years</p>
              </div>
              <div className="border-x border-s-subtle">
                <p className="text-[11px] uppercase tracking-wider text-t-tertiary font-semibold">
                  Projects
                </p>
                <p className="mt-0.5 text-base font-bold text-t-primary">5+</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-t-tertiary font-semibold">
                  Support
                </p>
                <p className="mt-0.5 text-base font-bold text-t-primary">24/7</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════ */}
      <div id="contact" className="relative z-10">
        <PublicFooter
          brandName={companyName}
          shortcut={shortcut}
          logo={data?.logo || ''}
          description={data?.businessDescription || FALLBACK_COMPANY_DATA.businessDescription}
          email={data?.email || ''}
          phone={data?.phone || ''}
          location={data?.address || ''}
        />
      </div>
    </div>
  );
}
