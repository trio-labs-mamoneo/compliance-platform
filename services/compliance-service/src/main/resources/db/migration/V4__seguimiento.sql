-- Seguimiento de cada obligación: qué ha hecho la empresa, cuándo, con qué justificante y quién lo anotó.
-- La tabla existía desde V1 pero no se usaba. Pasa a identificarse por el código de la regla y no por su
-- versión: así un cambio normativo no pierde lo anotado y borrar una regla propia no choca con la clave ajena.
alter table obligation_instance
    drop column rule_version_id,              -- también quita el unique que la incluía
    drop column window_from,
    add column rule_code  text not null,
    add column done_on    date,
    add column reference  text,               -- n.º de justificante, CSV o dónde está el papel
    add column updated_by text not null,
    add constraint obligation_instance_uk unique (company_id, rule_code, period_key);
comment on column obligation_instance.due_date is 'Solo en documentos que caducan: la fecha que anota la empresa';
