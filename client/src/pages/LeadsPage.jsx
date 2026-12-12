import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { leadsApi } from '../api/leadsApi';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LeadsTable } from '../components/LeadsTable';
import { LoadingState } from '../components/LoadingState';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { AdminLayout } from '../layouts/AdminLayout';

export const LeadsPage = () => {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await leadsApi.listLeads({
        q: debouncedSearch,
        status,
        source,
        sort,
        page,
        limit: 15,
      });
      setLeads(data.leads || []);
      setPagination(
        data.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load leads.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, source, sort, page]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleResetFilters = () => {
    setSearch('');
    setStatus('');
    setSource('');
    setSort('newest');
    setPage(1);
  };

  const handleStatusChange = async (leadId, nextStatus) => {
    setUpdatingId(leadId);
    try {
      const data = await leadsApi.updateLead(leadId, { status: nextStatus });
      setLeads((prev) =>
        prev.map((lead) => (lead._id === leadId ? data.lead : lead))
      );
      toast.success(`Lead status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status.'));
    } finally {
      setUpdatingId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await leadsApi.deleteLead(deleteTarget._id);
      toast.success(`Deleted lead "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchLeads();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete lead.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Leads"
      actions={
        <Link
          to="/contact"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          + Test Contact Form
        </Link>
      }
    >
      <div className="space-y-4">
        <SearchFilterBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          status={status}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          source={source}
          onSourceChange={(val) => {
            setSource(val);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(val) => {
            setSort(val);
            setPage(1);
          }}
          onReset={handleResetFilters}
        />

        {loading ? (
          <LoadingState label="Loading leads..." />
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-200 bg-white p-5 dark:border-rose-900 dark:bg-slate-900 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={fetchLeads}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Retry
            </button>
          </div>
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads found"
            description="Try adjusting your search or filter criteria, or submit a lead from the contact form."
            action={
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <LeadsTable
              leads={leads}
              updatingId={updatingId}
              onStatusChange={handleStatusChange}
              onRequestDelete={setDeleteTarget}
            />

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:flex-row">
              <p>
                Showing page{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {pagination.page}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {pagination.totalPages}
                </span>{' '}
                ({pagination.total} total)
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete lead"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete ${deleteTarget.name} (${deleteTarget.email})? All notes and follow-ups will be removed.`
            : ''
        }
        confirmLabel="Delete lead"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};
