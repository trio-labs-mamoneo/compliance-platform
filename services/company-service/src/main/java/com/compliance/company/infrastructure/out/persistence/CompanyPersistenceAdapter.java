package com.compliance.company.infrastructure.out.persistence;

import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.Company;
import com.compliance.company.domain.model.CompanyProfile;
import com.compliance.company.domain.port.out.CompanyRepository;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Implementa el puerto {@link CompanyRepository} sobre JPA y traduce entre entidad y dominio. */
@Component
class CompanyPersistenceAdapter implements CompanyRepository {

    private static final ZoneId SPAIN = ZoneId.of("Europe/Madrid");

    private final SpringDataCompanyRepository jpa;

    CompanyPersistenceAdapter(SpringDataCompanyRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Company save(Company company) {
        return toDomain(jpa.save(toEntity(company)));
    }

    @Override
    public Optional<Company> findById(TenantId tenantId, UUID id) {
        return jpa.findByIdAndTenantId(id, tenantId.value()).map(CompanyPersistenceAdapter::toDomain);
    }

    @Override
    public List<Company> findAll(TenantId tenantId) {
        return jpa.findByTenantIdOrderByLegalName(tenantId.value()).stream()
                .map(CompanyPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    public List<Company> findAllTenants() {
        return jpa.findAllByOrderByLegalName().stream().map(CompanyPersistenceAdapter::toDomain).toList();
    }

    @Override
    public Optional<Company> findByIdAnyTenant(UUID id) {
        return jpa.findById(id).map(CompanyPersistenceAdapter::toDomain);
    }

    @Override
    public boolean existsAny(TenantId tenantId) {
        return jpa.existsByTenantId(tenantId.value());
    }

    private static CompanyEntity toEntity(Company c) {
        CompanyProfile p = c.profile();
        CompanyEntity e = new CompanyEntity();
        e.id = c.id(); // JPA hace merge por id: sirve tanto para alta como para modificación
        e.tenantId = c.tenantId().value();
        e.taxId = c.taxId();
        e.legalName = c.legalName();
        e.legalForm = p.legalForm();
        e.sectorPack = p.sectorPack();
        e.cnae = p.cnae();
        e.regionCode = p.regionCode();
        e.municipalityCode = p.municipalityCode();
        e.employees = p.employees();
        e.attributes = p.attributes();
        return e;
    }

    private static Company toDomain(CompanyEntity e) {
        var profile = new CompanyProfile(e.legalForm, e.sectorPack, e.cnae, e.regionCode,
                e.municipalityCode, e.employees, e.attributes);
        return new Company(e.id, new TenantId(e.tenantId), e.taxId, e.legalName, profile,
                e.createdAt == null ? null : LocalDate.ofInstant(e.createdAt, SPAIN));
    }
}
