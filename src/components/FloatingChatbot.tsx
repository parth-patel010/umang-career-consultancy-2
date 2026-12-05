"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { siteContent, type SiteContent } from "@/content/cmsDefaults";
import {
  answerWebsiteQuestion,
  buildWhatsAppRedirectUrl,
} from "@/lib/chatbot/websiteKnowledge";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  found?: boolean;
  links?: { label: string; href: string }[];
  whatsappUrl?: string;
}

const QUICK_QUESTIONS = [
  "Which countries do you offer?",
  "Flight ticket booking details",
  "Office address & contact",
  "Education loan & SOP help",
  "Connect me with admin",
];

function formatMessageLine(line: string, keyPrefix: string) {
  // Safe inline **bold** and *italic* rendering without dangerouslySetInnerHTML
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={`${keyPrefix}-${idx}`} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedBotText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1 text-[13px] leading-relaxed text-slate-700">
      {lines.map((line, i) => {
        if (line.trim() === "---") {
          return <hr key={i} className="my-2 border-slate-200" />;
        }
        if (!line.trim()) {
          return <div key={i} className="h-1" />;
        }
        return <p key={i}>{formatMessageLine(line, `l-${i}`)}</p>;
      })}
    </div>
  );
}

const INITIAL_BOT_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "bot",
  found: true,
  text:
    "Hi! I'm the **Umang Career Consultancy** assistant.\nAsk me any question about our website (study abroad destinations, visas, flight booking, loans, office contact, or reviews).\n\nIf something isn't listed on the website, I'll connect you directly with our admin on WhatsApp!",
};

export default function FloatingChatbot({
  isOpen,
  onClose,
  site = siteContent,
}: {
  isOpen: boolean;
  onClose: () => void;
  site?: SiteContent;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_BOT_MESSAGE]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(1);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const userId = `u-${msgCounterRef.current++}`;
    const botId = `b-${msgCounterRef.current++}`;

    const userMsg: ChatMessage = {
      id: userId,
      sender: "user",
      text: trimmed,
    };

    const reply = answerWebsiteQuestion(trimmed);
    const botMsg: ChatMessage = {
      id: botId,
      sender: "bot",
      text: reply.answer,
      found: reply.found,
      links: reply.links,
      whatsappUrl: buildWhatsAppRedirectUrl(site.whatsappRaw, reply.whatsappPrefill),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Umang Career Website Chatbot"
      className="pointer-events-auto fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[75vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0a1e38] to-[#143055] text-white px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#e52928] flex items-center justify-center shrink-0 shadow-sm">
            <svg className="w-5 h-5 fill-none stroke-white" strokeWidth="2" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold leading-tight">Umang AI Assistant</h3>
            <p className="text-[11px] text-emerald-300 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              Linked with full website
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMessages([INITIAL_BOT_MESSAGE])}
            title="Clear chat"
            className="text-[11px] px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white/90 transition-colors"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chatbot"
            className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                msg.sender === "user"
                  ? "bg-[#0a1e38] text-white text-[13px] rounded-br-sm"
                  : "bg-white border border-slate-200/90 text-slate-800 rounded-bl-sm"
              }`}
            >
              {msg.sender === "user" ? (
                <p className="leading-relaxed">{msg.text}</p>
              ) : (
                <>
                  <FormattedBotText text={msg.text} />

                  {/* Matching Page Links */}
                  {msg.links && msg.links.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {msg.links.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-[#e52928] hover:bg-[#e52928] hover:text-white transition-colors"
                        >
                          <span>{link.label}</span>
                          <span>→</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Not Found -> Prominent Go to WhatsApp Button */}
                  {msg.found === false && msg.whatsappUrl && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <a
                        href={msg.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5c] text-white font-bold text-xs shadow-md transition-transform hover:scale-[1.02] active:scale-95"
                      >
                        <WhatsAppIcon className="w-4 h-4 fill-white" />
                        <span>Go to WhatsApp</span>
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {/* Quick Questions on initial state */}
        {messages.length === 1 && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="text-[11px] font-medium px-2.5 py-1.5 rounded-full bg-white border border-slate-200 text-[#0a1e38] hover:border-[#e52928] hover:text-[#e52928] transition-colors shadow-2xs"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Direct Admin WhatsApp Bar */}
      <div className="px-3.5 py-2 bg-emerald-50/80 border-t border-emerald-100 flex items-center justify-between gap-2">
        <span className="text-[11px] text-emerald-900 font-medium">
          Need to speak with an advisor?
        </span>
        <a
          href={buildWhatsAppRedirectUrl(site.whatsappRaw)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#25D366] hover:bg-[#1ebe5c] text-white transition-colors shrink-0"
        >
          <WhatsAppIcon className="w-3.5 h-3.5 fill-white" />
          <span>Go to WhatsApp</span>
        </a>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask any question..."
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#0a1e38]"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          aria-label="Send question"
          className="px-3.5 py-2 rounded-xl bg-[#e52928] hover:bg-[#c91e1d] text-white text-xs font-bold disabled:opacity-40 transition-colors shrink-0"
        >
          Send
        </button>
      </form>
    </div>
  );
}
