'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  ArrowRight,
  Compass,
  Minimize2,
  RotateCcw,
  CheckCircle2,
  Wrench,
  Info,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useVisitorBehavior } from '@/context/VisitorBehaviorContext'
import { useCookieConsent } from '@/context/CookieConsentContext'
import { useCart } from '@/context/CartContext.jsx'
import { DEFAULT_CHATBOT_SETTINGS } from '@/lib/chatbot/defaults'
import type { ChatbotSettings } from '@/lib/chatbot/schema'
import type { AiSpecialistMode } from '@/lib/chatbot/engine'
import { Photo } from '@/components/ui/Photo'

interface ChatProductCard {
  id: string | number
  slug: string
  name: string
  brand: string
  category: string
  price: number
  rrp?: number | null
  image: string
  badge?: string | null
  travel?: string
  wheelSize?: string
  inStock?: boolean
  stockCount?: number
}

interface ChatCitation {
  title: string
  url: string
  domain: string
  sourceLabel: string
  snippet: string
  publishedDate: string | null
  retrievedAt: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'context'
  content: string
  products?: ChatProductCard[]
  citations?: ChatCitation[]
  links?: { label: string; href: string }[]
  quickReplies?: string[]
  showHandoffForm?: boolean
  intent?: string
  feedbackGiven?: 1 | -1
  timestamp: number
}

const CHAT_STORAGE_KEY = 'pb_trail_assistant_messages_v1'

function renderFormattedText(text: string) {
  const lines = text.split('\n')
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIdx} className="font-semibold text-ink">
                {part.slice(2, -2)}
              </strong>
            )
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    )
  })
}

function readSavedMessages(): ChatMessage[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = sessionStorage.getItem(CHAT_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return []
}

/** Reads the reply stream, showing words as they land. Returns the finished message. */
async function readReply(res: Response, onDraft: (text: string) => void) {
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) throw new Error('The reply was cut off.')
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines) {
      const event = JSON.parse(line)
      if (event.type === 'done') return event
      text += event.text
      onDraft(text)
    }
  }
}

export default function TrailAssistantWidget({
  settings = DEFAULT_CHATBOT_SETTINGS,
  ai = false,
}: {
  settings?: ChatbotSettings
  /** True when Claude writes the answers, so the customer is told. */
  ai?: boolean
}) {
  const assistantName = settings.name || 'Peak Bikes Pit Crew'
  const assistantRole =
    settings.roleTitle && !settings.roleTitle.toLowerCase().includes('ai trail')
      ? settings.roleTitle
      : 'Specialist Bike Advisor'
  const launcherLabel = settings.launcherLabel || 'Ask Pit Crew'
  const avatarUrl = settings.avatarUrl || null

  const {
    pageContext,
    viewedProducts,
    proactiveNudge,
    dismissNudge,
    markChatEngaged,
    getSnapshot,
  } = useVisitorBehavior()
  const { consent, openPreferences } = useCookieConsent()
  const { isCartOpen, isSearchOpen } = useCart() as {
    isCartOpen: boolean
    isSearchOpen: boolean
  }

  const [isOpen, setIsOpen] = useState(false)
  const [activeSpecialist, setActiveSpecialist] = useState<AiSpecialistMode>('trail_assistant')
  const [showTransparency, setShowTransparency] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => readSavedMessages())
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  // The reply as it arrives, before the finished message replaces it
  const [draft, setDraft] = useState('')
  // What the bike builder handed over, sent with Build Help questions
  const buildRef = useRef<Record<string, unknown> | undefined>(undefined)

  // Workshop handoff form state
  const [handoffName, setHandoffName] = useState('')
  const [handoffEmail, setHandoffEmail] = useState('')
  const [handoffNote, setHandoffNote] = useState('')
  const [handoffStatus, setHandoffStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle')
  const [handoffError, setHandoffError] = useState('')

  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const lastContextPathRef = useRef<string>(pageContext.path)

  // Persist messages to sessionStorage
  useEffect(() => {
    if (messages.length === 0) return
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)))
    } catch {
      // ignore
    }
  }, [messages])

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' })
    }
  }, [messages, isTyping, isOpen, draft])

  // Add subtle context divider when user navigates to a new page while chat has history
  useEffect(() => {
    if (lastContextPathRef.current === pageContext.path) return
    lastContextPathRef.current = pageContext.path
    if (messages.length === 0) return

    const timer = window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `ctx_${Date.now()}`,
          role: 'context',
          content: `Now viewing: ${pageContext.pageLabel}`,
          timestamp: Date.now(),
        },
      ])
    }, 0)
    return () => window.clearTimeout(timer)
  }, [pageContext.path, pageContext.pageLabel, messages.length])

  const getInitialGreeting = useCallback((): ChatMessage => {
    if (pageContext.pageType === 'pdp' && pageContext.currentProduct) {
      const p = pageContext.currentProduct
      return {
        id: `greet_${Date.now()}`,
        role: 'assistant',
        content: `Hey! I'm ${assistantName}, the Peak Bikes automated assistant. I see you're looking at the **${p.name}** (£${p.price.toLocaleString()}). Want a hand with frame sizing, specs, or independent reviews?`,
        quickReplies: ['What size do I need?', 'How much is delivery?', 'Independent reviews', 'Talk to a human'],
        timestamp: Date.now(),
      }
    }
    if (pageContext.pageType === 'plp') {
      return {
        id: `greet_${Date.now()}`,
        role: 'assistant',
        content: `Hey! I'm ${assistantName}, the Peak Bikes automated assistant. You're browsing **${pageContext.pageLabel}** — tell me what trails you ride or your rough budget and I'll point you straight to the best setup.`,
        quickReplies: ['Recommend a bike', 'Compare what I viewed', 'Sizing advice', 'Talk to a human'],
        timestamp: Date.now(),
      }
    }
    return {
      id: `greet_${Date.now()}`,
      role: 'assistant',
      content: settings.welcomeMessage || DEFAULT_CHATBOT_SETTINGS.welcomeMessage,
      quickReplies: ['Recommend a bike', 'Sizing & geometry help', 'How much is delivery?', 'Talk to a human'],
      timestamp: Date.now(),
    }
  }, [pageContext, assistantName, settings.welcomeMessage])

  // Listen for custom open event from Bike Builder ("Ask Pit Crew")
  useEffect(() => {
    const onOpenPitCrew = (e: Event) => {
      const detail = (e as CustomEvent<{ prompt?: string; specialist?: AiSpecialistMode; build?: Record<string, unknown> }>).detail
      if (detail?.build) buildRef.current = detail.build
      setActiveSpecialist(detail?.specialist ?? 'pit_crew')
      setIsOpen(true)
      markChatEngaged()
      setMessages((prev) => (prev.length ? prev : [getInitialGreeting()]))
      if (detail?.prompt) {
        setInput(detail.prompt)
      }
      setTimeout(() => inputRef.current?.focus(), 160)
    }
    window.addEventListener('pb:open-pit-crew', onOpenPitCrew)
    return () => window.removeEventListener('pb:open-pit-crew', onOpenPitCrew)
  }, [markChatEngaged, getInitialGreeting])

  const openChat = useCallback(
    (seedFromNudge = false) => {
      markChatEngaged()
      setIsOpen(true)
      setMessages((prev) => {
        if (prev.length === 0) {
          if (seedFromNudge && proactiveNudge) {
            return [
              {
                id: `nudge_${Date.now()}`,
                role: 'assistant',
                content: proactiveNudge.message,
                quickReplies: proactiveNudge.quickReplies,
                timestamp: Date.now(),
              },
            ]
          }
          return [getInitialGreeting()]
        }
        return prev
      })
      setTimeout(() => inputRef.current?.focus(), 200)
    },
    [markChatEngaged, proactiveNudge, getInitialGreeting]
  )

  const sendMessage = useCallback(
    async (textToSend?: string) => {
      const text = (textToSend ?? input).trim()
      if (!text || isTyping) return

      if (!textToSend) setInput('')
      markChatEngaged()

      const userMsg: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, userMsg])
      setIsTyping(true)

      const historyPayload = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

      try {
        const [res] = await Promise.all([
          fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
            body: JSON.stringify({
              message: text,
              history: historyPayload,
              snapshot: {
                ...getSnapshot(),
                activeSpecialist,
                buildContext: buildRef.current,
              },
            }),
          }),
          new Promise((resolve) => setTimeout(resolve, 450)),
        ])

        // A refused request answers with plain JSON; a reply arrives line by line
        const data = res.headers.get('content-type')?.includes('ndjson') ? await readReply(res, setDraft) : await res.json()
        const assistantMsg: ChatMessage = {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content:
            data?.reply ||
            data?.error ||
            "Sorry, I had a quick connection hiccup — could you say that again, or I can connect you to our human workshop team?",
          products: Array.isArray(data?.products) ? data.products : undefined,
          citations: Array.isArray(data?.citations) ? data.citations : undefined,
          links: Array.isArray(data?.links) ? data.links : undefined,
          quickReplies: Array.isArray(data?.quickReplies) ? data.quickReplies : undefined,
          showHandoffForm: Boolean(data?.showHandoffForm),
          intent: typeof data?.intent === 'string' ? data.intent : undefined,
          timestamp: Date.now(),
        }
        setMessages((prev) => [...prev, assistantMsg])
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content:
              "I couldn't reach the server right now. You can still message our human workshop team directly or try again in a second.",
            showHandoffForm: true,
            timestamp: Date.now(),
          },
        ])
      } finally {
        setDraft('')
        setIsTyping(false)
      }
    },
    [input, isTyping, markChatEngaged, messages, getSnapshot, activeSpecialist]
  )

  const handleFeedback = async (msgId: string, rating: 1 | -1, intent?: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedbackGiven: rating } : m))
    )
    try {
      await fetch('/api/chat/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, intent, pageType: pageContext.pageType }),
      })
    } catch {
      // non-blocking
    }
  }

  const handleResetChat = () => {
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY)
    } catch {
      // ignore
    }
    setHandoffStatus('idle')
    setMessages([getInitialGreeting()])
  }

  const handleHandoffSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!handoffName.trim() || !handoffEmail.trim()) {
      setHandoffError('Please enter your name and email.')
      return
    }
    setHandoffStatus('submitting')
    setHandoffError('')

    const snap = getSnapshot()
    const contextSummary = [
      `Page: ${snap.pageContext.pageLabel} (${snap.pageContext.path})`,
      snap.consentGranted && snap.viewedProducts.length > 0
        ? `Viewed: ${snap.viewedProducts.map((p) => p.name).join(', ')}`
        : null,
      handoffNote.trim()
        ? `Question: ${handoffNote.trim()}`
        : 'Requested human follow-up from the shopping assistant.',
    ]
      .filter(Boolean)
      .join('\n')

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: handoffName.trim(),
          email: handoffEmail.trim(),
          subject: `Chat handover: ${snap.pageContext.pageLabel}`,
          message: contextSummary,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not send enquiry.')
      }
      setHandoffStatus('sent')
      setHandoffNote('')
    } catch (err) {
      setHandoffStatus('error')
      setHandoffError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  if (!settings.enabled || isCartOpen || isSearchOpen) {
    return null
  }

  const latestAssistantIndex = [...messages].reverse().findIndex((m) => m.role === 'assistant')
  const latestAssistantMsgId =
    latestAssistantIndex >= 0 ? messages[messages.length - 1 - latestAssistantIndex]?.id : null

  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col items-end gap-3 pointer-events-none">
      {/* Proactive Nudge Bubble (only when consented & enabled) */}
        {!isOpen && proactiveNudge && (
          <div
            key={proactiveNudge.id}
            className="pointer-events-auto relative max-w-[300px] sm:max-w-[320px] bg-white border border-line rounded-[4px] p-3.5 shadow-[0_14px_34px_rgba(23,25,27,0.14)]"
          >
            <button
              onClick={() => dismissNudge(proactiveNudge.id)}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-page transition-colors"
              aria-label="Dismiss suggestion"
            >
              <X size={13} />
            </button>

            <button
              type="button"
              onClick={() => openChat(true)}
              className="text-left w-full pr-5 group"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span className="text-sm font-semibold text-brand">
                  Peak Bikes Pit Crew
                </span>
              </div>
              <p className="text-sm leading-relaxed text-ink">
                {proactiveNudge.message}
              </p>
              <span className="inline-flex items-center gap-1 mt-2 text-sm font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                Ask Pit Crew <ArrowRight size={12} />
              </span>
            </button>
          </div>
        )}

      {/* Expanded Chat Panel */}
        {isOpen && (
          <div
            key="chat-panel"
            className="pointer-events-auto w-[calc(100vw-2.5rem)] sm:w-[400px] h-[560px] max-h-[calc(100vh-7rem)] bg-white border border-line rounded-[4px] shadow-[0_24px_60px_rgba(23,25,27,0.22)] flex flex-col overflow-hidden text-ink"
            role="dialog"
            aria-label="Peak Bikes Pit Crew"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-night text-white border-b border-line flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-9 h-9 rounded-full bg-brand-light/20 border border-brand/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={assistantName} className="w-full h-full object-cover" />
                  ) : (
                    <Wrench size={16} className="text-brand-light" />
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-ink" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-normal text-sm text-white tracking-tight truncate">
                      Peak Bikes Pit Crew
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-on-dark-soft/80 truncate">
                    <Compass size={11} className="text-brand-light flex-shrink-0" />
                    <span className="truncate">{assistantRole} · {pageContext.pageLabel}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowTransparency((v) => !v)}
                  title="About this assistant"
                  className="w-9 h-9 rounded flex items-center justify-center text-on-dark-soft hover:text-white hover:bg-night-raised transition-colors"
                  aria-label="About this assistant"
                >
                  <Info size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Start fresh conversation"
                  className="w-9 h-9 rounded flex items-center justify-center text-on-dark-soft hover:text-white hover:bg-night-raised transition-colors"
                  aria-label="Reset conversation"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-9 h-9 rounded flex items-center justify-center text-on-dark-soft hover:text-white hover:bg-night-raised transition-colors"
                  aria-label="Minimize chat"
                >
                  <Minimize2 size={15} />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="px-3 py-2 bg-page border-b border-line flex items-center gap-1.5">
              {(
                [
                  { id: 'trail_assistant', label: 'Shop Advice', enabled: settings.trailAssistantEnabled },
                  { id: 'bike_builder', label: 'Build Help', enabled: settings.bikeBuilderEnabled },
                  { id: 'pit_crew', label: 'Workshop & Pit Crew', enabled: settings.pitCrewEnabled },
                ] as { id: AiSpecialistMode; label: string; enabled: boolean }[]
              )
                .filter((t) => t.enabled)
                .map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSpecialist(tab.id)}
                    className={`px-2.5 py-1 rounded-[3px] text-sm font-medium transition-colors ${
                      activeSpecialist === tab.id
                        ? 'bg-night text-white'
                        : 'bg-white text-body hover:text-ink border border-line'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              {settings.bikeBuilderEnabled && (
                <Link
                  to="/builder"
                  onClick={() => setIsOpen(false)}
                  className="ml-auto text-sm font-semibold text-brand hover:underline shrink-0"
                >
                  Bike Builder →
                </Link>
              )}
            </div>

            {/* About this assistant */}
            {showTransparency && (
              <div className="px-4 py-3 bg-surface/90 border-b border-line text-sm text-body space-y-1.5">
                <div className="font-semibold text-ink">
                  About This Assistant
                </div>
                <p className="leading-relaxed">
                  {ai
                    ? 'This is an AI assistant, not a person. Claude, made by Anthropic, writes the answers using our prices, stock and diary, so what you type is sent to Anthropic. It can be wrong. Please don’t type card details or passwords.'
                    : 'This is an automated assistant, not a person. It follows set rules and looks up our catalogue. Your chat stays in this browser tab unless you ask for a person.'}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/legal/automated-assistant"
                    onClick={() => setIsOpen(false)}
                    className="text-brand hover:underline"
                  >
                    How it works
                  </Link>
                  <button
                    type="button"
                    onClick={openPreferences}
                    className="text-brand hover:underline"
                  >
                    Cookie Preferences ({consent.aiPersonalisation ? 'Personalisation On' : 'Essential Only'})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransparency(false)
                      sendMessage('Talk to a human')
                    }}
                    className="text-ink hover:underline"
                  >
                    Request Human
                  </button>
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-page">
              {messages.map((msg) => {
                if (msg.role === 'context') {
                  return (
                    <div key={msg.id} className="flex items-center justify-center my-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-line text-sm font-medium text-muted">
                        {msg.content}
                      </span>
                    </div>
                  )
                }

                const isUser = msg.role === 'user'
                const showChips =
                  !isUser && msg.id === latestAssistantMsgId && msg.quickReplies && msg.quickReplies.length > 0

                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[88%] rounded-[4px] px-3.5 py-2.5 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-night text-white font-medium'
                          : 'bg-white border border-line text-ink'
                      }`}
                    >
                      {renderFormattedText(msg.content)}
                    </div>

                    {/* Verified External Citations */}
                    {!isUser && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2 w-full space-y-1.5">
                        {msg.citations.map((c) => (
                          <a
                            key={c.url}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block p-2.5 rounded-md bg-surface border border-line hover:border-brand/50 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-sm text-brand">
                              <span>{c.sourceLabel} · {c.domain}</span>
                              <ExternalLink size={11} />
                            </div>
                            <div className="text-sm font-medium text-ink mt-0.5 line-clamp-1">
                              {c.title}
                            </div>
                            <div className="text-sm text-muted mt-0.5 line-clamp-2">
                              {c.snippet}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Inline Product Recommendations */}
                    {!isUser && msg.products && msg.products.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {msg.products.map((prod) => (
                          <Link
                            key={prod.slug}
                            to={`/products/${prod.slug}`}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-3 p-2 rounded-[4px] bg-white border border-line hover:border-brand transition-colors group"
                          >
                            <Photo
                              src={prod.image}
                              alt={prod.name}
                              className="w-14 h-12 object-cover rounded-[3px] bg-page flex-shrink-0"
                              sizes="56px"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-brand truncate">
                                {prod.brand} · {prod.category}
                              </p>
                              <p className="text-sm font-medium text-ink truncate group-hover:text-brand transition-colors">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-sm font-semibold text-ink">
                                  £{prod.price.toLocaleString()}
                                </span>
                                {prod.rrp && prod.rrp > prod.price && (
                                  <span className="text-sm text-muted line-through">
                                    £{prod.rrp.toLocaleString()}
                                  </span>
                                )}
                                {prod.inStock === false && (
                                  <span className="text-sm font-medium text-red-700">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                            </div>
                            <ArrowRight
                              size={14}
                              className="text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all flex-shrink-0"
                            />
                          </Link>
                        ))}
                      </div>
                    )}

                    {!isUser && msg.links && msg.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.links.map((l) => (
                          <Link
                            key={l.href}
                            to={l.href}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors"
                          >
                            {l.label} <ArrowRight size={13} />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Inline Workshop Handoff Form */}
                    {!isUser && msg.showHandoffForm && msg.id === latestAssistantMsgId && (
                      <div className="mt-2.5 w-full rounded-md bg-surface border border-line p-3">
                        {handoffStatus === 'sent' ? (
                          <div className="flex items-start gap-2 text-sm text-success">
                            <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" />
                            <span>
                              Sent to our human workshop team! We&apos;ve attached your page context and will email you back shortly.
                            </span>
                          </div>
                        ) : (
                          <form onSubmit={handleHandoffSubmit} className="space-y-2">
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-brand">
                              <Wrench size={12} /> Connect with a Human Specialist
                            </div>
                            <input
                              type="text"
                              placeholder="Your name"
                              value={handoffName}
                              onChange={(e) => setHandoffName(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                              required
                            />
                            <input
                              type="email"
                              placeholder="Email address"
                              value={handoffEmail}
                              onChange={(e) => setHandoffEmail(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                              required
                            />
                            <textarea
                              rows={2}
                              placeholder="Anything specific for our mechanics or support team?"
                              value={handoffNote}
                              onChange={(e) => setHandoffNote(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand resize-none"
                            />
                            {handoffError && <p className="text-sm text-red-700">{handoffError}</p>}
                            <button
                              type="submit"
                              disabled={handoffStatus === 'submitting'}
                              className="w-full py-1.5 rounded bg-brand text-white font-semibold text-sm hover:bg-brand-dark transition-colors disabled:opacity-50"
                            >
                              {handoffStatus === 'submitting' ? 'Sending...' : 'Send to Human Team'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Helpful feedback & Quick Replies */}
                    {!isUser && msg.id !== 'greet_0' && (
                      <div className="mt-1.5 flex items-center gap-2 text-sm text-muted">
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, 1, msg.intent)}
                          className={`p-1 rounded hover:text-brand transition-colors ${
                            msg.feedbackGiven === 1 ? 'text-brand' : ''
                          }`}
                          aria-label="Helpful reply"
                        >
                          <ThumbsUp size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, -1, msg.intent)}
                          className={`p-1 rounded hover:text-rose-700 transition-colors ${
                            msg.feedbackGiven === -1 ? 'text-rose-700' : ''
                          }`}
                          aria-label="Unhelpful reply"
                        >
                          <ThumbsDown size={11} />
                        </button>
                      </div>
                    )}

                    {showChips && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {msg.quickReplies!.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => sendMessage(chip)}
                            className="px-2.5 py-1 rounded-full bg-white border border-line hover:border-brand hover:text-ink text-sm font-medium text-body transition-colors"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}

              {isTyping && draft && (
                <div className="flex items-start">
                  <div className="max-w-[88%] rounded-[4px] px-3.5 py-2.5 text-sm leading-relaxed bg-white border border-line text-ink">
                    {renderFormattedText(draft)}
                  </div>
                </div>
              )}

              {isTyping && !draft && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2.5 rounded-lg rounded-bl-none bg-sunken border border-line flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand animate-bounce" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage()
              }}
              className="p-3 bg-white border-t border-line flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about bikes, sizing, compatibility..."
                className="flex-1 bg-page border border-line rounded-[4px] px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="w-9 h-9 rounded-[4px] bg-brand text-white flex items-center justify-center hover:bg-brand-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openChat(false))}
        className="pointer-events-auto relative flex items-center gap-2.5 h-12 px-4 rounded-full bg-night border border-line text-white shadow-[0_12px_30px_rgba(23,25,27,0.28)] hover:border-brand transition-colors"
        aria-label={isOpen ? 'Close Peak Bikes Pit Crew' : `${launcherLabel}: open Peak Bikes Pit Crew`}
      >
        <span className="relative flex items-center justify-center">
          {isOpen ? (
            <X size={18} className="text-brand-light" />
          ) : avatarUrl ? (
            <img
              src={avatarUrl}
              alt={assistantName}
              className="w-6 h-6 rounded-full object-cover border border-brand/50"
            />
          ) : (
            <MessageCircle size={18} className="text-brand-light" />
          )}
          {!isOpen && proactiveNudge && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-ink" />
          )}
        </span>
        <span className="font-medium text-sm hidden sm:inline">
          {isOpen ? 'Close' : launcherLabel}
        </span>
      </button>
    </div>
  )
}
