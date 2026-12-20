package com.compliance.company.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Tarifa que paga un cliente a la plataforma. Valores de prueba hasta que exista tenant-service,
 * que será su dueño definitivo (ADR 0002).
 */
public record TenantPlan(String plan, BigDecimal monthlyFee, String billingStatus, LocalDate clientSince) {

    public static final TenantPlan UNKNOWN = new TenantPlan("SIN_PLAN", BigDecimal.ZERO, "ACTIVE", null);
}
