package com.compliance.engine.domain.model;

import com.compliance.common.domain.TenantId;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Lo que compliance-service sabe de una empresa. Es su propia copia del perfil (no comparte modelo
 * con company-service), así cada servicio puede evolucionar sin romper al otro.
 *
 * @param registeredOn día del alta en la plataforma; null si no se conoce
 */
public record CompanySnapshot(
        UUID id,
        TenantId tenantId,
        String legalName,
        String legalForm,
        String sectorPack,
        String regionCode,
        String municipalityCode,
        int employees,
        Map<String, Object> attributes,
        LocalDate registeredOn) {

    public CompanySnapshot {
        attributes = attributes == null ? Map.of() : Map.copyOf(attributes);
    }

    /**
     * Datos sobre los que se evalúan las condiciones: campos fijos y atributos del sector en un mismo mapa.
     * Los nombres de campo fijo tienen prioridad sobre un atributo con el mismo nombre.
     */
    public Map<String, Object> facts() {
        Map<String, Object> facts = new HashMap<>(attributes);
        facts.put("legalForm", legalForm);
        facts.put("sectorPack", sectorPack);
        facts.put("regionCode", regionCode);
        facts.put("municipalityCode", municipalityCode);
        facts.put("employees", employees);
        return facts;
    }
}
