package com.compliance.company.application;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.ClientAccount;
import com.compliance.company.domain.model.Company;
import com.compliance.company.domain.model.CompanyProfile;
import com.compliance.company.domain.model.TenantPlan;
import com.compliance.company.domain.port.in.AdminClientsQuery;
import com.compliance.company.domain.port.in.FindCompaniesQuery;
import com.compliance.company.domain.port.in.RegisterCompanyUseCase;
import com.compliance.company.domain.port.in.UpdateCompanyProfileUseCase;
import com.compliance.company.domain.port.out.CompanyRepository;
import com.compliance.company.domain.port.out.TenantPlans;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Implementa los casos de uso de empresas. Solo orquesta: las reglas viven en el dominio. */
@Service
@Transactional
class CompanyService implements RegisterCompanyUseCase, UpdateCompanyProfileUseCase, FindCompaniesQuery, AdminClientsQuery {

    private final CompanyRepository companies;
    private final TenantPlans plans;

    CompanyService(CompanyRepository companies, TenantPlans plans) {
        this.companies = companies;
        this.plans = plans;
    }

    @Override
    public Company register(RegisterCompanyCommand cmd) {
        Company company = Company.register(cmd.tenantId(), cmd.taxId(), cmd.legalName(), cmd.profile());
        if (companies.existsByTaxId(cmd.tenantId(), company.taxId())) {
            throw new DomainException("DUPLICATED_TAX_ID", "Ya existe una empresa con el NIF " + company.taxId());
        }
        return companies.save(company);
    }

    @Override
    public Company updateProfile(TenantId tenantId, UUID companyId, CompanyProfile profile) {
        return companies.save(byId(tenantId, companyId).withProfile(profile));
    }

    @Override
    @Transactional(readOnly = true)
    public Company byId(TenantId tenantId, UUID companyId) {
        return companies.findById(tenantId, companyId)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Company> all(TenantId tenantId) {
        return companies.findAll(tenantId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClientAccount> allClients() {
        return companies.findAllTenants().stream().map(this::withPlan).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ClientAccount client(UUID companyId) {
        return companies.findByIdAnyTenant(companyId)
                .map(this::withPlan)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId));
    }

    private ClientAccount withPlan(Company company) {
        return new ClientAccount(company, plans.find(company.tenantId()).orElse(TenantPlan.UNKNOWN));
    }
}
