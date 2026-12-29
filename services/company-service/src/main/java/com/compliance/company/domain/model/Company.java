package com.compliance.company.domain.model;

import com.compliance.common.domain.DomainException;
import com.compliance.common.domain.TenantId;

import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Empresa cliente dentro de un tenant. Inmutable: los cambios devuelven una copia nueva.
 *
 * @param registeredOn día del alta: los plazos anteriores no se reclaman como vencidos (null si no se conoce)
 */
public record Company(UUID id, TenantId tenantId, String taxId, String legalName, CompanyProfile profile,
                      LocalDate registeredOn) {

    /** NIF/CIF/NIE español: 9 caracteres alfanuméricos. La letra de control se valida en el adaptador de entrada. */
    private static final Pattern TAX_ID = Pattern.compile("^[0-9A-Z]{9}$");

    public Company {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(tenantId, "tenantId");
        Objects.requireNonNull(profile, "profile");
        if (taxId == null || !TAX_ID.matcher(taxId).matches()) {
            throw new DomainException("INVALID_TAX_ID", "NIF/CIF no válido: " + taxId);
        }
        if (legalName == null || legalName.isBlank()) {
            throw new DomainException("INVALID_NAME", "La razón social es obligatoria");
        }
    }

    /** Alta de una empresa nueva con identificador generado. */
    public static Company register(TenantId tenantId, String taxId, String legalName, CompanyProfile profile) {
        return new Company(UUID.randomUUID(), tenantId, taxId.toUpperCase().strip(), legalName.strip(), profile,
                LocalDate.now());
    }

    public Company withProfile(CompanyProfile newProfile) {
        return new Company(id, tenantId, taxId, legalName, newProfile, registeredOn);
    }
}
