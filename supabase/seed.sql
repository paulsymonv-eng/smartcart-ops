-- SmartCart Ops demo seed
-- Generated from CURRENT app seed/source files (not localStorage).
-- Safe to run on empty tables. automation_settings uses UPSERT because
-- the schema script already inserts the five rule rows.
--
-- Sources:
--   lib/inventory-data.ts
--   lib/customers-data.ts
--   lib/orders-data.ts
--   lib/customer-directory.ts (reconcileCustomersWithOrders)
--   lib/abandoned-carts-data.ts
--   lib/automations-catalog.ts
--   lib/activity-log-data.ts

begin;

-- ---------------------------------------------------------------------------
-- 1. products (14)
-- ---------------------------------------------------------------------------
insert into products (id, name, sku, category, price, stock, threshold)
values
  ('sku-arabica', 'Benguet Arabica 250g', 'KH-COF-014', 'Coffee', 445, 8, 24),
  ('sku-pour-over', 'Ceramic Pour-Over Set', 'KH-HOM-032', 'Home', 1199, 3, 15),
  ('sku-earbuds', 'Kape Wireless Earbuds', 'KH-GAD-008', 'Gadgets', 4990, 4, 18),
  ('sku-ube', 'Ube Latte Kit', 'KH-COF-021', 'Coffee', 590, 11, 20),
  ('sku-sunscreen', 'Local Mineral Sunscreen SPF50', 'KH-BTY-019', 'Beauty', 495, 14, 25),
  ('sku-mangoes', 'Dried Mangoes 500g', 'KH-FOD-006', 'Food', 445, 42, 20),
  ('sku-sampler', 'Coffee Sampler Box', 'KH-COF-028', 'Coffee', 2450, 18, 12),
  ('sku-cutlery', 'Bamboo Cutlery Set', 'KH-HOM-011', 'Home', 425, 0, 16),
  ('sku-barako', 'Barako Coffee 500g', 'KH-COF-009', 'Coffee', 380, 36, 20),
  ('sku-kettle', 'Gooseneck Kettle', 'KH-HOM-044', 'Home', 2890, 9, 10),
  ('sku-cheesecake', 'Ube Cheesecake Mix', 'KH-FOD-017', 'Food', 390, 0, 12),
  ('sku-mugs', 'Ceramic Mug Set', 'KH-HOM-021', 'Home', 710, 28, 15),
  ('sku-tote', 'Reusable Tote Bag', 'KH-HOM-018', 'Home', 325, 55, 20),
  ('sku-filters', 'Pour-Over Filter Pack', 'KH-COF-033', 'Coffee', 130, 7, 30);

-- ---------------------------------------------------------------------------
-- 2. customers (14)
-- CUS-1001..CUS-1005: lifetime overlays from lib/customers-data.ts
-- CUS-1006..CUS-1014: unique order emails added by reconcileCustomersWithOrders()
-- ---------------------------------------------------------------------------
insert into customers (id, name, email, location, order_count, total_spend, is_vip_tagged)
values
  ('CUS-1001', 'Maria Santos', 'maria.santos@inbox.ph', 'Quezon City', 12, 18540, false),
  ('CUS-1002', 'Juan Dela Cruz', 'juan.delacruz@email.ph', 'Cebu City', 3, 4280, false),
  ('CUS-1003', 'Ana Reyes', 'ana.reyes@mail.ph', 'Makati', 15, 22410, true),
  ('CUS-1004', 'Carlo Mendoza', 'carlo.mendoza@inbox.ph', 'Davao City', 7, 14180, false),
  ('CUS-1005', 'Jasmine Cruz', 'jasmine.cruz@email.ph', 'Iloilo City', 5, 8960, false),
  ('CUS-1006', 'Miguel Tan', 'miguel.tan@mail.ph', 'Baguio City', 1, 890, false),
  ('CUS-1007', 'Sofia Villanueva', 'sofia.villanueva@inbox.ph', 'Pasig City', 1, 2450, false),
  ('CUS-1008', 'Paolo Garcia', 'paolo.garcia@email.ph', 'Cagayan de Oro', 1, 1275, false),
  ('CUS-1009', 'Erika Lim', 'erika.lim@mail.ph', 'Mandaluyong City', 1, 760, false),
  ('CUS-1010', 'Raphael Bautista', 'raphael.bautista@inbox.ph', 'Tagaytay City', 1, 2890, false),
  ('CUS-1011', 'Bianca Aquino', 'bianca.aquino@email.ph', 'Manila', 1, 1560, false),
  ('CUS-1012', 'Diego Ramos', 'diego.ramos@mail.ph', 'Zamboanga City', 1, 1420, false),
  ('CUS-1013', 'Liza Fernandez', 'liza.fernandez@inbox.ph', 'La Trinidad', 1, 975, false),
  ('CUS-1014', 'Nico Villanueva', 'nico.villanueva@email.ph', 'Batangas City', 1, 650, false);

-- ---------------------------------------------------------------------------
-- 3. orders (14)
-- customer_id from email; product_id from product name
-- review_requested is unset in seed data, so false
-- ---------------------------------------------------------------------------
insert into orders (
  id,
  customer_id,
  product_id,
  customer_name,
  email,
  product_name,
  quantity,
  order_date,
  total,
  payment_status,
  fulfillment_status,
  shipping_address,
  review_requested
)
values
  (
    'ORD-10492',
    'CUS-1001',
    'sku-arabica',
    'Maria Santos',
    'maria.santos@inbox.ph',
    'Benguet Arabica 250g',
    2,
    'Aug 19, 2026',
    890,
    'paid',
    'delivered',
    '14 Scout Tuason St., Brgy. South Triangle, Quezon City 1103',
    false
  ),
  (
    'ORD-10491',
    'CUS-1002',
    'sku-pour-over',
    'Juan Dela Cruz',
    'juan.delacruz@email.ph',
    'Ceramic Pour-Over Set',
    1,
    'Aug 19, 2026',
    1199,
    'paid',
    'processing',
    '88 Osmeña Blvd., Capitol Site, Cebu City 6000',
    false
  ),
  (
    'ORD-10490',
    'CUS-1003',
    'sku-sunscreen',
    'Ana Reyes',
    'ana.reyes@mail.ph',
    'Local Mineral Sunscreen SPF50',
    3,
    'Aug 18, 2026',
    1485,
    'paid',
    'shipped',
    '21 Jupiter St., Bel-Air, Makati City 1209',
    false
  ),
  (
    'ORD-10489',
    'CUS-1004',
    'sku-earbuds',
    'Carlo Mendoza',
    'carlo.mendoza@inbox.ph',
    'Kape Wireless Earbuds',
    1,
    'Aug 18, 2026',
    4990,
    'paid',
    'processing',
    '5 J.P. Laurel Ave., Bajada, Davao City 8000',
    false
  ),
  (
    'ORD-10488',
    'CUS-1005',
    'sku-ube',
    'Jasmine Cruz',
    'jasmine.cruz@email.ph',
    'Ube Latte Kit',
    2,
    'Aug 18, 2026',
    1180,
    'paid',
    'delivered',
    '102 General Luna St., City Proper, Iloilo City 5000',
    false
  ),
  (
    'ORD-10487',
    'CUS-1006',
    'sku-mangoes',
    'Miguel Tan',
    'miguel.tan@mail.ph',
    'Dried Mangoes 500g',
    2,
    'Aug 17, 2026',
    890,
    'refunded',
    'cancelled',
    '9 Session Road, Barangay A, Baguio City 2600',
    false
  ),
  (
    'ORD-10486',
    'CUS-1007',
    'sku-sampler',
    'Sofia Villanueva',
    'sofia.villanueva@inbox.ph',
    'Coffee Sampler Box',
    1,
    'Aug 17, 2026',
    2450,
    'paid',
    'shipped',
    '67 Ortigas Ave., Ugong, Pasig City 1604',
    false
  ),
  (
    'ORD-10485',
    'CUS-1008',
    'sku-cutlery',
    'Paolo Garcia',
    'paolo.garcia@email.ph',
    'Bamboo Cutlery Set',
    3,
    'Aug 16, 2026',
    1275,
    'pending',
    'processing',
    '18 Capistrano St., Divisoria, Cagayan de Oro 9000',
    false
  ),
  (
    'ORD-10484',
    'CUS-1009',
    'sku-barako',
    'Erika Lim',
    'erika.lim@mail.ph',
    'Barako Coffee 500g',
    2,
    'Aug 16, 2026',
    760,
    'paid',
    'shipped',
    '44 Shaw Blvd., Wack-Wack, Mandaluyong City 1555',
    false
  ),
  (
    'ORD-10483',
    'CUS-1010',
    'sku-kettle',
    'Raphael Bautista',
    'raphael.bautista@inbox.ph',
    'Gooseneck Kettle',
    1,
    'Aug 15, 2026',
    2890,
    'paid',
    'delivered',
    '3 Rizal St., Poblacion, Tagaytay City 4120',
    false
  ),
  (
    'ORD-10482',
    'CUS-1011',
    'sku-cheesecake',
    'Bianca Aquino',
    'bianca.aquino@email.ph',
    'Ube Cheesecake Mix',
    4,
    'Aug 15, 2026',
    1560,
    'pending',
    'processing',
    '120 Bonifacio Drive, Port Area, Manila 1018',
    false
  ),
  (
    'ORD-10481',
    'CUS-1012',
    'sku-mugs',
    'Diego Ramos',
    'diego.ramos@mail.ph',
    'Ceramic Mug Set',
    2,
    'Aug 14, 2026',
    1420,
    'paid',
    'shipped',
    '27 Magallanes St., Downtown, Zamboanga City 7000',
    false
  ),
  (
    'ORD-10480',
    'CUS-1013',
    'sku-tote',
    'Liza Fernandez',
    'liza.fernandez@inbox.ph',
    'Reusable Tote Bag',
    3,
    'Aug 14, 2026',
    975,
    'refunded',
    'cancelled',
    '8 A. Bonifacio Ave., Baguio-Benguet Road, La Trinidad 2601',
    false
  ),
  (
    'ORD-10479',
    'CUS-1014',
    'sku-filters',
    'Nico Villanueva',
    'nico.villanueva@email.ph',
    'Pour-Over Filter Pack',
    5,
    'Aug 13, 2026',
    650,
    'paid',
    'delivered',
    '55 P. Burgos St., Poblacion, Batangas City 4200',
    false
  );

-- ---------------------------------------------------------------------------
-- 4. abandoned_carts (3)
-- ---------------------------------------------------------------------------
insert into abandoned_carts (
  id,
  customer_id,
  product_id,
  customer_name,
  email,
  product_name,
  total,
  abandoned_at,
  recovered
)
values
  (
    'CART-2041',
    'CUS-1008',
    'sku-cutlery',
    'Paolo Garcia',
    'paolo.garcia@email.ph',
    'Bamboo Cutlery Set',
    1275,
    'Aug 19, 2026, 8:14 AM',
    false
  ),
  (
    'CART-2042',
    'CUS-1011',
    'sku-cheesecake',
    'Bianca Aquino',
    'bianca.aquino@email.ph',
    'Ube Cheesecake Mix',
    1560,
    'Aug 18, 2026, 9:40 PM',
    false
  ),
  (
    'CART-2040',
    'CUS-1009',
    'sku-barako',
    'Erika Lim',
    'erika.lim@mail.ph',
    'Barako Coffee 500g',
    760,
    'Aug 17, 2026, 3:05 PM',
    true
  );

-- ---------------------------------------------------------------------------
-- 5. automation_settings (5 existing rows — UPSERT)
-- ---------------------------------------------------------------------------
insert into automation_settings (id, enabled)
values
  ('low-stock', true),
  ('out-of-stock', true),
  ('vip-tagging', true),
  ('abandoned-cart', true),
  ('review-request', true)
on conflict (id) do update
set enabled = excluded.enabled;

-- ---------------------------------------------------------------------------
-- 6. activity_events (3)
-- subject = ActivityLogEvent.product (overloaded display field)
-- ---------------------------------------------------------------------------
insert into activity_events (
  id,
  occurred_at,
  automation_id,
  automation_name,
  subject,
  trigger,
  result
)
values
  (
    'EVT-001',
    'Aug 18, 2026, 9:42 AM',
    'low-stock',
    'Low Stock Alert',
    'Ceramic Pour-Over Set',
    'Stock dropped below reorder threshold',
    'Alert created'
  ),
  (
    'EVT-002',
    'Aug 17, 2026, 4:18 PM',
    'low-stock',
    'Low Stock Alert',
    'Benguet Arabica 250g',
    'Stock dropped below reorder threshold',
    'Alert created'
  ),
  (
    'EVT-003',
    'Aug 16, 2026, 11:05 AM',
    'out-of-stock',
    'Out of Stock Alert',
    'Bamboo Cutlery Set',
    'Stock reached zero',
    'Out of stock alert created'
  );

commit;
