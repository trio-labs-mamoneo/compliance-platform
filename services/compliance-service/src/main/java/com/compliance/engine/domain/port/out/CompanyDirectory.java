package com.compliance.engine.domain.port.out;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.CompanySnapshot;

import java.util.Optional;
import java.util.UUID;

/**
 * Acceso al perfil de las empresas, que es de company-service. Hoy el adaptador es REST;
 * mañana puede ser una copia local alimentada por eventos sin tocar el caso de uso.
 */
public interface CompanyDirectory {

    Optional<CompanySnapshot> find(TenantId tenantId, UUID companyId);

    /** Sin filtro de tenant, para la administración: el tenant viene en la propia respuesta. */
    Optional<CompanySnapshot> findAnyTenant(UUID companyId);
}
