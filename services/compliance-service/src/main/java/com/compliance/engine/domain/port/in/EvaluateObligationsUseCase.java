package com.compliance.engine.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.Obligation;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Calcula las obligaciones de una empresa entre dos fechas, con lo que ella ha anotado.
 * Sin fechas (null), desde hace 90 días, para no perder de vista lo vencido, hasta dentro de 12 meses.
 * Nunca devuelve plazos anteriores al alta de la empresa: no sabemos si los presentó.
 */
public interface EvaluateObligationsUseCase {

    /** Para el cliente: la empresa tiene que ser de su tenant. */
    List<Obligation> obligationsFor(TenantId tenantId, UUID companyId, LocalDate from, LocalDate to);

    /** Para la administración de la plataforma: cualquier empresa, con las reglas propias de su tenant. */
    List<Obligation> obligationsForAnyTenant(UUID companyId, LocalDate from, LocalDate to);
}
