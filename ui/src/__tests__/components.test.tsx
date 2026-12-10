import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FALLBACK_ESTABLISHMENTS } from '@rango/shared';
import { AiFloatingButton } from '../components/AiFloatingButton';
import { CategoryCard } from '../components/CategoryCard';
import { EstablishmentCard } from '../components/EstablishmentCard';
import { EventsPage } from '../components/EventsPage';
import { WhatsAppFloatingButton } from '../components/WhatsAppFloatingButton';
import { AdBannerSlot } from '../components/AdBannerSlot';
import { PhotoLightbox } from '../components/PhotoLightbox';
import { RangoSkeleton } from '../components/RangoSkeleton';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { ShareButton } from '../components/ShareButton';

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

  it('renders PhotoLightbox when activeIndex is provided and RangoSkeleton', () => {
    const lightboxHtml = renderToStaticMarkup(
      <PhotoLightbox
        photos={[{ id: 'p1', image_url: 'https://example.com/a.webp', caption: 'Fachada' }]}
        activeIndex={0}
        onClose={() => undefined}
        onChangeIndex={() => undefined}
      />,
    );
    expect(lightboxHtml).toContain('1 / 1');
    expect(lightboxHtml).toContain('Fachada');

    const skeletonHtml = renderToStaticMarkup(<RangoSkeleton />);
    expect(skeletonHtml).toContain('rango-skeleton');

    const shareHtml = renderToStaticMarkup(
      <ShareButton
        establishment={{
          name: 'Boteco do Zé',
          slug: 'boteco-do-ze',
          neighborhood: 'Pinheiros',
          city: 'São Paulo',
        }}
        baseUrl="https://rango-app-gilt.vercel.app"
      />,
    );
    expect(shareHtml).toContain('Compartilhar');
    expect(shareHtml).toContain('<svg');

    const reportHtml = renderToStaticMarkup(
      <ReportIssueModal
        establishmentName="Boteco do Zé"
        onSubmit={async () => undefined}
      />,
    );
    expect(reportHtml).toContain('Reportar horário ou WhatsApp desatualizado');

    const cardHtml = renderToStaticMarkup(
      <EstablishmentCard
        establishment={FALLBACK_ESTABLISHMENTS[0]}
        onOpen={() => undefined}
      />,
    );
    expect(cardHtml).toContain('✨');
    expect(cardHtml).not.toContain('WhatsApp direto');

    const aiFabHtml = renderToStaticMarkup(
      <AiFloatingButton withBottomNavOffset onClick={() => undefined} />,
    );
    expect(aiFabHtml).toContain('O que você quer pedir hoje?');
    expect(aiFabHtml).toContain('<svg');

    const catHtml = renderToStaticMarkup(
      <CategoryCard
        category={{
          id: 'c1',
          name: 'Botecos & Bares',
          slug: 'botecos',
          icon: 'beer',
          image_url: 'https://example.com/bar.jpg',
          accent_color: '#FF5A1F',
          sort_order: 1,
          is_active: true,
        }}
        onSelect={() => undefined}
      />,
    );
    expect(catHtml).not.toContain('>beer<');

    const eventsHtml = renderToStaticMarkup(
      <EventsPage
        events={[
          {
            id: 'e1',
            title: 'Feijoada & Samba',
            description: 'Roda de samba ao vivo',
            image_url: 'https://example.com/samba.jpg',
            event_date: '2026-12-12T15:00:00Z',
            price_label: 'Entrada Gratuita',
            is_featured: true,
            is_active: true,
          },
        ]}
      />,
    );
    expect(eventsHtml).toContain('Agenda do Bairro');
    expect(eventsHtml).toContain('Hoje');
    expect(eventsHtml).toContain('Fim de Semana');
    expect(eventsHtml).toContain('Gratuito');
  });
});
