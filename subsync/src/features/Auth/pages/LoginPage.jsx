import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Eye, 
  EyeOff, 
  Lock, 
  User, 
  Calendar, 
  Sparkles, 
  Sun,  
  Moon,
  Ghost, 
  ArrowRight,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Zap,
  BarChart3,
  Quote
} from "lucide-react";
import * as LucideIcons from "lucide-react";
import api from '@/lib/axiosInstance';
import { toast } from '@/utils/toast';
import { loginUser } from "../authSlice";
import { getThemeByKey, getFestivalDateString } from "../../../utils/festivalThemes";
import SplashScreen from "../components/SplashScreen";
import Hamster from "@/components/animations/Hamster.jsx";
import { isPWA, getRememberMe } from "../../../utils/storage";
import { useTheme } from "@/context/ThemeContext";
import "../themes/christmasTheme.css";
import { initChristmasTheme } from "../themes/christmasTheme";

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(getRememberMe() || isPWA());
  const [festival, setFestival] = useState(null);
  const [showSplash, setShowSplash] = useState(true);

  const { theme, isDark, toggleTheme } = useTheme();

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');
  const { error, isLoading, isAuthenticated, user } = useSelector((state) => state.auth);

  // Fetch active holiday theme linked from Leaves & Permissions for today's local date
  useEffect(() => {
    let isMounted = true;
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    api.get('/public/holiday-theme', { params: { date: localDate } })
      .then((res) => {
        if (!isMounted) return;
        const holiday = res.data?.active ? res.data.holiday : null;
        if (holiday?.theme_key) {
          const themeConfig = getThemeByKey(holiday.theme_key);
          if (themeConfig) {
            setFestival({
              ...themeConfig,
              holidayName: holiday.name,
              holidayDate: holiday.holiday_date,
              holidayDescription: holiday.description
            });
            return;
          }
        }
        setFestival(null);
      })
      .catch(() => {
        if (isMounted) setFestival(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Dynamic aesthetic quotes fetched securely from server
  const [dailyQuote, setDailyQuote] = useState({
    quote: "The secret of change is to focus all of your energy not on fighting the old, but on building the new.",
    author: "Socrates"
  });
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);

  const fetchQuote = async (isManual = false) => {
    try {
      if (isManual) setIsLoadingQuote(true);
      const res = await api.get('/public/quote');
      if (res.data?.success && res.data?.quote) {
        setDailyQuote({
          quote: res.data.quote,
          author: res.data.author || 'Anonymous'
        });
      }
    } catch (err) {
      console.warn("Could not fetch quote from server, using fallback:", err);
    } finally {
      if (isManual) {
        setTimeout(() => setIsLoadingQuote(false), 350);
      }
    }
  };

  useEffect(() => {
    fetchQuote();
  }, []);

  // Avoid "Login successful" toast on initial load when already authenticated
  const isInitialMount = useRef(true);
  const loginRootRef = useRef(null);

  useEffect(() => {
    return initChristmasTheme(loginRootRef.current, festival?.id === 'christmas');
  }, [festival?.id]);
  

  useEffect(() => {
    if (isAuthenticated && !isLoading && !error && user) {
      if (!isInitialMount.current) {
        toast.success("Login successful!", {
          description: `Welcome back${user.username ? `, ${user.username}` : ''}`,
          confetti: true,
          duration: 2000,
        });
      }
      if (redirect) {
        const cleanRedirect = redirect.startsWith('/') ? redirect.slice(1) : redirect;
        const targetPath = cleanRedirect.includes('dashboard')
          ? cleanRedirect.replace(/^[^/]+\/dashboard/, 'dashboard')
          : cleanRedirect;
        navigate(`/${user.username}/${targetPath}`);
      } else {
        navigate(`/${user.username}/dashboard`);
      }
    }
    isInitialMount.current = false;
  }, [isAuthenticated, isLoading, error, user, navigate, redirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Please enter both username and password");
      return;
    }
    await dispatch(loginUser({ username: username.trim(), password, rememberMe }));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <div ref={loginRootRef} className="min-h-screen flex bg-slate-50 dark:bg-slate-950 transition-colors duration-300 overflow-hidden font-sans">
      {/* Fullscreen Centered Hamster Loading during authentication */}
      {isLoading   && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 pointer-events-auto">
          <Hamster />
          <h1 className="animated-mt-4 text-lg font-semibold text-blue-600 dark:text-slate-200text ">One Sec...</h1>
        </div>
      )}

      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Left Panel - Centered Branding / Festival Panel */}
      <div 
        className={`hidden lg:flex lg:w-3/5 relative overflow-hidden items-center justify-center p-12 xl:p-16 transition-colors duration-700 ${
          festival 
            ? `${festival.colors.bg}` 
            : 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 dark:from-slate-950 dark:via-blue-950 dark:to-slate-950'
        }`}
      >
        {/* Ambient Glow Elements */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className={`absolute top-0 right-0 w-[600px] h-[600px] rounded-full -translate-y-1/3 translate-x-1/3 blur-3xl ${
            festival ? (festival.colors.glow || 'bg-white/10') : 'bg-white/10 dark:bg-blue-500/10'
          }`} />
          <div className={`absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full translate-y-1/3 -translate-x-1/3 blur-3xl ${
            festival ? (festival.colors.glow || 'bg-white/10') : 'bg-indigo-400/10 dark:bg-indigo-600/10'
          }`} />

          {/* Minimalist Grid Pattern Overlay */}
          <div 
            className="absolute inset-0 opacity-[0.035] dark:opacity-[0.045]"
            style={{ 
              backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', 
              backgroundSize: '36px 36px' 
            }} 
          />
        </div>

        {/* Content Container - Clean & Centered */}
        <div className="relative z-10 w-full max-w-lg text-center flex flex-col items-center justify-center">
          {/* OCS Logo with crisp white background badge */}
          <div className="mb-8 p-3 sm:p-3.5 px-6 sm:px-7 rounded-2xl bg-white shadow-xl shadow-blue-950/20 border border-white/80 inline-flex items-center justify-center transition-all duration-300 hover:scale-105 hover:shadow-2xl">
            <img
              src="/logo.png"
              alt="OCS Logo"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </div>

          {festival ? (
            <>
              {/* Festival Date Pill */}
              <div className="flex items-center gap-2.5 mb-6 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 shadow-sm">
                <Calendar size={15} className="text-white/90" />
                <span className="text-xs font-semibold text-white tracking-wide uppercase">
                  {getFestivalDateString(festival)}
                </span>
              </div>

              {/* Festival Wish */}
              <h1 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight mb-4 tracking-tight drop-shadow-sm">
                {festival.wish}
              </h1>

              {/* Subtitle / Description */}
              <p className={`text-base xl:text-lg leading-relaxed max-w-md mb-8 ${festival.colors.accent || 'text-white/90'}`}>
                {festival.subWish || "Centralized business operations, pipeline management, client tracking, and internal team workflows."}
              </p>

              {/* Festival Icons Showcase */}
              {festival.icons && festival.icons.length > 0 && (
                <div className="flex items-center justify-center gap-4">
                  {festival.icons.map((iconName, index) => {
                    const IconComponent = LucideIcons[iconName];
                    return IconComponent ? (
                      <div 
                        key={index} 
                        className="w-13 h-13 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-lg animate-float"
                        style={{ animationDelay: `${index * 0.4}s` }}
                      >
                        <IconComponent size={26} />
                      </div>
                    ) : null;
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="w-full flex flex-col items-center max-w-lg mx-auto text-center px-2">
              {/* Inspiration Pill */}
              {/* <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-6 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-blue-200" />
                <span className="text-[11px] font-semibold text-white tracking-widest uppercase">
                  Daily Inspiration
                </span>
              </div> */}

              {/* Aesthetic Glass Quote Card */}
              <div className="relative group w-full p-8 sm:p-10 rounded-3xl bg-white/[0.08] backdrop-blur-xl border border-white/15 shadow-2xl transition-all duration-300 hover:border-white/25">
                {/* Decorative Quotation Icon */}
                <Quote className="absolute -top-3.5 -left-2.5 w-10 h-10 text-white/15 pointer-events-none rotate-180" />
                
                {/* Quote Text */}
                <blockquote className="relative z-10 text-lg sm:text-xl xl:text-2xl font-light text-white leading-relaxed tracking-wide drop-shadow-xs italic font-serif">
                  “{dailyQuote.quote}”
                </blockquote>

                {/* Author Citation & Refresh Action */}
                <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-left min-w-0">
                    <span className="w-4 h-[2px] bg-blue-300/60 rounded-full shrink-0" />
                    <cite className="text-sm sm:text-base font-medium not-italic text-blue-100/90 tracking-wide truncate">
                      {dailyQuote.author}
                    </cite>
                  </div>

                  <button
                    type="button"
                    onClick={() => fetchQuote(true)}
                    disabled={isLoadingQuote}
                    title="Get another quote"
                    className="shrink-0 p-2 rounded-xl text-white/70 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingQuote ? 'animate-spin text-blue-200' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Sign In Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-white dark:bg-slate-900 z-10 relative">
        {/* Top Bar with Theme Toggle */}
        <div className="flex justify-between items-center w-full max-w-md mx-auto">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2.5">
            <div className="p-1.5 px-3 rounded-xl bg-white shadow-xs border border-slate-200/80 dark:border-slate-700">
              <img src="/logo.png" alt="Subsync Logo" className="h-6 w-auto object-contain" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Internal</span>
          </div>
          <div className="hidden lg:block" />

          {/* Minimalist Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-200 cursor-pointer active:scale-95"
          >
            {isDark ? <Sun size={17} /> : <Ghost size={17} />}
          </button>
        </div>

        {/* Center Form Container */}
        <div className="w-full max-w-md mx-auto my-auto py-8">
          {/* Festival Theme Pill on Right Panel */}
          {festival && (
            <div className="mb-5 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
              <Sparkles size={13} className="text-amber-500" />
              <span>{festival.name} Theme Active</span>
            </div>
          )}

          {/* Headline */}
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
              Sign In
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Enter your credentials to access your dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 bg-red-50 dark:bg-red-950/30 border-l-4 border-red-500 rounded-r-xl text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
              <div className="font-medium leading-relaxed">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Input */}
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Username
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                  <User size={18} />
                </div>
                <input
                  id="username"
                  type="text"
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl
                           text-slate-900 dark:text-white placeholder-slate-400 text-sm
                           focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:outline-none transition-all"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                  <Lock size={18} />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-12 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl
                           text-slate-900 dark:text-white placeholder-slate-400 text-sm
                           focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:outline-none transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2.5 cursor-pointer group select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 accent-blue-600 
                           focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer shadow-sm"
                />
                <span className="text-xs text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">
                  Keep me logged in
                  {isPWA() && (
                    <span className="ml-1 text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                      (Mobile app)
                    </span>
                  )}
                </span>
              </label>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3.5 px-4 font-semibold text-sm rounded-xl text-white shadow-md active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer ${
                festival && festival.colors.button
                  ? festival.colors.button
                  : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25'
              }`}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={16} className="text-white/80" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Minimal Footer */}
        <div className="w-full max-w-md mx-auto pt-6 border-t border-slate-100 dark:border-slate-800/80 text-center">
          <p className="text-slate-400 dark:text-slate-500 text-xs flex items-center justify-center gap-1.5">
            &copy; {new Date().getFullYear()} OCS BOP • Internal Operations Platform
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
