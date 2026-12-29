package com.compliance.engine.application;

import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.*;
import com.compliance.engine.domain.port.in.EvaluateObligationsUseCase;
import com.compliance.engine.domain.port.in.TrackObligationUseCase;
import com.compliance.engine.domain.port.out.CompanyDirectory;
import com.compliance.engine.domain.port.out.HolidayCalendar;
import com.compliance.engine.domain.port.out.RuleCatalog;
import com.compliance.engine.domain.port.out.Trackings;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Orquesta el cálculo: perfil de la empresa → packs que le aplican (con herencia) → reglas vigentes
 * → festivos → evaluación pura en {@link ObligationEvaluator} → lo que la empresa ha anotado.
 */
@Service
@Transactional(readOnly = true)
class ObligationService implements EvaluateObligationsUseCase, TrackObligationUseCase {

    private static final int LOOKBACK_DAYS = 90;

    private final CompanyDirectory companies;
    private final RuleCatalog catalog;
    private final HolidayCalendar holidays;
    private final Trackings trackings;
    private final ObligationEvaluator evaluator = new ObligationEvaluator();

    ObligationService(CompanyDirectory companies, RuleCatalog catalog, HolidayCalendar holidays,
                      Trackings trackings) {
        this.companies = companies;
        this.catalog = catalog;
        this.holidays = holidays;
        this.trackings = trackings;
    }

    @Override
    public List<Obligation> obligationsFor(TenantId tenantId, UUID companyId, LocalDate from, LocalDate to) {
        return evaluate(companies.find(tenantId, companyId)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId)), from, to);
    }

    @Override
    public List<Obligation> obligationsForAnyTenant(UUID companyId, LocalDate from, LocalDate to) {
        return evaluate(companies.findAnyTenant(companyId)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId)), from, to);
    }

    @Override
    @Transactional
    public void track(TrackObligationCommand cmd) {
        Obligation obligation = obligationsFor(cmd.tenantId(), cmd.companyId(), null, null).stream()
                .filter(o -> o.ruleCode().equals(cmd.ruleCode()) && o.periodKey().equals(cmd.periodKey()))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Obligación", cmd.ruleCode()));
        trackings.save(cmd.tenantId(), cmd.companyId(), Tracking.of(obligation, cmd.change(), cmd.user(), LocalDate.now()));
    }

    /** El tenant que cuenta es el de la empresa: decide qué reglas propias y qué ajustes se aplican. */
    private List<Obligation> evaluate(CompanySnapshot company, LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now();
        DateRange range = rangeFor(company, from, to, today);
        List<SectorPack> packs = packHierarchy(company.sectorPack());
        List<RuleVersion> versions = catalog.activeVersions(packs.stream().map(SectorPack::code).toList(), company.tenantId(), range);
        WorkingDayCalendar calendar = holidays.forLocation(company.regionCode(), company.municipalityCode(), range);
        List<Obligation> obligations = evaluator.evaluate(company, versions, packs, range, calendar);
        return evaluator.track(obligations, trackings.find(company.tenantId(), company.id()), today);
    }

    private static DateRange rangeFor(CompanySnapshot company, LocalDate from, LocalDate to, LocalDate today) {
        LocalDate start = from != null ? from : today.minusDays(LOOKBACK_DAYS);
        LocalDate end = to != null ? to : (from != null ? from : today).plusMonths(12);
        new DateRange(start, end); // valida lo que pide el usuario antes de recortarlo
        LocalDate registered = company.registeredOn() == null || company.registeredOn().isAfter(today) ? today : company.registeredOn();
        boolean clip = start.isBefore(registered) && !registered.isAfter(end);
        return new DateRange(clip ? registered : start, end);
    }

    /** El pack del sector y todos los que hereda (p. ej. SANIDAD-CLINICAS → COMMON-ES), sin repetir. */
    private List<SectorPack> packHierarchy(String rootCode) {
        Map<String, SectorPack> visited = new LinkedHashMap<>();
        collect(rootCode, visited);
        return List.copyOf(visited.values());
    }

    private void collect(String code, Map<String, SectorPack> visited) {
        if (visited.containsKey(code)) {
            return;
        }
        catalog.findPack(code).ifPresent(pack -> {
            visited.put(code, pack);
            pack.extendsCodes().forEach(parent -> collect(parent, visited));
        });
    }
}
