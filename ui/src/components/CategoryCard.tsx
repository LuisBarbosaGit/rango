import React from 'react';
import type { Category } from '@rango/shared';

export interface CategoryCardProps {
  category: Category;
  selected?: boolean;
  onSelect: (slug: string) => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  selected = false,
  onSelect,
}) => {
  return (
    <button
      type="button"
      onClick={() => onSelect(selected ? '' : category.slug)}
      style={{
        flex: '0 0 auto',
        width: 122,
        padding: 0,
        borderRadius: 18,
        overflow: 'hidden',
        border: selected ? `2.5px solid ${category.accent_color || '#FF5A1F'}` : '1px solid #F2E6DC',
        background: '#FFFFFF',
        cursor: 'pointer',
        textAlign: 'left',
        boxShadow: selected
          ? '0 12px 24px -10px rgba(255, 90, 31, 0.45)'
          : '0 6px 16px -10px rgba(28, 25, 23, 0.14)',
        transition: 'transform 0.15s ease',
      }}
    >
      <div style={{ position: 'relative', height: 66, overflow: 'hidden' }}>
        {category.image_url ? (
          <img
            src={category.image_url}
            alt={category.name}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(180deg, transparent 20%, ${category.accent_color || '#FF5A1F'}CC 100%)`,
          }}
        />
        <span
          style={{
            position: 'absolute',
            bottom: 6,
            left: 8,
            fontSize: '1.1rem',
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
          }}
        >
          {category.icon}
        </span>
      </div>
      <div style={{ padding: '8px 10px 10px' }}>
        <div
          style={{
            fontSize: '0.79rem',
            fontWeight: 800,
            color: selected ? '#E11D48' : '#1C1917',
            lineHeight: 1.2,
          }}
        >
          {category.name}
        </div>
      </div>
    </button>
  );
};
