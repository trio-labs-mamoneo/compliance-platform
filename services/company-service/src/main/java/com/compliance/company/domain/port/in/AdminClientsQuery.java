package com.compliance.company.domain.port.in;

import com.compliance.company.domain.model.ClientAccount;

import java.util.List;
import java.util.UUID;

/**
 * Consultas de la administración de la plataforma (rol platform-admin): todos los clientes, sin filtro de tenant.
 * Separadas de {@link FindCompaniesQuery} para que las consultas de los clientes nunca salten el filtro.
 */
public interface AdminClientsQuery {

    List<ClientAccount> allClients();

    ClientAccount client(UUID companyId);
}
