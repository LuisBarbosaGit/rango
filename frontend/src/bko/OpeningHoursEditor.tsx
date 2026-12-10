import React from 'react';
import type { OpeningHoursMap } from '@rango/shared';

export interface OpeningHoursEditorProps {
  value: OpeningHoursMap;
  onChange: (next: OpeningHoursMap) => void;
}

const DAYS = [
  { key: 'seg', label: 'Segunda' },
  { key: 'ter', label: 'Terça' },
  { key: 'qua', label: 'Quarta' },
  { key: 'qui', label: 'Quinta' },
  { key: 'sex', label: 'Sexta' },
  { key: 'sab', label: 'Sábado' },
  { key: 'dom', label: 'Domingo' },
] as const;

const PRESETS: Record<string, OpeningHoursMap> = {
  Boteco: {
    seg: 'Fechado',
    ter: '17:00 - 23:30',
    qua: '17:00 - 23:30',
    qui: '17:00 - 00:00',
    sex: '17:00 - 01:00',
    sab: '12:00 - 01:00',
    dom: '12:00 - 21:00',
  },
  Almoço: {
    seg: '11:00 - 15:30',
    ter: '11:00 - 15:30',
    qua: '11:00 - 15:30',
    qui: '11:00 - 15:30',
    sex: '11:00 - 15:30',
    sab: '11:30 - 16:00',
    dom: 'Fechado',
  },
  Depósito: {
    seg: '10:00 - 02:00',
    ter: '10:00 - 02:00',
    qua: '10:00 - 02:00',
    qui: '10:00 - 03:00',
    sex: '10:00 - 04:00',
    sab: '09:00 - 04:00',
    dom: '09:00 - 00:00',
  },
};

export const OpeningHoursEditor: React.FC<OpeningHoursEditorProps> = ({
  value,
  onChange,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#57534E' }}>
          🕒 Horário de Funcionamento
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {Object.entries(PRESETS).map(([name, preset]) => (
            <button
              key={name}
              type="button"
              onClick={() => onChange(preset)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid #EAD8CA',
                background: '#FFF7ED',
                color: '#EA460B',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Preset: {name}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 8 }}>
        {DAYS.map(({ key, label }) => (
          <label key={key} style={{ fontSize: '0.74rem', fontWeight: 700, color: '#57534E' }}>
            {label}
            <input
              value={value[key] || ''}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              placeholder="Ex: 11:00 - 22:00 ou Fechado"
              style={{
                width: '100%',
                minHeight: 36,
                marginTop: 2,
                padding: '0 8px',
                borderRadius: 8,
                border: '1px solid #EAD8CA',
                fontSize: '0.78rem',
              }}
            />
          </label>
        ))}
      </div>
    </div>
  );
};
