package com.compliance.engine.infrastructure.in.rest;

import com.compliance.engine.domain.model.DateRange;
import com.compliance.engine.domain.model.Obligation;
import com.compliance.engine.domain.port.in.EvaluateObligationsUseCase;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Administración de la plataforma: obligaciones de cualquier cliente.
 * Separado de {@link ObligationController}, que siempre filtra por el tenant del token.
 */
@RestController
@RequestMapping("/admin/companies/{companyId}/obligations")
@PreAuthorize("hasRole('platform-admin')")
class AdminObligationController {

    private final EvaluateObligationsUseCase evaluate;

    AdminObligationController(EvaluateObligationsUseCase evaluate) {
        this.evaluate = evaluate;
    }

    @GetMapping
    List<Obligation> list(@PathVariable UUID companyId,
                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate start = from != null ? from : LocalDate.now();
        LocalDate end = to != null ? to : start.plusMonths(12);
        return evaluate.obligationsForAnyTenant(companyId, new DateRange(start, end));
    }
}
