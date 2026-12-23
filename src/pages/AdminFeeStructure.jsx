import React, { useEffect, useState } from 'react';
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
  Save,
} from 'lucide-react';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';

const INITIAL_FORM = {
  academicYear: '2027-2028',
  division: 'School',
  className: '',
  particularsLabel: '',
  admissionFee: '',
  firstInstalment: '',
  secondInstalment: '',
  streamName: '',
  subjectCombination: '',
  firstPucFee: '',
  secondPucFee: '',
  total: '',
  displayOrder: 1,
  isActive: true,
};

const formatINR = (amount) =>
  amount === undefined || amount === null || amount === ''
    ? '—'
    : `₹${Number(amount).toLocaleString('en-IN')}`;

export default function AdminFeeStructure() {
  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState({
    pageTitle: '',
    pageDescription: '',
    feeNote: '',
  });
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [deleteId, setDeleteId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/fee-structure/admin');
      if (res.data.success) {
        setItems(res.data.data || []);
        if (res.data.settings) {
          setSettings({
            pageTitle: res.data.settings.pageTitle || '',
            pageDescription: res.data.settings.pageDescription || '',
            feeNote: res.data.settings.feeNote || '',
          });
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load fee structure data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/fee-structure/settings', settings);
      setFeedback({ type: 'success', message: 'Page heading, description, and note updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update page settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...INITIAL_FORM,
      displayOrder: items.length + 1,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      academicYear: item.academicYear || '2027-2028',
      division: item.division || (item.streamName ? 'PUC' : 'School'),
      className: item.className || '',
      particularsLabel: item.particularsLabel || '',
      admissionFee: item.admissionFee ?? '',
      firstInstalment: item.instalments?.[0]?.amount ?? '',
      secondInstalment: item.instalments?.[1]?.amount ?? '',
      streamName: item.streamName || '',
      subjectCombination: item.subjectCombination || '',
      firstPucFee: item.firstPucFee ?? '',
      secondPucFee: item.secondPucFee ?? '',
      total: item.total ?? '',
      displayOrder: item.displayOrder ?? 1,
      isActive: item.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.division === 'School' && (!form.className.trim() || !form.particularsLabel.trim())) {
      setFormError('Class and particulars are required.');
      return;
    }

    if (
      form.division === 'PUC' &&
      (!form.streamName.trim() || !form.subjectCombination.trim())
    ) {
      setFormError('Stream name and subject combination are required.');
      return;
    }

    if (!/^\d{4}-\d{4}$/.test(form.academicYear.trim())) {
      setFormError('Academic year must use the YYYY-YYYY format.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        academicYear: form.academicYear.trim(),
        division: form.division,
        className: form.division === 'School' ? form.className.trim() : 'PUC',
        particularsLabel:
          form.particularsLabel.trim() ||
          (form.division === 'PUC' ? form.subjectCombination.trim() : ''),
        admissionFee: form.division === 'School' ? Number(form.admissionFee) || 0 : undefined,
        instalments:
          form.division === 'School'
            ? [
                {
                  name: 'I instalment',
                  amount: Number(form.firstInstalment) || 0,
                  dueDate: `${form.academicYear.slice(0, 4)}-09-10`,
                },
                {
                  name: 'II instalment',
                  amount: Number(form.secondInstalment) || 0,
                  dueDate: `${form.academicYear.slice(0, 4)}-12-10`,
                },
              ]
            : [],
        total:
          form.division === 'School'
            ? (Number(form.admissionFee) || 0) +
              (Number(form.firstInstalment) || 0) +
              (Number(form.secondInstalment) || 0)
            : undefined,
        streamName: form.division === 'PUC' ? form.streamName.trim() : undefined,
        subjectCombination:
          form.division === 'PUC' ? form.subjectCombination.trim() : undefined,
        firstPucFee:
          form.division === 'PUC' ? Number(form.firstPucFee) || 0 : undefined,
        secondPucFee:
          form.division === 'PUC' ? Number(form.secondPucFee) || 0 : undefined,
        displayOrder: Number(form.displayOrder) || 1,
        isActive: form.isActive,
      };

      if (editingItem) {
        await api.put(`/fee-structure/${editingItem._id}`, payload);
        setFeedback({ type: 'success', message: 'Fee structure record updated.' });
      } else {
        await api.post('/fee-structure', payload);
        setFeedback({ type: 'success', message: 'Fee structure record added.' });
      }

      setModalOpen(false);
      setForm(INITIAL_FORM);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save fee structure record.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const res = await api.patch(`/fee-structure/${item._id}/status`, {
        isActive: !item.isActive,
      });
      if (res.data.success) {
        setItems((prev) =>
          prev.map((it) => (it._id === item._id ? { ...it, isActive: !item.isActive } : it))
        );
        setFeedback({
          type: 'success',
          message: `"${item.particularsLabel || item.streamName || item.className}" ${
            !item.isActive ? 'activated' : 'deactivated'
          }.`,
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
      await api.delete(`/fee-structure/${deleteId}`);
      setDeleteId(null);
      setFeedback({ type: 'success', message: 'Fee structure record deleted.' });
      fetchData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete fee structure record.',
      });
    }
  };

  const renderActions = (item) => (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={() => handleToggleStatus(item)}
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#234E78] cursor-pointer"
      >
        {item.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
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
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-sans">Fee Structure Management</h1>
          <p className="text-sm text-slate-500">
            Manage school class-wise fees, Pre-University streams, display order, and page text.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Fee Structure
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

      {/* Fee Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-7 h-7 animate-spin text-[#234E78]" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No fee structure records found. Click "Add Fee Structure" to create one.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 2xl:hidden">
            {items.map((item, idx) => {
              const isPuc = item.division === 'PUC' || (!item.division && Boolean(item.streamName));
              const recordName = item.className && item.className !== 'PUC'
                ? item.className
                : item.streamName || 'PUC';
              return (
                <article key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {item.division || (isPuc ? 'PUC' : 'School')} · {item.academicYear || '—'}
                      </p>
                      <h2 className="mt-1 break-words font-semibold text-slate-900">{recordName}</h2>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {item.particularsLabel || item.subjectCombination || '—'}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                    {!isPuc && (
                      <>
                        <div>
                          <dt className="text-slate-500">Admission / Readmission</dt>
                          <dd className="mt-1 font-semibold text-slate-900">{formatINR(item.admissionFee)}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">I Instalment</dt>
                          <dd className="mt-1 font-semibold text-slate-900">{formatINR(item.instalments?.[0]?.amount)}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">II Instalment</dt>
                          <dd className="mt-1 font-semibold text-slate-900">{formatINR(item.instalments?.[1]?.amount)}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Total Fees</dt>
                          <dd className="mt-1 font-semibold text-[#234E78]">{formatINR(item.total)}</dd>
                        </div>
                      </>
                    )}
                    {isPuc && (
                      <>
                        <div>
                          <dt className="text-slate-500">I PUC Fee</dt>
                          <dd className="mt-1 font-semibold text-[#234E78]">{formatINR(item.firstPucFee)}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">II PUC Fee</dt>
                          <dd className="mt-1 font-semibold text-[#234E78]">{formatINR(item.secondPucFee)}</dd>
                        </div>
                      </>
                    )}
                    <div>
                      <dt className="text-slate-500">Display Order</dt>
                      <dd className="mt-1 font-medium text-slate-900">{item.displayOrder}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    {renderActions(item)}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden 2xl:block rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1450px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-4 w-14">#</th>
                    <th className="py-3.5 px-4">Division</th>
                    <th className="py-3.5 px-4">Class / Stream</th>
                    <th className="py-3.5 px-4">Particulars</th>
                    <th className="py-3.5 px-4">Admission Fee</th>
                    <th className="py-3.5 px-4">I Instalment</th>
                    <th className="py-3.5 px-4">II Instalment</th>
                    <th className="py-3.5 px-4">I PUC Fee</th>
                    <th className="py-3.5 px-4">II PUC Fee</th>
                    <th className="py-3.5 px-4">Total</th>
                    <th className="py-3.5 px-4 text-center">Order</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {items.map((item, idx) => (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-slate-500 font-medium">{idx + 1}</td>
                      <td className="py-3.5 px-4 text-slate-600">{item.division || (item.streamName ? 'PUC' : 'School')}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{item.className || (item.streamName ? 'I & II PUC' : '—')}</td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs">{item.particularsLabel || item.subjectCombination}</td>
                      <td className="py-3.5 px-4">{formatINR(item.admissionFee)}</td>
                      <td className="py-3.5 px-4">{formatINR(item.instalments?.[0]?.amount)}</td>
                      <td className="py-3.5 px-4">{formatINR(item.instalments?.[1]?.amount)}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#234E78]">{formatINR(item.firstPucFee)}</td>
                      <td className="py-3.5 px-4 text-slate-700">{formatINR(item.secondPucFee)}</td>
                      <td className="py-3.5 px-4 font-semibold">{formatINR(item.total)}</td>
                      <td className="py-3.5 px-4 text-center text-slate-700 font-medium">{item.displayOrder}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">{renderActions(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Page Heading, Description & Note Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-lg font-bold text-slate-900 font-sans">
          Page Heading, Description &amp; Disclaimer Note
        </h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Page Heading</label>
          <input
            value={settings.pageTitle}
            onChange={(e) => setSettings({ ...settings, pageTitle: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Page Description
          </label>
          <textarea
            rows={2}
            value={settings.pageDescription}
            onChange={(e) => setSettings({ ...settings, pageDescription: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Fee Note / Disclaimer
          </label>
          <textarea
            rows={2}
            value={settings.feeNote}
            onChange={(e) => setSettings({ ...settings, feeNote: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234E78] text-white text-sm font-semibold hover:bg-[#17344E] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? 'Saving...' : 'Save Page Content'}
          </button>
        </div>
      </form>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-sans">
                {editingItem ? 'Edit Fee Structure' : 'Add Fee Structure'}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year *
                  </label>
                  <input
                    required
                    placeholder="2027-2028"
                    value={form.academicYear}
                    onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Division *
                  </label>
                  <select
                    value={form.division}
                    onChange={(e) => setForm({ ...form, division: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="School">School</option>
                    <option value="PUC">PUC</option>
                  </select>
                </div>
              </div>

              {form.division === 'School' ? (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Class *
                      </label>
                      <input
                        required
                        value={form.className}
                        onChange={(e) => setForm({ ...form, className: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Particulars *
                      </label>
                      <input
                        required
                        value={form.particularsLabel}
                        onChange={(e) => setForm({ ...form, particularsLabel: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Admission / Readmission (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.admissionFee}
                        onChange={(e) => setForm({ ...form, admissionFee: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        I Instalment (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.firstInstalment}
                        onChange={(e) => setForm({ ...form, firstInstalment: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        II Instalment (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.secondInstalment}
                        onChange={(e) => setForm({ ...form, secondInstalment: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Total: {formatINR(
                      (Number(form.admissionFee) || 0) +
                        (Number(form.firstInstalment) || 0) +
                        (Number(form.secondInstalment) || 0)
                    )}
                  </p>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Stream / Course Name *
                      </label>
                      <input
                        required
                        placeholder="e.g., Science (PCMB)"
                        value={form.streamName}
                        onChange={(e) => setForm({ ...form, streamName: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Particulars / Stream Code *
                      </label>
                      <input
                        required
                        placeholder="e.g., PCMB"
                        value={form.particularsLabel}
                        onChange={(e) => setForm({ ...form, particularsLabel: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject Combination *
                    </label>
                    <input
                      required
                      placeholder="e.g., Physics, Chem, Maths, Biology"
                      value={form.subjectCombination}
                      onChange={(e) => setForm({ ...form, subjectCombination: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        I PUC Fee (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.firstPucFee}
                        onChange={(e) => setForm({ ...form, firstPucFee: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        II PUC Fee (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.secondPucFee}
                        onChange={(e) => setForm({ ...form, secondPucFee: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Fee Structure'}
                </button>
              </div>
            </form>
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
