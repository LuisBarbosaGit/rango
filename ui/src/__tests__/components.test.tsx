import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WhatsAppFloatingButton } from '../components/WhatsAppFloatingButton';
import { AdBannerSlot } from '../components/AdBannerSlot';

describe('@rango/ui components', () => {
  it('renders WhatsAppFloatingButton anchored on bottom-left class with valid wa.me link', () => {
    const html = renderToStaticMarkup(
      <WhatsAppFloatingButton
        whatsappNumber="5511991234501"
        establishmentName="Boteco do Zé"
        withBottomNavOffset
      />,
    );
    expect(html).toContain('rango-wa-fab');
    expect(html).toContain('rango-wa-fab--with-nav');
    expect(html).toContain('https://wa.me/5511991234501');
  });

  it('renders non-invasive AdBannerSlot', () => {
    const html = renderToStaticMarkup(<AdBannerSlot />);
    expect(html).toContain('Publicidade');
    expect(html).toContain('Google Ads');
  });
});
