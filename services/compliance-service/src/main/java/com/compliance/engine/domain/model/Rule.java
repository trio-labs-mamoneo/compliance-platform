package com.compliance.engine.domain.model;

import com.compliance.common.domain.TenantId;

/**
 * Identidad estable de una obligación ("IVA trimestral", "renovar la autorización sanitaria").
 * Lo que cambia con la normativa va en {@link RuleVersion}.
 *
 * @param tenantId null si es una regla del sector pack; con valor si la ha creado un cliente para sí mismo
 * @param notes    texto libre del cliente en sus obligaciones propias (null en las del pack)
 */
public record Rule(String code, String packCode, Scope scope, String authority, String title, TenantId tenantId,
                   String notes) {

    /** Regla sin notas: las de los sector packs. */
    public Rule(String code, String packCode, Scope scope, String authority, String title, TenantId tenantId) {
        this(code, packCode, scope, authority, title, tenantId, null);
    }

    /** Obligación que ha añadido el propio cliente a su calendario. */
    public boolean isCustom() {
        return tenantId != null;
    }

    /** Ámbito administrativo de la obligación. */
    public enum Scope { STATE, REGIONAL, MUNICIPAL, SECTOR, INTERNAL }
}
