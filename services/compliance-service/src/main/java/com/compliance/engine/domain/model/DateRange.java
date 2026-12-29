package com.compliance.engine.domain.model;

import com.compliance.common.domain.DomainException;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.stream.Stream;

/**
 * Intervalo cerrado [from, to] sobre el que se calculan las obligaciones.
 * Está acotado: un rango enorme generaría millones de obligaciones y tumbaría el servicio.
 */
public record DateRange(LocalDate from, LocalDate to) {

    private static final LocalDate MIN = LocalDate.of(2000, 1, 1);
    private static final LocalDate MAX = LocalDate.of(2100, 12, 31);
    private static final int MAX_YEARS = 5;

    public DateRange {
        if (from == null || to == null || to.isBefore(from)) {
            throw new DomainException("INVALID_RANGE", "Rango de fechas no válido");
        }
        if (!isSupported(from) || !isSupported(to) || to.isAfter(from.plusYears(MAX_YEARS))) {
            throw new DomainException("RANGE_TOO_WIDE", "El rango de fechas no puede pasar de " + MAX_YEARS + " años");
        }
    }

    /** Fechas con las que trabaja la plataforma; fuera de ellas solo hay errores o abusos. */
    public static boolean isSupported(LocalDate day) {
        return !day.isBefore(MIN) && !day.isAfter(MAX);
    }

    public boolean contains(LocalDate day) {
        return !day.isBefore(from) && !day.isAfter(to);
    }

    /** Meses que toca el rango, en orden. */
    public Stream<YearMonth> months() {
        YearMonth last = YearMonth.from(to);
        return Stream.iterate(YearMonth.from(from), month -> !month.isAfter(last), month -> month.plusMonths(1));
    }
}
