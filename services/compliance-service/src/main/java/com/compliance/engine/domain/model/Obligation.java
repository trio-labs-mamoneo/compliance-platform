package com.compliance.engine.domain.model;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Obligación concreta de una empresa: lo que ve el cliente en su panel y en su calendario.
 * {@code custom} marca las que ha añadido el propio cliente, que puede borrar.
 * {@code doneOn}, {@code reference} y {@code updatedBy} son la prueba de que se hizo: cuándo, con qué
 * justificante y quién lo anotó (null mientras no se haya hecho nada).
 */
public record Obligation(
        UUID companyId,
        String ruleCode,
        String title,
        String authority,
        Rule.Scope scope,
        Periodicity periodicity,
        String periodKey,
        LocalDate windowFrom,
        LocalDate dueDate,
        Status status,
        String legalRef,
        boolean custom,
        String notes,
        LocalDate doneOn,
        String reference,
        String updatedBy) {

    /** Estado de la obligación. NOT_COVERED avisa de que la plataforma todavía no conoce ese municipio. */
    public enum Status { PENDING, IN_PROGRESS, DONE, OVERDUE, NOT_COVERED, DISMISSED }

    static Obligation of(UUID companyId, RuleVersion version, Occurrence occurrence) {
        Rule rule = version.rule();
        return new Obligation(companyId, rule.code(), rule.title(), rule.authority(), rule.scope(),
                version.periodicity(), occurrence.periodKey(), occurrence.windowFrom(), occurrence.dueDate(),
                Status.PENDING, version.legalRef(), rule.isCustom(), rule.notes(), null, null, null);
    }

    static Obligation notCovered(UUID companyId, SectorPack pack, String municipalityCode) {
        return new Obligation(companyId, pack.code() + "_MUNICIPAL_GAP",
                "Licencias y tasas municipales sin cubrir en el municipio " + municipalityCode,
                "AYUNTAMIENTO", Rule.Scope.MUNICIPAL, Periodicity.CONTINUOUS, "ONGOING", null, null,
                Status.NOT_COVERED, null, false, null, null, null, null);
    }

    /** La misma obligación con lo que la empresa ha anotado sobre ella. */
    Obligation with(Tracking tracking) {
        LocalDate due = tracking.expiresOn() != null ? tracking.expiresOn() : dueDate;
        return new Obligation(companyId, ruleCode, title, authority, scope, periodicity, periodKey, windowFrom, due,
                tracking.status(), legalRef, custom, notes, tracking.doneOn(), tracking.reference(), tracking.updatedBy());
    }

    /** Pasa a vencida si su plazo ya acabó y nadie la ha marcado como hecha. */
    Obligation asOf(LocalDate today) {
        boolean late = dueDate != null && dueDate.isBefore(today) && status != Status.DONE && status != Status.DISMISSED;
        return !late ? this : new Obligation(companyId, ruleCode, title, authority, scope, periodicity, periodKey, windowFrom,
                dueDate, Status.OVERDUE, legalRef, custom, notes, doneOn, reference, updatedBy);
    }
}
