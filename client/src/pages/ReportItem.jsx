import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, LOCATIONS } from '../constants';
import { CategoryIcon, ImageIcon } from '../components/Icons';

const initialForm = {
  reportType: 'lost',
  title: '',
  description: '',
  category: CATEGORIES[0],
  location: LOCATIONS[0],
  timestamp: '',
};

export default function ReportItem() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(initialForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFile = (e) => {
    const selected = e.target.files[0];
    setFile(selected || null);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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

      const payload = {
        ...form,
        timestamp: new Date(form.timestamp).toISOString(),
        images,
      };

      const res = await api.post('/items', payload);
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
        <p className="muted">Let others know what you lost or found on campus.</p>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="type-toggle">
          {['lost', 'found'].map((t) => (
            <button
              key={t}
              type="button"
              className={`toggle-btn ${form.reportType === t ? `active active-${t}` : ''}`}
              onClick={() => setForm({ ...form, reportType: t })}
            >
              I {t} an item
            </button>
          ))}
        </div>

        <label>
          Title
          <input
            type="text"
            name="title"
            placeholder="e.g. Black wireless earbuds"
            value={form.title}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            rows={4}
            placeholder="Include distinguishing details — brand, color, any marks…"
            value={form.description}
            onChange={handleChange}
            required
          />
        </label>

        <div className="form-row">
          <label>
            Category
            <select name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Location
            <select name="location" value={form.location} onChange={handleChange}>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="category-preview">
          <CategoryIcon category={form.category} width={16} height={16} />
          <span>{form.category}</span>
        </div>

        <label>
          Date &amp; time
          <input type="datetime-local" name="timestamp" value={form.timestamp} onChange={handleChange} required />
        </label>

        <label>Photo (optional)</label>
        <label className="upload-drop" htmlFor="photo-upload">
          {preview ? (
            <img className="upload-preview" src={preview} alt="Preview" />
          ) : (
            <div className="upload-drop-empty">
              <ImageIcon width={26} height={26} />
              <span>Click to add a photo</span>
              <span className="muted small">JPEG, PNG or WebP, up to 5MB</span>
            </div>
          )}
        </label>
        <input
          id="photo-upload"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFile}
          hidden
        />

        <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit report'}
        </button>
      </form>
    </div>
  );
}
