package com.compliance.company.infrastructure.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

interface SpringDataTenantRepository extends JpaRepository<TenantEntity, UUID> {
}
