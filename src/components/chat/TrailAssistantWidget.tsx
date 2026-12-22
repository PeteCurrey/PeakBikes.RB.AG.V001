'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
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
import { DEFAULT_CHATBOT_SETTINGS, type ChatbotSettings } from '@/lib/chatbot/schema'
import type { AiSpecialistMode } from '@/lib/chatbot/engine'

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
              <strong key={partIdx} className="font-semibold text-[#17191B]">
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

export default function TrailAssistantWidget({
  settings = DEFAULT_CHATBOT_SETTINGS,
}: {
  settings?: ChatbotSettings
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

  // Listen for custom open event from Bike Builder ("Ask Pit Crew")
  useEffect(() => {
    const onOpenPitCrew = (e: Event) => {
      const detail = (e as CustomEvent<{ prompt?: string }>).detail
      setActiveSpecialist('pit_crew')
      setIsOpen(true)
      markChatEngaged()
      if (detail?.prompt) {
        setInput(detail.prompt)
      }
      setTimeout(() => inputRef.current?.focus(), 160)
    }
    window.addEventListener('pb:open-pit-crew', onOpenPitCrew)
    return () => window.removeEventListener('pb:open-pit-crew', onOpenPitCrew)
  }, [markChatEngaged])

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping, isOpen])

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
        content: `Hey! I'm ${assistantName}, Peak Bikes' AI trail specialist. I see you're looking at the **${p.name}** (£${p.price.toLocaleString()}). Want a hand with frame sizing, specs, or independent reviews?`,
        quickReplies: ['What size do I need?', '0% finance breakdown', 'Independent reviews', 'Talk to a human'],
        timestamp: Date.now(),
      }
    }
    if (pageContext.pageType === 'plp') {
      return {
        id: `greet_${Date.now()}`,
        role: 'assistant',
        content: `Hey! I'm ${assistantName}, Peak Bikes' AI trail specialist. You're browsing **${pageContext.pageLabel}** — tell me what trails you ride or your rough budget and I'll point you straight to the best setup.`,
        quickReplies: ['Recommend a bike', 'Compare what I viewed', 'Sizing advice', 'Talk to a human'],
        timestamp: Date.now(),
      }
    }
    return {
      id: `greet_${Date.now()}`,
      role: 'assistant',
      content: settings.welcomeMessage || DEFAULT_CHATBOT_SETTINGS.welcomeMessage,
      quickReplies: ['Recommend a bike', 'Sizing & geometry help', '0% APR finance', 'Talk to a human'],
      timestamp: Date.now(),
    }
  }, [pageContext, assistantName, settings.welcomeMessage])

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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: text,
              history: historyPayload,
              snapshot: {
                ...getSnapshot(),
                activeSpecialist,
              },
            }),
          }),
          new Promise((resolve) => setTimeout(resolve, 450)),
        ])

        const data = await res.json()
        const assistantMsg: ChatMessage = {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content:
            data?.reply ||
            data?.error ||
            "Sorry, I had a quick connection hiccup — could you say that again, or I can connect you to our human workshop team?",
          products: Array.isArray(data?.products) ? data.products : undefined,
          citations: Array.isArray(data?.citations) ? data.citations : undefined,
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
        : 'Requested human specialist follow-up via AI Shopping Assistant.',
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
          subject: `AI Assistant Handover: ${snap.pageContext.pageLabel}`,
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
      <AnimatePresence>
        {!isOpen && proactiveNudge && (
          <motion.div
            key={proactiveNudge.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
            className="pointer-events-auto relative max-w-[300px] sm:max-w-[320px] bg-white border border-[#E5E5E2] rounded-[4px] p-3.5 shadow-[0_14px_34px_rgba(23,25,27,0.14)]"
          >
            <button
              onClick={() => dismissNudge(proactiveNudge.id)}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-[#74787B] hover:text-[#17191B] hover:bg-[#F7F7F5] transition-colors"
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
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#14B8A6]">
                  Peak Bikes Pit Crew
                </span>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#17191B]">
                {proactiveNudge.message}
              </p>
              <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold uppercase tracking-wider text-[#14B8A6] group-hover:translate-x-0.5 transition-transform">
                Ask Pit Crew <ArrowRight size={12} />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
            className="pointer-events-auto w-[calc(100vw-2.5rem)] sm:w-[400px] h-[560px] max-h-[calc(100vh-7rem)] bg-white border border-[#E5E5E2] rounded-[4px] shadow-[0_24px_60px_rgba(23,25,27,0.22)] flex flex-col overflow-hidden text-[#17191B]"
            role="dialog"
            aria-label="Peak Bikes Pit Crew"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-[#17191B] text-white border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-9 h-9 rounded-full bg-[#2DD4BF]/20 border border-[#2DD4BF]/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={assistantName} className="w-full h-full object-cover" />
                  ) : (
                    <Wrench size={16} className="text-[#2DD4BF]" />
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#17191B]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-light text-sm text-white tracking-tight truncate">
                      Peak Bikes Pit Crew
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#E5E5E2]/80 truncate">
                    <Compass size={11} className="text-[#2DD4BF] flex-shrink-0" />
                    <span className="truncate">{assistantRole} · {pageContext.pageLabel}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowTransparency((v) => !v)}
                  title="AI Transparency & Privacy"
                  className="w-8 h-8 rounded flex items-center justify-center text-av-mist hover:text-av-ivory hover:bg-av-raised transition-colors"
                  aria-label="AI Transparency and Privacy Information"
                >
                  <Info size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Start fresh conversation"
                  className="w-8 h-8 rounded flex items-center justify-center text-av-mist hover:text-av-ivory hover:bg-av-raised transition-colors"
                  aria-label="Reset conversation"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded flex items-center justify-center text-av-mist hover:text-av-ivory hover:bg-av-raised transition-colors"
                  aria-label="Minimize chat"
                >
                  <Minimize2 size={15} />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="px-3 py-2 bg-[#F7F7F5] border-b border-[#E5E5E2] flex items-center gap-1.5">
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
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-medium transition-colors ${
                      activeSpecialist === tab.id
                        ? 'bg-[#17191B] text-white'
                        : 'bg-white text-[#373B3E] hover:text-[#17191B] border border-[#E5E5E2]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              {settings.bikeBuilderEnabled && (
                <Link
                  to="/builder"
                  onClick={() => setIsOpen(false)}
                  className="ml-auto text-[11px] font-semibold text-[#14B8A6] hover:underline shrink-0"
                >
                  Bike Builder →
                </Link>
              )}
            </div>

            {/* AI Transparency & Privacy Drawer */}
            {showTransparency && (
              <div className="px-4 py-3 bg-av-abyss/90 border-b border-pb-border text-[11px] text-av-mist space-y-1.5">
                <div className="font-display font-700 uppercase tracking-wider text-av-ivory">
                  AI Transparency & Privacy Notice
                </div>
                <p className="leading-relaxed">
                  You are chatting with an automated AI shopping assistant, not a human employee. It
                  uses Peak Bikes&apos; catalogue and (when asked for reviews) approved external cycling
                  sources. Chat history stays in your browser session unless you submit a human
                  support handover.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/legal/ai"
                    onClick={() => setIsOpen(false)}
                    className="text-pb-orange hover:underline"
                  >
                    AI & Privacy Notice
                  </Link>
                  <button
                    type="button"
                    onClick={openPreferences}
                    className="text-pb-orange hover:underline"
                  >
                    Cookie Preferences ({consent.aiPersonalisation ? 'Personalisation On' : 'Essential Only'})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransparency(false)
                      sendMessage('Talk to a human')
                    }}
                    className="text-av-ivory hover:underline"
                  >
                    Request Human
                  </button>
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#F7F7F5]">
              {messages.map((msg) => {
                if (msg.role === 'context') {
                  return (
                    <div key={msg.id} className="flex items-center justify-center my-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5E5E2] text-[10px] font-medium uppercase tracking-wider text-[#74787B]">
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
                      className={`max-w-[88%] rounded-[4px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-[#17191B] text-white font-medium'
                          : 'bg-white border border-[#E5E5E2] text-[#17191B]'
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
                            className="block p-2.5 rounded-md bg-av-panel border border-pb-border hover:border-pb-orange/50 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-pb-orange">
                              <span>{c.sourceLabel} · {c.domain}</span>
                              <ExternalLink size={11} />
                            </div>
                            <div className="text-xs font-medium text-av-ivory mt-0.5 line-clamp-1">
                              {c.title}
                            </div>
                            <div className="text-[11px] text-av-graphite mt-0.5 line-clamp-2">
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
                            className="flex items-center gap-3 p-2 rounded-[4px] bg-white border border-[#E5E5E2] hover:border-[#14B8A6] transition-colors group"
                          >
                            <img
                              src={prod.image}
                              alt={prod.name}
                              className="w-14 h-12 object-cover rounded-[3px] bg-[#F7F7F5] flex-shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#14B8A6] truncate">
                                {prod.brand} · {prod.category}
                              </p>
                              <p className="text-xs font-medium text-[#17191B] truncate group-hover:text-[#14B8A6] transition-colors">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs font-semibold text-[#17191B]">
                                  £{prod.price.toLocaleString()}
                                </span>
                                {prod.rrp && prod.rrp > prod.price && (
                                  <span className="text-[11px] text-[#74787B] line-through">
                                    £{prod.rrp.toLocaleString()}
                                  </span>
                                )}
                                {prod.inStock === false && (
                                  <span className="text-[10px] font-medium uppercase tracking-wider text-red-700">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                            </div>
                            <ArrowRight
                              size={14}
                              className="text-[#74787B] group-hover:text-[#14B8A6] group-hover:translate-x-0.5 transition-all flex-shrink-0"
                            />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Inline Workshop Handoff Form */}
                    {!isUser && msg.showHandoffForm && msg.id === latestAssistantMsgId && (
                      <div className="mt-2.5 w-full rounded-md bg-av-panel border border-pb-border p-3">
                        {handoffStatus === 'sent' ? (
                          <div className="flex items-start gap-2 text-xs text-pb-success">
                            <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" />
                            <span>
                              Sent to our human workshop team! We&apos;ve attached your page context and will email you back shortly.
                            </span>
                          </div>
                        ) : (
                          <form onSubmit={handleHandoffSubmit} className="space-y-2">
                            <div className="flex items-center gap-1.5 text-[11px] font-display font-700 uppercase tracking-wider text-pb-orange">
                              <Wrench size={12} /> Connect with a Human Specialist
                            </div>
                            <input
                              type="text"
                              placeholder="Your name"
                              value={handoffName}
                              onChange={(e) => setHandoffName(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-pb-orange"
                              required
                            />
                            <input
                              type="email"
                              placeholder="Email address"
                              value={handoffEmail}
                              onChange={(e) => setHandoffEmail(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-pb-orange"
                              required
                            />
                            <textarea
                              rows={2}
                              placeholder="Anything specific for our mechanics or support team?"
                              value={handoffNote}
                              onChange={(e) => setHandoffNote(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-pb-orange resize-none"
                            />
                            {handoffError && <p className="text-[11px] text-red-400">{handoffError}</p>}
                            <button
                              type="submit"
                              disabled={handoffStatus === 'submitting'}
                              className="w-full py-1.5 rounded bg-pb-orange text-av-abyss font-display font-700 text-xs uppercase tracking-wider hover:bg-pb-orange-bright transition-colors disabled:opacity-50"
                            >
                              {handoffStatus === 'submitting' ? 'Sending...' : 'Send to Human Team'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Helpful feedback & Quick Replies */}
                    {!isUser && msg.id !== 'greet_0' && (
                      <div className="mt-1.5 flex items-center gap-2 text-[10px] text-av-graphite">
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, 1, msg.intent)}
                          className={`p-1 rounded hover:text-pb-orange transition-colors ${
                            msg.feedbackGiven === 1 ? 'text-pb-orange' : ''
                          }`}
                          aria-label="Helpful reply"
                        >
                          <ThumbsUp size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback(msg.id, -1, msg.intent)}
                          className={`p-1 rounded hover:text-rose-300 transition-colors ${
                            msg.feedbackGiven === -1 ? 'text-rose-300' : ''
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
                            className="px-2.5 py-1 rounded-full bg-white border border-[#E5E5E2] hover:border-[#14B8A6] hover:text-[#17191B] text-[11px] font-medium text-[#373B3E] transition-colors"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}

              {isTyping && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2.5 rounded-lg rounded-bl-none bg-av-raised border border-pb-border flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-pb-orange animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-pb-orange animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-pb-orange animate-bounce" />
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
              className="p-3 bg-white border-t border-[#E5E5E2] flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about bikes, sizing, compatibility..."
                className="flex-1 bg-[#F7F7F5] border border-[#E5E5E2] rounded-[4px] px-3 py-2 text-xs sm:text-[13px] text-[#17191B] placeholder:text-[#74787B] focus:outline-none focus:border-[#14B8A6] transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="w-9 h-9 rounded-[4px] bg-[#2DD4BF] text-[#0A1020] flex items-center justify-center hover:bg-[#5EEAD4] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openChat(false))}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="pointer-events-auto relative flex items-center gap-2.5 h-12 px-4 rounded-full bg-[#17191B] border border-white/15 text-white shadow-[0_12px_30px_rgba(23,25,27,0.28)] hover:border-[#2DD4BF] transition-colors"
        aria-label={isOpen ? 'Close Peak Bikes Pit Crew' : 'Open Peak Bikes Pit Crew'}
      >
        <span className="relative flex items-center justify-center">
          {isOpen ? (
            <X size={18} className="text-[#2DD4BF]" />
          ) : avatarUrl ? (
            <img
              src={avatarUrl}
              alt={assistantName}
              className="w-6 h-6 rounded-full object-cover border border-[#2DD4BF]/50"
            />
          ) : (
            <MessageCircle size={18} className="text-[#2DD4BF]" />
          )}
          {!isOpen && proactiveNudge && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#17191B]" />
          )}
        </span>
        <span className="font-medium text-xs uppercase tracking-wider hidden sm:inline">
          {isOpen ? 'Close' : launcherLabel}
        </span>
      </motion.button>
    </div>
  )
}
