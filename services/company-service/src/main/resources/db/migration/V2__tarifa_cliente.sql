-- Datos de facturación del cliente (de prueba hasta que exista tenant-service, ver ADR 0002).
alter table tenant
    add column monthly_fee    numeric(8, 2) not null default 0,
    add column billing_status text          not null default 'ACTIVE'
        check (billing_status in ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED')),
    add column client_since   date          not null default current_date;
