package com.compliance.company.domain.port.out;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.TenantPlan;

import java.util.Optional;

/** Lectura de la tarifa de cada cliente. */
public interface TenantPlans {

    Optional<TenantPlan> find(TenantId tenantId);
}
