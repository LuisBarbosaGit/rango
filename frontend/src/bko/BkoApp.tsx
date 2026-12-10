import React, { useEffect, useState } from 'react';
import type {
  AdPlacement,
  AdminAuditLog,
  AiPlaygroundResponse,
  AiProviderId,
  AiSettings,
  Banner,
  Category,
  CommunityMessage,
  Establishment,
  EstablishmentReport,
  MenuItem,
  OpeningHoursMap,
  Review,
  UserProfile,
} from '@rango/shared';
import {
  AI_MODEL_CATALOG,
  DEFAULT_AI_SETTINGS,
  estimateAiCostPer1kBRL,
  estimatePromptTokens,
  REPORT_TYPE_LABELS,
} from '@rango/shared';
import { RangoLogo } from '@rango/ui';
import { runBkoAiPlayground, supabase } from '../services/client';
import { MediaUploader } from './MediaUploader';
import { OpeningHoursEditor } from './OpeningHoursEditor';

type BkoSection =
  | 'overview'
  | 'establishments'
  | 'categories'
  | 'banners'
  | 'products'
  | 'reviews'
  | 'chat'
  | 'reports'
  | 'ads'
  | 'ai'
  | 'users'
  | 'audit';

const BkoApp: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [section, setSection] = useState<BkoSection>('overview');
  const [statusMsg, setStatusMsg] = useState('');

  // Data collections
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ads, setAds] = useState<AdPlacement[]>([]);
  const [aiSettings, setAiSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [chatMessages, setChatMessages] = useState<CommunityMessage[]>([]);
  const [reports, setReports] = useState<EstablishmentReport[]>([]);

  // Moderation UI filters & drafts
  const [reviewFilter, setReviewFilter] = useState<'all' | 'approved' | 'hidden' | 'unreplied'>('all');
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [chatVisibilityFilter, setChatVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [reportFilter, setReportFilter] = useState<'open' | 'resolved' | 'dismissed' | 'all'>('open');
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

  // Forms
  const [newEstName, setNewEstName] = useState('');
  const [newEstWhats, setNewEstWhats] = useState('');
  const [newEstNeighborhood, setNewEstNeighborhood] = useState('');
  const [newEstCover, setNewEstCover] = useState(
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
  );
  const [newEstHours, setNewEstHours] = useState<OpeningHoursMap>({
    seg: 'Fechado',
    ter: '17:00 - 23:30',
    qua: '17:00 - 23:30',
    qui: '17:00 - 00:00',
    sex: '17:00 - 01:00',
    sab: '12:00 - 01:00',
    dom: '12:00 - 21:00',
  });
  const [editingHoursEstId, setEditingHoursEstId] = useState<string | null>(null);
  const [editingHoursMap, setEditingHoursMap] = useState<OpeningHoursMap>({});

  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🍽️');
  const [newCatImage, setNewCatImage] = useState('');

  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerImage, setNewBannerImage] = useState(
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  );
  const [newBannerAnim, setNewBannerAnim] = useState<'pulse-glow' | 'gradient-shift' | 'float' | 'none'>('pulse-glow');

  const [newProdEstId, setNewProdEstId] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('29.90');
  const [newProdImage, setNewProdImage] = useState('');

  const [playgroundPrompt, setPlaygroundPrompt] = useState('Boteco barato aberto agora com torresmo');
  const [playgroundBusy, setPlaygroundBusy] = useState(false);
  const [playgroundResult, setPlaygroundResult] = useState<AiPlaygroundResponse | null>(null);

  const verifyAdminSession = async (sess: any) => {
    setCheckingRole(true);
    if (!sess?.user) {
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', sess.user.id)
      .maybeSingle();

    const ok = profile?.role === 'admin';
    setIsAdmin(ok);
    setCheckingRole(false);
    if (ok) loadAllBkoData();
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      verifyAdminSession(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => {
      setSession(sess);
      verifyAdminSession(sess);
    });
    const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return () => sub.subscription.unsubscribe();
  }, []);

  const loadAllBkoData = async () => {
    const [estRes, catRes, banRes, revRes, adsRes, aiRes, usersRes, auditRes, menuRes, chatRes, repRes] = await Promise.all([
      supabase.from('establishments').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('banners').select('*').order('sort_order'),
      supabase.from('reviews').select('*, establishments(name)').order('created_at', { ascending: false }),
      supabase.from('ad_placements').select('*'),
      supabase.from('ai_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('menu_items').select('*, establishments(name)').order('created_at', { ascending: false }),
      supabase.from('community_messages').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('establishment_reports').select('*, establishments(name)').order('created_at', { ascending: false }).limit(100),
    ]);

    if (estRes.data) {
      setEstablishments(estRes.data as Establishment[]);
      if (!newProdEstId && estRes.data[0]?.id) setNewProdEstId(estRes.data[0].id);
    }
    if (catRes.data) setCategories(catRes.data as Category[]);
    if (banRes.data) setBanners(banRes.data as Banner[]);
    if (revRes.data) {
      setReviews(
        revRes.data.map((r: any) => ({
          ...r,
          establishment_name: r.establishments?.name,
        })) as Review[],
      );
    }
    if (adsRes.data) setAds(adsRes.data as AdPlacement[]);
    if (aiRes.data) setAiSettings(aiRes.data as AiSettings);
    if (usersRes.data) setUsers(usersRes.data as UserProfile[]);
    if (auditRes.data) setAuditLogs(auditRes.data as AdminAuditLog[]);
    if (menuRes.data) {
      setMenuItems(
        menuRes.data.map((m: any) => ({
          ...m,
          establishment_name: m.establishments?.name,
        })),
      );
    }
    if (chatRes.data) setChatMessages(chatRes.data as CommunityMessage[]);
    if (repRes.data) {
      setReports(
        repRes.data.map((rep: any) => ({
          ...rep,
          establishment_name: rep.establishments?.name,
        })) as EstablishmentReport[],
      );
    }
  };

  const logBkoAudit = async (
    action: string,
    entityType: string,
    entityId: string | null,
    payload: Record<string, unknown> = {},
  ) => {
    if (!session?.user?.id) return;
    await supabase.from('admin_audit_logs').insert({
      admin_user_id: session.user.id,
      admin_email: session.user.email || null,
      action,
      entity_type: entityType,
      entity_id: entityId,
      payload,
    });
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError(error.message);
  };

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 3500);
  };

  if (checkingRole) {
    const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#1C1917', color: '#FFFFFF' }}>
        Verificando credenciais BKO Rango...
      </div>
    );
  }

  if (!session || !isAdmin) {
    const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 16,
          background: 'linear-gradient(135deg, #1C1917 0%, #292524 100%)',
        }}
      >
        <form
          onSubmit={handleAdminLogin}
          style={{
            width: '100%',
            maxWidth: 400,
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          }}
        >
          <RangoLogo subtitle="BKO Admin • Acesso Protegido" />
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C' }}>
            Subdomínio administrativo protegido por Supabase Auth + RLS (`profiles.role = 'admin'`).
          </p>

          {session && !isAdmin ? (
            <div style={{ padding: 10, borderRadius: 12, background: '#FFE4E8', color: '#BE123C', fontSize: '0.8rem', fontWeight: 700 }}>
              Usuário logado ({session.user.email}) não possui permissão <code>admin</code> em <code>public.profiles</code>.
            </div>
          ) : null}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail de administrador"
            style={{ minHeight: 44, padding: '0 12px', borderRadius: 12, border: '1px solid #E7D7CB' }}
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha"
            style={{ minHeight: 44, padding: '0 12px', borderRadius: 12, border: '1px solid #E7D7CB' }}
          />
          {loginError ? <div style={{ color: '#E11D48', fontSize: '0.8rem', fontWeight: 700 }}>{loginError}</div> : null}

          <button
            type="submit"
            style={{
              minHeight: 44,
              borderRadius: 12,
              border: 'none',
              background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
              color: '#FFFFFF',
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            Entrar no BKO
          </button>

          {session ? (
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              style={{ border: 'none', background: 'none', color: '#78716C', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Sair da sessão atual
            </button>
          ) : null}

          <a href="/" style={{ textAlign: 'center', fontSize: '0.78rem', color: '#FF5A1F', fontWeight: 700, textDecoration: 'none' }}>
            ← Voltar ao site público
          </a>
        </form>
      </div>
    );
  }

  const totalWhatsClicks = establishments.reduce(
    (sum, e) => sum + Number(e.whatsapp_clicks || 0),
    0,
  );

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return (
    <div style={{ minHeight: '100vh', background: '#F8F4F0', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          background: '#1C1917',
          color: '#FFFFFF',
          padding: '12px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <RangoLogo size="sm" subtitle="Backoffice Admin" />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: '0.78rem', color: '#FDBA74' }}>{session.user.email}</span>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            style={{ padding: '6px 12px', borderRadius: 10, border: 'none', background: '#E11D48', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
          >
            Sair
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: 16, flex: 1 }}>
        {/* Navigation pills */}
        <div className="rango-hide-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 18, paddingBottom: 4 }}>
          {(
            [
              ['overview', '📊 Visão Geral'],
              ['establishments', '🏪 Restaurantes & Locais'],
              ['categories', '🗂️ Categorias'],
              ['banners', '🎞️ Banners'],
              ['products', '🍽️ Recomendações'],
              ['reviews', '⭐ Avaliações'],
              ['chat', '💬 Chat Bairro'],
              ['reports', openReportsCount > 0 ? `🚩 Reportes (${openReportsCount})` : '🚩 Reportes'],
              ['ads', '📣 Google Ads & Parceiros'],
              ['ai', '🤖 Modelo de IA'],
              ['users', '👥 Usuários & Admins'],
              ['audit', '🧾 Auditoria'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              style={{
                flex: '0 0 auto',
                minHeight: 40,
                padding: '0 14px',
                borderRadius: 12,
                border: 'none',
                fontWeight: 800,
                cursor: 'pointer',
                background: section === id ? 'linear-gradient(135deg, #FF5A1F, #E11D48)' : '#FFFFFF',
                color: section === id ? '#FFFFFF' : '#1C1917',
                boxShadow: '0 4px 12px -8px rgba(0,0,0,0.2)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {statusMsg ? (
          <div style={{ marginBottom: 14, padding: 12, borderRadius: 14, background: '#DCFCE7', color: '#166534', fontWeight: 800 }}>
            {statusMsg}
          </div>
        ) : null}

        {section === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
            {[
              { label: 'Estabelecimentos', val: establishments.length },
              { label: 'Categorias', val: categories.length },
              { label: 'Banners Ativos', val: banners.filter((b) => b.is_active).length },
              { label: 'Avaliações', val: reviews.length },
              { label: 'Reportes Abertos', val: openReportsCount },
              { label: 'Cliques WhatsApp', val: totalWhatsClicks },
              { label: 'IA Ativa', val: `${aiSettings.provider}/${aiSettings.model}` },
            ].map((kpi) => (
              <div key={kpi.label} style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, border: '1px solid #EAD8CA' }}>
                <div style={{ fontSize: '0.78rem', color: '#78716C', fontWeight: 700 }}>{kpi.label}</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#E11D48', marginTop: 4 }}>{kpi.val}</div>
              </div>
            ))}
          </div>
        )}

        {section === 'establishments' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newEstName.trim() || !newEstWhats.trim()) return;
                const slug = newEstName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const { data: createdEst, error } = await supabase
                  .from('establishments')
                  .insert({
                    name: newEstName.trim(),
                    slug,
                    short_description: 'Estabelecimento local parceiro no Rango.',
                    description: 'Atendimento direto pelo WhatsApp sem taxas de plataforma.',
                    whatsapp_number: newEstWhats.replace(/\D/g, ''),
                    address_line: 'Endereço cadastrado via BKO',
                    neighborhood: newEstNeighborhood || 'Centro',
                    latitude: -23.5614,
                    longitude: -46.6559,
                    opening_hours: newEstHours,
                    cover_image_url:
                      newEstCover ||
                      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
                  })
                  .select('id')
                  .single();
                if (!error) {
                  await logBkoAudit('CREATE', 'establishment', createdEst?.id || null, { name: newEstName.trim() });
                  setNewEstName('');
                  setNewEstWhats('');
                  setNewEstNeighborhood('');
                  notify('Estabelecimento salvo com sucesso!');
                  loadAllBkoData();
                } else notify(error.message);
              }}
              style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <input value={newEstName} onChange={(e) => setNewEstName(e.target.value)} placeholder="Nome do local" style={{ flex: '1 1 180px', minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
                <input value={newEstWhats} onChange={(e) => setNewEstWhats(e.target.value)} placeholder="WhatsApp (55119...)" style={{ flex: '1 1 160px', minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
                <input value={newEstNeighborhood} onChange={(e) => setNewEstNeighborhood(e.target.value)} placeholder="Bairro" style={{ flex: '1 1 140px', minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
              </div>

              <MediaUploader
                bucket="establishments"
                label="Foto de Capa do Estabelecimento (WebP)"
                value={newEstCover}
                onChange={setNewEstCover}
              />

              <OpeningHoursEditor value={newEstHours} onChange={setNewEstHours} />

              <button type="submit" style={{ minHeight: 42, padding: '0 18px', borderRadius: 12, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', alignSelf: 'flex-start' }}>
                + Adicionar Estabelecimento
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {establishments.map((est) => (
                <div key={est.id} style={{ background: '#FFFFFF', padding: 14, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <strong>{est.name}</strong> <span style={{ fontSize: '0.78rem', color: '#78716C' }}>({est.neighborhood}) • {est.whatsapp_clicks || 0} cliques Whats</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingHoursEstId === est.id) {
                            setEditingHoursEstId(null);
                          } else {
                            setEditingHoursEstId(est.id);
                            setEditingHoursMap(est.opening_hours || {});
                          }
                        }}
                        style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: '#FFF0E8', color: '#EA460B', fontWeight: 700, cursor: 'pointer' }}
                      >
                        🕒 Horários
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('establishments').update({ is_daily_pick: !est.is_daily_pick }).eq('id', est.id);
                          await logBkoAudit('UPDATE', 'establishment', est.id, { is_daily_pick: !est.is_daily_pick });
                          loadAllBkoData();
                        }}
                        style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: est.is_daily_pick ? '#FFE4E8' : '#F3EAE3', color: '#1C1917', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {est.is_daily_pick ? '★ Destaque do Dia' : 'Marcar Destaque'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('establishments').update({ is_active: !est.is_active }).eq('id', est.id);
                          await logBkoAudit('UPDATE', 'establishment', est.id, { is_active: !est.is_active });
                          loadAllBkoData();
                        }}
                        style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: est.is_active ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {est.is_active ? 'Ativo' : 'Inativo'}
                      </button>
                    </div>
                  </div>
                  {editingHoursEstId === est.id ? (
                    <div style={{ paddingTop: 10, borderTop: '1px solid #F2E6DC', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <OpeningHoursEditor value={editingHoursMap} onChange={setEditingHoursMap} />
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('establishments').update({ opening_hours: editingHoursMap }).eq('id', est.id);
                          await logBkoAudit('UPDATE', 'establishment', est.id, { opening_hours: editingHoursMap });
                          setEditingHoursEstId(null);
                          notify('Horários atualizados!');
                          loadAllBkoData();
                        }}
                        style={{ minHeight: 38, padding: '0 14px', borderRadius: 10, border: 'none', background: '#16A34A', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', alignSelf: 'flex-start' }}
                      >
                        Salvar Horários
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'categories' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                const slug = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const { data: createdCat } = await supabase
                  .from('categories')
                  .insert({
                    name: newCatName.trim(),
                    slug,
                    icon: newCatIcon,
                    image_url: newCatImage || null,
                    sort_order: categories.length + 1,
                  })
                  .select('id')
                  .single();
                await logBkoAudit('CREATE', 'category', createdCat?.id || null, { name: newCatName.trim() });
                setNewCatName('');
                setNewCatImage('');
                notify('Categoria adicionada!');
                loadAllBkoData();
              }}
              style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Nova categoria" style={{ flex: 1, minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
                <input value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)} placeholder="Emoji/Ícone" style={{ width: 90, minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
              </div>
              <MediaUploader bucket="categories" label="Imagem Decorativa da Categoria (WebP)" value={newCatImage} onChange={setNewCatImage} />
              <button type="submit" style={{ minHeight: 40, padding: '0 16px', borderRadius: 10, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', alignSelf: 'flex-start' }}>+ Categoria</button>
            </form>
            {categories.map((c) => (
              <div key={c.id} style={{ background: '#FFFFFF', padding: 12, borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{c.icon} <strong>{c.name}</strong> ({c.slug})</span>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('categories').update({ is_active: !c.is_active }).eq('id', c.id);
                    loadAllBkoData();
                  }}
                  style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: c.is_active ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                >
                  {c.is_active ? 'Ativa' : 'Oculta'}
                </button>
              </div>
            ))}
          </div>
        )}

        {section === 'banners' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBannerTitle.trim()) return;
                const { data: createdBan } = await supabase
                  .from('banners')
                  .insert({
                    title: newBannerTitle.trim(),
                    subtitle: 'Campanha criada pelo BKO Rango.',
                    image_url:
                      newBannerImage ||
                      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
                    animation_style: newBannerAnim,
                    target_type: 'category',
                    target_value: 'botecos-e-bares',
                  })
                  .select('id')
                  .single();
                await logBkoAudit('CREATE', 'banner', createdBan?.id || null, { title: newBannerTitle.trim() });
                setNewBannerTitle('');
                notify('Banner criado!');
                loadAllBkoData();
              }}
              style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input value={newBannerTitle} onChange={(e) => setNewBannerTitle(e.target.value)} placeholder="Título do Banner" style={{ flex: 1, minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
                <select value={newBannerAnim} onChange={(e) => setNewBannerAnim(e.target.value as any)} style={{ minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}>
                  <option value="pulse-glow">Animado: Pulse Glow</option>
                  <option value="gradient-shift">Animado: Gradient Shift</option>
                  <option value="float">Animado: Float</option>
                  <option value="none">Estático (Sem animação)</option>
                </select>
              </div>
              <MediaUploader bucket="banners" label="Imagem do Banner (WebP)" value={newBannerImage} onChange={setNewBannerImage} />
              <button type="submit" style={{ minHeight: 40, padding: '0 16px', borderRadius: 10, border: 'none', background: '#E11D48', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', alignSelf: 'flex-start' }}>+ Banner</button>
            </form>
            {banners.map((b) => (
              <div key={b.id} style={{ background: '#FFFFFF', padding: 12, borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{b.title}</strong> • <small>Animação: {b.animation_style}</small>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id);
                    loadAllBkoData();
                  }}
                  style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: b.is_active ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                >
                  {b.is_active ? 'Ativo' : 'Pausado'}
                </button>
              </div>
            ))}
          </div>
        )}

        {section === 'products' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newProdEstId || !newProdName.trim()) return;
                const priceNum = Number(newProdPrice.replace(',', '.')) || 25;
                const { data: createdItem, error } = await supabase
                  .from('menu_items')
                  .insert({
                    establishment_id: newProdEstId,
                    name: newProdName.trim(),
                    price: priceNum,
                    image_url: newProdImage || null,
                    is_recommended: true,
                    is_available: true,
                  })
                  .select('id')
                  .single();
                if (!error) {
                  await logBkoAudit('CREATE', 'menu_item', createdItem?.id || null, { name: newProdName.trim(), price: priceNum });
                  setNewProdName('');
                  setNewProdImage('');
                  notify('Produto adicionado ao cardápio!');
                  loadAllBkoData();
                } else notify(error.message);
              }}
              style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <h3 style={{ margin: 0 }}>🍽️ Cadastrar Produto / Recomendação</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <select value={newProdEstId} onChange={(e) => setNewProdEstId(e.target.value)} style={{ flex: '1 1 200px', minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}>
                  {establishments.map((est) => (
                    <option key={est.id} value={est.id}>{est.name}</option>
                  ))}
                </select>
                <input value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="Nome do prato ou bebida" style={{ flex: '1 1 200px', minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
                <input value={newProdPrice} onChange={(e) => setNewProdPrice(e.target.value)} placeholder="Preço (ex: 29.90)" style={{ width: 130, minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }} />
              </div>
              <MediaUploader bucket="establishments" label="Foto do Produto (WebP)" value={newProdImage} onChange={setNewProdImage} />
              <button type="submit" style={{ minHeight: 40, padding: '0 16px', borderRadius: 10, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', alignSelf: 'flex-start' }}>
                + Adicionar Produto
              </button>
            </form>

            {menuItems.map((item) => (
              <div key={item.id} style={{ background: '#FFFFFF', padding: 12, borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong>{item.name}</strong> <span style={{ fontSize: '0.78rem', color: '#78716C' }}>({item.establishment_name || 'Local'}) • R$ {Number(item.price).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('menu_items').update({ is_recommended: !item.is_recommended }).eq('id', item.id);
                      await logBkoAudit('UPDATE', 'menu_item', item.id, { is_recommended: !item.is_recommended });
                      loadAllBkoData();
                    }}
                    style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: item.is_recommended ? '#FFE4E8' : '#F3EAE3', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {item.is_recommended ? '★ Recomendado' : 'Normal'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('menu_items').update({ is_available: !item.is_available }).eq('id', item.id);
                      await logBkoAudit('UPDATE', 'menu_item', item.id, { is_available: !item.is_available });
                      loadAllBkoData();
                    }}
                    style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: item.is_available ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {item.is_available ? 'Disponível' : 'Esgotado'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'reviews' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', `Todas (${reviews.length})`],
                  ['approved', `Aprovadas (${reviews.filter((x) => x.is_approved).length})`],
                  ['hidden', `Ocultas (${reviews.filter((x) => !x.is_approved).length})`],
                  ['unreplied', `Sem resposta (${reviews.filter((x) => !x.admin_reply).length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setReviewFilter(key)}
                  style={{
                    minHeight: 36,
                    padding: '0 12px',
                    borderRadius: 999,
                    border: reviewFilter === key ? 'none' : '1px solid #EAD8CA',
                    background: reviewFilter === key ? '#FF5A1F' : '#FFFFFF',
                    color: reviewFilter === key ? '#FFFFFF' : '#1C1917',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {reviews
              .filter((r) => {
                if (reviewFilter === 'approved') return r.is_approved;
                if (reviewFilter === 'hidden') return !r.is_approved;
                if (reviewFilter === 'unreplied') return !r.admin_reply;
                return true;
              })
              .map((r) => (
                <div
                  key={r.id}
                  style={{
                    background: '#FFFFFF',
                    padding: 14,
                    borderRadius: 16,
                    border: '1px solid #F2E6DC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#EA460B', display: 'block' }}>
                        {r.establishment_name || 'Estabelecimento'}
                      </span>
                      <strong>{r.author_name}</strong> ({'★'.repeat(r.rating)}) — {r.comment}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingReviewId(replyingReviewId === r.id ? null : r.id);
                          setReplyDraft(r.admin_reply || '');
                        }}
                        style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid #EAD8CA', background: '#FFFBF7', fontWeight: 700, cursor: 'pointer' }}
                      >
                        💬 {r.admin_reply ? 'Editar resposta' : 'Responder'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('reviews').update({ is_approved: !r.is_approved }).eq('id', r.id);
                          await logBkoAudit('MODERATE', 'review', r.id, { is_approved: !r.is_approved });
                          notify(r.is_approved ? 'Avaliação ocultada.' : 'Avaliação aprovada!');
                          loadAllBkoData();
                        }}
                        style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: r.is_approved ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {r.is_approved ? 'Aprovada' : 'Oculta'}
                      </button>
                    </div>
                  </div>

                  {r.admin_reply ? (
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: '#FFF0E8', fontSize: '0.8rem', color: '#7C2D12' }}>
                      <strong>{r.admin_reply_author || 'Equipe Rango'}:</strong> {r.admin_reply}
                    </div>
                  ) : null}

                  {replyingReviewId === r.id ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const clean = replyDraft.trim();
                        await supabase
                          .from('reviews')
                          .update({
                            admin_reply: clean || null,
                            admin_reply_author: clean ? 'Equipe Rango' : null,
                            admin_replied_at: clean ? new Date().toISOString() : null,
                          })
                          .eq('id', r.id);
                        await logBkoAudit('MODERATE', 'review', r.id, { admin_reply: clean || null });
                        setReplyingReviewId(null);
                        notify('Resposta salva!');
                        loadAllBkoData();
                      }}
                      style={{ display: 'flex', gap: 8 }}
                    >
                      <input
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Responder como Equipe Rango / Estabelecimento..."
                        style={{ flex: 1, minHeight: 38, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                      />
                      <button
                        type="submit"
                        style={{ padding: '0 14px', borderRadius: 10, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                      >
                        Salvar
                      </button>
                    </form>
                  ) : null}
                </div>
              ))}
          </div>
        )}

        {section === 'chat' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 900 }}>💬 Moderação do Chat Local</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#78716C' }}>
                  Oculte ou remova mensagens fora das regras da comunidade. Cooldown de 15s e filtro de ofensas ativos no banco.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    ['all', 'Todas'],
                    ['visible', 'Visíveis'],
                    ['hidden', 'Ocultas'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setChatVisibilityFilter(k)}
                    style={{
                      minHeight: 34,
                      padding: '0 10px',
                      borderRadius: 999,
                      border: chatVisibilityFilter === k ? 'none' : '1px solid #EAD8CA',
                      background: chatVisibilityFilter === k ? '#FF5A1F' : '#FFFFFF',
                      color: chatVisibilityFilter === k ? '#FFFFFF' : '#1C1917',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {chatMessages
              .filter((m) => {
                if (chatVisibilityFilter === 'visible') return !m.is_hidden;
                if (chatVisibilityFilter === 'hidden') return Boolean(m.is_hidden);
                return true;
              })
              .map((m) => (
                <div
                  key={m.id}
                  style={{
                    background: '#FFFFFF',
                    padding: 12,
                    borderRadius: 14,
                    border: '1px solid #F2E6DC',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    opacity: m.is_hidden ? 0.65 : 1,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.78rem' }}>
                      <strong style={{ color: '#EA460B' }}>{m.author_name}</strong> • {m.neighborhood} •{' '}
                      <span style={{ color: '#78716C' }}>{new Date(m.created_at).toLocaleString('pt-BR')}</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>{m.message}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from('community_messages')
                          .update({ is_hidden: !m.is_hidden })
                          .eq('id', m.id);
                        await logBkoAudit('MODERATE', 'community_message', m.id, { is_hidden: !m.is_hidden });
                        notify(m.is_hidden ? 'Mensagem restaurada.' : 'Mensagem ocultada.');
                        loadAllBkoData();
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: 'none',
                        background: m.is_hidden ? '#DCFCE7' : '#FEF3C7',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {m.is_hidden ? 'Restaurar' : 'Ocultar'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('community_messages').delete().eq('id', m.id);
                        await logBkoAudit('DELETE', 'community_message', m.id, { author_name: m.author_name });
                        notify('Mensagem removida.');
                        loadAllBkoData();
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: 'none',
                        background: '#FEE2E2',
                        color: '#991B1B',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {section === 'reports' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 900 }}>🚩 Fila de Atualização de Dados</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#78716C' }}>
                  Avisos enviados pela comunidade sobre horários, WhatsApp ou endereço desatualizado.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    ['open', `Abertos (${openReportsCount})`],
                    ['resolved', 'Resolvidos'],
                    ['dismissed', 'Descartados'],
                    ['all', 'Todos'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReportFilter(k)}
                    style={{
                      minHeight: 34,
                      padding: '0 10px',
                      borderRadius: 999,
                      border: reportFilter === k ? 'none' : '1px solid #EAD8CA',
                      background: reportFilter === k ? '#E11D48' : '#FFFFFF',
                      color: reportFilter === k ? '#FFFFFF' : '#1C1917',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {reports.filter((rep) => reportFilter === 'all' || rep.status === reportFilter).length === 0 ? (
              <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 16 }}>
                Nenhum reporte nesta fila no momento.
              </div>
            ) : (
              reports
                .filter((rep) => reportFilter === 'all' || rep.status === reportFilter)
                .map((rep) => (
                  <div
                    key={rep.id}
                    style={{
                      background: '#FFFFFF',
                      padding: 14,
                      borderRadius: 16,
                      border: '1px solid #F2E6DC',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#E11D48' }}>
                          {REPORT_TYPE_LABELS[rep.report_type] || rep.report_type}
                        </span>
                        <h3 style={{ margin: '2px 0', fontSize: '1rem', fontWeight: 900 }}>
                          {rep.establishment_name || rep.establishment_id}
                        </h3>
                      </div>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          height: 'fit-content',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          background: rep.status === 'open' ? '#FEF3C7' : rep.status === 'resolved' ? '#DCFCE7' : '#F3F4F6',
                          color: rep.status === 'open' ? '#92400E' : rep.status === 'resolved' ? '#166534' : '#6B7280',
                        }}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: '#374151' }}>{rep.details}</p>
                    <small style={{ color: '#78716C' }}>
                      Enviado por {rep.reporter_name || 'Anônimo'} em {new Date(rep.created_at).toLocaleString('pt-BR')}
                    </small>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <input
                        value={reportNotes[rep.id] ?? rep.admin_note ?? ''}
                        onChange={(e) => setReportNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                        placeholder="Nota interna do admin (opcional)..."
                        style={{ flex: '1 1 200px', minHeight: 36, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const note = reportNotes[rep.id] ?? rep.admin_note ?? '';
                          await supabase
                            .from('establishment_reports')
                            .update({
                              status: 'resolved',
                              admin_note: note.trim() || null,
                              resolved_at: new Date().toISOString(),
                            })
                            .eq('id', rep.id);
                          await logBkoAudit('UPDATE', 'establishment_report', rep.id, { status: 'resolved' });
                          notify('Reporte marcado como resolvido!');
                          loadAllBkoData();
                        }}
                        style={{ minHeight: 36, padding: '0 12px', borderRadius: 10, border: 'none', background: '#22C55E', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                      >
                        ✓ Resolver
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const note = reportNotes[rep.id] ?? rep.admin_note ?? '';
                          await supabase
                            .from('establishment_reports')
                            .update({
                              status: 'dismissed',
                              admin_note: note.trim() || null,
                              resolved_at: new Date().toISOString(),
                            })
                            .eq('id', rep.id);
                          await logBkoAudit('UPDATE', 'establishment_report', rep.id, { status: 'dismissed' });
                          notify('Reporte descartado.');
                          loadAllBkoData();
                        }}
                        style={{ minHeight: 36, padding: '0 12px', borderRadius: 10, border: 'none', background: '#F3F4F6', color: '#374151', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Descartar
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {section === 'ads' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ads.map((ad) => (
              <div key={ad.id} style={{ background: '#FFFFFF', padding: 16, borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{ad.title} ({ad.ad_type})</strong>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('ad_placements').update({ is_active: !ad.is_active }).eq('id', ad.id);
                      await logBkoAudit('UPDATE', 'ad_placement', ad.id, { is_active: !ad.is_active });
                      loadAllBkoData();
                    }}
                    style={{ padding: '6px 10px', borderRadius: 10, border: 'none', background: ad.is_active ? '#DCFCE7' : '#FEE2E2', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {ad.is_active ? 'Ativo' : 'Pausado'}
                  </button>
                </div>
                <small style={{ color: '#78716C' }}>Slot: {ad.slot_key} • AdSense Client: {ad.adsense_client_id || 'N/A'}</small>
              </div>
            ))}
          </div>
        )}

        {section === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const { error } = await supabase
                  .from('ai_settings')
                  .update({
                    provider: aiSettings.provider,
                    model: aiSettings.model,
                    fallback_provider: aiSettings.fallback_provider || null,
                    fallback_model: aiSettings.fallback_model || null,
                    daily_user_limit: Number(aiSettings.daily_user_limit ?? 20),
                    temperature: Number(aiSettings.temperature),
                    max_tokens: Number(aiSettings.max_tokens),
                    system_prompt: aiSettings.system_prompt,
                    is_enabled: aiSettings.is_enabled,
                    updated_at: new Date().toISOString(),
                  })
                  .eq('singleton_key', 'default');
                if (!error) {
                  await logBkoAudit('UPDATE', 'ai_settings', 'default', {
                    provider: aiSettings.provider,
                    model: aiSettings.model,
                    fallback_provider: aiSettings.fallback_provider || null,
                    fallback_model: aiSettings.fallback_model || null,
                    daily_user_limit: Number(aiSettings.daily_user_limit ?? 20),
                  });
                  notify('Configuração do modelo e fallback de IA salva!');
                  loadAllBkoData();
                } else notify(error.message);
              }}
              style={{ background: '#FFFFFF', padding: 20, borderRadius: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>
                  🤖 Configuração Modelável de IA (Troca Rápida + Fallback)
                </h2>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(aiSettings.is_enabled)}
                    onChange={(e) => setAiSettings((p) => ({ ...p, is_enabled: e.target.checked }))}
                  />
                  IA ativa
                </label>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C' }}>
                Padrão econômico ativo: <strong>Google Gemini 3.5 Flash-Lite</strong> com fallback configurável entre provedores.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Modelo Primário (Catálogo)
                  <select
                    value={`${aiSettings.provider}:${aiSettings.model}`}
                    onChange={(e) => {
                      const [provider, ...rest] = e.target.value.split(':');
                      setAiSettings((prev) => ({
                        ...prev,
                        provider: provider as AiProviderId,
                        model: rest.join(':'),
                      }));
                    }}
                    style={{ width: '100%', minHeight: 42, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  >
                    {AI_MODEL_CATALOG.map((opt) => (
                      <option key={`${opt.provider}:${opt.model}`} value={`${opt.provider}:${opt.model}`}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Cadeia de Fallback Automático
                  <select
                    value={
                      aiSettings.fallback_provider && aiSettings.fallback_model
                        ? `${aiSettings.fallback_provider}:${aiSettings.fallback_model}`
                        : ''
                    }
                    onChange={(e) => {
                      if (!e.target.value) {
                        setAiSettings((prev) => ({ ...prev, fallback_provider: null, fallback_model: null }));
                        return;
                      }
                      const [provider, ...rest] = e.target.value.split(':');
                      setAiSettings((prev) => ({
                        ...prev,
                        fallback_provider: provider as AiProviderId,
                        fallback_model: rest.join(':'),
                      }));
                    }}
                    style={{ width: '100%', minHeight: 42, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  >
                    <option value="">Sem fallback (usa smart-fallback local)</option>
                    {AI_MODEL_CATALOG.map((opt) => (
                      <option key={`fb-${opt.provider}:${opt.model}`} value={`${opt.provider}:${opt.model}`}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Provider Primário
                  <input
                    value={aiSettings.provider}
                    onChange={(e) => setAiSettings((p) => ({ ...p, provider: e.target.value as AiProviderId }))}
                    style={{ width: '100%', minHeight: 40, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  />
                </label>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Model ID
                  <input
                    value={aiSettings.model}
                    onChange={(e) => setAiSettings((p) => ({ ...p, model: e.target.value }))}
                    style={{ width: '100%', minHeight: 40, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  />
                </label>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Temperatura ({aiSettings.temperature})
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="1.5"
                    value={aiSettings.temperature}
                    onChange={(e) => setAiSettings((p) => ({ ...p, temperature: Number(e.target.value) }))}
                    style={{ width: '100%', minHeight: 40, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  />
                </label>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Max Tokens
                  <input
                    type="number"
                    min="120"
                    max="2000"
                    value={aiSettings.max_tokens}
                    onChange={(e) => setAiSettings((p) => ({ ...p, max_tokens: Number(e.target.value) }))}
                    style={{ width: '100%', minHeight: 40, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  />
                </label>
                <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Limite diário/usuário
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={aiSettings.daily_user_limit ?? 20}
                    onChange={(e) => setAiSettings((p) => ({ ...p, daily_user_limit: Number(e.target.value) }))}
                    style={{ width: '100%', minHeight: 40, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                  />
                </label>
              </div>

              <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                System Prompt
                <textarea
                  rows={4}
                  value={aiSettings.system_prompt}
                  onChange={(e) => setAiSettings((p) => ({ ...p, system_prompt: e.target.value }))}
                  style={{ width: '100%', marginTop: 4, padding: 10, borderRadius: 10, border: '1px solid #EAD8CA' }}
                />
              </label>

              {(() => {
                const sysTokens = estimatePromptTokens(aiSettings.system_prompt) + 180;
                const costPer1k = estimateAiCostPer1kBRL(
                  sysTokens,
                  Number(aiSettings.max_tokens || 450),
                  aiSettings.model,
                );
                return (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: '#FFF7ED',
                      border: '1px solid #FED7AA',
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#9A3412',
                    }}
                  >
                    <span>📊 Estimativa de entrada base: ~{sysTokens} tokens/req (com catálogo + tools)</span>
                    <span>💰 Custo estimado: ~R$ {costPer1k.toFixed(2)} a cada 1.000 perguntas</span>
                  </div>
                );
              })()}

              <button
                type="submit"
                style={{
                  minHeight: 44,
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                  color: '#FFFFFF',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Salvar Configuração da IA
              </button>
            </form>

            {/* AI Prompt Testing Playground */}
            <div style={{ background: '#FFFFFF', padding: 20, borderRadius: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 900 }}>
                🧪 Playground — Testar Prompt & Tools ao Vivo
              </h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!playgroundPrompt.trim() || playgroundBusy) return;
                  setPlaygroundBusy(true);
                  try {
                    const res = await runBkoAiPlayground(session?.access_token || '', {
                      message: playgroundPrompt.trim(),
                      provider: aiSettings.provider,
                      model: aiSettings.model,
                      fallback_provider: aiSettings.fallback_provider,
                      fallback_model: aiSettings.fallback_model,
                      temperature: Number(aiSettings.temperature),
                      max_tokens: Number(aiSettings.max_tokens),
                      system_prompt: aiSettings.system_prompt,
                    });
                    setPlaygroundResult(res);
                  } finally {
                    setPlaygroundBusy(false);
                  }
                }}
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
              >
                <input
                  value={playgroundPrompt}
                  onChange={(e) => setPlaygroundPrompt(e.target.value)}
                  placeholder="Digite uma pergunta de cliente para testar..."
                  style={{ flex: '1 1 240px', minHeight: 42, padding: '0 12px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                />
                <button
                  type="submit"
                  disabled={playgroundBusy}
                  style={{
                    minHeight: 42,
                    padding: '0 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#1C1917',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: playgroundBusy ? 'wait' : 'pointer',
                  }}
                >
                  {playgroundBusy ? 'Testando...' : 'Testar Prompt'}
                </button>
              </form>

              {playgroundResult ? (
                <div style={{ padding: 14, borderRadius: 14, background: '#FFFBF7', border: '1px solid #F2E6DC', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.74rem', fontWeight: 800 }}>
                    <span style={{ padding: '3px 8px', borderRadius: 999, background: '#FFF0E8', color: '#C2410C' }}>
                      {playgroundResult.provider}/{playgroundResult.model}
                      {playgroundResult.usedFallback ? ' (fallback)' : ''}
                    </span>
                    <span style={{ padding: '3px 8px', borderRadius: 999, background: '#DCFCE7', color: '#166534' }}>
                      {playgroundResult.durationMs} ms
                    </span>
                    {playgroundResult.estimatedTokens !== undefined ? (
                      <span style={{ padding: '3px 8px', borderRadius: 999, background: '#E0E7FF', color: '#3730A3' }}>
                        ~{playgroundResult.estimatedTokens} tokens
                      </span>
                    ) : null}
                    {(playgroundResult.toolsCalled || []).map((t) => (
                      <span key={t} style={{ padding: '3px 8px', borderRadius: 999, background: '#F3EAE3', color: '#57534E' }}>
                        🔧 {t}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: '0.86rem', whiteSpace: 'pre-line', color: '#1C1917' }}>
                    {playgroundResult.reply}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {section === 'users' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 18 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 900 }}>
                👥 Gestão de Usuários & Administradores
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C' }}>
                Promova ou revogue acesso administrativo ao BKO. Por segurança, um administrador não pode rebaixar a própria conta.
              </p>
            </div>
            {users.map((u) => {
              const isSelf = u.id === session?.user?.id;
              const nextRole = u.role === 'admin' ? 'user' : 'admin';
              const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return (
                <div
                  key={u.id}
                  style={{
                    background: '#FFFFFF',
                    padding: 14,
                    borderRadius: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <strong>{u.display_name || 'Usuário Rango'}</strong>{' '}
                    <span
                      style={{
                        marginLeft: 6,
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        background: u.role === 'admin' ? '#FFE4E8' : '#F3EAE3',
                        color: u.role === 'admin' ? '#BE123C' : '#57534E',
                      }}
                    >
                      {u.role.toUpperCase()}
                    </span>
                    <div style={{ fontSize: '0.76rem', color: '#78716C', marginTop: 2 }}>
                      Bairro: {u.neighborhood || 'Centro'} • ID: {u.id.slice(0, 8)}...
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSelf && u.role === 'admin'}
                    onClick={async () => {
                      const { error } = await supabase
                        .from('profiles')
                        .update({ role: nextRole, updated_at: new Date().toISOString() })
                        .eq('id', u.id);
                      if (error) notify(error.message);
                      else {
                        await logBkoAudit('ROLE_CHANGE', 'profile', u.id, { role: nextRole });
                        notify(`Papel atualizado para ${nextRole}.`);
                        loadAllBkoData();
                      }
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: 'none',
                      background: isSelf ? '#E7E5E4' : u.role === 'admin' ? '#FEE2E2' : '#DCFCE7',
                      color: isSelf ? '#78716C' : '#1C1917',
                      fontWeight: 800,
                      cursor: isSelf ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isSelf
                      ? 'Sua conta (Admin)'
                      : u.role === 'admin'
                        ? 'Rebaixar para User'
                        : 'Promover a Admin'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {section === 'audit' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 18 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 900 }}>
                🧾 Logs de Auditoria BKO
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C' }}>
                Registro imutável das últimas 50 alterações realizadas por administradores.
              </p>
            </div>
            {auditLogs.length === 0 ? (
              <div style={{ background: '#FFFFFF', padding: 16, borderRadius: 16 }}>
                Nenhuma ação administrativa registrada ainda.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    background: '#FFFFFF',
                    padding: 12,
                    borderRadius: 14,
                    border: '1px solid #F2E6DC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: '0.78rem' }}>
                    <span>
                      <strong style={{ color: '#E11D48' }}>{log.action}</strong> em{' '}
                      <strong>{log.entity_type}</strong>
                      {log.entity_id ? ` (${log.entity_id.slice(0, 8)}...)` : ''}
                    </span>
                    <span style={{ color: '#78716C' }}>
                      {log.admin_email || 'Admin'} • {new Date(log.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <code style={{ fontSize: '0.72rem', color: '#57534E', whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(log.payload)}
                  </code>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BkoApp;
