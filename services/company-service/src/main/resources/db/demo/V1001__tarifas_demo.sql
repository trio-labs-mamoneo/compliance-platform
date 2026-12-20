-- Tarifas de prueba de los clientes de demostración. No son precios definitivos.
update tenant set plan = 'PROFESIONAL', monthly_fee = 39, billing_status = 'ACTIVE',   client_since = '2026-09-01' where name = 'Talleres Hermanos Ruiz SL';
update tenant set plan = 'PROFESIONAL', monthly_fee = 39, billing_status = 'ACTIVE',   client_since = '2026-10-15' where name = 'Reformas Norte SL';
update tenant set plan = 'ESENCIAL',    monthly_fee = 19, billing_status = 'PAST_DUE', client_since = '2026-11-03' where name = 'Taberna El Patio SL';
update tenant set plan = 'COMPLETO',    monthly_fee = 69, billing_status = 'TRIAL',    client_since = '2026-12-10' where name = 'Clínica Podológica Sur';
