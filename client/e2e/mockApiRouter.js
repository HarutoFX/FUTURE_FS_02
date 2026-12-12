/**
 * Stateful in-memory API handler for offline Playwright E2E verification
 * when live MongoDB Atlas credentials (server/.env) are not configured.
 */
export const attachOfflineApi = async (page) => {
  const state = {
    authenticated: false,
    admin: {
      id: 'admin-1',
      name: 'Alex Morgan',
      email: 'admin@pulsecrm.test',
      role: 'admin',
    },
    leads: Array.from({ length: 17 }, (_, i) => {
      const idx = i + 1;
      const statuses = ['New', 'Contacted', 'Converted'];
      const sources = ['Website Form', 'Contact Page', 'Landing Page', 'Referral'];
      const status = statuses[i % 3];
      const source = sources[i % 4];
      const created = new Date(Date.now() - idx * 86400000).toISOString();
      return {
        _id: `lead-${idx}`,
        name: idx === 1 ? 'Elena Vance' : `Client Lead ${idx}`,
        email: idx === 1 ? 'elena@vance.io' : `lead${idx}@company.test`,
        phone: '+1 555 0100',
        company: idx === 1 ? 'Vance Labs' : `Company ${idx}`,
        source,
        message: 'Looking for a CRM rollout.',
        status,
        lastContactedAt: status !== 'New' ? created : null,
        convertedAt: status === 'Converted' ? created : null,
        notes:
          idx === 1
            ? [
                {
                  _id: 'note-1',
                  content: 'Initial discovery call completed.',
                  createdAt: created,
                },
              ]
            : [],
        followUps:
          idx === 1
            ? [
                {
                  _id: 'fu-overdue',
                  title: 'Send revised pricing',
                  dueDate: new Date(Date.now() - 86400000 * 2).toISOString(),
                  completed: false,
                  completedAt: null,
                },
              ]
            : [],
        createdAt: created,
        updatedAt: created,
      };
    }),
  };

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const method = req.method();
    const body = req.postDataJSON?.() || {};

    const json = (status, data) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(data),
      });

    // Public endpoints
    if (path === '/auth/login' && method === 'POST') {
      if (
        body.email === 'admin@pulsecrm.test' &&
        body.password === 'AdminPass123!'
      ) {
        state.authenticated = true;
        return json(200, { success: true, admin: state.admin });
      }
      return json(401, { success: false, message: 'Invalid email or password' });
    }

    if (path === '/leads' && method === 'POST') {
      if (!body.name || body.name.trim().length < 2 || !body.email?.includes('@')) {
        return json(400, { success: false, message: 'Validation failed' });
      }
      const now = new Date().toISOString();
      const created = {
        _id: `lead-${Date.now()}`,
        name: body.name,
        email: body.email,
        phone: body.phone || '',
        company: body.company || '',
        source: body.source || 'Website Form',
        message: body.message || '',
        status: 'New',
        lastContactedAt: null,
        convertedAt: null,
        notes: [],
        followUps: [],
        createdAt: now,
        updatedAt: now,
      };
      state.leads.unshift(created);
      return json(201, {
        success: true,
        message: 'Lead submitted successfully',
        lead: created,
      });
    }

    // Protected endpoints
    if (!state.authenticated) {
      return json(401, {
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    if (path === '/auth/me' && method === 'GET') {
      return json(200, { success: true, admin: state.admin });
    }

    if (path === '/auth/logout' && method === 'POST') {
      state.authenticated = false;
      return json(200, { success: true, message: 'Logged out successfully' });
    }

    if (path === '/analytics/summary' && method === 'GET') {
      const statusCounts = { New: 0, Contacted: 0, Converted: 0 };
      const sourceMap = {};
      const upcomingFollowUps = [];
      const now = Date.now();

      for (const lead of state.leads) {
        statusCounts[lead.status] = (statusCounts[lead.status] || 0) + 1;
        sourceMap[lead.source] = (sourceMap[lead.source] || 0) + 1;
        for (const fu of lead.followUps) {
          if (!fu.completed) {
            upcomingFollowUps.push({
              leadId: lead._id,
              leadName: lead.name,
              leadEmail: lead.email,
              followUpId: fu._id,
              title: fu.title,
              dueDate: fu.dueDate,
              overdue: new Date(fu.dueDate).getTime() < now,
            });
          }
        }
      }

      const totalLeads = state.leads.length;
      const conversionRate = totalLeads
        ? Number(((statusCounts.Converted / totalLeads) * 100).toFixed(1))
        : 0;

      return json(200, {
        success: true,
        summary: {
          totalLeads,
          statusCounts,
          conversionRate,
          sourceBreakdown: Object.entries(sourceMap).map(([source, count]) => ({
            source,
            count,
          })),
          upcomingFollowUps,
        },
      });
    }

    if (path === '/leads' && method === 'GET') {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      const status = url.searchParams.get('status') || '';
      const source = url.searchParams.get('source') || '';
      const sort = url.searchParams.get('sort') || 'newest';
      const page = Number(url.searchParams.get('page') || 1);
      const limit = Number(url.searchParams.get('limit') || 15);

      let filtered = state.leads.filter((l) => {
        if (status && l.status !== status) return false;
        if (source && l.source !== source) return false;
        if (
          q &&
          !l.name.toLowerCase().includes(q) &&
          !l.email.toLowerCase().includes(q) &&
          !(l.company || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });

      filtered = [...filtered].sort((a, b) =>
        sort === 'oldest'
          ? new Date(a.createdAt) - new Date(b.createdAt)
          : new Date(b.createdAt) - new Date(a.createdAt)
      );

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const paged = filtered.slice((page - 1) * limit, page * limit);

      return json(200, {
        success: true,
        leads: paged,
        pagination: { total, page, limit, totalPages },
      });
    }

    const leadMatch = path.match(/^\/leads\/([^/]+)$/);
    if (leadMatch) {
      const leadId = leadMatch[1];
      const idx = state.leads.findIndex((l) => l._id === leadId);
      if (idx === -1) return json(404, { success: false, message: 'Lead not found' });

      if (method === 'GET') {
        return json(200, { success: true, lead: state.leads[idx] });
      }
      if (method === 'PATCH') {
        const now = new Date().toISOString();
        const lead = state.leads[idx];
        Object.assign(lead, body, { updatedAt: now });
        if (body.status === 'Contacted') {
          lead.lastContactedAt = now;
          lead.convertedAt = null;
        } else if (body.status === 'Converted') {
          lead.convertedAt = lead.convertedAt || now;
          lead.lastContactedAt = lead.lastContactedAt || now;
        }
        return json(200, { success: true, lead });
      }
      if (method === 'DELETE') {
        state.leads.splice(idx, 1);
        return json(200, { success: true, message: 'Lead deleted successfully' });
      }
    }

    const noteAddMatch = path.match(/^\/leads\/([^/]+)\/notes$/);
    if (noteAddMatch && method === 'POST') {
      const lead = state.leads.find((l) => l._id === noteAddMatch[1]);
      if (!lead) return json(404, { success: false, message: 'Lead not found' });
      lead.notes.push({
        _id: `note-${Date.now()}`,
        content: body.content,
        createdAt: new Date().toISOString(),
      });
      return json(201, { success: true, lead });
    }

    const noteDelMatch = path.match(/^\/leads\/([^/]+)\/notes\/([^/]+)$/);
    if (noteDelMatch && method === 'DELETE') {
      const lead = state.leads.find((l) => l._id === noteDelMatch[1]);
      if (!lead) return json(404, { success: false, message: 'Lead not found' });
      lead.notes = lead.notes.filter((n) => n._id !== noteDelMatch[2]);
      return json(200, { success: true, lead });
    }

    const fuAddMatch = path.match(/^\/leads\/([^/]+)\/follow-ups$/);
    if (fuAddMatch && method === 'POST') {
      const lead = state.leads.find((l) => l._id === fuAddMatch[1]);
      if (!lead) return json(404, { success: false, message: 'Lead not found' });
      lead.followUps.push({
        _id: `fu-${Date.now()}`,
        title: body.title,
        dueDate: body.dueDate,
        completed: false,
        completedAt: null,
      });
      return json(201, { success: true, lead });
    }

    const fuPatchMatch = path.match(/^\/leads\/([^/]+)\/follow-ups\/([^/]+)$/);
    if (fuPatchMatch && method === 'PATCH') {
      const lead = state.leads.find((l) => l._id === fuPatchMatch[1]);
      if (!lead) return json(404, { success: false, message: 'Lead not found' });
      const fu = lead.followUps.find((f) => f._id === fuPatchMatch[2]);
      if (!fu) return json(404, { success: false, message: 'Follow-up not found' });
      if (body.completed !== undefined) {
        fu.completed = body.completed;
        fu.completedAt = body.completed ? new Date().toISOString() : null;
      }
      return json(200, { success: true, lead });
    }

    return json(404, { success: false, message: 'Route not found' });
  });

  return state;
};
