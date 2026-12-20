-- Obligaciones que añade el propio cliente: reglas con tenant_id y una nota libre.
alter table rule add column notes text;
