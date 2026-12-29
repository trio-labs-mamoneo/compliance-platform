package com.compliance.engine.domain.model;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Corazón del motor: dada una empresa y las reglas vigentes de sus packs,
 * calcula qué obligaciones tiene en un rango de fechas.
 * Es código puro (sin E/S), así que se prueba con tests unitarios sin levantar Spring.
 */
public final class ObligationEvaluator {

    /** Primero las que tienen plazo, de la más urgente a la más lejana; después las continuas. */
    private static final Comparator<Obligation> BY_DUE_DATE =
            Comparator.comparing(Obligation::dueDate, Comparator.nullsLast(Comparator.<LocalDate>naturalOrder()))
                    .thenComparing(Obligation::ruleCode);

    public List<Obligation> evaluate(CompanySnapshot company, List<RuleVersion> versions, List<SectorPack> packs,
                                     DateRange range, WorkingDayCalendar calendar) {
        Map<String, Object> facts = company.facts();

        Stream<Obligation> applicable = versions.stream()
                .filter(version -> version.condition().test(facts))
                .flatMap(version -> version.occurrences(range)
                        .map(occurrence -> version.rule().isCustom() ? occurrence : shiftToWorkingDay(occurrence, calendar))
                        .map(occurrence -> Obligation.of(company.id(), version, occurrence)));

        Stream<Obligation> gaps = packs.stream()
                .filter(pack -> pack.leavesGapIn(company.municipalityCode()))
                .map(pack -> Obligation.notCovered(company.id(), pack, company.municipalityCode()));

        return Stream.concat(applicable, gaps).sorted(BY_DUE_DATE).toList();
    }

    /**
     * Añade a las obligaciones calculadas lo que la empresa ha anotado y marca las que se han pasado de plazo.
     * Vuelve a ordenar porque la fecha de caducidad de un documento viene de la anotación.
     */
    public List<Obligation> track(List<Obligation> obligations, List<Tracking> trackings, LocalDate today) {
        Map<String, Tracking> byKey = trackings.stream()
                .collect(Collectors.toMap(t -> key(t.ruleCode(), t.periodKey()), Function.identity()));
        return obligations.stream()
                .map(o -> Optional.ofNullable(byKey.get(key(o.ruleCode(), o.periodKey()))).map(o::with).orElse(o))
                .map(o -> o.asOf(today))
                .sorted(BY_DUE_DATE)
                .toList();
    }

    private static String key(String ruleCode, String periodKey) {
        return ruleCode + "|" + periodKey;
    }

    /** Los plazos legales pasan al siguiente día hábil; los del propio cliente se quedan en la fecha que eligió. */
    private static Occurrence shiftToWorkingDay(Occurrence occurrence, WorkingDayCalendar calendar) {
        return occurrence.isDated()
                ? occurrence.withDueDate(calendar.nextWorkingDay(occurrence.dueDate()))
                : occurrence;
    }
}
