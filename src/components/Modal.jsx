import { useEffect, useRef, useState } from 'react';

const FIELDS = [
  { name: 'name',    label: 'Nombre',   type: 'text',  required: true },
  { name: 'company', label: 'Empresa',  type: 'text' },
  { name: 'email',   label: 'Email',    type: 'email' },
  { name: 'phone',   label: 'Teléfono', type: 'tel' },
  { name: 'notes',   label: 'Notas',    type: 'textarea' },
];

export default function Modal({ title, defaultValues = {}, onSave, onClose, loading: externalLoading }) {
  const [form, setForm] = useState(() =>
    FIELDS.reduce((acc, f) => ({ ...acc, [f.name]: defaultValues?.[f.name] ?? '' }), {})
  );
  const [saving, setSaving] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  }

  function set(name, val) {
    setForm(f => ({ ...f, [name]: val }));
  }

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {FIELDS.map((f, i) => (
            <div key={f.name} className="field">
              <label htmlFor={f.name}>
                {f.label}{f.required && <span className="required">*</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  id={f.name}
                  rows={3}
                  value={form[f.name]}
                  onChange={e => set(f.name, e.target.value)}
                />
              ) : (
                <input
                  id={f.name}
                  ref={i === 0 ? firstRef : null}
                  type={f.type}
                  value={form[f.name]}
                  onChange={e => set(f.name, e.target.value)}
                  required={f.required}
                />
              )}
            </div>
          ))}

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner-sm" /> : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
