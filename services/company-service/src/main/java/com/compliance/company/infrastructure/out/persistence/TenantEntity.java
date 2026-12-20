package com.compliance.company.infrastructure.out.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Fila de la tabla {@code tenant}. Solo lectura desde este servicio. */
@Entity
@Table(name = "tenant")
class TenantEntity {

    @Id
    UUID id;
    String name;
    String plan;
    BigDecimal monthlyFee;
    String billingStatus;
    LocalDate clientSince;

    protected TenantEntity() {
    }
}
