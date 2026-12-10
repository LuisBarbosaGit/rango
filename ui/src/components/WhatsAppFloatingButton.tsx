import React from 'react';
import { buildWhatsAppLink } from '@rango/shared';

export interface WhatsAppFloatingButtonProps {
  whatsappNumber: string;
  establishmentName: string;
  customMessage?: string | null;
  withBottomNavOffset?: boolean;
  onTrackClick?: () => void;
}

export const WhatsAppFloatingButton: React.FC<WhatsAppFloatingButtonProps> = ({
  whatsappNumber,
  establishmentName,
  customMessage,
  withBottomNavOffset = false,
  onTrackClick,
}) => {
  const href = buildWhatsAppLink(whatsappNumber, establishmentName, customMessage);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Conversar no WhatsApp com ${establishmentName}`}
      onClick={() => onTrackClick?.()}
      className={`rango-wa-fab ${withBottomNavOffset ? 'rango-wa-fab--with-nav' : ''}`}
      data-testid="whatsapp-floating-button"
    >
      <span
        aria-hidden="true"
        style={{
          width: 30,
          height: 30,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.22)',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.07c-.24.68-1.4 1.3-1.94 1.38-.49.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.64-.61-2.89-1.25-4.78-4.18-4.92-4.37-.14-.19-1.17-1.56-1.17-2.97s.74-2.1 1-2.39c.26-.29.57-.36.76-.36h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.94.92.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
        </svg>
      </span>
      <span>Chamar no WhatsApp</span>
    </a>
  );
};
