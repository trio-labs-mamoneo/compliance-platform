package com.compliance.company.infrastructure.out.persistence;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.TenantPlan;
import com.compliance.company.domain.port.out.TenantPlans;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Implementa {@link TenantPlans} leyendo la tabla tenant. */
@Component
class TenantPlansAdapter implements TenantPlans {

    private final SpringDataTenantRepository jpa;

    TenantPlansAdapter(SpringDataTenantRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Optional<TenantPlan> find(TenantId tenantId) {
        return jpa.findById(tenantId.value())
                .map(t -> new TenantPlan(t.plan, t.monthlyFee, t.billingStatus, t.clientSince));
    }
}
