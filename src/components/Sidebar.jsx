import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { clients as clientsApi } from '../api.js';
import Modal from './Modal.jsx';

export default function Sidebar({ selectedId, onSelect, refreshKey }) {
  const { user, logout } = useAuth();
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const load = useCallback(async () => {
    const data = await clientsApi.list(search || undefined);
    setList(data);
  }, [search]);

  useEffect(() => { load(); }, [load, refreshKey]);

  async function handleSave(data) {
    if (editTarget) {
      await clientsApi.update(editTarget.id, data);
    } else {
      const created = await clientsApi.create(data);
      onSelect(created.id);
    }
    setShowModal(false);
    setEditTarget(null);
    load();
  }

  function openNew() { setEditTarget(null); setShowModal(true); }

  return (
    <aside className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8" fill="#3b82f6"/>
            <path d="M10 26V14l8-5 8 5v12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <rect x="14" y="19" width="8" height="7" rx="1" stroke="white" strokeWidth="2"/>
          </svg>
          <span>Asistente</span>
        </div>
        <button className="icon-btn" onClick={openNew} title="Nuevo cliente">
          <PlusIcon />
        </button>
      </div>

      {/* Search */}
      <div className="sidebar-search">
        <SearchIcon />
        <input
          type="search"
          placeholder="Buscar cliente..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* List */}
      <ul className="client-list">
        {list.length === 0 && (
          <li className="client-empty">
            {search ? 'Sin resultados' : 'No hay clientes aún'}
          </li>
        )}
        {list.map(c => (
          <li
            key={c.id}
            className={`client-item${selectedId === c.id ? ' active' : ''}`}
            onClick={() => onSelect(c.id)}
          >
            <div className="client-avatar">{c.name[0].toUpperCase()}</div>
            <div className="client-info">
              <div className="client-name">{c.name}</div>
              {c.company && <div className="client-company">{c.company}</div>}
            </div>
            {c._count?.files > 0 && (
              <span className="file-badge">{c._count.files}</span>
            )}
          </li>
        ))}
      </ul>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
          <div>
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role === 'ADMIN' ? 'Administrador' : 'Empleado'}</div>
          </div>
        </div>
        <button className="icon-btn muted" onClick={logout} title="Cerrar sesión">
          <LogoutIcon />
        </button>
      </div>

      {showModal && (
        <Modal
          title={editTarget ? 'Editar cliente' : 'Nuevo cliente'}
          defaultValues={editTarget}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditTarget(null); }}
        />
      )}
    </aside>
  );
}

// Icons
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/>
  </svg>
);
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="7" cy="7" r="4"/><line x1="11" y1="11" x2="15" y2="15"/>
  </svg>
);
const LogoutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/><polyline points="11 11 14 8 11 5"/><line x1="14" y1="8" x2="6" y2="8"/>
  </svg>
);
