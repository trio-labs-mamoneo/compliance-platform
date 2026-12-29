package com.compliance.company.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.Company;
import com.compliance.company.domain.model.CompanyProfile;

/** Da de alta la empresa de un tenant. Cada cliente es una sola empresa: una segunda alta se rechaza. */
public interface RegisterCompanyUseCase {

    Company register(RegisterCompanyCommand command);

    record RegisterCompanyCommand(TenantId tenantId, String taxId, String legalName, CompanyProfile profile) {
    }
}
