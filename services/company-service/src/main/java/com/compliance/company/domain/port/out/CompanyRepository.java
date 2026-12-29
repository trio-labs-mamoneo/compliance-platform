package com.compliance.company.domain.port.out;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.Company;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistencia de empresas. Todas las lecturas exigen el tenant para que no haya fugas entre clientes. */
public interface CompanyRepository {

    Company save(Company company);

    Optional<Company> findById(TenantId tenantId, UUID id);

    List<Company> findAll(TenantId tenantId);

    /** Sin filtro de tenant: solo para la administración de la plataforma. */
    List<Company> findAllTenants();

    /** Sin filtro de tenant: solo para la administración de la plataforma. */
    Optional<Company> findByIdAnyTenant(UUID id);

    /** Si el tenant ya tiene su empresa dada de alta. */
    boolean existsAny(TenantId tenantId);
}
