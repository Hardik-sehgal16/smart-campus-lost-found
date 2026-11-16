import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import ReportWizard from '../components/ReportWizard';

export default function ReportItem() {
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (form, file) => {
    setError('');
    setSubmitting(true);
    try {
      let images = [];
      if (file) {
        const data = new FormData();
        data.append('image', file);
        const uploadRes = await api.post('/items/upload', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        images = [uploadRes.data.data.fileUrl];
      }

      const res = await api.post('/items', { ...form, images });
      toast.success(`${form.reportType === 'lost' ? 'Lost' : 'Found'} report submitted`);
      navigate(`/items/${res.data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <h1>Report an item</h1>
        <p className="muted">
          Let others know what you lost or found on campus. The more detail you add, the better the AI
          matching engine can pair it up.
        </p>
      </div>
      <ReportWizard submitLabel="Submit report" submitting={submitting} error={error} onSubmit={handleSubmit} />
    </div>
  );
}
