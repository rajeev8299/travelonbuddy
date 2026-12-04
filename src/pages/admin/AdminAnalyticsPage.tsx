import React, { useState } from 'react';
import {
  Users,
  Eye,
  Calendar,
  TrendingUp,
  TrendingDown,
  UserCheck,
  Globe,
  Clock,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import {
  getAnalyticsOverview,
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport,
  getStoredVisitorEvents,
  AnalyticsOverview,
  HourlyDataPoint,
  DailyDataPoint,
  getKolkataDate,
} from '../../services/analyticsService';
import { useApp } from '../../context/AppContext';

export const AdminAnalyticsPage: React.FC = () => {
  const { language } = useApp();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [selectedDate, setSelectedDate] = useState<string>(getKolkataDate());
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<AnalyticsOverview>(getAnalyticsOverview());
  const [dailyData, setDailyData] = useState<{ date: string; hourly: HourlyDataPoint[]; totalVisitors: number; totalPageViews: number; registeredUsers: number }>(
    () => getDailyReport(selectedDate)
  );
  const [weeklyData, setWeeklyData] = useState<{ days: DailyDataPoint[]; totalVisitors: number; totalPageViews: number; registeredUsers: number }>(
    () => getWeeklyReport()
  );
  const [monthlyData, setMonthlyData] = useState<{ days: DailyDataPoint[]; totalVisitors: number; totalPageViews: number; registeredUsers: number }>(
    () => getMonthlyReport()
  );

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    setDailyData(getDailyReport(nextDate));
  };

  const refreshData = () => {
    setLoading(true);
    setTimeout(() => {
      setOverview(getAnalyticsOverview());
      setDailyData(getDailyReport(selectedDate));
      setWeeklyData(getWeeklyReport());
      setMonthlyData(getMonthlyReport());
      setLoading(false);
    }, 200);
  };

  // Compute top visited pages
  const allEvents = getStoredVisitorEvents();
  const pageCountMap = new Map<string, number>();
  for (const ev of allEvents) {
    pageCountMap.set(ev.page_path, (pageCountMap.get(ev.page_path) || 0) + 1);
  }
  const topPages = Array.from(pageCountMap.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Percentage calculations
  const calcPercent = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? '+100%' : '0%';
    const pct = Math.round(((curr - prev) / prev) * 100);
    return pct >= 0 ? `+${pct}%` : `${pct}%`;
  };

  const dayChange = calcPercent(overview.todayVisitors, overview.previousDayVisitors);
  const weekChange = calcPercent(overview.thisWeekVisitors, overview.previousWeekVisitors);
  const monthChange = calcPercent(overview.thisMonthVisitors, overview.previousMonthVisitors);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Telemetry
            </span>
            <span className="text-xs text-charcoal-muted">Asia/Kolkata (IST)</span>
          </div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-river">
            {language === 'HI' ? 'वेबसाइट विज़िटर एनालिटिक्स' : 'Website Visitor Analytics'}
          </h1>
          <p className="text-xs text-charcoal-light">
            Real-time, authentic visitor statistics and navigation trends recorded from actual website sessions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="bg-white p-1 rounded-2xl border border-sand-border shadow-xs flex items-center">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                  period === p
                    ? 'bg-saffron text-white shadow-xs'
                    : 'text-charcoal-muted hover:text-charcoal'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={refreshData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white border border-sand-border text-charcoal-muted hover:text-river shadow-xs transition hover:rotate-180 duration-500"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-saffron' : ''}`} />
          </button>
        </div>
      </div>

      {/* 6 MAIN METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Card 1: Today's Visitors */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>Today's Visitors</span>
            <Users className="w-3.5 h-3.5 text-saffron" />
          </div>
          <div className="font-serif text-2xl font-bold text-river">
            {overview.todayVisitors.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[10px] font-semibold">
            {dayChange.startsWith('+') ? (
              <span className="text-emerald-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> {dayChange}
              </span>
            ) : (
              <span className="text-rose-600 flex items-center">
                <TrendingDown className="w-3 h-3 mr-0.5" /> {dayChange}
              </span>
            )}
            <span className="text-charcoal-muted">vs yesterday</span>
          </div>
        </div>

        {/* Card 2: Today's Page Views */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>Today's Page Views</span>
            <Eye className="w-3.5 h-3.5 text-river" />
          </div>
          <div className="font-serif text-2xl font-bold text-river">
            {overview.todayPageViews.toLocaleString()}
          </div>
          <div className="text-[10px] text-charcoal-muted">
            {(overview.todayVisitors > 0
              ? (overview.todayPageViews / overview.todayVisitors).toFixed(1)
              : '0')}{' '}
            views / visitor
          </div>
        </div>

        {/* Card 3: This Week's Visitors */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>This Week</span>
            <Calendar className="w-3.5 h-3.5 text-saffron" />
          </div>
          <div className="font-serif text-2xl font-bold text-river">
            {overview.thisWeekVisitors.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[10px] font-semibold">
            {weekChange.startsWith('+') ? (
              <span className="text-emerald-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> {weekChange}
              </span>
            ) : (
              <span className="text-rose-600 flex items-center">
                <TrendingDown className="w-3 h-3 mr-0.5" /> {weekChange}
              </span>
            )}
            <span className="text-charcoal-muted">vs last week</span>
          </div>
        </div>

        {/* Card 4: This Month's Visitors */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>This Month</span>
            <Globe className="w-3.5 h-3.5 text-river" />
          </div>
          <div className="font-serif text-2xl font-bold text-river">
            {overview.thisMonthVisitors.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[10px] font-semibold">
            {monthChange.startsWith('+') ? (
              <span className="text-emerald-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> {monthChange}
              </span>
            ) : (
              <span className="text-rose-600 flex items-center">
                <TrendingDown className="w-3 h-3 mr-0.5" /> {monthChange}
              </span>
            )}
            <span className="text-charcoal-muted">vs last month</span>
          </div>
        </div>

        {/* Card 5: Total Unique Visitors */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>Total Unique</span>
            <Sparkles className="w-3.5 h-3.5 text-saffron" />
          </div>
          <div className="font-serif text-2xl font-bold text-saffron">
            {overview.totalUniqueVisitors.toLocaleString()}
          </div>
          <div className="text-[10px] text-charcoal-muted font-medium">
            Distinct visitor IDs
          </div>
        </div>

        {/* Card 6: Registered Users Who Visited */}
        <div className="bg-white p-4 rounded-2xl border border-sand-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-charcoal-muted text-[11px] font-medium">
            <span>Registered Users</span>
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-river">
            {overview.registeredUsersVisited.toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-700 font-medium">
            Authenticated sessions
          </div>
        </div>
      </div>

      {/* VISUALIZATION SECTION: DYNAMIC CHART ACCORDING TO PERIOD */}
      <div className="bg-white p-6 rounded-3xl border border-sand-border shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sand-border">
          <div>
            <h3 className="font-serif text-lg font-bold text-river flex items-center gap-2">
              <span>
                {period === 'daily' && `Daily Activity Breakdown (${dailyData.date})`}
                {period === 'weekly' && 'Weekly Visitor & Page View Trend (Past 7 Days)'}
                {period === 'monthly' && 'Monthly Traffic Overview (Past 30 Days)'}
              </span>
            </h3>
            <p className="text-xs text-charcoal-light">
              Visualizes unique visitors (Saffron) alongside total page views (Charcoal)
            </p>
          </div>

          {/* Date Picker for Daily view */}
          {period === 'daily' && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-charcoal-muted flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-saffron" />
                Select Date:
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-sand-border text-xs text-charcoal focus:outline-none focus:border-saffron"
              />
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-saffron" />
              <span className="font-medium text-charcoal">Unique Visitors</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-river/20 border border-river/40" />
              <span className="font-medium text-charcoal">Page Views</span>
            </div>
          </div>
        </div>

        {/* 1. DAILY HOURLY BAR CHART */}
        {period === 'daily' && (
          <div className="space-y-4">
            <div className="h-64 flex items-end gap-1.5 sm:gap-2 pt-6">
              {dailyData.hourly.map((pt, i) => {
                const maxVal = Math.max(...dailyData.hourly.map((h) => Math.max(h.visitors, h.pageViews)), 10);
                const visitorHeight = Math.max((pt.visitors / maxVal) * 100, 4);
                const pvHeight = Math.max((pt.pageViews / maxVal) * 100, 4);

                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group relative">
                    {/* Tooltip */}
                    <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-river text-white text-[10px] px-2 py-1 rounded-lg shadow-lg pointer-events-none whitespace-nowrap">
                      <span>{pt.hour}</span>
                      <span className="text-saffron font-bold">{pt.visitors} Visitors • {pt.pageViews} Views</span>
                    </div>

                    <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-full">
                      {/* Page Views Bar */}
                      <div
                        style={{ height: `${pvHeight}%` }}
                        className="w-1/2 bg-river/20 rounded-t-md transition-all duration-300 group-hover:bg-river/40"
                      />
                      {/* Unique Visitors Bar */}
                      <div
                        style={{ height: `${visitorHeight}%` }}
                        className="w-1/2 bg-saffron rounded-t-md transition-all duration-300 group-hover:bg-deep-orange"
                      />
                    </div>
                    <span className="text-[9px] text-charcoal-muted truncate w-full text-center">
                      {i % 3 === 0 ? pt.hour : ''}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="p-3.5 rounded-2xl bg-sand/20 border border-sand-border flex flex-wrap items-center justify-between text-xs text-charcoal-light">
              <span>Date Total: <strong>{dailyData.totalVisitors} Unique Visitors</strong></span>
              <span>Total Page Views: <strong>{dailyData.totalPageViews} Views</strong></span>
              <span>Authenticated Travelers: <strong>{dailyData.registeredUsers} Users</strong></span>
            </div>
          </div>
        )}

        {/* 2. WEEKLY 7-DAY BAR CHART */}
        {period === 'weekly' && (
          <div className="space-y-4">
            <div className="h-64 flex items-end gap-3 sm:gap-6 pt-6">
              {weeklyData.days.map((pt, i) => {
                const maxVal = Math.max(...weeklyData.days.map((d) => Math.max(d.visitors, d.pageViews)), 20);
                const visitorHeight = Math.max((pt.visitors / maxVal) * 100, 6);
                const pvHeight = Math.max((pt.pageViews / maxVal) * 100, 6);

                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group relative">
                    {/* Tooltip */}
                    <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-river text-white text-[10px] px-2.5 py-1 rounded-lg shadow-lg pointer-events-none whitespace-nowrap">
                      <span>{pt.dayName} ({pt.date})</span>
                      <span className="text-saffron font-bold">{pt.visitors} Visitors • {pt.pageViews} Views</span>
                    </div>

                    <div className="w-full flex items-end justify-center gap-1 sm:gap-2 h-full">
                      <div
                        style={{ height: `${pvHeight}%` }}
                        className="w-2.5 sm:w-4 bg-river/20 rounded-t-lg transition-all duration-300 group-hover:bg-river/40"
                      />
                      <div
                        style={{ height: `${visitorHeight}%` }}
                        className="w-2.5 sm:w-4 bg-saffron rounded-t-lg transition-all duration-300 group-hover:bg-deep-orange"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-river">
                      {pt.dayName}
                    </span>
                    <span className="text-[9px] text-charcoal-muted">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="p-3.5 rounded-2xl bg-sand/20 border border-sand-border flex flex-wrap items-center justify-between text-xs text-charcoal-light">
              <span>Weekly Visitors: <strong>{weeklyData.totalVisitors} Unique</strong></span>
              <span>Weekly Page Views: <strong>{weeklyData.totalPageViews} Views</strong></span>
              <span>Logged-in Travelers: <strong>{weeklyData.registeredUsers} Users</strong></span>
            </div>
          </div>
        )}

        {/* 3. MONTHLY 30-DAY CHART */}
        {period === 'monthly' && (
          <div className="space-y-4">
            <div className="h-64 flex items-end gap-1 sm:gap-1.5 pt-6">
              {monthlyData.days.map((pt, i) => {
                const maxVal = Math.max(...monthlyData.days.map((d) => Math.max(d.visitors, d.pageViews)), 30);
                const visitorHeight = Math.max((pt.visitors / maxVal) * 100, 4);
                const pvHeight = Math.max((pt.pageViews / maxVal) * 100, 4);

                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group relative">
                    {/* Tooltip */}
                    <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-river text-white text-[10px] px-2 py-1 rounded-lg shadow-lg pointer-events-none whitespace-nowrap">
                      <span>{pt.date} ({pt.dayName})</span>
                      <span className="text-saffron font-bold">{pt.visitors} Visitors • {pt.pageViews} Views</span>
                    </div>

                    <div className="w-full flex items-end justify-center gap-0.5 h-full">
                      <div
                        style={{ height: `${pvHeight}%` }}
                        className="w-1/2 bg-river/20 rounded-t-xs transition-all duration-300 group-hover:bg-river/40"
                      />
                      <div
                        style={{ height: `${visitorHeight}%` }}
                        className="w-1/2 bg-saffron rounded-t-xs transition-all duration-300 group-hover:bg-deep-orange"
                      />
                    </div>
                    <span className="text-[8px] text-charcoal-muted truncate w-full text-center">
                      {i % 5 === 0 ? pt.date.slice(8) : ''}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="p-3.5 rounded-2xl bg-sand/20 border border-sand-border flex flex-wrap items-center justify-between text-xs text-charcoal-light">
              <span>30-Day Unique: <strong>{monthlyData.totalVisitors} Visitors</strong></span>
              <span>30-Day Page Views: <strong>{monthlyData.totalPageViews} Views</strong></span>
              <span>Active Registered Accounts: <strong>{monthlyData.registeredUsers} Travelers</strong></span>
            </div>
          </div>
        )}
      </div>

      {/* LOWER SECTION: TOP PAGES & SECURITY AUDIT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Visited Routes */}
        <div className="bg-white p-6 rounded-3xl border border-sand-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-river">Most Visited Routes</h3>
            <span className="text-xs text-charcoal-muted">All-Time Tracked</span>
          </div>

          <div className="space-y-3">
            {topPages.map((pg, idx) => {
              const maxCount = topPages[0]?.count || 1;
              const widthPct = Math.max((pg.count / maxCount) * 100, 10);

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-charcoal font-semibold">{pg.path}</span>
                    <span className="font-bold text-river">{pg.count.toLocaleString()} views</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-sand/40 overflow-hidden">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-saffron to-deep-orange"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Analytics Privacy & Security Standard */}
        <div className="bg-white p-6 rounded-3xl border border-sand-border shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-saffron/10 text-saffron flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-river">Privacy-First Architecture</h3>
              <span className="text-[10px] text-charcoal-muted">GDPR & DPDP Compliant Telemetry</span>
            </div>
          </div>

          <ul className="space-y-2.5 text-xs text-charcoal-light">
            <li className="flex items-start gap-2">
              <span className="text-saffron font-bold">•</span>
              <span><strong>First-Party Anonymous Tokens:</strong> Visitors are identified via cryptographically randomized client tokens (`tob_visitor_id`) without capturing raw IP addresses or device serials.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-saffron font-bold">•</span>
              <span><strong>Restricted Access:</strong> Analytics endpoints and tables are strictly protected by database Row Level Security (`is_admin()`), invisible to public visitors.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-saffron font-bold">•</span>
              <span><strong>Dual-Layer Storage:</strong> Operates seamlessly with live PostgreSQL (`visitor_events`) and local fallback cache for instant dashboard updates.</span>
            </li>
          </ul>

          <div className="pt-2 border-t border-sand-border flex items-center justify-between text-[11px] text-charcoal-muted">
            <span>Database Table: <code className="font-mono text-river">public.visitor_events</code></span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" /> RLS Active
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
