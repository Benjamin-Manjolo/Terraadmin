import { useState, useEffect, useCallback } from 'react';
import { moderationAPI } from '../services/api';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  User,
  FileText,
  MapPin,
  Search,
} from 'lucide-react';

const CONTENT_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'post', label: 'Post' },
  { value: 'comment', label: 'Comment' },
  { value: 'listing', label: 'Listing' },
  { value: 'outbreak', label: 'Outbreak' },
  { value: 'user', label: 'User' },
];

const STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'resolved', label: 'Resolved' },
];

export default function ModerationPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('pending');
  const [contentType, setContentType] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (status) params.status = status;
      if (contentType) params.contentType = contentType;

      const response = await moderationAPI.list(params);
      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Failed to load moderation queue:', error);
    } finally {
      setLoading(false);
    }
  }, [status, contentType, page]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAction = async (id, action, notes = '') => {
    setActionLoading(true);
    try {
      await moderationAPI.resolve(id, { action, moderatorNotes: notes });
      setSelectedItem(null);
      loadItems();
    } catch (error) {
      console.error('Failed to take action:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (id, data) => {
    setActionLoading(true);
    try {
      await moderationAPI.update(id, data);
      setSelectedItem(null);
      loadItems();
    } catch (error) {
      console.error('Failed to update report:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const getContentTypeIcon = (type) => {
    switch (type) {
      case 'post': return <FileText className="w-4 h-4" />;
      case 'comment': return <MessageSquare className="w-4 h-4" />;
      case 'listing': return <FileText className="w-4 h-4" />;
      case 'outbreak': return <MapPin className="w-4 h-4" />;
      case 'user': return <User className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'pending': return <span className="badge-yellow">Pending</span>;
      case 'approved': return <span className="badge-green">Approved</span>;
      case 'rejected': return <span className="badge-red">Rejected</span>;
      case 'resolved': return <span className="badge-blue">Resolved</span>;
      default: return <span className="badge-gray">{s}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Moderation Queue</h1>
        <p className="text-gray-500 mt-1">Review and manage reported content from users</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          className="input w-auto"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <select
          className="input w-auto"
          value={contentType}
          onChange={(e) => { setContentType(e.target.value); setPage(1); }}
        >
          {CONTENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      {/* Queue list */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="card text-center py-12">
          <Shield className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">All clear!</h3>
          <p className="text-gray-500">No reports to review at this time</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item._id}
              className="card hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedItem(item)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    {getContentTypeIcon(item.contentType)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-900 capitalize">
                        {item.contentType} Report
                      </span>
                      {getStatusBadge(item.status)}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">
                      <span className="font-medium">Reason:</span> {item.reason}
                    </p>
                    <p className="text-xs text-gray-400">
                      Reported by: {item.reportedBy} | {new Date(item.createdAt).toLocaleString()}
                    </p>
                    {item.moderatorNotes && (
                      <p className="text-xs text-gray-500 mt-1">
                        <span className="font-medium">Notes:</span> {item.moderatorNotes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {item.status === 'pending' && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(item._id, 'hide'); }}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Approve (hide content)"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(item._id, 'dismiss'); }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title="Reject (dismiss report)"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex gap-2">
                <button
                  className="btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn-secondary btn-sm"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <ModerationDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onAction={handleAction}
          onUpdate={handleUpdate}
          loading={actionLoading}
        />
      )}
    </div>
  );
}

function ModerationDetailModal({ item, onClose, onAction, onUpdate, loading }) {
  const [notes, setNotes] = useState(item.moderatorNotes || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Report Details</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-gray-100">
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Content Type</p>
              <p className="text-sm font-medium text-gray-900 capitalize">{item.contentType}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Status</p>
              <p className="text-sm font-medium text-gray-900 capitalize">{item.status}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Content ID</p>
              <p className="text-sm font-mono text-gray-900 truncate">{item.contentId}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Reported By</p>
              <p className="text-sm font-medium text-gray-900">{item.reportedBy}</p>
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Reason</p>
            <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{item.reason}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Moderator Notes</p>
            <textarea
              className="input min-h-[80px] resize-y"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this report..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            {item.status === 'pending' && (
              <>
                <button
                  onClick={() => onUpdate(item._id, { status: 'rejected', moderatorNotes: notes })}
                  disabled={loading}
                  className="btn-secondary"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
                <button
                  onClick={() => onAction(item._id, 'hide', notes)}
                  disabled={loading}
                  className="btn-danger"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve & Hide
                </button>
              </>
            )}
            {item.status !== 'pending' && (
              <button
                onClick={() => onUpdate(item._id, { moderatorNotes: notes })}
                disabled={loading}
                className="btn-primary"
              >
                Update Notes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}