package com.compliance.engine.application;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.*;
import com.compliance.engine.domain.model.CustomObligation.Repeat;
import com.compliance.engine.domain.model.Obligation.Status;
import com.compliance.engine.domain.port.in.TrackObligationUseCase.TrackObligationCommand;
import com.compliance.engine.domain.port.out.CompanyDirectory;
import com.compliance.engine.domain.port.out.HolidayCalendar;
import com.compliance.engine.domain.port.out.RuleCatalog;
import com.compliance.engine.domain.port.out.Trackings;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ObligationServiceTest {

    private static final TenantId TENANT = new TenantId(UUID.randomUUID());
    private static final UUID COMPANY = UUID.randomUUID();
    private static final LocalDate TODAY = LocalDate.now();

    private final CompanyDirectory companies = mock(CompanyDirectory.class);
    private final RuleCatalog catalog = mock(RuleCatalog.class);
    private final HolidayCalendar holidays = mock(HolidayCalendar.class);
    private final Trackings trackings = mock(Trackings.class);
    private final ObligationService service = new ObligationService(companies, catalog, holidays, trackings);

    @BeforeEach
    void monthlyRule() {
        var rule = new Rule("SEGUROS", "COMMON-ES", Rule.Scope.STATE, "TGSS", "Seguros sociales", null);
        var version = new RuleVersion(1L, rule, LocalDate.of(2020, 1, 1), null, Periodicity.MONTHLY, null, null, null);
        when(catalog.activeVersions(any(), any(), any())).thenReturn(List.of(version));
        when(holidays.forLocation(any(), any(), any())).thenReturn(new WorkingDayCalendar(Set.of()));
    }

    @Test
    void showsWhatIsOverdueSinceTheCompanyJoined() {
        registeredOn(TODAY.minusDays(400));

        assertThat(service.obligationsFor(TENANT, COMPANY, null, null)).extracting(Obligation::status).contains(Status.OVERDUE);
    }

    @Test
    void doesNotClaimDeadlinesFromBeforeTheCompanyJoined() {
        registeredOn(TODAY);

        assertThat(service.obligationsFor(TENANT, COMPANY, TODAY.minusYears(1), TODAY.plusMonths(2)))
                .isNotEmpty().allMatch(o -> !o.dueDate().isBefore(TODAY));
    }

    @Test
    void cannotTrackACompanyOfAnotherTenant() {
        when(companies.find(TENANT, COMPANY)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.track(done("SEGUROS"))).isInstanceOf(NotFoundException.class);
        verify(trackings, never()).save(any(), any(), any());
    }

    @Test
    void cannotTrackAnObligationTheCompanyDoesNotHave() {
        registeredOn(TODAY);

        assertThatThrownBy(() -> service.track(done("INVENTADA"))).isInstanceOf(NotFoundException.class);
        verify(trackings, never()).save(any(), any(), any());
    }

    @Test
    void ownObligationsNeedACompanyOfTheTenantAndHaveALimit() {
        var custom = new CustomObligationService(catalog, companies);
        var obligation = new CustomObligation("Revisar caldera", null, TODAY, Repeat.ONCE);

        when(companies.find(TENANT, COMPANY)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> custom.add(TENANT, COMPANY, obligation)).isInstanceOf(NotFoundException.class);

        registeredOn(TODAY);
        when(catalog.countCustomRules(TENANT)).thenReturn(300);
        assertThatThrownBy(() -> custom.add(TENANT, COMPANY, obligation)).isInstanceOf(DomainException.class);
        verify(catalog, never()).saveCustomRule(any());
    }

    private void registeredOn(LocalDate day) {
        when(companies.find(TENANT, COMPANY)).thenReturn(Optional.of(new CompanySnapshot(COMPANY, TENANT, "Taller", "SL",
                "TALLER", "ES-VC", "46250", 3, Map.of(), day)));
    }

    private static TrackObligationCommand done(String rule) {
        return new TrackObligationCommand(TENANT, COMPANY, rule, "2027-01", new Tracking.Change(Status.DONE, null, null, null), "lucia");
    }
}
