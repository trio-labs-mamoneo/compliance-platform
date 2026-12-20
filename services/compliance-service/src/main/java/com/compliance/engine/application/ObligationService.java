package com.compliance.engine.application;

import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.*;
import com.compliance.engine.domain.port.in.EvaluateObligationsUseCase;
import com.compliance.engine.domain.port.out.CompanyDirectory;
import com.compliance.engine.domain.port.out.HolidayCalendar;
import com.compliance.engine.domain.port.out.RuleCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Orquesta el cálculo: perfil de la empresa → packs que le aplican (con herencia) → reglas vigentes
 * → festivos → evaluación pura en {@link ObligationEvaluator}.
 */
@Service
@Transactional(readOnly = true)
class ObligationService implements EvaluateObligationsUseCase {

    private final CompanyDirectory companies;
    private final RuleCatalog catalog;
    private final HolidayCalendar holidays;
    private final ObligationEvaluator evaluator = new ObligationEvaluator();

    ObligationService(CompanyDirectory companies, RuleCatalog catalog, HolidayCalendar holidays) {
        this.companies = companies;
        this.catalog = catalog;
        this.holidays = holidays;
    }

    @Override
    public List<Obligation> obligationsFor(TenantId tenantId, UUID companyId, DateRange range) {
        return evaluate(companies.find(tenantId, companyId)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId)), range);
    }

    @Override
    public List<Obligation> obligationsForAnyTenant(UUID companyId, DateRange range) {
        return evaluate(companies.findAnyTenant(companyId)
                .orElseThrow(() -> new NotFoundException("Empresa", companyId)), range);
    }

    /** El tenant que cuenta es el de la empresa: decide qué reglas propias y qué ajustes se aplican. */
    private List<Obligation> evaluate(CompanySnapshot company, DateRange range) {
        List<SectorPack> packs = packHierarchy(company.sectorPack());
        List<RuleVersion> versions = catalog.activeVersions(packs.stream().map(SectorPack::code).toList(), company.tenantId(), range);
        WorkingDayCalendar calendar = holidays.forLocation(company.regionCode(), company.municipalityCode(), range);
        return evaluator.evaluate(company, versions, packs, range, calendar);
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
