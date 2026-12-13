'use client';

import React, { useState } from 'react';
import { PlayCircle, Volume2, X } from 'lucide-react';
import { ChitiBadge, ChitiButton } from '@chiti/ui';

export function SacredVocalRenditionCard({
  videoId,
  title,
  source,
}: {
  videoId?: string;
  title: string;
  source: string;
}) {
  const [open, setOpen] = useState(false);
  if (!videoId) return null;

  return (
    <div
      data-testid="sacred-vocal-rendition"
      className="p-3.5 rounded-xl border space-y-3"
      style={{
        background: 'linear-gradient(135deg, rgba(255, 247, 224, 0.9) 0%, rgba(246, 236, 214, 0.95) 100%)',
        borderColor: 'rgba(181, 137, 29, 0.45)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Volume2 size={14} style={{ color: '#6E4C08' }} />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#6E4C08' }}>
              Original Sacred Vocal Rendition
            </span>
            <ChitiBadge variant="warning" size="sm">Lineage Recording</ChitiBadge>
          </div>
          <div className="text-xs font-semibold truncate" style={{ color: '#2B1636' }}>
            {source}
          </div>
        </div>

        <ChitiButton
          size="sm"
          variant={open ? 'secondary' : 'primary'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? (
            <>
              <X size={13} className="mr-1" />
              Close Voice Player
            </>
          ) : (
            <>
              <PlayCircle size={14} className="mr-1.5" />
              Listen to Original Voice
            </>
          )}
        </ChitiButton>
      </div>

      {open && (
        <div className="rounded-lg overflow-hidden border aspect-video w-full max-w-xl" style={{ borderColor: 'rgba(181, 137, 29, 0.35)' }}>
          <iframe
            title={`Sacred vocal rendition — ${title}`}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}
