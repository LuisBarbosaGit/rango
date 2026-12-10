import React, { useState } from 'react';
import { TASTE_TAG_OPTIONS } from '@rango/shared';

export interface TasteOnboardingSheetProps {
  open: boolean;
  initialNeighborhood: string;
  initialTasteTags: string[];
  onClose: () => void;
  onSave: (neighborhood: string, tasteTags: string[]) => Promise<void> | void;
}

const NEIGHBORHOOD_PRESETS = [
  'Centro',
  'Consolação',
  'Pinheiros',
  'Vila Mariana',
  'Mooca',
  'Paraíso',
];

export const TasteOnboardingSheet: React.FC<TasteOnboardingSheetProps> = ({
  open,
  initialNeighborhood,
  initialTasteTags,
  onClose,
  onSave,
}) => {
  const [neighborhood, setNeighborhood] = useState(initialNeighborhood || 'Centro');
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTasteTags);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(neighborhood.trim() || 'Centro', selectedTags);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar seu Rango"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1400,
        background: 'rgba(28, 25, 23, 0.58)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <form
        onSubmit={handleConfirm}
        style={{
          width: '100%',
          maxWidth: 480,
          background: '#FFFBF7',
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: '20px 18px calc(22px + env(safe-area-inset-bottom, 0px))',
          boxShadow: '0 -16px 40px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                color: '#E11D48',
                textTransform: 'uppercase',
              }}
            >
              Personalização Rango IA
            </span>
            <h2 style={{ margin: '2px 0 0', fontSize: '1.18rem', fontWeight: 900 }}>
              O que você curte no bairro? 🔥
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fechar onboarding"
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              border: 'none',
              background: '#F3EAE3',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: 6 }}>
            📍 Seu bairro principal
          </label>
          <input
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            placeholder="Ex: Pinheiros, Mooca, Centro..."
            style={{
              width: '100%',
              minHeight: 44,
              padding: '0 12px',
              borderRadius: 12,
              border: '1px solid #EAD8CA',
              background: '#FFFFFF',
            }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {NEIGHBORHOOD_PRESETS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setNeighborhood(b)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 999,
                  border: neighborhood === b ? '1.5px solid #FF5A1F' : '1px solid #EAD8CA',
                  background: neighborhood === b ? '#FFF0E8' : '#FFFFFF',
                  color: neighborhood === b ? '#EA460B' : '#57534E',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: 6 }}>
            🍻 Escolha seus estilos favoritos
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {TASTE_TAG_OPTIONS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  style={{
                    minHeight: 36,
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: active ? '1.5px solid #E11D48' : '1px solid #EAD8CA',
                    background: active ? '#FFE4E8' : '#FFFFFF',
                    color: active ? '#BE123C' : '#57534E',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {active ? '✓ ' : ''}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            minHeight: 46,
            borderRadius: 14,
            border: 'none',
            background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
            color: '#FFFFFF',
            fontWeight: 900,
            fontSize: '0.92rem',
            cursor: 'pointer',
            boxShadow: '0 10px 22px -10px rgba(225, 29, 72, 0.55)',
          }}
        >
          {saving ? 'Salvando...' : 'Salvar preferências e explorar'}
        </button>
      </form>
    </div>
  );
};
