package com.compliance.engine.domain.model;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Obligación concreta de una empresa: lo que ve el cliente en su panel y en su calendario.
 * {@code custom} marca las que ha añadido el propio cliente, que puede borrar.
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
        String notes) {

    /** Estado de la obligación. NOT_COVERED avisa de que la plataforma todavía no conoce ese municipio. */
    public enum Status { PENDING, IN_PROGRESS, DONE, OVERDUE, NOT_COVERED, DISMISSED }

    static Obligation of(UUID companyId, RuleVersion version, Occurrence occurrence) {
        Rule rule = version.rule();
        return new Obligation(companyId, rule.code(), rule.title(), rule.authority(), rule.scope(),
                version.periodicity(), occurrence.periodKey(), occurrence.windowFrom(), occurrence.dueDate(),
                Status.PENDING, version.legalRef(), rule.isCustom(), rule.notes());
    }

    static Obligation notCovered(UUID companyId, SectorPack pack, String municipalityCode) {
        return new Obligation(companyId, pack.code() + "_MUNICIPAL_GAP",
                "Licencias y tasas municipales sin cubrir en el municipio " + municipalityCode,
                "AYUNTAMIENTO", Rule.Scope.MUNICIPAL, Periodicity.CONTINUOUS, "ONGOING", null, null,
                Status.NOT_COVERED, null, false, null);
    }
}
