package com.compliance.engine.application;

import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.CustomObligation;
import com.compliance.engine.domain.model.RuleVersion;
import com.compliance.engine.domain.port.in.ManageCustomObligationsUseCase;
import com.compliance.engine.domain.port.out.RuleCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Altas y bajas de obligaciones propias del cliente. */
@Service
@Transactional
class CustomObligationService implements ManageCustomObligationsUseCase {

    private final RuleCatalog catalog;

    CustomObligationService(RuleCatalog catalog) {
        this.catalog = catalog;
    }

    @Override
    public String add(TenantId tenantId, CustomObligation obligation) {
        RuleVersion version = obligation.toRuleVersion(tenantId);
        catalog.saveCustomRule(version);
        return version.rule().code();
    }

    @Override
    public void remove(TenantId tenantId, String ruleCode) {
        if (!catalog.deleteCustomRule(tenantId, ruleCode)) {
            throw new NotFoundException("Obligación propia", ruleCode);
        }
    }
}
