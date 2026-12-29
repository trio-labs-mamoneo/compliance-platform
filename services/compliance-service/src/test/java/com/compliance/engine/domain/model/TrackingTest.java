package com.compliance.engine.domain.model;

import com.compliance.common.domain.DomainException;
import com.compliance.engine.domain.model.Obligation.Status;
import com.compliance.engine.domain.model.Tracking.Change;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TrackingTest {

    private static final LocalDate TODAY = LocalDate.of(2027, 2, 3);
    private final ObligationEvaluator evaluator = new ObligationEvaluator();

    @Test
    void doneKeepsDateReferenceAndAuthor() {
        Obligation vat = obligation(Periodicity.QUARTERLY, LocalDate.of(2027, 2, 1));
        var tracking = Tracking.of(vat, new Change(Status.DONE, null, LocalDate.of(2027, 1, 28), " CSV-1 "), "lucia", TODAY);

        Obligation result = evaluator.track(List.of(vat), List.of(tracking), TODAY).getFirst();

        assertThat(result.status()).isEqualTo(Status.DONE);
        assertThat(result.doneOn()).isEqualTo(LocalDate.of(2027, 1, 28));
        assertThat(result.reference()).isEqualTo("CSV-1");
        assertThat(result.updatedBy()).isEqualTo("lucia");
    }

    @Test
    void pastDeadlineIsOverdueUnlessDone() {
        Obligation late = obligation(Periodicity.QUARTERLY, TODAY.minusDays(1));
        Obligation dueToday = obligation(Periodicity.QUARTERLY, TODAY);

        assertThat(evaluator.track(List.of(late), List.of(), TODAY).getFirst().status()).isEqualTo(Status.OVERDUE);
        assertThat(evaluator.track(List.of(dueToday), List.of(), TODAY).getFirst().status()).isEqualTo(Status.PENDING);
    }

    @Test
    void trackingOfAnotherPeriodDoesNotApply() {
        Obligation vat = obligation(Periodicity.QUARTERLY, TODAY);
        var other = new Tracking("RULE", "2020-Q1", Status.DONE, null, TODAY, null, "lucia");

        assertThat(evaluator.track(List.of(vat), List.of(other), TODAY).getFirst().status()).isEqualTo(Status.PENDING);
    }

    @Test
    void expiryDateTurnsADocumentIntoADeadline() {
        Obligation insurance = obligation(Periodicity.ON_EXPIRY, null);
        var tracking = Tracking.of(insurance, new Change(null, LocalDate.of(2027, 6, 1), null, null), "lucia", TODAY);

        Obligation result = evaluator.track(List.of(insurance), List.of(tracking), TODAY).getFirst();

        assertThat(result.dueDate()).isEqualTo(LocalDate.of(2027, 6, 1));
        assertThat(result.status()).isEqualTo(Status.PENDING);
    }

    @Test
    void rejectsFutureOrMissingDates() {
        Obligation vat = obligation(Periodicity.QUARTERLY, TODAY);
        Obligation insurance = obligation(Periodicity.ON_EXPIRY, null);

        assertThatThrownBy(() -> Tracking.of(vat, new Change(Status.DONE, null, TODAY.plusDays(1), null), "l", TODAY))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> Tracking.of(insurance, new Change(Status.DONE, null, null, null), "l", TODAY))
                .isInstanceOf(DomainException.class);
    }

    @ParameterizedTest
    @EnumSource(value = Status.class, names = {"OVERDUE", "NOT_COVERED", "DISMISSED"})
    void nobodySetsComputedStatusesByHand(Status status) {
        Obligation vat = obligation(Periodicity.QUARTERLY, TODAY);

        assertThatThrownBy(() -> Tracking.of(vat, new Change(status, null, null, null), "l", TODAY))
                .isInstanceOf(DomainException.class);
    }

    @Test
    void hugeRangesAreRejected() {
        assertThatThrownBy(() -> new DateRange(LocalDate.of(2020, 1, 1), LocalDate.of(2026, 1, 1))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> new DateRange(LocalDate.MIN, LocalDate.MIN.plusDays(1))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> new DateRange(LocalDate.MAX, LocalDate.MAX)).isInstanceOf(DomainException.class);
    }

    private static Obligation obligation(Periodicity periodicity, LocalDate due) {
        return new Obligation(UUID.randomUUID(), "RULE", "Regla", "AEAT", Rule.Scope.STATE, periodicity, "2026-Q4", null, due,
                Status.PENDING, null, false, null, null, null, null);
    }
}
