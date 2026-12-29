package com.compliance.engine.application;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.CustomObligation;
import com.compliance.engine.domain.model.RuleVersion;
import com.compliance.engine.domain.port.in.ManageCustomObligationsUseCase;
import com.compliance.engine.domain.port.out.CompanyDirectory;
import com.compliance.engine.domain.port.out.RuleCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Altas y bajas de obligaciones propias del cliente. */
@Service
@Transactional
class CustomObligationService implements ManageCustomObligationsUseCase {

    /** Más que de sobra para una pyme; evita que un script llene la base de datos. */
    private static final int MAX_PER_TENANT = 300;

    private final RuleCatalog catalog;
    private final CompanyDirectory companies;

    CustomObligationService(RuleCatalog catalog, CompanyDirectory companies) {
        this.catalog = catalog;
        this.companies = companies;
    }

    @Override
    public String add(TenantId tenantId, UUID companyId, CustomObligation obligation) {
        companies.find(tenantId, companyId).orElseThrow(() -> new NotFoundException("Empresa", companyId));
        if (catalog.countCustomRules(tenantId) >= MAX_PER_TENANT) {
            throw new DomainException("TOO_MANY_CUSTOM", "Has llegado al máximo de " + MAX_PER_TENANT + " obligaciones propias");
        }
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
