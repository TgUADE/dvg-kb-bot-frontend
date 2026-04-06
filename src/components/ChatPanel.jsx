import { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { streamChat } from '../api.js';

export default function ChatPanel({ onDataChanged }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef(null);
  const abortRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMsg = useCallback((msg) =>
    setMessages(prev => [...prev, { id: Date.now() + Math.random(), ...msg }]), []);

  const updateLast = useCallback((updater) =>
    setMessages(prev => {
      const copy = [...prev];
      copy[copy.length - 1] = updater(copy[copy.length - 1]);
      return copy;
    }), []);

  const startToolStep = useCallback((tool, toolInput) =>
    setMessages(prev => {
      const next = [...prev];
      const last = next[next.length - 1];

      if (last?.role === 'assistant' && last.pending) {
        if (!last.text) {
          next.pop();
        } else {
          next[next.length - 1] = { ...last, pending: false };
        }
      }

      next.push({ id: Date.now() + Math.random(), role: 'tool', tool, input: toolInput });
      next.push({ id: Date.now() + Math.random(), role: 'assistant', text: '', pending: true });
      return next;
    }), []);

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput('');

    const userMsg = { role: 'user', content: text };
    addMsg({ role: 'user', text });

    const history = [
      ...messages.filter(m => m.role === 'user' || m.role === 'assistant').map(m => ({
        role: m.role,
        content: m.text || m.content || '',
      })),
      userMsg,
    ];

    setStreaming(true);
    const abortController = new AbortController();
    abortRef.current = abortController;

    // Placeholder for AI response
    addMsg({ role: 'assistant', text: '', pending: true });

    try {
      const res = await streamChat(history, abortController.signal);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const event = JSON.parse(line.slice(6));

          if (event.type === 'text') {
            updateLast(m => ({ ...m, text: (m.text || '') + event.text, pending: false }));
          }
          if (event.type === 'tool_start') {
            startToolStep(event.tool, event.input);
          }
          if (event.type === 'done') {
            updateLast(m => ({ ...m, pending: false }));
            onDataChanged?.();
          }
          if (event.type === 'error') {
            updateLast(m => ({ ...m, text: `Error: ${event.message}`, pending: false, error: true }));
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        updateLast(m => ({ ...m, text: 'Error de conexión', pending: false, error: true }));
      }
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  function clear() {
    abortRef.current?.abort();
    setMessages([]);
    setStreaming(false);
  }

  return (
    <section className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-title">
          <BotIcon />
          <span>Asistente IA</span>
        </div>
        <button className="icon-btn muted" onClick={clear} title="Limpiar chat">
          <TrashIcon />
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <BotIcon size={32} />
            <p>¿En qué puedo ayudarte?</p>
            <div className="chat-suggestions">
              {[
                'Lista todos los clientes',
                'Busca clientes de Acme Corp',
                'Muestra los archivos del cliente 1',
              ].map(s => (
                <button key={s} className="suggestion" onClick={() => { setInput(s); inputRef.current?.focus(); }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => {
          if (msg.role === 'tool') {
            return (
              <div key={msg.id} className="msg-tool">
                <ToolIcon />
                <span>{TOOL_LABELS[msg.tool] || msg.tool}</span>
              </div>
            );
          }
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="msg-row msg-user-row">
                <div className="msg msg-user">{msg.text}</div>
              </div>
            );
          }
          return (
            <div key={msg.id} className="msg-row msg-bot-row">
              <div className={`msg msg-bot${msg.error ? ' msg-error' : ''}`}>
                {msg.pending && !msg.text ? (
                  <span className="typing"><span /><span /><span /></span>
                ) : (
                  <MessageText text={msg.text} />
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-wrap">
        <textarea
          ref={inputRef}
          className="chat-input"
          placeholder="Escribe un mensaje… (Enter para enviar)"
          rows={2}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={streaming}
        />
        <button
          className="btn btn-primary send-btn"
          onClick={send}
          disabled={!input.trim() || streaming}
        >
          {streaming ? <span className="spinner-sm" /> : <SendIcon />}
        </button>
      </div>
    </section>
  );
}

function MessageText({ text }) {
  return (
    <ReactMarkdown
      components={{
        p: ({ children }) => <p style={{ margin: '0 0 0.4em' }}>{children}</p>,
        ul: ({ children }) => <ul style={{ margin: '0.2em 0', paddingLeft: '1.4em' }}>{children}</ul>,
        ol: ({ children }) => <ol style={{ margin: '0.2em 0', paddingLeft: '1.4em' }}>{children}</ol>,
        li: ({ children }) => <li style={{ marginBottom: '0.15em' }}>{children}</li>,
        strong: ({ children }) => <strong style={{ fontWeight: 600 }}>{children}</strong>,
        code: ({ children }) => (
          <code style={{ background: 'rgba(0,0,0,0.08)', borderRadius: 3, padding: '0.1em 0.35em', fontSize: '0.88em', fontFamily: 'monospace' }}>
            {children}
          </code>
        ),
        pre: ({ children }) => (
          <pre style={{ background: 'rgba(0,0,0,0.08)', borderRadius: 6, padding: '0.6em 0.8em', fontSize: '0.85em', overflowX: 'auto', margin: '0.4em 0' }}>
            {children}
          </pre>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

const TOOL_LABELS = {
  list_clients: '🔍 Buscando clientes...',
  get_client: '📋 Obteniendo cliente...',
  create_client: '✨ Creando cliente...',
  update_client: '✏️ Actualizando cliente...',
  list_files: '📁 Listando archivos...',
  read_file: '📄 Leyendo archivo...',
  write_file: '💾 Guardando archivo...',
};

// Icons
const BotIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M12 11V7"/><circle cx="12" cy="5" r="2"/>
    <line x1="8" y1="15" x2="8" y2="17"/><line x1="16" y1="15" x2="16" y2="17"/>
  </svg>
);
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);
const ToolIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
