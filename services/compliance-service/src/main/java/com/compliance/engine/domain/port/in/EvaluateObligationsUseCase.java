package com.compliance.engine.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.DateRange;
import com.compliance.engine.domain.model.Obligation;

import java.util.List;
import java.util.UUID;

/** Calcula las obligaciones de una empresa en un rango de fechas. */
public interface EvaluateObligationsUseCase {

    /** Para el cliente: la empresa tiene que ser de su tenant. */
    List<Obligation> obligationsFor(TenantId tenantId, UUID companyId, DateRange range);

    /** Para la administración de la plataforma: cualquier empresa, con las reglas propias de su tenant. */
    List<Obligation> obligationsForAnyTenant(UUID companyId, DateRange range);
}
