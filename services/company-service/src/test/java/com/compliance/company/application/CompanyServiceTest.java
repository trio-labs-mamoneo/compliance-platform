package com.compliance.company.application;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.TenantId;
import com.compliance.company.domain.model.CompanyProfile;
import com.compliance.company.domain.model.LegalForm;
import com.compliance.company.domain.port.in.RegisterCompanyUseCase.RegisterCompanyCommand;
import com.compliance.company.domain.port.out.CompanyRepository;
import com.compliance.company.domain.port.out.TenantPlans;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CompanyServiceTest {

    private final CompanyRepository companies = mock(CompanyRepository.class);
    private final CompanyService service = new CompanyService(companies, mock(TenantPlans.class));

    @Test
    void aClientCannotRegisterASecondCompany() {
        TenantId tenant = new TenantId(UUID.randomUUID());
        when(companies.existsAny(tenant)).thenReturn(true);
        var profile = new CompanyProfile(LegalForm.SL, "HOSTELERIA", null, "ES-AN", "41091", 1, Map.of());

        assertThatThrownBy(() -> service.register(new RegisterCompanyCommand(tenant, "B12345678", "Otra SL", profile)))
                .isInstanceOf(DomainException.class).hasMessageContaining("ya tiene una empresa");
        verify(companies, never()).save(any());
    }
}
