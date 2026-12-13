'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: readonly FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        const btnId = `faq-btn-${item.id}`;

        return (
          <div
            key={item.id}
            className="rounded-xl transition-colors"
            style={{
              background: 'var(--color-surface-1)',
              border: '1px solid var(--color-border-subtle)',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <h3>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base rounded-xl focus:outline-none focus-visible:ring-2"
                style={{
                  color: 'var(--color-text-primary)',
                  outlineColor: 'var(--color-focus-ring)',
                }}
              >
                <span>{item.question}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 transition-transform"
                  style={{
                    color: 'var(--color-brand-primary)',
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              hidden={!isOpen}
              className="px-5 pb-4 text-sm leading-relaxed"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
