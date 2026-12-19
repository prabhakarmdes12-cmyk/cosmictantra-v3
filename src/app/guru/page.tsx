'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
} from '@chiti/ui';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  provenanceLabel?: string;
  provenanceType?: string;
  toolCalls?: string[];
  quickChips?: Array<{ label: string; action: string; href?: string }>;
}

const STARTER_PROMPTS = [
  'What is today Panchang?',
  'When is the next Ekadashi vrat?',
  'Explain Sade Sati and its three phases.',
  'Quote Bhagavad Gita 2.47 and explain karma yoga.',
];

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi (हिन्दी)' },
];

export default function GuruPage() {
  const [lang, setLang] = useState('en');
  const [cityName, setCityName] = useState('Varanasi, Uttar Pradesh');
  const [cityCoords, setCityCoords] = useState({ name: 'Varanasi', lat: 25.3176, lng: 82.9739, tz: 5.5, timezoneId: 'Asia/Kolkata' as string | undefined });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Namaste. Ask Kashi AI Guru about today’s Panchang, Tithi/Muhurat, Ekadashi vrats, Jyotish concepts (Sade Sati, Manglik Dosha, Dashas), or Granth verses. Panchang answers are always anchored to our deterministic ephemeris.',
      provenanceLabel: 'Deterministic + Granth Grounded',
      provenanceType: 'CALCULATED',
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/guru/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          context: {
            city: cityCoords.name,
            lang,
            panchangContext: {
              location: cityCoords,
            },
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'AI Guru could not process your question.');
        return;
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: json.text || 'Unable to generate response.',
        intent: json.intent,
        provenanceLabel: json.provenance?.label || json.provenance?.type || 'Grounded',
        provenanceType: json.provenance?.type,
        toolCalls: json.toolCallsExecuted,
        quickChips: json.quickChips,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setError('Network error while contacting AI Guru.');
    } finally {
      setLoading(false);
    }
  };

  const handleCitySelect = (city: CityHit) => {
    setCityName(`${city.name}, ${city.state}`);
    setCityCoords({ name: city.name, lat: city.lat, lng: city.lng, tz: city.tz ?? 5.5, timezoneId: city.timezoneId });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Kashi AI Guru (Vedic Assistant)
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Grounded answers backed by Panchang calculations and canonical Granth scriptures.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-end">
          <div className="w-56">
            <CityLookupField
              label="Reference City"
              value={cityName}
              onValueChange={setCityName}
              onSelectCity={handleCitySelect}
            />
          </div>
          <div className="w-40">
            <ChitiSelect label="Language" value={lang} onChange={setLang} options={LANGUAGES} />
          </div>
        </div>
      </div>

      {error && (
        <ChitiAlert variant="error" title="Assistant Error" description={error} onDismiss={() => setError(null)} />
      )}

      <ChitiAlert
        variant="info"
        title="Looking for Kashi Sahayak V4 (Voice, Granth Recitals, Verified Astrologers & Session Handover)?"
        description="Open the upgraded Kashi Sahayak workspace for scripture recitals, emotional support, verified WF10 astrologer discovery, and WF12 consultation handover."
        action={
          <Link href="/kashi">
            <ChitiButton size="sm" variant="primary">
              Open Kashi Sahayak V4
            </ChitiButton>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <ChitiButton
            key={prompt}
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void sendMessage(prompt)}
          >
            {prompt}
          </ChitiButton>
        ))}
      </div>

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Body>
          <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-xl space-y-2 ${msg.role === 'user' ? 'ml-8' : 'mr-8'}`}
                style={{
                  background:
                    msg.role === 'user'
                      ? 'color-mix(in srgb, var(--color-brand-primary) 12%, var(--color-surface-1))'
                      : 'var(--color-surface-2)',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--color-brand-primary)' }}>
                    {msg.role === 'user' ? 'You' : 'Kashi AI Guru'}
                  </span>
                  {msg.role === 'assistant' && (msg.provenanceLabel || msg.intent) && (
                    <div className="flex items-center gap-2">
                      {msg.provenanceLabel && (
                        <ChitiBadge variant="info" size="sm">
                          {msg.provenanceLabel}
                        </ChitiBadge>
                      )}
                      {msg.intent && (
                        <ChitiBadge variant="default" size="sm">
                          {msg.intent}
                        </ChitiBadge>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--color-text-primary)' }}>
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        </ChitiCard.Body>

        <ChitiCard.Footer>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="w-full flex flex-wrap sm:flex-nowrap gap-3 items-end"
          >
            <div className="flex-1 min-w-[220px]">
              <ChitiInput
                label="Ask Kashi AI Guru"
                placeholder="Ask about today’s Tithi, auspicious Muhurat, Dosha, or scripture..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
            </div>
            <ChitiButton type="submit" variant="primary" size="md" loading={loading}>
              Ask Guru
            </ChitiButton>
          </form>
        </ChitiCard.Footer>
      </ChitiCard>
    </div>
  );
}
