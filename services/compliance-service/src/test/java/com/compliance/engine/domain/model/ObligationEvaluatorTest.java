package com.compliance.engine.domain.model;

import com.compliance.common.domain.TenantId;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ObligationEvaluatorTest {

    private static final DateRange Q1_2027 = new DateRange(LocalDate.of(2027, 1, 1), LocalDate.of(2027, 4, 30));
    private static final WorkingDayCalendar NO_HOLIDAYS = new WorkingDayCalendar(Set.of());

    private final ObligationEvaluator evaluator = new ObligationEvaluator();

    @Test
    void appliesOnlyRulesWhoseConditionMatches() {
        var clinic = company("14021", Map.of("tiene_radiologia", true));
        var versions = List.of(
                version("RX_CONTROL_CALIDAD", Periodicity.CONTINUOUS, Map.of("attr", "tiene_radiologia", "op", "eq", "value", true)),
                version("TGSS_SEGUROS_SOCIALES", Periodicity.MONTHLY, Map.of("attr", "employees", "op", "gte", "value", 1)));

        var result = evaluator.evaluate(clinic, versions, List.of(), Q1_2027, NO_HOLIDAYS);

        assertThat(result).extracting(Obligation::ruleCode).containsOnly("RX_CONTROL_CALIDAD");
    }

    @Test
    void reportsUncoveredMunicipalityInsteadOfStayingSilent() {
        var pack = new SectorPack("HOSTELERIA", "Hostelería", "0.1.0", List.of("COMMON-ES"),
                Set.of("28079"), Map.of(), true);

        var result = evaluator.evaluate(company("41059", Map.of()), List.of(), List.of(pack), Q1_2027, NO_HOLIDAYS);

        assertThat(result).singleElement()
                .extracting(Obligation::status).isEqualTo(Obligation.Status.NOT_COVERED);
    }

    @Test
    void sortsByDueDateWithContinuousLast() {
        var versions = List.of(
                version("APPCC", Periodicity.CONTINUOUS, Map.of()),
                version("AEAT_303", Periodicity.QUARTERLY, Map.of()));

        var result = evaluator.evaluate(company("14021", Map.of()), versions, List.of(), Q1_2027, NO_HOLIDAYS);

        assertThat(result).extracting(Obligation::ruleCode).containsExactly("AEAT_303", "AEAT_303", "APPCC");
        assertThat(result.getFirst().dueDate()).isEqualTo(LocalDate.of(2027, 2, 1)); // 30/01 era sábado
    }

    private static CompanySnapshot company(String municipality, Map<String, Object> attributes) {
        return new CompanySnapshot(UUID.randomUUID(), new TenantId(UUID.randomUUID()), "Clínica Demo",
                "AUTONOMO", "SANIDAD-CLINICAS", "ES-AN", municipality, 0, attributes, null);
    }

    private static RuleVersion version(String code, Periodicity periodicity, Map<String, Object> condition) {
        var rule = new Rule(code, "TEST", Rule.Scope.STATE, "AEAT", code, null);
        var schedule = new Schedule(List.of(), 1, 20, Map.of(1, 30));
        return new RuleVersion(1L, rule, LocalDate.of(2020, 1, 1), null, periodicity,
                Condition.parse(condition), schedule, null);
    }
}
