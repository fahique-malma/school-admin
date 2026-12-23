import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Search,
  UploadCloud,
  GraduationCap,
} from 'lucide-react';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { resolveImageUrl } from '../components/ImageUploadField';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function AdminAlumni() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('order');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: '',
    qualification: '',
    profession: '',
    description: '',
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
      const res = await api.get('/admin/alumni');
      if (res.data.success) setItems(res.data.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load alumni records.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      name: '',
      qualification: '',
      profession: '',
      description: '',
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
      name: item.name || '',
      qualification: item.qualification || '',
      profession: item.profession || '',
      description: item.description || '',
      displayOrder: item.displayOrder ?? 1,
      isActive: item.isActive === true,
    });
    setSelectedFile(null);
    setPreviewUrl(
      item.hasImage
        ? `${resolveImageUrl(`/api/alumni/${item._id}/image`)}?w=480&v=${new Date(item.updatedAt).getTime()}`
        : ''
    );
    setFormError('');
    setModalOpen(true);
  };

  const validateAndSetFile = (file) => {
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
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.qualification.trim() || !form.description.trim()) {
      setFormError('Alumni name, qualification, and description are required.');
      return;
    }
    if (!editingItem && !selectedFile) {
      setFormError('Alumni photo is required.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('qualification', form.qualification.trim());
      formData.append('profession', form.profession.trim());
      formData.append('description', form.description.trim());
      formData.append('displayOrder', String(Number(form.displayOrder) || 1));
      formData.append('isActive', String(form.isActive));
      if (selectedFile) {
        formData.append('image', selectedFile);
      }

      if (editingItem) {
        await api.put(`/admin/alumni/${editingItem._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback({ type: 'success', message: 'Alumni profile updated successfully.' });
      } else {
        await api.post('/admin/alumni', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback({ type: 'success', message: 'Alumni profile added successfully.' });
      }

      setModalOpen(false);
      fetchItems();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save alumni profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const res = await api.patch(`/admin/alumni/${item._id}/status`, {
        isActive: !item.isActive,
      });
      if (res.data.success) {
        setItems((prev) =>
          prev.map((it) => (it._id === item._id ? { ...it, isActive: !item.isActive } : it))
        );
        setFeedback({
          type: 'success',
          message: `"${item.name}" ${!item.isActive ? 'activated' : 'deactivated'}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update status.',
      });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/alumni/${deleteId}`);
      setDeleteId(null);
      setFeedback({ type: 'success', message: 'Alumni profile deleted successfully.' });
      fetchItems();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete alumni profile.',
      });
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter(
      (it) =>
        !q ||
        it.name?.toLowerCase().includes(q) ||
        it.qualification?.toLowerCase().includes(q) ||
        it.profession?.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return (a.displayOrder ?? 1) - (b.displayOrder ?? 1);
    });
  }, [items, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-sans">Alumni Management</h1>
          <p className="text-sm text-slate-500">
            Manage alumni profiles, photographs (stored in MongoDB), and display order.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Alumni
        </button>
      </div>

      {feedback.message && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback({ type: '', message: '' })} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Sort */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, qualification, or profession..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
        >
          <option value="order">Sort by Display Order</option>
          <option value="newest">Sort by Newest</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-7 h-7 animate-spin text-[#234E78]" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No alumni profiles found. Click "Add Alumni" to create one.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4 w-12">#</th>
                  <th className="py-3.5 px-4 w-20">Photo</th>
                  <th className="py-3.5 px-4">Alumni Name</th>
                  <th className="py-3.5 px-4">Qualification / Stream</th>
                  <th className="py-3.5 px-4">Profession</th>
                  <th className="py-3.5 px-4 text-center">Order</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item, idx) => (
                  <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4">
                      {item.hasImage ? (
                        <img
                          src={`${resolveImageUrl(`/api/alumni/${item._id}/image`)}?w=160&v=${new Date(item.updatedAt).getTime()}`}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="w-11 h-11 object-cover rounded-lg bg-slate-100"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.name}</td>
                    <td className="py-3 px-4 text-xs text-[#9A7B45] font-medium">
                      {item.qualification}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {item.profession || '—'}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700 font-medium">
                      {item.displayOrder}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#234E78] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </button>
                        <button
                          onClick={() => handleToggleStatus(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#234E78] cursor-pointer"
                        >
                          {item.isActive ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          {item.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#234E78] hover:underline cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => setDeleteId(item._id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-sans">
                {editingItem ? 'Edit Alumni Profile' : 'Add Alumni Profile'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alumni Name *
                </label>
                <input
                  required
                  placeholder="e.g., Mr. N.A. Haris"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualification / Stream *
                  </label>
                  <input
                    required
                    placeholder="e.g., PUC Science (PCMC)"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Profession / Position
                  </label>
                  <input
                    placeholder="e.g., Software Engineer"
                    value={form.profession}
                    onChange={(e) => setForm({ ...form, profession: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Short description of the alumnus and their journey..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alumni Photo {editingItem ? '(optional)' : '*'} (JPG, PNG, WEBP up to 10MB)
                </label>
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    validateAndSetFile(e.dataTransfer.files?.[0]);
                  }}
                  className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-4 cursor-pointer hover:border-[#234E78] transition-colors bg-slate-50"
                >
                  <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs text-slate-600 font-medium">
                    Click to upload or drag and drop photo
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>

                {previewUrl && (
                  <div className="mt-3 relative rounded-lg overflow-hidden border border-slate-200 h-36 bg-slate-100">
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl('');
                      }}
                      className="absolute top-2 right-2 px-2 py-1 rounded bg-black/60 text-white text-xs cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Active on website</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#234E78] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Alumni'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-xl">
            <div className="h-48 bg-slate-100 relative flex items-center justify-center">
              {previewItem.hasImage ? (
                <img
                  src={`${resolveImageUrl(`/api/alumni/${previewItem._id}/image`)}?w=1200&v=${new Date(previewItem.updatedAt).getTime()}`}
                  alt={previewItem.name}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <GraduationCap className="w-12 h-12 text-slate-300" />
              )}
              <button
                onClick={() => setPreviewItem(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-2">
              <h3 className="font-serif text-xl font-bold text-[#17344E]">{previewItem.name}</h3>
              <p className="text-xs font-semibold text-[#C9A66B]">{previewItem.qualification}</p>
              {previewItem.profession && (
                <p className="text-xs font-medium text-[#234E78]">{previewItem.profession}</p>
              )}
              <p className="text-xs text-[#646B73] leading-relaxed pt-1">
                {previewItem.description}
              </p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
