import { useState, useEffect, useCallback } from 'react';
import { contentAPI } from '../services/api';
import { marked } from 'marked';
import {
  Plus,
  FileText,
  Upload,
  Search,
  Filter,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle,
  X,
  Save,
  AlertCircle,
} from 'lucide-react';

// ✅ FIX: Use exact category strings that match the Flutter app
const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'guide', label: 'Guide' },
  { value: 'business_ideas', label: 'Business Ideas' },
  { value: 'value_added', label: 'Value Added' },
];

const STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

export default function ContentManagerPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [error, setError] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (category) params.category = category;
      if (status) params.status = status;
      if (search) params.search = search;

      const response = await contentAPI.list(params);
      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Failed to load content:', error);
    } finally {
      setLoading(false);
    }
  }, [category, status, search, page]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to archive this content?')) return;
    try {
      await contentAPI.delete(id);
      loadItems();
    } catch (error) {
      console.error('Failed to delete content:', error);
    }
  };

  const handlePublish = async (id) => {
    try {
      await contentAPI.publish(id);
      loadItems();
    } catch (error) {
      console.error('Failed to publish content:', error);
    }
  };

  const handleUnpublish = async (id) => {
    try {
      await contentAPI.unpublish(id);
      loadItems();
    } catch (error) {
      console.error('Failed to unpublish content:', error);
    }
  };

  const openEditor = (item = null) => {
    setEditingItem(item);
    setShowEditor(true);
    setError('');
  };

  const closeEditor = () => {
    setEditingItem(null);
    setShowEditor(false);
    setError('');
  };

  const handleSave = async (formData) => {
    try {
      if (editingItem) {
        await contentAPI.update(editingItem.id || editingItem._id, formData);
      } else {
        await contentAPI.create(formData);
      }
      closeEditor();
      loadItems();
    } catch (error) {
      setError(error.response?.data?.error || error.message || 'Failed to save content');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n');
      let title = '';
      let content = '';
      let inFrontmatter = false;

      // Parse title from first # heading
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('# ')) {
          title = trimmed.substring(2).trim();
          // Remove the title line from content
          continue;
        }
        content += line + '\n';
      }

      if (!title) title = file.name.replace(/\.md$/, '');

      // ✅ Use the currently selected category filter, or fallback to 'guide'
      const selectedCategory = category || 'guide';

      const formData = {
        title: title.trim(),
        content: content.trim(),
        category: selectedCategory,
        status: 'draft',
        tags: [],
      };

      console.log('Uploading .md with category:', selectedCategory);
      await contentAPI.create(formData);
      loadItems();
    } catch (error) {
      console.error('Failed to upload file:', error);
      setError(error.message || 'Failed to upload file');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'published': return <span className="badge-green">Published</span>;
      case 'draft': return <span className="badge-yellow">Draft</span>;
      case 'archived': return <span className="badge-gray">Archived</span>;
      default: return <span className="badge-gray">{status}</span>;
    }
  };

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'guide': return <span className="badge-blue">Guide</span>;
      case 'business_ideas': return <span className="badge-green">Business</span>;
      case 'value_added': return <span className="badge-yellow">Value Added</span>;
      default: return <span className="badge-gray">{cat}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Manager</h1>
          <p className="text-gray-500 mt-1">Manage Guide, Business Ideas, and Value Added content</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="btn-secondary cursor-pointer">
            <Upload className="w-4 h-4" />
            Upload .md
            <input
              type="file"
              accept=".md"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
          <button onClick={() => openEditor()} className="btn-primary">
            <Plus className="w-4 h-4" />
            New Content
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search content..."
            className="input pl-10"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="input w-auto"
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select
          className="input w-auto"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* Content list */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No content yet</h3>
          <p className="text-gray-500 mb-4">Create your first content piece or upload a .md file</p>
          <button onClick={() => openEditor()} className="btn-primary">
            <Plus className="w-4 h-4" />
            Create Content
          </button>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Views</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Updated</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id || item._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 truncate max-w-[300px]">
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-400">/{item.slug || item.id?.slice(0,8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{getCategoryBadge(item.category)}</td>
                    <td className="px-4 py-3">{getStatusBadge(item.status)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{item.viewCount || 0}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(item.updated_at || item.updatedAt || item.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditor(item)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 rounded hover:bg-blue-50"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {item.status === 'draft' && (
                          <button
                            onClick={() => handlePublish(item.id || item._id)}
                            className="p-1.5 text-gray-400 hover:text-green-600 rounded hover:bg-green-50"
                            title="Publish"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        {item.status === 'published' && (
                          <button
                            onClick={() => handleUnpublish(item.id || item._id)}
                            className="p-1.5 text-gray-400 hover:text-yellow-600 rounded hover:bg-yellow-50"
                            title="Unpublish"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(item.id || item._id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50"
                          title="Archive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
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

      {/* Editor Modal */}
      {showEditor && (
        <ContentEditor
          item={editingItem}
          onSave={handleSave}
          onClose={closeEditor}
          error={error}
        />
      )}
    </div>
  );
}

function ContentEditor({ item, onSave, onClose, error }) {
  const [title, setTitle] = useState(item?.title || '');
  const [content, setContent] = useState(item?.content || '');
  // ✅ Use exact category strings
  const [category, setCategory] = useState(item?.category || 'guide');
  const [status, setStatus] = useState(item?.status || 'draft');
  const [tags, setTags] = useState(item?.tags?.join(', ') || '');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const formData = {
      title: title.trim(),
      content: content.trim(),
      category, // This is the state variable from the dropdown
      status,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    };

    // ✅ Debug log – check the console to see what category is being sent
    console.log('📤 Submitting content with category:', formData.category);

    setSaving(true);
    await onSave(formData);
    setSaving(false);
  };

  const renderPreview = () => {
    try {
      return { __html: marked(content) };
    } catch {
      return { __html: '<p class="text-red-500">Failed to render markdown</p>' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {item ? 'Edit Content' : 'Create New Content'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-auto p-6">
          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter title"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="guide">Guide</option>
                <option value="business_ideas">Business Ideas</option>
                <option value="value_added">Value Added</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma separated)</label>
              <input
                type="text"
                className="input"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. farming, livestock, Malawi"
              />
            </div>
          </div>

          {/* Markdown editor */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">Content (Markdown)</label>
              <button
                type="button"
                className="text-sm text-primary-600 hover:text-primary-700"
                onClick={() => setPreview(!preview)}
              >
                {preview ? 'Edit' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div className="markdown-preview border border-gray-300 rounded-lg p-4 min-h-[300px] bg-white" dangerouslySetInnerHTML={renderPreview()} />
            ) : (
              <textarea
                className="input font-mono text-sm min-h-[300px] resize-y"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your content in Markdown..."
                required
              />
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={saving || !title.trim() || !content.trim()}
            className="btn-primary"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-4 h-4" />
                {item ? 'Update' : 'Create'}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}