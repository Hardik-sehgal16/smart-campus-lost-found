import { useMemo, useState } from 'react';
import { CATEGORIES, LOCATIONS, COMMON_COLORS } from '../constants';
import { CategoryIcon, ImageIcon, MapPinIcon, ClockIcon, CheckIcon, ChevronLeftIcon } from './Icons';
import { fileUrl } from '../api/client';

const toLocalInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const STEPS = ['Photo', 'Describe', 'Location', 'Date & time', 'Review'];

export default function ReportWizard({ initial = {}, submitLabel = 'Submit report', submitting = false, error = '', onSubmit }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    reportType: initial.reportType || 'lost',
    title: initial.title || '',
    description: initial.description || '',
    category: initial.category || CATEGORIES[0],
    color: initial.color || '',
    brand: initial.brand || '',
    location: initial.location || LOCATIONS[0],
    timestamp: toLocalInput(initial.timestamp) || '',
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial.images?.[0] ? fileUrl(initial.images[0]) : null);
  const [localError, setLocalError] = useState('');

  const maxDate = useMemo(() => toLocalInput(new Date()), []);
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const onChange = (e) => set(e.target.name, e.target.value);

  const handleFile = (e) => {
    const selected = e.target.files[0];
    if (selected && selected.size > 5 * 1024 * 1024) {
      setLocalError('That image is over 5MB — pick a smaller one.');
      return;
    }
    setLocalError('');
    setFile(selected || null);
    if (selected) setPreview(URL.createObjectURL(selected));
  };

  const validateStep = (s) => {
    setLocalError('');
    if (s === 0 && !preview) {
      setLocalError('Add a photo — every report needs one.');
      return false;
    }
    if (s === 1 && (!form.title.trim() || !form.description.trim())) {
      setLocalError('Add a title and a short description.');
      return false;
    }
    if (s === 3) {
      if (!form.timestamp) {
        setLocalError('Pick the date and time.');
        return false;
      }
      if (new Date(form.timestamp).getTime() > Date.now() + 60000) {
        setLocalError('The date can’t be in the future.');
        return false;
      }
    }
    return true;
  };

  const next = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };
  const back = () => {
    setLocalError('');
    setStep((s) => Math.max(0, s - 1));
  };

  const submit = () => {
    for (let s = 0; s < STEPS.length; s += 1) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }
    onSubmit(
      {
        ...form,
        color: form.color.trim(),
        brand: form.brand.trim(),
        timestamp: new Date(form.timestamp).toISOString(),
      },
      file
    );
  };

  return (
    <div className="wizard">
      <div className="wizard-rail">
        {STEPS.map((label, i) => (
          <div key={label} style={{ display: 'contents' }}>
            <button
              type="button"
              className={`wizard-step ${i < step ? 'done' : ''} ${i === step ? 'current' : ''}`}
              onClick={() => i < step && setStep(i)}
            >
              <span className="dot">{i < step ? <CheckIcon width={14} height={14} /> : i + 1}</span>
              <span className="lbl">{label}</span>
            </button>
            {i < STEPS.length - 1 && (
              <span className="wizard-line">
                <i style={{ '--p': i < step ? 1 : 0 }} />
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="wizard-body">
      {(error || localError) && <div className="alert alert-error">{error || localError}</div>}

      {step === 0 && (
        <div className="wizard-panel">
          <h2>Add a photo</h2>
          <span className="muted">Required — helps the AI matching engine and lets others recognise it.</span>
          <label className="upload-drop" htmlFor="wiz-photo">
            {preview ? (
              <img className="upload-preview" src={preview} alt="Preview" />
            ) : (
              <div className="upload-drop-empty">
                <ImageIcon width={28} height={28} />
                <span>Click to add a photo</span>
                <span className="muted small">JPEG, PNG or WebP · up to 5MB</span>
              </div>
            )}
          </label>
          <input id="wiz-photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} hidden />
        </div>
      )}

      {step === 1 && (
        <div className="wizard-panel">
          <h2>Describe the item</h2>
          <span className="muted">What is it, and is it lost or found?</span>
          <div className="type-toggle">
            {['lost', 'found'].map((t) => (
              <button
                key={t}
                type="button"
                className={`toggle-btn ${form.reportType === t ? `active active-${t}` : ''}`}
                onClick={() => set('reportType', t)}
              >
                I {t} an item
              </button>
            ))}
          </div>
          <label>
            Title
            <input
              name="title"
              value={form.title}
              onChange={onChange}
              placeholder="e.g. Black wireless earbuds"
              maxLength={120}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              rows={4}
              value={form.description}
              onChange={onChange}
              placeholder="Distinguishing details — marks, contents, anything only the owner would know…"
            />
          </label>
          <div className="form-row">
            <label>
              Colour <span className="label-hint">optional</span>
              <input name="color" list="wiz-colors" value={form.color} onChange={onChange} placeholder="e.g. navy blue" maxLength={40} />
              <datalist id="wiz-colors">
                {COMMON_COLORS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label>
              Brand <span className="label-hint">optional</span>
              <input name="brand" value={form.brand} onChange={onChange} placeholder="e.g. Sony" maxLength={60} />
            </label>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="wizard-panel">
          <h2>Category &amp; location</h2>
          <span className="muted">Where on campus, and what kind of thing?</span>
          <div className="form-row">
            <label>
              Category
              <select name="category" value={form.category} onChange={onChange}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Location
              <select name="location" value={form.location} onChange={onChange}>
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
            <span className="dot-sep">·</span>
            <MapPinIcon width={13} height={13} />
            <span>{form.location}</span>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="wizard-panel">
          <h2>When did it happen?</h2>
          <span className="muted">The closer in time two reports are, the stronger the match.</span>
          <label>
            Date &amp; time
            <input
              type="datetime-local"
              name="timestamp"
              value={form.timestamp}
              max={maxDate}
              onChange={onChange}
            />
          </label>
        </div>
      )}

      {step === 4 && (
        <div className="wizard-panel">
          <h2>Review &amp; submit</h2>
          <span className="muted">Quick check before it goes live.</span>
          <div className="card" style={{ display: 'grid', gap: '0.6rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div className="match-card-thumb" style={{ width: 60, height: 60 }}>
                {preview ? <img src={preview} alt="" /> : <CategoryIcon category={form.category} width={22} height={22} />}
              </div>
              <div>
                <span className={`badge-inline badge-${form.reportType}`}>{form.reportType}</span>
                <strong style={{ display: 'block', marginTop: 4 }}>{form.title || 'Untitled item'}</strong>
              </div>
            </div>
            <p className="muted small" style={{ margin: 0 }}>{form.description || 'No description'}</p>
            <div className="item-card-tags">
              <span className="chip"><CategoryIcon category={form.category} width={12} height={12} /> {form.category}</span>
              <span className="chip"><MapPinIcon width={12} height={12} /> {form.location}</span>
              {form.color && <span className="chip">{form.color}</span>}
              {form.brand && <span className="chip">{form.brand}</span>}
              <span className="chip">
                <ClockIcon width={12} height={12} />{' '}
                {form.timestamp ? new Date(form.timestamp).toLocaleString() : 'no date'}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="wizard-nav">
        <button type="button" className="btn btn-ghost" onClick={back} disabled={step === 0}>
          <ChevronLeftIcon width={15} height={15} /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn btn-primary" onClick={next}>
            Continue
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? 'Saving…' : submitLabel}
          </button>
        )}
      </div>
      </div>
    </div>
  );
}
