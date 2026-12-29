package com.compliance.engine.infrastructure.in.rest;

import com.compliance.engine.domain.model.CustomObligation;
import com.compliance.engine.domain.model.CustomObligation.Repeat;
import com.compliance.engine.domain.port.in.ManageCustomObligationsUseCase;
import com.compliance.security.CurrentTenant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

/**
 * Obligaciones que el cliente añade a su calendario. Cuelga de la ruta de obligaciones de la empresa
 * para pasar por la misma regla del gateway. Las reglas propias son del tenant,
 * y al añadir se comprueba que la empresa de la ruta también lo es.
 */
@RestController
@RequestMapping("/companies/{companyId}/obligations/custom")
@PreAuthorize("hasRole('tenant-admin')")
class CustomObligationController {

    private final ManageCustomObligationsUseCase manage;
    private final CurrentTenant tenant;

    CustomObligationController(ManageCustomObligationsUseCase manage, CurrentTenant tenant) {
        this.manage = manage;
        this.tenant = tenant;
    }

    record CustomObligationRequest(@NotBlank @Size(max = 140) String title,
                                   @Size(max = 500) String notes,
                                   @NotNull LocalDate firstDate,
                                   @NotNull Repeat repeat,
                                   boolean document) {
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> add(@PathVariable UUID companyId, @Valid @RequestBody CustomObligationRequest body) {
        var obligation = new CustomObligation(body.title(), body.notes(), body.firstDate(), body.repeat(), body.document());
        return Map.of("code", manage.add(tenant.get(), companyId, obligation));
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable UUID companyId, @PathVariable String code) {
        manage.remove(tenant.get(), code);
    }
}
