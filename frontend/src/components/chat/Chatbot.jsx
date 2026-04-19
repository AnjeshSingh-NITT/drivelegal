import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, RefreshCw, Zap } from 'lucide-react';
import { chatApi } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { genSessionId, simpleMd } from '../../utils/helpers';

const SUGGESTIONS = [
  'What is the fine for drunk driving?',
  'How much is the no helmet fine?',
  'What documents should I carry while driving?',
  'How do I pay a traffic challan online?',
  'What happens if I jump a red light?',
  'Can police seize my vehicle for no insurance?',
];

const SESSION_ID = genSessionId();

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 animate-fade-in">
      <div className="w-8 h-8 rounded-xl bg-lime/10 border border-lime/20 flex items-center justify-center shrink-0">
        <Bot size={15} className="text-lime" />
      </div>
      <div className="bubble-bot flex items-center gap-1.5 py-3.5">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex items-start gap-3 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-lime/10 border border-lime/20 flex items-center justify-center shrink-0 mt-0.5">
          <Bot size={15} className="text-lime" />
        </div>
      )}
      <div className={isUser ? 'bubble-user max-w-[80%]' : 'bubble-bot max-w-[85%]'}>
        {isUser
          ? <p>{msg.content}</p>
          : <p dangerouslySetInnerHTML={{ __html: simpleMd(msg.content) }} />
        }
        <p className="text-[10px] text-white/25 mt-1.5 font-mono">
          {new Date(msg.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}

export default function Chatbot() {
  const { location } = useApp();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Namaste! 🚗 I'm **DriveLegal**, your AI traffic law assistant for India.\n\nAsk me anything about traffic violations, fines, the Motor Vehicles Act, or your rights on the road. I can also give **${location.stateName || 'national'}**-specific information.`,
      ts: Date.now(),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = useCallback(async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;

    setInput('');
    setError(null);

    const userMsg = { role: 'user', content: msg, ts: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);

    try {
      const history = newMessages
        .slice(-10) // last 10 messages
        .map(m => ({ role: m.role, content: m.content }));

      const res = await chatApi.send({
        message: msg,
        history: history.slice(0, -1), // exclude the current message
        locationContext: {
          stateCode: location.stateCode,
          countryCode: location.countryCode,
        },
        sessionId: SESSION_ID,
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.reply,
        ts: Date.now(),
      }]);
    } catch (err) {
      setError(err.message);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Sorry, I encountered an issue: ${err.message}. Please try again.`,
        ts: Date.now(),
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, loading, messages, location]);

  function reset() {
    setMessages([{
      role: 'assistant',
      content: `Namaste! 🚗 I'm **DriveLegal**. How can I help you with traffic laws today?`,
      ts: Date.now(),
    }]);
    setInput('');
    setError(null);
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-lime/10 border border-lime/20 flex items-center justify-center">
            <Bot size={17} className="text-lime" />
          </div>
          <div>
            <p className="font-display font-semibold text-white text-sm">DriveLegal AI</p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-lime animate-pulse" />
              <span className="text-xs text-white/40 font-mono">Online</span>
            </div>
          </div>
        </div>
        <button onClick={reset} className="p-2 rounded-lg hover:bg-white/5 transition-colors text-white/30 hover:text-white/60" title="New conversation">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide">
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Quick suggestions (only show at start) */}
      {messages.length <= 1 && (
        <div className="px-5 pb-3">
          <p className="text-xs text-white/30 font-mono mb-2 uppercase tracking-widest">Quick questions</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.slice(0, 3).map((s, i) => (
              <button
                key={i}
                onClick={() => send(s)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10
                           text-xs text-white/60 hover:text-white hover:bg-white/8 hover:border-white/20
                           transition-all duration-150 font-body"
              >
                <Zap size={10} className="text-lime" />
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-white/[0.06]">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about traffic fines, laws, rights…"
            rows={1}
            maxLength={1000}
            className="field resize-none flex-1 py-3 leading-relaxed max-h-32"
            style={{ minHeight: '46px' }}
            onInput={e => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
            }}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || loading}
            className="btn-primary h-[46px] w-[46px] flex items-center justify-center p-0 rounded-xl shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-[10px] text-white/20 mt-1.5 font-mono text-right">
          {input.length}/1000 · Enter to send
        </p>
      </div>
    </div>
  );
}
