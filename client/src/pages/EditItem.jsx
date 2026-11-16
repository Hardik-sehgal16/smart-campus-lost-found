import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ReportWizard from '../components/ReportWizard';
import { ChevronLeftIcon } from '../components/Icons';

export default function EditItem() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/items/${id}`);
        setItem(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Item not found');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const canEdit = user && item && (item.reportedBy?._id === user.id || user.role === 'admin');

  const handleSubmit = async (form, file) => {
    setSubmitting(true);
    setError('');
    try {
      let images = item.images || [];
      if (file) {
        const data = new FormData();
        data.append('image', file);
        const uploadRes = await api.post('/items/upload', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        images = [uploadRes.data.data.fileUrl];
      }
      await api.put(`/items/${id}`, { ...form, images });
      toast.success('Item updated');
      navigate(`/items/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update item');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-loading">Loading…</div>;
  if (error && !item) return <div className="alert alert-error">{error}</div>;
  if (!canEdit)
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">You can only edit items you reported.</div>
        <Link className="btn btn-ghost" to={`/items/${id}`}>
          Back to item
        </Link>
      </div>
    );

  return (
    <div className="page page-narrow">
      <Link to={`/items/${id}`} className="back-link">
        <ChevronLeftIcon width={15} height={15} /> Back to item
      </Link>
      <div className="page-header">
        <h1>Edit item</h1>
        <p className="muted">Update the details of your report.</p>
      </div>
      <ReportWizard
        initial={item}
        submitLabel="Save changes"
        submitting={submitting}
        error={error}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
