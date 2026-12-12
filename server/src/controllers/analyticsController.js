import { LEAD_STATUSES, Lead } from '../models/Lead.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/analytics/summary
 * Returns CRM metrics: totals, status breakdown, conversion rate, source distribution, and pending follow-ups.
 */
export const getAnalyticsSummary = asyncHandler(async (_req, res) => {
  const now = new Date();

  const [statusAgg, sourceAgg, pendingFollowUpLeads] = await Promise.all([
    Lead.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Lead.aggregate([
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Lead.find({ 'followUps.completed': false })
      .select('name email followUps')
      .lean(),
  ]);

  const statusCounts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]));
  for (const row of statusAgg) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
  }

  const totalLeads = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
  const conversionRate =
    totalLeads > 0
      ? Number(((statusCounts.Converted / totalLeads) * 100).toFixed(1))
      : 0;

  const sourceBreakdown = sourceAgg.map((row) => ({
    source: row._id || 'Other',
    count: row.count,
  }));

  const upcomingFollowUps = [];
  for (const lead of pendingFollowUpLeads) {
    for (const fu of lead.followUps || []) {
      if (!fu.completed) {
        upcomingFollowUps.push({
          leadId: lead._id,
          leadName: lead.name,
          leadEmail: lead.email,
          followUpId: fu._id,
          title: fu.title,
          dueDate: fu.dueDate,
          overdue: new Date(fu.dueDate) < now,
        });
      }
    }
  }

  upcomingFollowUps.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  res.status(200).json({
    success: true,
    summary: {
      totalLeads,
      statusCounts,
      conversionRate,
      sourceBreakdown,
      upcomingFollowUps: upcomingFollowUps.slice(0, 10),
    },
  });
});
