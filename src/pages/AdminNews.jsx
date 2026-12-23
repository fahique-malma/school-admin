import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Loader2, X, CheckCircle2, AlertCircle, Eye, EyeOff, Search, UploadCloud, Newspaper } from 'lucide-react';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { resolveImageUrl } from '../components/ImageUploadField';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function AdminNews() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    title: '',
    shortDescription: '',
    content: '',
    author: '',
    publishedDate: new Date().toISOString().split('T')[0],
    displayOrder: 1,
    isActive: true,
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [deleteId, setDeleteId] = useState(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/news');
      if (res.data.success) setItems(res.data.data || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load news.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      title: '',
      shortDescription: '',
      content: '',
      author: '',
      publishedDate: new Date().toISOString().split('T')[0],
      displayOrder: items.length + 1,
      isActive: true,
    });
    setSelectedFile(null);
    setPreviewUrl('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      shortDescription: item.shortDescription || '',
      content: item.content || '',
      author: item.author || '',
      publishedDate: item.publishedDate ? new Date(item.publishedDate).toISOString().split('T')[0] : '',
      displayOrder: item.displayOrder ?? 1,
      isActive: item.isActive !== false,
    });
    setSelectedFile(null);
    setPreviewUrl(
      item.hasImage
        ? `${resolveImageUrl(`/api/news/${item._id}/image`)}?w=480&v=${new Date(item.updatedAt).getTime()}`
        : ''
    );
    setFormError('');
    setModalOpen(true);
  };

  const handleFileChange = (file) => {
    setFormError('');
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Only JPG, JPEG, PNG, and WEBP images are allowed.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFormError('Image size must be 10 MB or less.');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || !form.shortDescription.trim() || !form.content.trim()) {
      setFormError('Title, short description, and full content are required.');
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, String(v)));
      if (selectedFile) formData.append('image', selectedFile);

      if (editingItem) {
        await api.put(`/admin/news/${editingItem._id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        setFeedback({ type: 'success', message: 'News article updated.' });
      } else {
        await api.post('/admin/news', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        setFeedback({ type: 'success', message: 'News article created.' });
      }
      setModalOpen(false);
      fetchItems();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save news article.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await api.patch(`/admin/news/${item._id}/status`, { isActive: !item.isActive });
      setItems((prev) => prev.map((it) => (it._id === item._id ? { ...it, isActive: !item.isActive } : it)));
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to update status.' });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/news/${deleteId}`);
      setDeleteId(null);
      setFeedback({ type: 'success', message: 'News article deleted.' });
      fetchItems();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to delete news.' });
    }
  };

  const filtered = items.filter((it) => it.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-sans">News Management</h1>
          <p className="text-sm text-slate-500">Publish and manage school news articles and announcements.</p>
        </div>
        <button onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] cursor-pointer">
          <Plus className="w-4 h-4" /> Add News
        </button>
      </div>

      {feedback.message && (
        <div className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm border ${feedback.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback({ type: '', message: '' })}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input type="text" placeholder="Search news..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm bg-white" />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-[#234E78]" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Newspaper className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No news articles found.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4 w-12">#</th>
                <th className="py-3.5 px-4 w-20">Image</th>
                <th className="py-3.5 px-4">Title</th>
                <th className="py-3.5 px-4">Published</th>
                <th className="py-3.5 px-4 text-center">Order</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((item, idx) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4">
                    {item.hasImage ? (
                      <img
                        src={`${resolveImageUrl(`/api/news/${item._id}/image`)}?w=240&v=${new Date(item.updatedAt).getTime()}`}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="w-14 h-10 object-cover rounded-md"
                      />
                    ) : (
                      <div className="w-14 h-10 rounded-md bg-slate-100 flex items-center justify-center text-[10px] text-slate-400">No Image</div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{item.shortDescription}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {item.publishedDate ? new Date(item.publishedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Date not available'}
                  </td>
                  <td className="py-3 px-4 text-center text-slate-700">{item.displayOrder}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${item.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button onClick={() => handleToggleStatus(item)} className="text-xs font-medium text-slate-600 hover:text-[#234E78] cursor-pointer">
                      {item.isActive ? <EyeOff className="w-3.5 h-3.5 inline mr-1" /> : <Eye className="w-3.5 h-3.5 inline mr-1" />}
                      {item.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button onClick={() => openEditModal(item)} className="text-xs font-medium text-[#234E78] hover:underline cursor-pointer">
                      <Edit2 className="w-3.5 h-3.5 inline mr-1" />Edit
                    </button>
                    <button onClick={() => setDeleteId(item._id)} className="text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5 inline mr-1" />Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editingItem ? 'Edit News' : 'Add News'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            {formError && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700">{formError}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <input required placeholder="News Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              <textarea required rows={2} placeholder="Short Description *" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              <textarea required rows={4} placeholder="Full News Content *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              <div className="grid grid-cols-2 gap-4">
                <input placeholder="Author (optional)" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                <input type="date" value={form.publishedDate} onChange={(e) => setForm({ ...form, publishedDate: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-4 cursor-pointer bg-slate-50">
                <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                <span className="text-xs text-slate-600">Upload News Image (JPG, PNG, WEBP)</span>
                <input type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={(e) => handleFileChange(e.target.files?.[0])} className="hidden" />
              </label>
              {previewUrl && <img src={previewUrl} alt="Preview" className="w-full h-36 object-cover rounded-lg border" />}
              <div className="grid grid-cols-2 gap-4">
                <input type="number" min={1} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                  <span>Active on website</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#234E78] text-white text-sm font-semibold">{saving ? 'Saving...' : 'Save News'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteId)} onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
