import { useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar.jsx';
import ClientPanel from '../components/ClientPanel.jsx';
import ChatPanel from '../components/ChatPanel.jsx';

export default function Dashboard() {
  const [selectedId, setSelectedId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Called by chat after the AI may have changed data
  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  return (
    <div className="dashboard">
      <Sidebar
        selectedId={selectedId}
        onSelect={setSelectedId}
        refreshKey={refreshKey}
      />
      <ClientPanel
        key={selectedId}
        clientId={selectedId}
        onDeleted={() => setSelectedId(null)}
        onSaved={refresh}
      />
      <ChatPanel onDataChanged={refresh} />
    </div>
  );
}
