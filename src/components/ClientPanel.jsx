import { useState, useEffect, useRef, useCallback } from 'react';
import { clients as clientsApi, files as filesApi } from '../api.js';
import Modal from './Modal.jsx';

export default function ClientPanel({ clientId, onDeleted, onSaved }) {
  const [client, setClient] = useState(null);
  const [activeTab, setActiveTab] = useState('files');
  const [showEdit, setShowEdit] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    if (!clientId) { setClient(null); return; }
    const data = await clientsApi.get(clientId);
    setClient(data);
  }, [clientId]);

  useEffect(() => { load(); }, [load]);

  async function handleSave(data) {
    await clientsApi.update(clientId, data);
    setShowEdit(false);
    load();
    onSaved?.();
  }

  async function handleDelete() {
    if (!confirm(`¿Eliminar a "${client.name}"? Esta acción no se puede deshacer.`)) return;
    await clientsApi.delete(clientId);
    onDeleted?.();
  }

  async function uploadFiles(fileList) {
    if (!fileList?.length) return;
    setUploading(true);
    try {
      for (const file of fileList) {
        await filesApi.upload(clientId, file);
      }
      load();
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(fileId, name) {
    if (!confirm(`¿Eliminar "${name}"?`)) return;
    await filesApi.delete(clientId, fileId);
    load();
  }

  if (!clientId) {
    return (
      <div className="panel-empty">
        <div className="panel-empty-inner">
          <EmptyIcon />
          <p>Selecciona un cliente del panel lateral</p>
          <span>o crea uno nuevo con el botón +</span>
        </div>
      </div>
    );
  }

  if (!client) {
    return <div className="panel-empty"><div className="spinner" /></div>;
  }

  return (
    <main className="client-panel">
      {/* Header */}
      <div className="cp-header">
        <div className="cp-title">
          <div className="cp-avatar">{client.name[0].toUpperCase()}</div>
          <div>
            <h1>{client.name}</h1>
            <p className="cp-meta">
              {[client.company, client.email, client.phone].filter(Boolean).join(' · ') || 'Sin información adicional'}
            </p>
          </div>
        </div>
        <div className="cp-actions">
          <button className="btn btn-ghost" onClick={() => setShowEdit(true)}>Editar</button>
          <button className="btn btn-danger-ghost" onClick={handleDelete}>Eliminar</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {['files', 'info'].map(t => (
          <button
            key={t}
            className={`tab${activeTab === t ? ' active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {t === 'files' ? `Archivos (${client.files?.length ?? 0})` : 'Información'}
          </button>
        ))}
      </div>

      {/* Tab: Files */}
      {activeTab === 'files' && (
        <div className="tab-content">
          {/* Drop zone */}
          <div
            className={`drop-zone${dragOver ? ' drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); uploadFiles(e.dataTransfer.files); }}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={e => uploadFiles(e.target.files)}
            />
            {uploading ? (
              <><span className="spinner-sm" /> Subiendo...</>
            ) : (
              <><UploadIcon /> Arrastra archivos aquí o <span className="link">haz clic para seleccionar</span></>
            )}
          </div>

          {/* File list */}
          {client.files?.length === 0 ? (
            <div className="files-empty">Sin archivos. Sube el primero.</div>
          ) : (
            <ul className="file-list">
              {client.files?.map(f => (
                <li key={f.id} className="file-row">
                  <FileIcon mime={f.mimeType} />
                  <div className="file-info">
                    <span className="file-name">{f.name}</span>
                    <span className="file-meta">{formatBytes(f.size)} · {formatDate(f.createdAt)}</span>
                  </div>
                  <button
                    className="icon-btn muted"
                    onClick={() => deleteFile(f.id, f.name)}
                    title="Eliminar archivo"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Tab: Info */}
      {activeTab === 'info' && (
        <div className="tab-content">
          <table className="info-table">
            <tbody>
              {[
                ['Empresa', client.company],
                ['Email', client.email],
                ['Teléfono', client.phone],
                ['Creado', formatDate(client.createdAt)],
                ['Actualizado', formatDate(client.updatedAt)],
              ].filter(([, v]) => v).map(([k, v]) => (
                <tr key={k}>
                  <td className="info-label">{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {client.notes && (
            <div className="notes-block">
              <div className="notes-label">Notas</div>
              <div className="notes-body">{client.notes}</div>
            </div>
          )}
          {!client.company && !client.email && !client.phone && !client.notes && (
            <div className="files-empty">Sin información adicional registrada.</div>
          )}
        </div>
      )}

      {showEdit && (
        <Modal
          title="Editar cliente"
          defaultValues={client}
          onSave={handleSave}
          onClose={() => setShowEdit(false)}
        />
      )}
    </main>
  );
}

// Helpers
function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 ** 2).toFixed(1)} MB`;
}
function formatDate(s) {
  return new Date(s).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Icons
const UploadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
    <polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/>
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
  </svg>
);
const EmptyIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
function FileIcon({ mime }) {
  const color = mime?.includes('pdf') ? '#ef4444'
    : mime?.includes('image') ? '#8b5cf6'
    : mime?.includes('text') ? '#3b82f6'
    : '#6b7280';
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  );
}
