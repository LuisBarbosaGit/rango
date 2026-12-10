-- Rango Seed Data (Categories, Local Establishments, Photos, Menus, Banners, Events, Ads, AI Config)

insert into public.categories (name, slug, description, icon, image_url, accent_color, sort_order)
values
  ('Botecos & Bares', 'botecos-e-bares', 'Cerveja trincando, petiscos de raiz e música boa.', 'beer', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=600&q=80', '#FF5A1F', 1),
  ('Depósitos de Bebidas', 'depositos-de-bebidas', 'Entrega rápida pelo WhatsApp direto do depósito do bairro.', 'wine', 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80', '#E11D48', 2),
  ('Comida Caseira', 'comida-caseira', 'Marmitas caprichadas, PF e sabor de cozinha de mãe.', 'utensils', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80', '#F97316', 3),
  ('Lanches & Trailers', 'lanches-e-trailers', 'X-tudo, smash artesanal e dogão de esquina.', 'sandwich', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', '#DC2626', 4),
  ('Espetinhos & Brasa', 'espetinhos-e-brasa', 'Churrasquinho na brasa com farofa e vinagrete.', 'flame', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80', '#EA580C', 5),
  ('Doces & Açaí', 'doces-e-acai', 'Açaí batido na hora, bolos caseiros e sobremesas.', 'ice-cream', 'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=600&q=80', '#BE123C', 6)
on conflict (slug) do nothing;

insert into public.establishments (
  category_id, name, slug, establishment_type, short_description, description,
  whatsapp_number, whatsapp_message, phone, website_url, instagram_url,
  address_line, neighborhood, city, state, latitude, longitude,
  opening_hours, cover_image_url, logo_url, price_tier, avg_rating, review_count,
  is_featured, is_daily_pick, daily_pick_note
)
values
  (
    (select id from public.categories where slug = 'botecos-e-bares'),
    'Boteco do Zé da Esquina',
    'boteco-do-ze-da-esquina',
    'boteco',
    'Torresmo de rolo crocante e litrão sempre no ponto.',
    'Boteco tradicional de bairro fora dos aplicativos tradicionais. Atendimento direto no balcão ou pelo WhatsApp com porções generosas de torresmo, mandioca frita e caldinho de feijão.',
    '5511991234501',
    'Olá Zé! Vi o Boteco no Rango e quero fazer um pedido.',
    '(11) 99123-4501',
    'https://rango.local/boteco-do-ze',
    'https://instagram.com/botecodozerango',
    'Rua Augusta, 1420',
    'Consolação',
    'São Paulo',
    'SP',
    -23.5565,
    -46.6622,
    '{"seg":"Fechado","ter":"17:00 - 23:30","qua":"17:00 - 23:30","qui":"17:00 - 00:00","sex":"17:00 - 01:00","sab":"12:00 - 01:00","dom":"12:00 - 21:00"}'::jsonb,
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=200&q=80',
    1, 4.90, 28, true, true, 'Torresmo premiado da semana'
  ),
  (
    (select id from public.categories where slug = 'depositos-de-bebidas'),
    'Depósito Geladão 24h',
    'deposito-geladao-24h',
    'deposito',
    'Pack de cerveja, destilados, gelo e carvão direto no Whats.',
    'Depósito de bairro com preço justo sem taxa abusiva de app. Peça pelo WhatsApp e receba em minutos ou retire no balcão na Vila Mariana.',
    '5511991234502',
    'E aí Geladão! Vi no Rango e quero pedir bebidas.',
    '(11) 99123-4502',
    null,
    'https://instagram.com/depositogeladao',
    'Rua Domingos de Morais, 880',
    'Vila Mariana',
    'São Paulo',
    'SP',
    -23.5882,
    -46.6349,
    '{"seg":"10:00 - 02:00","ter":"10:00 - 02:00","qua":"10:00 - 02:00","qui":"10:00 - 03:00","sex":"10:00 - 04:00","sab":"09:00 - 04:00","dom":"09:00 - 00:00"}'::jsonb,
    'https://images.unsplash.com/photo-1575037614876-c38a4d44f5b8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=200&q=80',
    1, 4.85, 42, true, true, 'Combo churrasco com 15% off'
  ),
  (
    (select id from public.categories where slug = 'comida-caseira'),
    'Cantina da Dona Marta',
    'cantina-da-dona-marta',
    'restaurante',
    'Marmita na brasa, feijoada às quartas e sábados e suco natural.',
    'Restaurante familiar fora dos grandes apps para manter o preço acessível. Cardápio do dia atualizado toda manhã direto pelo WhatsApp.',
    '5511991234503',
    'Bom dia Dona Marta! Vi no Rango e queria ver a marmita de hoje.',
    '(11) 99123-4503',
    'https://rango.local/dona-marta',
    null,
    'Rua dos Pinheiros, 512',
    'Pinheiros',
    'São Paulo',
    'SP',
    -23.5662,
    -46.6821,
    '{"seg":"11:00 - 15:30","ter":"11:00 - 15:30","qua":"11:00 - 15:30","qui":"11:00 - 15:30","sex":"11:00 - 15:30","sab":"11:30 - 16:00","dom":"Fechado"}'::jsonb,
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80',
    1, 4.95, 64, true, true, 'Melhor feijoada raiz da região'
  ),
  (
    (select id from public.categories where slug = 'lanches-e-trailers'),
    'Trailer Brasa Smash',
    'trailer-brasa-smash',
    'trailer',
    'Smash burger duplo na chapa quente com maionese verde caseira.',
    'O famoso trailer da praça que conquistou o bairro! Peça antecipado pelo WhatsApp e chegue só para retirar quentinho.',
    '5511991234504',
    'Salve Brasa Smash! Vim pelo Rango e quero montar meu lanche.',
    '(11) 99123-4504',
    null,
    'https://instagram.com/brasasmash',
    'Praça Benedito Calixto, 95',
    'Pinheiros',
    'São Paulo',
    'SP',
    -23.5591,
    -46.6805,
    '{"seg":"Fechado","ter":"18:30 - 23:45","qua":"18:30 - 23:45","qui":"18:30 - 00:00","sex":"18:30 - 01:30","sab":"18:00 - 01:30","dom":"18:00 - 23:00"}'::jsonb,
    'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80',
    2, 4.78, 31, true, false, null
  ),
  (
    (select id from public.categories where slug = 'espetinhos-e-brasa'),
    'Espetinho do Paulista',
    'espetinho-do-paulista',
    'espetinho',
    'Espeto de picanha, medalhão de frango e pão de alho na brasa.',
    'Ponto de encontro pós-expediente na Mooca com espetinhos assados na hora, cerveja gelada e pagode acústico às sextas.',
    '5511991234505',
    'Olá! Vi o Espetinho do Paulista no Rango.',
    '(11) 99123-4505',
    null,
    null,
    'Rua da Mooca, 2110',
    'Mooca',
    'São Paulo',
    'SP',
    -23.5567,
    -46.5974,
    '{"seg":"Fechado","ter":"17:30 - 23:00","qua":"17:30 - 23:00","qui":"17:30 - 23:30","sex":"17:30 - 00:30","sab":"15:00 - 00:30","dom":"15:00 - 22:00"}'::jsonb,
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80',
    1, 4.82, 19, false, true, 'Combo 5 espetinhos + refri'
  ),
  (
    (select id from public.categories where slug = 'doces-e-acai'),
    'Estação Açaí da Praça',
    'estacao-acai-da-praca',
    'doceria',
    'Açaí cremoso raiz, cupuaçu e bolos de pote artesanais.',
    'Produção artesanal sem xarope excessivo. Monte seu copo direto pelo WhatsApp com entrega rápida no bairro.',
    '5511991234506',
    'Oi! Vi a Estação Açaí no Rango e quero montar meu copo.',
    '(11) 99123-4506',
    'https://rango.local/estacao-acai',
    null,
    'Rua Vergueiro, 1950',
    'Paraíso',
    'São Paulo',
    'SP',
    -23.5754,
    -46.6395,
    '{"seg":"12:00 - 22:00","ter":"12:00 - 22:00","qua":"12:00 - 22:00","qui":"12:00 - 22:00","sex":"12:00 - 23:00","sab":"12:00 - 23:00","dom":"13:00 - 21:30"}'::jsonb,
    'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=200&q=80',
    1, 4.88, 23, false, false, null
  )
on conflict (slug) do nothing;

-- Photos
insert into public.establishment_photos (establishment_id, image_url, caption, sort_order)
select e.id, e.cover_image_url, 'Fachada e ambiente', 1
from public.establishments e
where not exists (select 1 from public.establishment_photos p where p.establishment_id = e.id);

-- Menu Items & Product Recommendations
insert into public.menu_items (establishment_id, section_name, name, description, price, promo_price, image_url, is_recommended, sort_order)
values
  ((select id from public.establishments where slug = 'boteco-do-ze-da-esquina'), 'Porções', 'Torresmo de Rolo Crocante', 'Porção de 400g com limão cravo e pimenta da casa.', 38.00, 32.90, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80', true, 1),
  ((select id from public.establishments where slug = 'boteco-do-ze-da-esquina'), 'Bebidas', 'Balde com 4 Cervejas 600ml', 'Garrafas estupidamente geladas.', 54.00, 48.00, 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=600&q=80', false, 2),
  ((select id from public.establishments where slug = 'deposito-geladao-24h'), 'Combos', 'Combo Churrasco 12 Latões + Gelo', '12 latões 473ml + saco de gelo 5kg.', 69.90, 59.90, 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=600&q=80', true, 1),
  ((select id from public.establishments where slug = 'cantina-da-dona-marta'), 'Marmitas', 'Feijoada Completa Média', 'Arroz, couve refogada, farofa, torresmo e laranja.', 34.00, 29.90, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80', true, 1),
  ((select id from public.establishments where slug = 'trailer-brasa-smash'), 'Burgers', 'Duplo Smash Bacon Melado', 'Dois blends 90g, cheddar derretido e bacon crocante.', 31.00, 26.90, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', true, 1),
  ((select id from public.establishments where slug = 'espetinho-do-paulista'), 'Espetos', 'Combo 5 Espetinhos na Brasa', 'Alcatra, frango, coração, linguiça e pão de alho.', 49.00, 42.00, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80', true, 1),
  ((select id from public.establishments where slug = 'estacao-acai-da-praca'), 'Copos', 'Copo Açaí 500ml Turbinado', 'Leite ninho, morango, banana e granola crocante.', 24.00, 19.90, 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80', true, 1);

-- Animated Hero Banners
insert into public.banners (title, subtitle, badge_text, image_url, bg_gradient, animation_style, cta_label, target_type, target_value, placement, sort_order)
values
  ('Descubra os tesouros do bairro', 'Botecos, marmitas raiz e depósitos direto no WhatsApp, sem taxas escondidas.', 'Novidade Local', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80', 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)', 'gradient-shift', 'Ver Recomendações', 'category', 'botecos-e-bares', 'hero', 1),
  ('Bebida gelada em minutos', 'Depósitos locais abertos até tarde com pedido direto no WhatsApp.', 'Perto de você', 'https://images.unsplash.com/photo-1575037614876-c38a4d44f5b8?auto=format&fit=crop&w=900&q=80', 'linear-gradient(135deg, #E11D48 0%, #9F1239 100%)', 'pulse-glow', 'Abrir Depósitos', 'category', 'depositos-de-bebidas', 'hero', 2),
  ('Não sabe o que pedir agora?', 'Converse com a Rango IA e receba dicas personalizadas pelo seu estilo.', 'IA Local', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80', 'linear-gradient(135deg, #EA580C 0%, #DC2626 100%)', 'float', 'Pedir Dica pra IA', 'ai', 'open-ai', 'hero', 3);

-- Local Events
insert into public.events (establishment_id, title, description, image_url, event_date, price_label, is_featured)
values
  ((select id from public.establishments where slug = 'espetinho-do-paulista'), 'Pagode na Brasa & Espetinho', 'Roda de samba ao vivo na calçada com combo especial de espetos.', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80', now() + interval '2 days', 'Couvert R$ 10', true),
  ((select id from public.establishments where slug = 'boteco-do-ze-da-esquina'), 'Sábado de Feijoada & Torresmo', 'Feijoada completa na panela de barro a partir do meio-dia.', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', now() + interval '4 days', 'Entrada Gratuita', true),
  ((select id from public.establishments where slug = 'trailer-brasa-smash'), 'Noite do Smash em Dobro', 'Na compra de um Duplo Smash, o segundo sai com 40% off no Whats.', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80', now() + interval '1 day', 'Promoção Local', true);

-- Non-invasive Ads & Partner Slots
insert into public.ad_placements (slot_key, title, subtitle, ad_type, adsense_client_id, adsense_slot_id, banner_image_url, target_url, sponsor_name, placement)
values
  ('home_google_ads_strip', 'Espaço Google Ads • Apoie o comércio local', 'Anúncio automático discreto para manter o Rango 100% gratuito.', 'google_adsense', 'ca-pub-0000000000000000', '1000000001', null, null, 'Google AdSense', 'home_strip'),
  ('ads_tab_local_partner', 'Divulgue sua marca local no Rango', 'Alcance clientes no seu bairro sem comissões por pedido.', 'partner_banner', null, null, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80', 'https://wa.me/5511991234501?text=Quero%20anunciar%20no%20Rango', 'Parceiros Rango', 'ads_tab')
on conflict (slot_key) do nothing;

-- AI Settings (Cheapest Gemini default, configurable in BKO)
insert into public.ai_settings (singleton_key, provider, model, temperature, max_tokens, system_prompt, is_enabled)
values (
  'default',
  'google',
  'gemini-2.5-flash-lite',
  0.50,
  450,
  'Você é o Rango IA, assistente simpático e direto que recomenda botecos, depósitos de bebidas, restaurantes locais e lanchonetes fora dos grandes apps. Seja breve, amigável em português do Brasil e sempre sugira de 2 a 3 opções reais do catálogo fornecido com o motivo da escolha e lembre que dá para chamar direto no WhatsApp.',
  true
)
on conflict (singleton_key) do nothing;
