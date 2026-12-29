package com.compliance.engine.domain.model;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.TenantId;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * Obligación que el cliente añade a su calendario con un formulario sencillo: qué, cuándo y si se repite.
 * Se guarda como una regla propia del tenant, así el motor la calcula igual que las del sector.
 *
 * @param firstDate primera fecha en que vence; fija el día del mes y, en las anuales o trimestrales, el mes
 * @param document  true si es un documento que caduca (seguro, permiso…): se lista en "Documentos y caducidades"
 */
public record CustomObligation(String title, String notes, LocalDate firstDate, Repeat repeat, boolean document) {

    /** Pack al que se cuelgan las reglas propias: COMMON-ES existe siempre. */
    static final String PACK = "COMMON-ES";

    /** Cada cuánto se repite. Cada valor dice qué periodicidad del motor usa y en qué meses vence. */
    public enum Repeat {
        ONCE, MONTHLY, QUARTERLY, YEARLY
    }

    /** Tarea propia (no documento). */
    public CustomObligation(String title, String notes, LocalDate firstDate, Repeat repeat) {
        this(title, notes, firstDate, repeat, false);
    }

    public CustomObligation {
        if (title == null || title.isBlank()) {
            throw new DomainException("CUSTOM_TITLE_REQUIRED", "Escribe qué tienes que hacer");
        }
        Objects.requireNonNull(firstDate, "firstDate");
        Objects.requireNonNull(repeat, "repeat");
        if (!DateRange.isSupported(firstDate)) {
            throw new DomainException("INVALID_DATE", "La fecha no es válida");
        }
        title = title.strip();
        notes = notes == null || notes.isBlank() ? null : notes.strip();
    }

    /** Convierte el formulario en una regla versionada propia del tenant. */
    public RuleVersion toRuleVersion(TenantId tenantId) {
        String code = "PROPIA_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Rule rule = new Rule(code, PACK, Rule.Scope.INTERNAL, document ? "DOCUMENTO" : "PROPIA", title, tenantId, notes);
        int day = firstDate.getDayOfMonth();
        int month = firstDate.getMonthValue();
        return switch (repeat) {
            // Una sola vez: anual en ese mes y día, vigente solo ese día.
            case ONCE -> new RuleVersion(null, rule, firstDate, firstDate.plusDays(1), Periodicity.YEARLY,
                    Condition.ALWAYS, onDay(List.of(month), day), null);
            case MONTHLY -> new RuleVersion(null, rule, firstDate, null, Periodicity.MONTHLY,
                    Condition.ALWAYS, onDay(List.of(), day), null);
            case QUARTERLY -> new RuleVersion(null, rule, firstDate, null, Periodicity.QUARTERLY,
                    Condition.ALWAYS, onDay(everyThreeMonthsFrom(month), day), null);
            case YEARLY -> new RuleVersion(null, rule, firstDate, null, Periodicity.YEARLY,
                    Condition.ALWAYS, onDay(List.of(month), day), null);
        };
    }

    private static Schedule onDay(List<Integer> months, int day) {
        return new Schedule(months, day, day, Map.of());
    }

    /** Los cuatro meses del año que caen cada tres meses desde el elegido: 2 → [2, 5, 8, 11]. */
    private static List<Integer> everyThreeMonthsFrom(int month) {
        return IntStream.range(0, 4).map(i -> (month - 1 + 3 * i) % 12 + 1).sorted().boxed().toList();
    }
}
