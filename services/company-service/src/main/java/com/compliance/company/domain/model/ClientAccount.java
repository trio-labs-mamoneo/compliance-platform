package com.compliance.company.domain.model;

/** Vista de administración de un cliente: su empresa y la tarifa que paga. */
public record ClientAccount(Company company, TenantPlan plan) {
}
