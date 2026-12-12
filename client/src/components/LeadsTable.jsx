import { ArrowUpRight, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEAD_STATUSES } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

export const LeadsTable = ({
  leads,
  updatingId,
  onStatusChange,
  onRequestDelete,
}) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">
                Lead
              </th>
              <th scope="col" className="px-5 py-3.5">
                Source
              </th>
              <th scope="col" className="px-5 py-3.5">
                Status
              </th>
              <th scope="col" className="px-5 py-3.5">
                Created
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {leads.map((lead) => (
              <tr
                key={lead._id}
                className="transition-colors hover:bg-slate-50/80"
              >
                <td className="px-5 py-4">
                  <Link
                    to={`/leads/${lead._id}`}
                    className="font-medium text-slate-900 hover:text-slate-700 hover:underline"
                  >
                    {lead.name}
                  </Link>
                  <p className="text-xs text-slate-500">{lead.email}</p>
                  {lead.company ? (
                    <p className="text-xs text-slate-400">{lead.company}</p>
                  ) : null}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                  {lead.source}
                </td>
                <td className="whitespace-nowrap px-5 py-4">
                  <select
                    value={lead.status}
                    disabled={updatingId === lead._id}
                    onChange={(e) => onStatusChange(lead._id, e.target.value)}
                    aria-label={`Change status for ${lead.name}`}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:opacity-50"
                  >
                    {LEAD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                  {formatDate(lead.createdAt)}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      to={`/leads/${lead._id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      View
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(lead)}
                      aria-label={`Delete ${lead.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-200 md:hidden">
        {leads.map((lead) => (
          <div key={lead._id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link
                  to={`/leads/${lead._id}`}
                  className="text-sm font-semibold text-slate-900 hover:underline"
                >
                  {lead.name}
                </Link>
                <p className="text-xs text-slate-500">{lead.email}</p>
              </div>
              <StatusBadge status={lead.status} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>{lead.source}</span>
              <span>{formatDate(lead.createdAt)}</span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <select
                value={lead.status}
                disabled={updatingId === lead._id}
                onChange={(e) => onStatusChange(lead._id, e.target.value)}
                aria-label={`Change status for ${lead.name}`}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <Link
                  to={`/leads/${lead._id}`}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open
                </Link>
                <button
                  type="button"
                  onClick={() => onRequestDelete(lead)}
                  aria-label={`Delete ${lead.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
