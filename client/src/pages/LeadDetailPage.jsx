import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckSquare,
  Clock,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { leadsApi } from '../api/leadsApi';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../hooks/useToast';
import { AdminLayout } from '../layouts/AdminLayout';
import { LEAD_STATUSES } from '../utils/constants';
import { formatDateTime, isOverdueDate } from '../utils/formatters';

export const LeadDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [followUpTitle, setFollowUpTitle] = useState('');
  const [followUpDueDate, setFollowUpDueDate] = useState('');
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingLead, setDeletingLead] = useState(false);

  const fetchLead = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await leadsApi.getLeadById(id);
      setLead(data.lead);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load lead details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  const handleStatusChange = async (nextStatus) => {
    if (!lead || lead.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      const data = await leadsApi.updateLead(lead._id, { status: nextStatus });
      setLead(data.lead);
      toast.success(`Status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update lead status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    const trimmed = noteContent.trim();
    if (!trimmed) return;

    setSavingNote(true);
    try {
      const data = await leadsApi.addNote(lead._id, trimmed);
      setLead(data.lead);
      setNoteContent('');
      toast.success('Note added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to add note.'));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      const data = await leadsApi.deleteNote(lead._id, noteId);
      setLead(data.lead);
      toast.success('Note deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete note.'));
    }
  };

  const handleAddFollowUp = async (e) => {
    e.preventDefault();
    const trimmed = followUpTitle.trim();
    if (!trimmed || !followUpDueDate) return;

    setSavingFollowUp(true);
    try {
      const data = await leadsApi.addFollowUp(lead._id, {
        title: trimmed,
        dueDate: new Date(followUpDueDate).toISOString(),
      });
      setLead(data.lead);
      setFollowUpTitle('');
      setFollowUpDueDate('');
      toast.success('Follow-up scheduled.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to schedule follow-up.'));
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleToggleFollowUp = async (followUp) => {
    try {
      const data = await leadsApi.updateFollowUp(lead._id, followUp._id, {
        completed: !followUp.completed,
      });
      setLead(data.lead);
      toast.success(
        !followUp.completed ? 'Follow-up marked complete.' : 'Follow-up reopened.'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update follow-up.'));
    }
  };

  const handleDeleteLead = async () => {
    setDeletingLead(true);
    try {
      await leadsApi.deleteLead(lead._id);
      toast.success('Lead deleted.');
      navigate('/leads', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete lead.'));
      setDeletingLead(false);
    }
  };

  return (
    <AdminLayout
      title={lead ? lead.name : 'Lead Details'}
      actions={
        <Link
          to="/leads"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Leads
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading lead..." />
      ) : error || !lead ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-200 bg-white p-5 dark:border-rose-900 dark:bg-slate-900 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{error || 'Lead not found.'}</p>
          </div>
          <Link
            to="/leads"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Return to Leads
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header & Status Bar */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {lead.name}
                  </h2>
                  <StatusBadge status={lead.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Source: <span className="font-medium text-slate-700 dark:text-slate-200">{lead.source}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="detail-status" className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Status:
                </label>
                <select
                  id="detail-status"
                  value={lead.status}
                  disabled={updatingStatus}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-slate-400 dark:focus:ring-slate-400"
                >
                  {LEAD_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left Column: Contact Info & Timestamps */}
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Contact Information
                </h3>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-slate-400 dark:text-slate-500">Email</dt>
                      <dd className="break-all font-medium text-slate-900 dark:text-slate-100">
                        {lead.email}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-slate-400 dark:text-slate-500">Phone</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {lead.phone || '—'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-slate-400 dark:text-slate-500">Company</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {lead.company || '—'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-slate-400 dark:text-slate-500">Initial Inquiry</dt>
                      <dd className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                        {lead.message || 'No message provided.'}
                      </dd>
                    </div>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Activity Timestamps
                </h3>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(lead.createdAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(lead.updatedAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Last Contacted</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(lead.lastContactedAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Converted</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(lead.convertedAt)}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            {/* Right Column: Notes & Follow-Ups */}
            <div className="space-y-6 lg:col-span-2">
              {/* Follow-ups */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  <CalendarClock className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  Follow-ups ({lead.followUps?.length || 0})
                </h3>

                <form
                  onSubmit={handleAddFollowUp}
                  className="mb-5 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    value={followUpTitle}
                    onChange={(e) => setFollowUpTitle(e.target.value)}
                    placeholder="Follow-up task (e.g., Send proposal)..."
                    aria-label="Follow-up title"
                    required
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400"
                  />
                  <input
                    type="datetime-local"
                    value={followUpDueDate}
                    onChange={(e) => setFollowUpDueDate(e.target.value)}
                    aria-label="Follow-up due date"
                    required
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={savingFollowUp}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {savingFollowUp ? 'Adding...' : 'Schedule'}
                  </button>
                </form>

                {lead.followUps?.length ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lead.followUps.map((fu) => {
                      const overdue = isOverdueDate(fu.dueDate, fu.completed);
                      return (
                        <li
                          key={fu._id}
                          className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleFollowUp(fu)}
                            className="flex items-start gap-3 text-left"
                          >
                            {fu.completed ? (
                              <CheckSquare
                                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-5 w-5 shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                aria-hidden="true"
                              />
                            )}
                            <div>
                              <p
                                className={`text-sm font-medium ${
                                  fu.completed
                                    ? 'text-slate-400 line-through dark:text-slate-500'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {fu.title}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Due {formatDateTime(fu.dueDate)}
                                {fu.completed && fu.completedAt
                                  ? ` · Completed ${formatDateTime(fu.completedAt)}`
                                  : ''}
                              </p>
                            </div>
                          </button>
                          {overdue ? (
                            <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800">
                              Overdue
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No follow-ups scheduled yet.
                  </p>
                )}
              </section>

              {/* Notes */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Notes ({lead.notes?.length || 0})
                </h3>

                <form onSubmit={handleAddNote} className="mb-5 space-y-2.5">
                  <textarea
                    rows={3}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Add a call summary, qualification note, or next step..."
                    aria-label="New note"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingNote || !noteContent.trim()}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                    >
                      {savingNote ? 'Saving...' : 'Add Note'}
                    </button>
                  </div>
                </form>

                {lead.notes?.length ? (
                  <ul className="space-y-3">
                    {[...lead.notes].reverse().map((note) => (
                      <li
                        key={note._id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
                            {note.content}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note._id)}
                            aria-label="Delete note"
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                          {formatDateTime(note.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No notes added yet.</p>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete lead"
        description={
          lead
            ? `Are you sure you want to permanently delete ${lead.name}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete lead"
        loading={deletingLead}
        onConfirm={handleDeleteLead}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </AdminLayout>
  );
};
