package com.compliance.company.infrastructure.in.rest;

import com.compliance.company.domain.port.in.FindCompaniesQuery;
import com.compliance.company.domain.port.in.RegisterCompanyUseCase;
import com.compliance.company.domain.port.in.RegisterCompanyUseCase.RegisterCompanyCommand;
import com.compliance.company.domain.port.in.UpdateCompanyProfileUseCase;
import com.compliance.company.infrastructure.in.rest.CompanyDtos.CompanyResponse;
import com.compliance.company.infrastructure.in.rest.CompanyDtos.ProfileDto;
import com.compliance.company.infrastructure.in.rest.CompanyDtos.RegisterCompanyRequest;
import com.compliance.security.CurrentTenant;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * API REST de empresas. El tenant sale siempre del token, nunca de la URL ni del cuerpo,
 * así un usuario no puede leer empresas de otro cliente cambiando un parámetro.
 */
@RestController
@RequestMapping("/companies")
@PreAuthorize("hasAnyRole('tenant-admin', 'tenant-user')")
class CompanyController {

    private final RegisterCompanyUseCase register;
    private final UpdateCompanyProfileUseCase updateProfile;
    private final FindCompaniesQuery find;
    private final CurrentTenant tenant;

    CompanyController(RegisterCompanyUseCase register, UpdateCompanyProfileUseCase updateProfile,
                      FindCompaniesQuery find, CurrentTenant tenant) {
        this.register = register;
        this.updateProfile = updateProfile;
        this.find = find;
        this.tenant = tenant;
    }

    @GetMapping
    List<CompanyResponse> list() {
        return find.all(tenant.get()).stream().map(CompanyResponse::from).toList();
    }

    @GetMapping("/{id}")
    CompanyResponse get(@PathVariable UUID id) {
        return CompanyResponse.from(find.byId(tenant.get(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('tenant-admin')")
    CompanyResponse create(@Valid @RequestBody RegisterCompanyRequest body) {
        var command = new RegisterCompanyCommand(tenant.get(), body.taxId(), body.legalName(), body.profile().toDomain());
        return CompanyResponse.from(register.register(command));
    }

    @PutMapping("/{id}/profile")
    @PreAuthorize("hasRole('tenant-admin')")
    CompanyResponse updateProfile(@PathVariable UUID id, @Valid @RequestBody ProfileDto body) {
        return CompanyResponse.from(updateProfile.updateProfile(tenant.get(), id, body.toDomain()));
    }
}
