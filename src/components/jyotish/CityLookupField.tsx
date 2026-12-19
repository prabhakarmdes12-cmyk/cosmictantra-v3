'use client';

import React, { useEffect, useState } from 'react';
import { ChitiInput } from '@chiti/ui';

export interface CityHit {
  id: string;
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  tz: number;
  timezoneId?: string;
  nameHi?: string;
}

export interface CityLookupFieldProps {
  label?: string;
  value: string;
  onSelectCity: (city: CityHit) => void;
  onValueChange: (val: string) => void;
}

export function CityLookupField({
  label = 'Birth Place',
  value,
  onSelectCity,
  onValueChange,
}: CityLookupFieldProps) {
  const [hits, setHits] = useState<CityHit[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const q = value.trim();
      fetch(`/api/v2/cities?q=${encodeURIComponent(q)}&limit=8`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data?.cities) {
            setHits(data.cities);
          }
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value]);

  return (
    <div className="relative">
      <ChitiInput
        label={label}
        value={value}
        placeholder="Search city (e.g. Varanasi, Delhi, Mumbai)"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onChange={(e) => {
          onValueChange(e.target.value);
          setOpen(true);
        }}
      />
      {open && hits.length > 0 && (
        <ul
          role="listbox"
          aria-label="Matching cities"
          className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-auto rounded-lg shadow-lg"
          style={{
            background: 'var(--color-surface-1)',
            border: '1px solid var(--color-border-strong)',
          }}
        >
          {hits.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:opacity-90"
                style={{ color: 'var(--color-text-primary)' }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectCity(city);
                  setOpen(false);
                }}
              >
                <span>
                  {city.name}, <span style={{ color: 'var(--color-text-secondary)' }}>{city.state}</span>
                </span>
                <span className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                  {city.lat.toFixed(2)}, {city.lng.toFixed(2)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
