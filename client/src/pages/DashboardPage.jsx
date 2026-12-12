import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi } from '../api/analyticsApi';
import { getApiErrorMessage } from '../api/client';
import { leadsApi } from '../api/leadsApi';
import { EmptyState } from '../components/EmptyState';
import { KpiCard } from '../components/KpiCard';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';
import { AdminLayout } from '../layouts/AdminLayout';
import { formatDate } from '../utils/formatters';

export const DashboardPage = () => {
  const [summary, setSummary] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, leadsRes] = await Promise.all([
        analyticsApi.getSummary(),
        leadsApi.listLeads({ limit: 5, sort: 'newest' }),
      ]);
      setSummary(analyticsRes.summary);
      setRecentLeads(leadsRes.leads || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <AdminLayout
      title="Overview"
      actions={
        <Link
          to="/leads"
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Manage Leads
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading analytics..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-200 bg-white p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3 text-rose-700">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Row */}
          <section
            aria-label="Lead metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiCard
              title="Total Leads"
              value={summary?.totalLeads ?? 0}
              subtitle="All captured inquiries"
              icon={Users}
              accent="slate"
            />
            <KpiCard
              title="New Leads"
              value={summary?.statusCounts?.New ?? 0}
              subtitle="Awaiting first contact"
              icon={Sparkles}
              accent="sky"
            />
            <KpiCard
              title="Contacted"
              value={summary?.statusCounts?.Contacted ?? 0}
              subtitle="Active conversations"
              icon={MessageSquare}
              accent="amber"
            />
            <KpiCard
              title="Converted"
              value={summary?.statusCounts?.Converted ?? 0}
              subtitle={`${summary?.conversionRate ?? 0}% conversion rate`}
              icon={CheckCircle2}
              accent="emerald"
            />
          </section>

          {/* Chart & Upcoming Follow-ups */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Leads by Source
                  </h2>
                  <p className="text-xs text-slate-500">
                    Distribution across capture channels
                  </p>
                </div>
              </div>

              {summary?.sourceBreakdown?.length ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.sourceBreakdown}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="source"
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Leads"
                        fill="#0f172a"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={48}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No source data yet"
                  description="Captured leads will appear here broken down by source."
                />
              )}
            </section>

            {/* Upcoming Follow-ups */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Upcoming Follow-ups
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pending tasks sorted by due date
                  </p>
                </div>
                <CalendarClock
                  className="h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
              </div>

              {summary?.upcomingFollowUps?.length ? (
                <ul className="divide-y divide-slate-100">
                  {summary.upcomingFollowUps.map((item) => (
                    <li key={item.followUpId} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        to={`/leads/${item.leadId}`}
                        className="group block rounded-lg p-1.5 -mx-1.5 hover:bg-slate-50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900 group-hover:underline">
                            {item.title}
                          </p>
                          {item.overdue ? (
                            <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                              Overdue
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.leadName} · Due {formatDate(item.dueDate)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-slate-500">
                  No pending follow-ups.
                </p>
              )}
            </section>
          </div>

          {/* Recent Leads */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Leads
                </h2>
                <p className="text-xs text-slate-500">Latest 5 inquiries</p>
              </div>
              <Link
                to="/leads"
                className="text-sm font-medium text-slate-700 hover:text-slate-900 hover:underline"
              >
                View all →
              </Link>
            </div>

            {recentLeads.length ? (
              <div className="divide-y divide-slate-100">
                {recentLeads.map((lead) => (
                  <Link
                    key={lead._id}
                    to={`/leads/${lead._id}`}
                    className="flex flex-col justify-between gap-2 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:px-2 sm:-mx-2 sm:rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {lead.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {lead.email} · {lead.source}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={lead.status} />
                      <span className="text-xs text-slate-400">
                        {formatDate(lead.createdAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">
                No leads captured yet.
              </p>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
};
