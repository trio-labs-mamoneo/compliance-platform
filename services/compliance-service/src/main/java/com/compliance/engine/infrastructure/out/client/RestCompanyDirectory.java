package com.compliance.engine.infrastructure.out.client;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.CompanySnapshot;
import com.compliance.engine.domain.port.out.CompanyDirectory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Lee el perfil de la empresa de company-service reenviando el token del usuario (token relay),
 * así company-service aplica sus propias reglas de tenant y de roles.
 */
@Component
class RestCompanyDirectory implements CompanyDirectory {

    private final RestClient http;

    RestCompanyDirectory(RestClient.Builder builder, @Value("${services.company.url}") String baseUrl) {
        this.http = builder.baseUrl(baseUrl).build();
    }

    @Override
    public Optional<CompanySnapshot> find(TenantId tenantId, UUID companyId) {
        return fetch("/companies/{id}", companyId).map(response -> response.toSnapshot(tenantId));
    }

    /** Endpoint de administración de company-service: exige el rol platform-admin en el token reenviado. */
    @Override
    public Optional<CompanySnapshot> findAnyTenant(UUID companyId) {
        return fetch("/admin/companies/{id}", companyId)
                .map(response -> response.toSnapshot(new TenantId(response.tenantId())));
    }

    private Optional<CompanyResponse> fetch(String path, UUID companyId) {
        try {
            return Optional.ofNullable(http.get()
                    .uri(path, companyId)
                    .headers(headers -> headers.setBearerAuth(currentToken()))
                    .retrieve()
                    .body(CompanyResponse.class));
        } catch (HttpClientErrorException e) {
            if (e.getStatusCode().isSameCodeAs(HttpStatusCode.valueOf(404))) {
                return Optional.empty();
            }
            throw e;
        }
    }

    private static String currentToken() {
        var auth = (JwtAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        return auth.getToken().getTokenValue();
    }

    /**
     * Copia local del contrato de company-service: solo los campos que necesita el motor.
     * {@code tenantId} solo viene en el endpoint de administración.
     */
    record CompanyResponse(UUID id, UUID tenantId, String legalName, Profile profile, LocalDate registeredOn) {

        record Profile(String legalForm, String sectorPack, String regionCode, String municipalityCode,
                       int employees, Map<String, Object> attributes) {
        }

        CompanySnapshot toSnapshot(TenantId tenantId) {
            return new CompanySnapshot(id, tenantId, legalName, profile.legalForm(), profile.sectorPack(),
                    profile.regionCode(), profile.municipalityCode(), profile.employees(), profile.attributes(), registeredOn);
        }
    }
}
