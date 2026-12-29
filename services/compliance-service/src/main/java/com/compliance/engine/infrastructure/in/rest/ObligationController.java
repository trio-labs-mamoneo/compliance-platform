package com.compliance.engine.infrastructure.in.rest;

import com.compliance.engine.domain.model.Obligation;
import com.compliance.engine.domain.model.Tracking;
import com.compliance.engine.domain.port.in.EvaluateObligationsUseCase;
import com.compliance.engine.domain.port.in.TrackObligationUseCase;
import com.compliance.engine.domain.port.in.TrackObligationUseCase.TrackObligationCommand;
import com.compliance.security.CurrentTenant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Obligaciones de una empresa y lo que su administradora anota sobre ellas (presentada, en preparación, caducidad).
 */
@RestController
@RequestMapping("/companies/{companyId}/obligations")
@PreAuthorize("hasAnyRole('tenant-admin', 'tenant-user')")
class ObligationController {

    private final EvaluateObligationsUseCase evaluate;
    private final TrackObligationUseCase track;
    private final CurrentTenant tenant;

    ObligationController(EvaluateObligationsUseCase evaluate, TrackObligationUseCase track, CurrentTenant tenant) {
        this.evaluate = evaluate;
        this.track = track;
        this.tenant = tenant;
    }

    @GetMapping
    List<Obligation> list(@PathVariable UUID companyId,
                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return evaluate.obligationsFor(tenant.get(), companyId, from, to);
    }

    /** Anotación sobre una obligación. {@code expiresOn} solo se usa en los documentos que caducan. */
    record TrackingRequest(@NotBlank @Size(max = 20) String periodKey,
                           Obligation.Status status,
                           LocalDate expiresOn,
                           LocalDate doneOn,
                           @Size(max = 120) String reference) {
    }

    @PutMapping("/{ruleCode}/tracking")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('tenant-admin')")
    void track(@PathVariable UUID companyId, @PathVariable String ruleCode,
               @Valid @RequestBody TrackingRequest body, Authentication user) {
        var change = new Tracking.Change(body.status(), body.expiresOn(), body.doneOn(), body.reference());
        track.track(new TrackObligationCommand(tenant.get(), companyId, ruleCode, body.periodKey(), change, user.getName()));
    }
}
