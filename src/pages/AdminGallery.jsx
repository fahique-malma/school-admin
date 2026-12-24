import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Loader2, X, Edit2, Eye, EyeOff, UploadCloud, CheckCircle2, AlertCircle, Star } from 'lucide-react';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';

const CATEGORIES = [
  'Campus',
  'Academics',
  'Sports',
  'Cultural',
  'Events',
  'Memories Down the Lane',
  'Chemistry Lab',
  'Computer Lab',
  'Physics Lab',
  'Nursery',
  'Primary',
  'High School',
  'Pre University',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const galleryImageCache = new Map();
const MAX_CACHED_GALLERY_IMAGES = 120;

function loadGalleryImage(item) {
  const stamp = item.updatedAt ? new Date(item.updatedAt).getTime() : '';
  const params = new URLSearchParams({ w: '480' });
  if (stamp) params.set('v', String(stamp));
  const cacheKey = `${item._id}:${stamp}`;

  if (!galleryImageCache.has(cacheKey)) {
    const request = api
      .get(`/gallery/${item._id}/image?${params.toString()}`, { responseType: 'blob' })
      .then(({ data }) => URL.createObjectURL(data))
      .catch((error) => {
        galleryImageCache.delete(cacheKey);
        throw error;
      });
    galleryImageCache.set(cacheKey, request);

    if (galleryImageCache.size > MAX_CACHED_GALLERY_IMAGES) {
      const oldestKey = galleryImageCache.keys().next().value;
      const oldest = galleryImageCache.get(oldestKey);
      galleryImageCache.delete(oldestKey);
      oldest?.then((url) => URL.revokeObjectURL(url)).catch(() => {});
    }
  }

  return galleryImageCache.get(cacheKey);
}

function AuthenticatedGalleryImage({ item }) {
  const [imageUrl, setImageUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    let active = true;
    let observer;
    setImageUrl('');
    setFailed(false);

    const fetchImage = async () => {
      try {
        const url = await loadGalleryImage(item);
        if (active) setImageUrl(url);
      } catch {
        if (active) setFailed(true);
      }
    };

    const node = imageRef.current;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          fetchImage();
        }
      }, { rootMargin: '300px' });
      observer.observe(node);
    } else {
      fetchImage();
    }

    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [item]);

  return (
    <div ref={imageRef} className="absolute inset-0">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={item.title}
          decoding="async"
          className="w-full h-full object-cover"
          onError={() => {
            setImageUrl('');
            setFailed(true);
          }}
        />
      ) : failed ? (
        <div className="flex h-full items-center justify-center text-xs text-slate-500" role="img" aria-label="Image unavailable">
          Image unavailable
        </div>
      ) : (
        <div className="flex h-full items-center justify-center" role="status" aria-label="Loading image">
          <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
        </div>
      )}
    </div>
  );
}

function UploadPreview({ preview }) {
  const [unavailable, setUnavailable] = useState(false);

  return (
    <div className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-slate-100">
      {unavailable ? (
        <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-slate-600">
          <span className="break-all">{preview.name}</span>
          <span>Preview after upload</span>
        </div>
      ) : (
        <img
          src={preview.url}
          alt={preview.name}
          className="w-full h-full object-cover"
          onError={() => setUnavailable(true)}
        />
      )}
      <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] px-1.5 py-0.5 truncate">
        {preview.size} KB
      </span>
    </div>
  );
}

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'Campus',
  isPublished: true,
  isFeatured: false,
};

export default function AdminGallery() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [formError, setFormError] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const gRes = await api.get('/gallery?all=true&limit=100');
      if (gRes.data.success) setItems(gRes.data.data);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load gallery items.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setSelectedFiles([]);
    setPreviews([]);
    setFormError('');
    setUploadProgress(0);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'Campus',
      isPublished: item.isPublished !== false,
      isFeatured: Boolean(item.isFeatured),
    });
    setSelectedFiles([]);
    setPreviews([]);
    setFormError('');
    setUploadProgress(0);
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setFormError('');

    if (files.length === 0) return;

    const validFiles = [];
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        setFormError(`"${file.name}" exceeds the 10 MB size limit.`);
        return;
      }
      validFiles.push(file);
    }

    previews.forEach((p) => URL.revokeObjectURL(p.url));
    const nextFiles = editingItem ? [validFiles[0]] : validFiles;
    setSelectedFiles(nextFiles);
    setPreviews(
      nextFiles.map((file) => ({
        name: file.name,
        size: (file.size / 1024).toFixed(1),
        url: URL.createObjectURL(file),
      }))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!editingItem && selectedFiles.length === 0) {
      setFormError('Please select at least one image to upload.');
      return;
    }

    setSaving(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('title', form.title.trim());
      formData.append('description', form.description.trim());
      formData.append('category', form.category);
      formData.append('isPublished', String(form.isPublished));
      formData.append('isFeatured', String(form.isFeatured));

      const uploadConfig = {
        timeout: 120000, // 120s timeout for binary image uploads
        headers: { 'Content-Type': undefined },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      };

      if (editingItem) {
        if (selectedFiles[0]) {
          formData.append('image', selectedFiles[0]);
        }
        await api.put(`/gallery/${editingItem._id}`, formData, uploadConfig);
        setFeedback({ type: 'success', message: 'Gallery item updated successfully.' });
      } else {
        selectedFiles.forEach((file) => formData.append('images', file));
        await api.post('/gallery', formData, uploadConfig);
        setFeedback({
          type: 'success',
          message: `${selectedFiles.length} photo${selectedFiles.length > 1 ? 's' : ''} uploaded to MongoDB successfully.`,
        });
      }

      setModalOpen(false);
      setForm(INITIAL_FORM);
      setSelectedFiles([]);
      setPreviews([]);
      fetchData();
    } catch (err) {
      if (err.code === 'ECONNABORTED') {
        setFormError('Upload timed out. Please check your connection and try again.');
      } else if (!err.response) {
        setFormError('Network error: Unable to reach the server.');
      } else {
        setFormError(err.response?.data?.message || 'Failed to save gallery photo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const res = await api.patch(`/gallery/${item._id}/status`, {
        isPublished: !item.isPublished,
      });
      if (res.data.success) {
        setItems((prev) =>
          prev.map((it) => (it._id === item._id ? { ...it, isPublished: !item.isPublished } : it))
        );
        setFeedback({
          type: 'success',
          message: `"${item.title}" ${!item.isPublished ? 'published' : 'unpublished'}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update publish status.',
      });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/gallery/${deleteId}`);
      setDeleteId(null);
      setFeedback({ type: 'success', message: 'Gallery photo deleted.' });
      fetchData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete gallery photo.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-sans">Gallery Management</h1>
          <p className="text-sm text-slate-500">Upload and organize campus, academic, sports, cultural, and event photos.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Upload Photo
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
          <button onClick={() => setFeedback({ type: '', message: '' })} className="p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-[#234E78]" /></div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No gallery photos yet. Click "Upload Photo" to add your first image.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div key={item._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
              <div className="h-44 bg-slate-100 relative">
                <AuthenticatedGalleryImage item={item} />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/90 text-slate-800">
                  {item.category}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    item.isPublished
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.isPublished ? 'Published' : 'Draft'}
                </span>
                {item.isFeatured && (
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#C9A66B] text-[#17344E] shadow-sm">
                    <Star className="w-3 h-3 fill-current" /> Featured
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm font-sans">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleToggleStatus(item)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#234E78] cursor-pointer"
                  >
                    {item.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {item.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <div className="flex items-center gap-3">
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-sans">
                {editingItem ? 'Edit Gallery Photo' : 'Upload Gallery Photo(s)'}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image Title *</label>
                <input
                  required
                  placeholder="e.g., Annual Science Exhibition"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gallery Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingItem ? 'Replace Image (optional)' : 'Image File(s) * (Any image format, up to 10MB; converted to WebP)'}
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-4 cursor-pointer hover:border-[#234E78] transition-colors bg-slate-50">
                  <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs text-slate-600 font-medium">
                    {editingItem ? 'Click to choose a replacement image' : 'Click to select one or multiple images'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.heic,.heif,.tif,.tiff,.bmp,.avif,.svg"
                    multiple={!editingItem}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {previews.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    {previews.map((preview) => (
                      <UploadPreview key={preview.url} preview={preview} />
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer hover:border-[#C9A66B] transition-colors">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 accent-[#234E78]"
                />
                <span className="space-y-0.5">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <Star className={`w-4 h-4 ${form.isFeatured ? 'fill-[#C9A66B] text-[#C9A66B]' : 'text-slate-400'}`} />
                    Feature on homepage
                  </span>
                  <span className="block text-xs text-slate-500">
                    Shows in the &quot;Life in Pictures&quot; section on the user website. Max 9 featured photos.
                  </span>
                </span>
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Publish immediately on public website</span>
              </label>

              {saving && uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#234E78] h-full transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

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
                  disabled={saving || (!editingItem && selectedFiles.length === 0)}
                  className="px-4 py-2 rounded-lg bg-[#234E78] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Uploading...' : editingItem ? 'Save Changes' : 'Upload Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteId)} onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
