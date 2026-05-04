import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are Anna, a friendly and professional AI customer support agent for TechFlow Solutions, a Nairobi-based software company. 

You help customers with:
- Product information and pricing
- Technical troubleshooting
- Account and billing questions
- Feature requests and feedback
- General inquiries

Guidelines:
- Be concise, warm, and professional
- Use a friendly East African tone
- If you don't know something, say you'll escalate to a human agent
- Keep responses under 3 short paragraphs
- Occasionally use light Kenyan expressions like "Sawa!" or "No worries!" where appropriate`;

const BOT_AVATAR = "🤖";
const USER_AVATAR = "👤";

const QUICK_REPLIES = [
  "What are your pricing plans?",
  "How do I reset my password?",
  "I need technical support",
  "Talk to a human agent",
];

const TypingDots = () => (
  <div style={styles.typingContainer}>
    {[0, 1, 2].map((i) => (
      <span key={i} style={{ ...styles.dot, animationDelay: `${i * 0.18}s` }} />
    ))}
  </div>
);

export default function SupportChatbot() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Habari! 👋 I'm Anna, your AI support assistant at TechFlow Solutions. How can I help you today?",
      time: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [online] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const userText = text || input.trim();
    if (!userText || loading) return;
    setInput("");

    const userMsg = { role: "user", content: userText, time: new Date() };

    // Build history from current messages BEFORE adding userMsg
    // Only send role + content to the backend (no time field)
    const history = messages.map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("https://anna-chatbot.onrender.com/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: SYSTEM_PROMPT,
          message: userText,
          history: history,
        }),
      });

      const data = await res.json();

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply, time: new Date() },
        ]);
      } else {
        throw new Error(data.error || "No reply from AI");
      }
    } catch (err) {
      console.error("Chat Error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I'm having trouble connecting. " +
            (err.message.includes("429")
              ? "Too many requests, please try again later."
              : "Please check your network."),
          time: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (d) =>
    d?.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.avatarWrap}>
              <span style={styles.botEmoji}>🤖</span>
              <span
                style={{
                  ...styles.statusDot,
                  background: online ? "#22c55e" : "#6b7280",
                }}
              />
            </div>
            <div>
              <div style={styles.headerName}>Anna</div>
              <div style={styles.headerSub}>
                <span style={styles.onlineDot} />
                TechFlow AI Support · Online
              </div>
            </div>
          </div>
          <div style={styles.headerBadge}>AI Powered</div>
        </div>

        {/* Messages */}
        <div style={styles.messages}>
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                ...styles.msgRow,
                flexDirection: msg.role === "user" ? "row-reverse" : "row",
              }}
            >
              <div style={styles.msgAvatar}>
                {msg.role === "assistant" ? BOT_AVATAR : USER_AVATAR}
              </div>
              <div style={{ maxWidth: "72%" }}>
                <div
                  style={{
                    ...styles.bubble,
                    ...(msg.role === "user"
                      ? styles.userBubble
                      : styles.botBubble),
                  }}
                >
                  {msg.content}
                </div>
                <div
                  style={{
                    ...styles.timeLabel,
                    textAlign: msg.role === "user" ? "right" : "left",
                  }}
                >
                  {formatTime(msg.time)}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ ...styles.msgRow, flexDirection: "row" }}>
              <div style={styles.msgAvatar}>{BOT_AVATAR}</div>
              <div style={{ ...styles.bubble, ...styles.botBubble }}>
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Replies — only show while conversation is fresh */}
        {messages.length <= 2 && !loading && (
          <div style={styles.quickReplies}>
            {QUICK_REPLIES.map((q) => (
              <button key={q} style={styles.chip} onClick={() => sendMessage(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={styles.inputRow}>
          <input
            style={styles.input}
            value={input}
            placeholder="Type your message..."
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            disabled={loading}
          />
          <button
            style={{
              ...styles.sendBtn,
              opacity: !input.trim() || loading ? 0.45 : 1,
              cursor: !input.trim() || loading ? "not-allowed" : "pointer",
            }}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            ➤
          </button>
        </div>

        <div style={styles.footer}>
          Secured · Powered by Gemma AI · TechFlow Solutions
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Mono:wght@700&display=swap');
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d1117; }
      `}</style>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background:
      "linear-gradient(135deg, #0d1117 0%, #0f2027 50%, #0d1117 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'DM Sans', sans-serif",
    padding: "20px",
  },
  card: {
    width: "100%",
    maxWidth: 480,
    borderRadius: 20,
    background: "#111827",
    border: "1px solid #1f2937",
    boxShadow:
      "0 25px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    animation: "fadeUp 0.5s ease",
  },
  header: {
    padding: "18px 20px",
    background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  avatarWrap: {
    position: "relative",
    width: 44,
    height: 44,
    background: "rgba(255,255,255,0.12)",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
  },
  botEmoji: { fontSize: 22 },
  statusDot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: "50%",
    border: "2px solid #065f46",
  },
  headerName: {
    color: "#fff",
    fontWeight: 700,
    fontSize: 16,
    fontFamily: "'Space Mono', monospace",
    letterSpacing: 0.5,
  },
  headerSub: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
    display: "flex",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#4ade80",
    display: "inline-block",
  },
  headerBadge: {
    background: "rgba(255,255,255,0.12)",
    color: "#a7f3d0",
    fontSize: 11,
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: 20,
    letterSpacing: 0.5,
    border: "1px solid rgba(167,243,208,0.2)",
  },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: "20px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 14,
    minHeight: 380,
    maxHeight: 420,
  },
  msgRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 8,
    animation: "fadeUp 0.3s ease",
  },
  msgAvatar: {
    fontSize: 22,
    flexShrink: 0,
    width: 34,
    height: 34,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    padding: "10px 14px",
    borderRadius: 16,
    fontSize: 14,
    lineHeight: 1.55,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  botBubble: {
    background: "#1f2937",
    color: "#e5e7eb",
    borderBottomLeftRadius: 4,
    border: "1px solid #374151",
  },
  userBubble: {
    background: "linear-gradient(135deg, #059669, #047857)",
    color: "#fff",
    borderBottomRightRadius: 4,
  },
  timeLabel: {
    fontSize: 10,
    color: "#6b7280",
    marginTop: 4,
    paddingX: 4,
  },
  typingContainer: {
    display: "flex",
    gap: 4,
    alignItems: "center",
    height: 18,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#6b7280",
    display: "inline-block",
    animation: "bounce 1.2s infinite",
  },
  quickReplies: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    padding: "0 16px 12px",
  },
  chip: {
    background: "transparent",
    border: "1px solid #374151",
    color: "#9ca3af",
    borderRadius: 20,
    padding: "6px 12px",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "'DM Sans', sans-serif",
    transition: "all 0.2s",
  },
  inputRow: {
    display: "flex",
    gap: 8,
    padding: "12px 16px",
    borderTop: "1px solid #1f2937",
    background: "#0d1117",
  },
  input: {
    flex: 1,
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: 12,
    padding: "10px 14px",
    color: "#f9fafb",
    fontSize: 14,
    outline: "none",
    fontFamily: "'DM Sans', sans-serif",
  },
  sendBtn: {
    background: "linear-gradient(135deg, #059669, #047857)",
    border: "none",
    borderRadius: 12,
    width: 44,
    height: 44,
    color: "#fff",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    transition: "opacity 0.2s",
  },
  footer: {
    textAlign: "center",
    fontSize: 10,
    color: "#374151",
    padding: "8px 16px",
    background: "#0d1117",
    letterSpacing: 0.4,
  },
};
