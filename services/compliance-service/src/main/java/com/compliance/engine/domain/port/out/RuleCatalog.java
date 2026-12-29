package com.compliance.engine.domain.port.out;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.DateRange;
import com.compliance.engine.domain.model.RuleVersion;
import com.compliance.engine.domain.model.SectorPack;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Catálogo de packs y reglas versionadas. */
public interface RuleCatalog {

    Optional<SectorPack> findPack(String code);

    /**
     * Versiones vigentes en algún momento del rango para los packs indicados: las reglas del pack
     * más las propias del tenant, sin las que el tenant ha desactivado.
     */
    List<RuleVersion> activeVersions(Collection<String> packCodes, TenantId tenantId, DateRange range);

    void savePack(SectorPack pack, List<RuleVersion> versions);

    /** Guarda una regla propia de un tenant con su versión. */
    void saveCustomRule(RuleVersion version);

    int countCustomRules(TenantId tenantId);

    /** Borra una regla propia del tenant. Devuelve false si no existe o no es suya. */
    boolean deleteCustomRule(TenantId tenantId, String ruleCode);
}
