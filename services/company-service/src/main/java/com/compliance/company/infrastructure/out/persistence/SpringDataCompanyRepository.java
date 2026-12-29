package com.compliance.company.infrastructure.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface SpringDataCompanyRepository extends JpaRepository<CompanyEntity, UUID> {

    Optional<CompanyEntity> findByIdAndTenantId(UUID id, UUID tenantId);

    List<CompanyEntity> findByTenantIdOrderByLegalName(UUID tenantId);

    boolean existsByTenantId(UUID tenantId);

    List<CompanyEntity> findAllByOrderByLegalName();
}
