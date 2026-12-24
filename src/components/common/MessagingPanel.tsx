"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createClient, type Message, type PubSubClient } from "@ably/pubsub-device";
import { ArrowDown, ArrowLeft, Check, ChevronDown, ChevronUp, Copy, Flower2, Leaf, Plus, Search, Send, UserRound, Wifi, WifiOff, Wind, X } from "lucide-react";
import styles from "./MessagingPanel.module.css";

type Peer = { id: string; name: string; email: string; role: string };
type Conversation = { id: string; participant: Peer; lastMessage: { content: string } | null; lastMessageAt?: string | null; unreadCount: number };
type ChatMessage = {
  id: string; conversationId: string; senderId: string; content: string; createdAt: string;
  isEdited: boolean; deletedAt: string | null;
  receipts?: Array<{ deliveredAt: string | null; readAt: string | null }>;
};
type Props = { role: "CUSTOMER" | "LIFE_COACH" | "ADMIN"; initialEmail?: string | null };

const QUICK_REPLIES = ["I finished today’s practice", "Can we schedule a session?", "I’m finding it hard to focus"];

async function api<T>(url: string, body?: object, method = body ? "POST" : "GET"): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

const errorText = (cause: unknown) => (cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
const roleText = (role: string) => role.toLowerCase().replace("_", " ");
const badge = (count: number) => (count > 99 ? "99+" : count);

function dayLabel(iso: string) {
  const date = new Date(iso);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return <>{text.split(new RegExp(`(${escaped})`, "gi")).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</>;
}

function Skeleton({ variant }: { variant: "list" | "thread" }) {
  return (
    <div className={variant === "list" ? styles.skeletonList : styles.skeletonThread} role="status" aria-label="Loading">
      {[0, 1, 2, 3].map((i) => <span key={i} className={styles.skeleton} />)}
    </div>
  );
}

export default function MessagingPanel({ role, initialEmail }: Props) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [loadedId, setLoadedId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [selfId, setSelfId] = useState("");
  const [realtime, setRealtime] = useState<PubSubClient | null>(null);
  const [chatQuery, setChatQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [matchStep, setMatchStep] = useState(0);
  const [people, setPeople] = useState<Peer[]>([]);
  const [breathing, setBreathing] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [atBottom, setAtBottom] = useState(true);

  const listRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef("");
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSentAt = useRef(0);
  const openedEmail = useRef<string | null>(null);

  const selected = conversations.find((c) => c.id === selectedId);
  const thread = messages.filter((m) => m.conversationId === selectedId);
  const lastId = thread.at(-1)?.id;
  const loadingThread = selectedId !== loadedId;

  const filter = chatQuery.trim().toLowerCase();
  const unreadChats = conversations.filter((c) => c.unreadCount > 0).length;
  const visible = conversations.filter(
    (c) =>
      (!unreadOnly || c.unreadCount > 0) &&
      [c.participant.name, c.participant.email, c.lastMessage?.content ?? ""].some((v) => v.toLowerCase().includes(filter)),
  );

  const term = searchOpen ? query.trim() : "";
  const matches = term ? thread.filter((m) => !m.deletedAt && m.content.toLowerCase().includes(term.toLowerCase())) : [];
  const step = matches.length ? ((matchStep % matches.length) + matches.length) % matches.length : 0;
  const activeId = matches[matches.length - 1 - step]?.id;

  const stopTyping = useCallback(() => {
    if (stopTimer.current) clearTimeout(stopTimer.current);
    if (!typingSentAt.current || !selectedRef.current) return;
    typingSentAt.current = 0;
    void api(`/api/messages/${selectedRef.current}/typing`, { typing: false }).catch(() => undefined);
  }, []);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const choose = useCallback((id: string) => {
    stopTyping();
    setSelectedId(id);
    setDraft("");
    setSearchOpen(false);
    setQuery("");
    setError("");
    setAtBottom(true);
  }, [stopTyping]);

  const loadConversations = useCallback(async () => {
    try {
      const data = await api<{ conversations: Conversation[]; totalUnread: number }>("/api/messages/conversations");
      setConversations(data.conversations);
      window.dispatchEvent(new CustomEvent("messages-updated", { detail: data.totalUnread }));
      // Auto-open the first chat only when both columns are visible.
      const wide = window.matchMedia("(min-width: 48rem)").matches;
      setSelectedId((current) =>
        data.conversations.some((c) => c.id === current) ? current : wide ? (data.conversations[0]?.id ?? "") : "",
      );
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const loadMessages = useCallback(async (id: string, acknowledge = true) => {
    try {
      const data = await api<{ messages: ChatMessage[] }>(`/api/messages/${id}`);
      if (selectedRef.current !== id) return;
      setMessages(data.messages);
    } finally {
      if (selectedRef.current === id) setLoadedId(id);
    }
    if (!acknowledge) return;
    for (const action of ["delivered", "read", "presence"]) {
      await fetch(`/api/messages/${id}/${action}`, { method: "POST" });
    }
    setConversations((current) => current.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));
    void loadConversations().catch(() => undefined);
  }, [loadConversations]);

  const openConversation = useCallback(async (address: string) => {
    setError("");
    try {
      const data = await api<{ id: string }>("/api/messages/conversations", { email: address });
      await loadConversations();
      choose(data.id);
    } catch (cause) {
      setError(errorText(cause));
    }
  }, [loadConversations, choose]);

  useEffect(() => {
    let cancelled = false;
    let client: PubSubClient | null = null;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadConversations().catch((cause) => setError(errorText(cause)));
    void api<{ user?: { id: string } }>("/api/auth/me")
      .then((data) => setSelfId(data.user?.id ?? ""))
      .catch(() => undefined);
    void api("/api/ably/token")
      .then(() => {
        if (cancelled) return;
        client = createClient({ authUrl: "/api/ably/token", authMethod: "GET" });
        client.connection.on("connected", () => setConnected(true));
        client.connection.on("disconnected", () => setConnected(false));
        client.connection.on("failed", () => setConnected(false));
        setRealtime(client);
      })
      .catch(() => setError("Live updates are unavailable. Saved messages still load."));

    return () => {
      cancelled = true;
      client?.close();
    };
  }, [loadConversations]);

  useEffect(() => {
    selectedRef.current = selectedId;
    if (selectedId) void loadMessages(selectedId).catch((cause) => setError(errorText(cause)));
  }, [selectedId, loadMessages]);

  useEffect(() => {
    if (!initialEmail || openedEmail.current === initialEmail) return;
    openedEmail.current = initialEmail;
    void Promise.resolve().then(() => openConversation(initialEmail));
  }, [initialEmail, openConversation]);

  useEffect(() => {
    if (!realtime || !selfId) return;
    const channel = realtime.channels.get(`user:${selfId}`);
    const refresh = () => void loadConversations().catch(() => undefined);
    void channel.subscribe("message.notification", refresh);
    return () => void channel.unsubscribe("message.notification", refresh);
  }, [realtime, selfId, loadConversations]);

  useEffect(() => {
    if (!realtime || !selectedId) return;
    let active = true;
    let dispose: (() => void) | undefined;
    let typingTimeout: number | undefined;

    const connect = async () => {
      await realtime.auth.authorize();
      if (!active) return;
      const channel = realtime.channels.get(`conversation:${selectedId}`);
      const refresh = () => void loadMessages(selectedId).catch(() => undefined);
      // Read receipts only need a re-fetch; acknowledging again could echo between devices.
      const refreshReceipts = () => void loadMessages(selectedId, false).catch(() => undefined);
      const onTyping = (message: Message) => {
        if (message.data?.userId === selfId) return;
        window.clearTimeout(typingTimeout);
        setTyping(Boolean(message.data?.typing));
        if (message.data?.typing) typingTimeout = window.setTimeout(() => setTyping(false), 5000);
      };
      const events = ["message.created", "message.updated", "message.deleted"];
      events.forEach((name) => void channel.subscribe(name, refresh));
      void channel.subscribe("messages.read", refreshReceipts);
      void channel.subscribe("typing", onTyping);
      dispose = () => {
        events.forEach((name) => void channel.unsubscribe(name, refresh));
        void channel.unsubscribe("messages.read", refreshReceipts);
        void channel.unsubscribe("typing", onTyping);
        void channel.detach();
      };
      await channel.attach();
    };
    void connect().catch((cause) => setError(errorText(cause)));

    return () => {
      active = false;
      window.clearTimeout(typingTimeout);
      setTyping(false);
      dispose?.();
    };
  }, [realtime, selectedId, selfId, loadMessages]);

  const scrollToLatest = () => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });

  // Scroll only the message list, never the whole page.
  useEffect(() => {
    scrollToLatest();
  }, [lastId, typing]);

  useEffect(() => {
    const list = listRef.current;
    const match = list?.querySelector<HTMLElement>("[data-active-match='true']");
    if (list && match) list.scrollTo({ top: match.offsetTop - list.clientHeight / 2, behavior: "smooth" });
  }, [activeId]);

  useEffect(() => {
    if (role !== "ADMIN") return;
    const timer = window.setTimeout(() => {
      void api<{ users: Peer[] }>(`/api/messages/users?q=${encodeURIComponent(email)}`)
        .then((data) => setPeople(data.users))
        .catch(() => setPeople([]));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [role, email]);

  const startConversation = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) return;
    void openConversation(email.trim()).then(() => setEmail(""));
  };

  const sendMessage = async (event?: FormEvent) => {
    event?.preventDefault();
    const content = draft.trim();
    const id = selectedId;
    if (!content || !id || sending) return;
    stopTyping();
    setSending(true);
    setDraft("");
    setError("");
    try {
      const data = await api<{ message: ChatMessage }>(`/api/messages/${id}`, { clientMessageId: crypto.randomUUID(), content });
      setMessages((current) => (current.some((m) => m.id === data.message.id) ? current : [...current, data.message]));
      void loadConversations().catch(() => undefined);
    } catch (cause) {
      if (selectedRef.current === id) setDraft(content);
      setError(errorText(cause));
    } finally {
      setSending(false);
    }
  };

  const signalTyping = () => {
    if (!selectedId) return;
    if (stopTimer.current) clearTimeout(stopTimer.current);
    if (Date.now() - typingSentAt.current > 3000) {
      typingSentAt.current = Date.now();
      void api(`/api/messages/${selectedId}/typing`, { typing: true }).catch(() => undefined);
    }
    stopTimer.current = setTimeout(stopTyping, 1400);
  };

  const onComposerKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void sendMessage();
  };

  const copyMessage = (message: ChatMessage) => {
    void navigator.clipboard
      .writeText(message.content)
      .then(() => {
        setCopiedId(message.id);
        window.setTimeout(() => setCopiedId(""), 1500);
      })
      .catch(() => setError("Could not copy the message. Select the text and copy it instead."));
  };

  return (
    <section className={styles.panel} aria-label="Messages" data-chat-open={Boolean(selected)}>
      <SkyScene />
      <header className={styles.heading}>
        <h2><Flower2 aria-hidden /> Messages</h2>
        <button type="button" className={styles.pill} onClick={() => setBreathing((open) => !open)} aria-pressed={breathing}>
          <Wind size={16} aria-hidden /> Breathe
        </button>
        <span className={styles.connection} data-connected={connected}>
          {connected ? <Wifi size={15} /> : <WifiOff size={15} />}
          {connected ? "Live" : "Saved chat"}
        </span>
      </header>

      {breathing && (
        <div className={styles.breathCard}>
          <span className={styles.breathOrb} aria-hidden />
          <p className={styles.phases}>
            <span>Breathe in for 4</span>
            <span>Hold for 4</span>
            <span>Breathe out for 6</span>
          </p>
          <button type="button" className={styles.iconButton} onClick={() => setBreathing(false)} aria-label="Close breathing guide"><X size={18} /></button>
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.iconButton} onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
        </div>
      )}

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <label className={styles.field}>
            <Search size={17} aria-hidden />
            <input type="search" value={chatQuery} onChange={(e) => setChatQuery(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
          </label>
          {role !== "CUSTOMER" && (
            <form className={styles.field} onSubmit={startConversation}>
              <Plus size={17} aria-hidden />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="New chat by email" aria-label="Email for new chat" maxLength={254} required />
              <button type="submit" className={styles.iconButton} aria-label="Start conversation"><Send size={16} /></button>
            </form>
          )}
          <div className={styles.tabs}>
            <button type="button" className={styles.pill} aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>All</button>
            <button type="button" className={styles.pill} aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>Unread ({unreadChats})</button>
          </div>
          <div className={styles.conversationList}>
            {loadingChats ? (
              <Skeleton variant="list" />
            ) : (
              visible.map((c) => (
                <button key={c.id} type="button" className={styles.conversation} aria-current={c.id === selectedId} onClick={() => choose(c.id)}>
                  <span className={styles.avatar}><UserRound size={18} /></span>
                  <span className={styles.conversationText}>
                    <strong><Highlight text={c.participant.name} term={chatQuery.trim()} /></strong>
                    <small><Highlight text={c.participant.email} term={chatQuery.trim()} /></small>
                    <span><Highlight text={c.lastMessage?.content || "Start a conversation"} term={chatQuery.trim()} /></span>
                  </span>
                  {c.unreadCount > 0 && <span className={styles.badge} aria-label={`${c.unreadCount} unread messages`}>{badge(c.unreadCount)}</span>}
                </button>
              ))
            )}
            {!loadingChats && !visible.length && (
              <p className={styles.empty}>
                {filter ? "No conversations match your search." : unreadOnly ? "You’re all caught up." : "No conversations yet. Message your assigned coach or student."}
              </p>
            )}
          </div>
        </aside>

        <div className={styles.chat}>
          {selected ? (
            <>
              <div className={styles.chatHead}>
                <button type="button" className={`${styles.iconButton} ${styles.back}`} onClick={() => choose("")} aria-label="Back to conversations"><ArrowLeft size={20} /></button>
                <span className={styles.avatar}><UserRound size={18} /></span>
                <div className={styles.peer}>
                  <strong>{selected.participant.name}</strong>
                  <small>
                    {selected.participant.email} ({roleText(selected.participant.role)})
                    {" · "}
                    <span>
                      {selected.lastMessageAt &&
                      Date.now() - new Date(selected.lastMessageAt).getTime() < 5 * 60 * 1000
                        ? "● Online"
                        : `○ Offline${
                            selected.lastMessageAt
                              ? ` · Last active ${new Date(selected.lastMessageAt).toLocaleString([], {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}`
                              : ""
                          }`}
                    </span>
                  </small>
                </div>
                <button type="button" className={styles.iconButton} onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))} aria-label="Search this chat" aria-expanded={searchOpen}><Search size={19} /></button>
              </div>

              {searchOpen && (
                <div className={styles.searchBar} role="search" onKeyDown={(e) => e.key === "Escape" && closeSearch()}>
                  <label className={styles.field}>
                    <Search size={16} aria-hidden />
                    <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setMatchStep(0); }} onKeyDown={(e) => e.key === "Enter" && setMatchStep(step + 1)} placeholder="Search in this chat" aria-label="Search in this chat" />
                  </label>
                  <output>{term ? (matches.length ? `${step + 1} of ${matches.length}` : "No results") : ""}</output>
                  <button type="button" className={styles.iconButton} onClick={() => setMatchStep(step + 1)} disabled={!matches.length} aria-label="Older result"><ChevronUp size={18} /></button>
                  <button type="button" className={styles.iconButton} onClick={() => setMatchStep(step - 1)} disabled={!matches.length} aria-label="Newer result"><ChevronDown size={18} /></button>
                  <button type="button" className={styles.iconButton} onClick={closeSearch} aria-label="Close search"><X size={18} /></button>
                </div>
              )}

              <div
                className={styles.messageList}
                ref={listRef}
                aria-live="polite"
                onScroll={(e) => {
                  const list = e.currentTarget;
                  setAtBottom(list.scrollHeight - list.scrollTop - list.clientHeight < 80);
                }}
              >
                {loadingThread ? (
                  <Skeleton variant="thread" />
                ) : (
                  thread.map((m, index) => {
                    const own = m.senderId === selfId;
                    const status = m.receipts?.some((r) => r.readAt) ? "Read" : m.receipts?.some((r) => r.deliveredAt) ? "Delivered" : "Sent";
                    const day = dayLabel(m.createdAt);
                    return (
                      <Fragment key={m.id}>
                        {(index === 0 || day !== dayLabel(thread[index - 1].createdAt)) && <p className={styles.day}>{day}</p>}
                        <div className={styles.messageRow} data-own={own} data-active-match={m.id === activeId}>
                          <article className={styles.bubble}>
                            <p>{m.deletedAt ? "Message deleted" : <Highlight text={m.content} term={term} />}</p>
                            <small>
                              <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                              {m.isEdited && <span>Edited</span>}
                              {own && <span>{status}</span>}
                            </small>
                          </article>
                          {!m.deletedAt && (
                            <button type="button" className={`${styles.iconButton} ${styles.copy}`} onClick={() => copyMessage(m)} aria-label={copiedId === m.id ? "Copied" : "Copy message"}>
                              {copiedId === m.id ? <Check size={15} /> : <Copy size={15} />}
                            </button>
                          )}
                        </div>
                      </Fragment>
                    );
                  })
                )}
                {!loadingThread && !thread.length && <p className={styles.empty}>No messages yet. Say hello to begin.</p>}
                {typing && <p className={styles.typing}>{selected.participant.name} is typing<span /><span /><span /></p>}
              </div>

              <div className={styles.footer}>
                {!atBottom && (
                  <button type="button" className={`${styles.pill} ${styles.jump}`} onClick={scrollToLatest}><ArrowDown size={15} aria-hidden /> Latest messages</button>
                )}
                {!draft && (
                  <div className={styles.replies}>
                    {QUICK_REPLIES.map((reply) => (
                      <button key={reply} type="button" className={styles.pill} onClick={() => setDraft(reply)}>{reply}</button>
                    ))}
                  </div>
                )}
                <form className={styles.composer} onSubmit={sendMessage}>
                  <textarea value={draft} onChange={(e) => { setDraft(e.target.value); signalTyping(); }} onKeyDown={onComposerKey} maxLength={4000} rows={1} placeholder="Write a message" aria-label="Message" />
                  <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message"><Send size={19} /></button>
                </form>
                {draft.length > 3500 && <small className={styles.count}>{4000 - draft.length} characters left</small>}
              </div>
            </>
          ) : (
            <div className={styles.blank}>
              <span><Leaf size={32} /></span>
              <h3>Your quiet space to connect</h3>
              <p>Take a slow breath, then choose a conversation.</p>
            </div>
          )}
        </div>
      </div>
      <GroundScene />
    </section>
  );
}

function SkyScene() {
  return (
    <svg className={styles.sky} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <circle className={styles.halo} cx="1040" cy="60" r="52" />
      <circle className={styles.sun} cx="1040" cy="60" r="28" />
      {["translate(120 40)", "translate(620 20) scale(.7)"].map((place) => (
        <g key={place} transform={place}>
          <path className={styles.cloud} d="M20 50a22 22 0 0 1 24-30 32 32 0 0 1 58 2 20 20 0 0 1 24 28Z" />
        </g>
      ))}
      {[320, 370, 410].map((x, i) => (
        <g key={x} transform={`translate(${x} ${40 + i * 12})`}>
          <path className={styles.bird} d="M0 0q7-8 14 0q7-8 14 0" />
        </g>
      ))}
      {[260, 480, 820].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path className={styles.leaf} d="M0 0C14-12 28-6 30 4 18 14 6 12 0 0Z" />
        </g>
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <svg className={styles.ground} viewBox="0 0 1200 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className={styles.hillFar} d="M0 110Q200 30 420 100T820 80T1200 70V160H0Z" />
      <path className={styles.hillNear} d="M0 130Q240 80 500 125T960 110T1200 120V160H0Z" />
      {[90, 420, 780, 1090].map((x) => (
        <g key={x} transform={`translate(${x} 45)`}>
          <path className={styles.trunk} d="M-5 90-2 30h4l3 60Z" />
          <g className={styles.sway}>
            <circle className={styles.crown} cy="18" r="30" />
            <circle className={styles.crown} cx="-20" cy="36" r="20" />
            <circle className={styles.crown} cx="21" cy="35" r="21" />
          </g>
        </g>
      ))}
      <path className={styles.water} d="M-120 140q60-12 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0V170H-120Z" />
      <path className={styles.rock} d="M540 148q12-30 60-30t62 30Z" />
      <circle className={styles.ripple} cx="600" cy="88" r="46" />
      <g className={styles.meditate}>
        <circle className={styles.aura} cx="600" cy="88" r="46" />
        <circle className={styles.skin} cx="600" cy="62" r="12" />
        <path className={styles.robe} d="M588 76h24l8 34 26 10q-20 12-46 2-26 10-46-2l26-10Z" />
        <circle className={styles.skin} cx="600" cy="108" r="6" />
      </g>
      {[500, 700].map((x) => (
        <g key={x} transform={`translate(${x} 148)`}>
          <path className={styles.petal} d="M0 0Q-12-16 0-28Q12-16 0 0ZM0 0Q-28-2-26-20Q-6-18 0 0ZM0 0Q28-2 26-20Q6-18 0 0Z" />
        </g>
      ))}
    </svg>
  );
}