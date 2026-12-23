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
  Users,
} from 'lucide-react';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const DEFAULT_INSTITUTION = 'Stracey Memorial Education Society';

const isCommitteeCategory = (categoryName) =>
  categoryName?.trim().toLowerCase() === 'management committee';

const getCategoryDisplayName = (name) =>
  name?.trim().toLowerCase() === 'school leadership' ? 'Staff' : name;

export default function AdminStaff() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: '',
    designation: '',
    department: '',
    institution: DEFAULT_INSTITUTION,
    qualification: '',
    experience: '',
    biography: '',
    category: '',
    busNumber: '',
    routeInfo: '',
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
      const res = await api.get('/admin/staff');
      if (res.data.success) setItems(res.data.data || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load staff.' });
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/staff-categories/admin');
      if (res.data.success) setCategories(res.data.data || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load staff categories.' });
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [String(category._id), getCategoryDisplayName(category.name)])),
    [categories]
  );
  const selectedCategoryName = categoryNameById.get(String(form.category)) || '';
  const isManagementCommittee = isCommitteeCategory(selectedCategoryName);
  const isBusCategory = selectedCategoryName.toLowerCase().includes('bus driver');

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      await api.post('/staff-categories', { name, displayOrder: categories.length + 1, isActive: true });
      setNewCategoryName('');
      await fetchCategories();
      setFeedback({ type: 'success', message: `Category "${name}" added.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to add staff category.' });
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      name: '',
      designation: '',
      department: '',
      institution: DEFAULT_INSTITUTION,
      qualification: '',
      experience: '',
      biography: '',
      category: '',
      busNumber: '',
      routeInfo: '',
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
      designation: item.designation || '',
      department: item.department || '',
      institution: item.institution || DEFAULT_INSTITUTION,
      qualification: item.qualification || '',
      experience: item.experience || '',
      biography: item.biography || '',
      category: item.category ? String(item.category) : '',
      busNumber: item.busNumber || '',
      routeInfo: item.routeInfo || '',
      displayOrder: item.displayOrder ?? 1,
      isActive: item.isActive !== false,
    });
    setSelectedFile(null);
    setPreviewUrl(
      item.hasImage
        ? `/api/staff/${item._id}/image?w=480&v=${new Date(item.updatedAt).getTime()}`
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
    if (!form.category || !form.name.trim() || !form.designation.trim()) {
      setFormError('Choose a category and provide the staff member’s name and designation.');
      return;
    }
    if (
      isManagementCommittee &&
      (!selectedFile && !editingItem?.hasImage)
    ) {
      setFormError('A portrait is required for management committee members.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, String(v)));
      if (isManagementCommittee && selectedFile) formData.append('image', selectedFile);

      if (editingItem) {
        await api.put(`/admin/staff/${editingItem._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback({ type: 'success', message: 'Staff member updated.' });
      } else {
        await api.post('/admin/staff', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback({ type: 'success', message: 'Staff member added.' });
      }
      setModalOpen(false);
      fetchItems();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save staff member.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await api.patch(`/admin/staff/${item._id}/status`, { isActive: !item.isActive });
      setItems((prev) =>
        prev.map((it) => (it._id === item._id ? { ...it, isActive: !item.isActive } : it))
      );
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to update status.' });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/staff/${deleteId}`);
      setDeleteId(null);
      setFeedback({ type: 'success', message: 'Staff member deleted.' });
      fetchItems();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to delete staff.' });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const categoryId = String(it.category || '');
      const matchesCategory = categoryFilter === 'All' || categoryId === categoryFilter;
      const matchesSearch =
        !q ||
        it.name?.toLowerCase().includes(q) ||
        it.designation?.toLowerCase().includes(q) ||
        it.department?.toLowerCase().includes(q) ||
        it.institution?.toLowerCase().includes(q) ||
        categoryNameById.get(categoryId)?.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [items, search, categoryFilter, categoryNameById]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-sans">Staff Management</h1>
          <p className="text-sm text-slate-500">
            Manage school faculty, principals, lecturers, and administrative staff displayed on the public website.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Staff Member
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
            {feedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback({ type: '', message: '' })}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, designation, or staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>{getCategoryDisplayName(category.name)}</option>
          ))}
        </select>
      </div>

      <form onSubmit={handleCreateCategory} className="flex flex-col sm:flex-row gap-2">
        <input
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="Add a staff category / section"
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <button
          type="submit"
          disabled={!newCategoryName.trim()}
          className="px-4 py-2 rounded-lg border border-[#234E78] text-[#234E78] text-sm font-semibold disabled:opacity-50"
        >
          Add Category
        </button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-[#234E78]" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No staff members found. Click "+ Add Staff Member" to add one.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3.5 px-4 w-12">#</th>
                <th className="py-3.5 px-4">Staff Category</th>
                <th className="py-3.5 px-4">Name</th>
                <th className="py-3.5 px-4">Designation</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Institution</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((item, idx) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {categoryNameById.get(String(item.category || '')) || item.section || 'Uncategorized'}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{item.name}</td>
                  <td className="py-3 px-4 text-xs text-[#234E78]">{item.designation}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{getCategoryDisplayName(item.department)}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{item.institution}</td>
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
              <h2 className="text-lg font-bold">{editingItem ? 'Edit Staff Member' : 'Add Staff Member'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            {formError && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700">{formError}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="">Select category / section *</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>{getCategoryDisplayName(category.name)}</option>
                ))}
              </select>
              <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Designation / Position *" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                <input placeholder="Staff / Details" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <input placeholder="Institution" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              <div className="grid grid-cols-2 gap-4">
                <input placeholder="Qualification" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                <input placeholder="Experience (e.g. 12 Years)" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              {isBusCategory && (
                <div className="grid grid-cols-2 gap-4">
                  <input placeholder="Bus number" value={form.busNumber} onChange={(e) => setForm({ ...form, busNumber: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                  <input placeholder="Route" value={form.routeInfo} onChange={(e) => setForm({ ...form, routeInfo: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
              )}
              {isManagementCommittee && (
                <>
                  <textarea rows={4} placeholder="Committee member biography" value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-4 cursor-pointer bg-slate-50">
                    <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs text-slate-600">
                      {editingItem ? 'Replace committee portrait (JPG, PNG, WEBP)' : 'Upload committee portrait (JPG, PNG, WEBP) *'}
                    </span>
                    <input type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={(e) => handleFileChange(e.target.files?.[0])} className="hidden" />
                  </label>
                  {previewUrl && <img src={previewUrl} alt="Committee portrait preview" className="w-full h-36 object-cover rounded-lg border" />}
                </>
              )}
              <div className="grid grid-cols-2 gap-4">
                <input type="number" min={1} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                  <span>Active on website</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#234E78] text-white text-sm font-semibold">{saving ? 'Saving...' : 'Save Staff'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteId)} onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
