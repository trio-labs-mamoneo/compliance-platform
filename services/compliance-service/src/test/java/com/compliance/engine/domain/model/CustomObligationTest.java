package com.compliance.engine.domain.model;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.TenantId;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CustomObligationTest {

    private static final TenantId TENANT = new TenantId(UUID.randomUUID());
    private static final DateRange YEAR_2027 = new DateRange(LocalDate.of(2027, 1, 1), LocalDate.of(2027, 12, 31));

    @Test
    void onceProducesASingleDateOnTheChosenDay() {
        var version = new CustomObligation("Revisar la caldera", null, LocalDate.of(2027, 3, 13),
                CustomObligation.Repeat.ONCE).toRuleVersion(TENANT);

        assertThat(version.occurrences(YEAR_2027)).extracting(Occurrence::dueDate)
                .containsExactly(LocalDate.of(2027, 3, 13));
        assertThat(version.rule().isCustom()).isTrue();
    }

    @Test
    void quarterlyRepeatsEveryThreeMonthsFromTheFirstDate() {
        var version = new CustomObligation("Inventario", "Almacén", LocalDate.of(2027, 2, 15),
                CustomObligation.Repeat.QUARTERLY).toRuleVersion(TENANT);

        assertThat(version.occurrences(YEAR_2027)).extracting(Occurrence::dueDate).containsExactly(
                LocalDate.of(2027, 2, 15), LocalDate.of(2027, 5, 15), LocalDate.of(2027, 8, 15), LocalDate.of(2027, 11, 15));
    }

    @Test
    void monthlyStartsOnTheFirstDate() {
        var version = new CustomObligation("Pagar alquiler", null, LocalDate.of(2027, 10, 5),
                CustomObligation.Repeat.MONTHLY).toRuleVersion(TENANT);

        assertThat(version.occurrences(YEAR_2027)).extracting(Occurrence::dueDate)
                .containsExactly(LocalDate.of(2027, 10, 5), LocalDate.of(2027, 11, 5), LocalDate.of(2027, 12, 5));
    }

    @Test
    void titleIsRequired() {
        assertThatThrownBy(() -> new CustomObligation(" ", null, LocalDate.of(2027, 1, 1), CustomObligation.Repeat.ONCE))
                .isInstanceOf(DomainException.class);
    }

    @Test
    void documentIsMarkedForTheDocumentsPage() {
        var version = new CustomObligation("Seguro del local", null, LocalDate.of(2027, 6, 30),
                CustomObligation.Repeat.ONCE, true).toRuleVersion(TENANT);

        assertThat(version.rule().authority()).isEqualTo("DOCUMENTO");
    }
}
