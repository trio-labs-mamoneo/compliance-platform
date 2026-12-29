package com.compliance.company.infrastructure.in.rest;

import com.compliance.company.domain.model.ClientAccount;
import com.compliance.company.domain.model.TenantPlan;
import com.compliance.company.domain.port.in.AdminClientsQuery;
import com.compliance.company.infrastructure.in.rest.CompanyDtos.ProfileDto;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Administración de la plataforma: cartera de todos los clientes con su tarifa.
 * Separado de {@link CompanyController} para que el filtro por tenant de los clientes nunca tenga excepciones.
 */
@RestController
@RequestMapping("/admin/companies")
@PreAuthorize("hasRole('platform-admin')")
class AdminCompanyController {

    private final AdminClientsQuery clients;

    AdminCompanyController(AdminClientsQuery clients) {
        this.clients = clients;
    }

    @GetMapping
    List<ClientResponse> list() {
        return clients.allClients().stream().map(ClientResponse::from).toList();
    }

    @GetMapping("/{id}")
    ClientResponse get(@PathVariable UUID id) {
        return ClientResponse.from(clients.client(id));
    }

    record BillingDto(String plan, BigDecimal monthlyFee, String status, LocalDate clientSince) {

        static BillingDto from(TenantPlan p) {
            return new BillingDto(p.plan(), p.monthlyFee(), p.billingStatus(), p.clientSince());
        }
    }

    /** Igual que la respuesta del cliente, más su tenant y su tarifa. */
    record ClientResponse(UUID id, UUID tenantId, String taxId, String legalName, ProfileDto profile,
                          LocalDate registeredOn, BillingDto billing) {

        static ClientResponse from(ClientAccount account) {
            var c = account.company();
            return new ClientResponse(c.id(), c.tenantId().value(), c.taxId(), c.legalName(),
                    ProfileDto.from(c.profile()), c.registeredOn(), BillingDto.from(account.plan()));
        }
    }
}
