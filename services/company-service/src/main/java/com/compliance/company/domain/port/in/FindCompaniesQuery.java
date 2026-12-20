package com.compliance.company.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.Company;

import java.util.List;
import java.util.UUID;

/**
 * Consultas de empresas de un cliente: siempre filtradas por su tenant.
 * Las de la administración de la plataforma están en {@link AdminClientsQuery}.
 */
public interface FindCompaniesQuery {

    Company byId(TenantId tenantId, UUID companyId);

    List<Company> all(TenantId tenantId);
}
