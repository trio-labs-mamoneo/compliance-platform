package com.compliance.company.infrastructure.in.rest;

import com.compliance.common.domain.NotFoundException;
import com.compliance.common.domain.TenantId;
import com.compliance.common.web.CommonWebAutoConfiguration;
import com.compliance.company.domain.port.in.AdminClientsQuery;
import com.compliance.company.domain.port.in.FindCompaniesQuery;
import com.compliance.company.domain.port.in.RegisterCompanyUseCase;
import com.compliance.company.domain.port.in.UpdateCompanyProfileUseCase;
import com.compliance.security.PlatformSecurityAutoConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Quién puede hacer qué en la API de empresas. Cada caso es un ataque que tiene que seguir fallando. */
@WebMvcTest({CompanyController.class, AdminCompanyController.class})
@ImportAutoConfiguration({PlatformSecurityAutoConfiguration.class, CommonWebAutoConfiguration.class})
class CompanyApiSecurityTest {

    private static final TenantId TENANT = new TenantId(UUID.randomUUID());
    private static final UUID OTHER_COMPANY = UUID.randomUUID();
    private static final String PROFILE = """
            {"legalForm":"SL","sectorPack":"HOSTELERIA","regionCode":"ES-AN","municipalityCode":"41091","employees":4,"attributes":%s}""";

    @Autowired MockMvc mvc;
    @MockitoBean JwtDecoder decoder;
    @MockitoBean FindCompaniesQuery find;
    @MockitoBean RegisterCompanyUseCase register;
    @MockitoBean UpdateCompanyProfileUseCase update;
    @MockitoBean AdminClientsQuery clients;

    /** El "token" de cada prueba es el nombre de su rol; todos los de empresa pertenecen al mismo tenant. */
    @BeforeEach
    void tokens() {
        when(decoder.decode(any())).thenAnswer(call -> Jwt.withTokenValue(call.getArgument(0))
                .header("alg", "RS256")
                .claim("tenant_id", TENANT.toString())
                .claim("realm_access", Map.of("roles", List.of(call.<String>getArgument(0))))
                .build());
    }

    @Test
    void anonymousGetsNothing() throws Exception {
        mvc.perform(get("/companies")).andExpect(status().isUnauthorized());
        mvc.perform(get("/admin/companies")).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"tenant-admin", "tenant-user", "partner-professional", "sin-rol"})
    void onlyThePlatformSeesAllClients(String role) throws Exception {
        mvc.perform(get("/admin/companies").header("Authorization", "Bearer " + role)).andExpect(status().isForbidden());
        mvc.perform(get("/admin/companies/" + OTHER_COMPANY).header("Authorization", "Bearer " + role)).andExpect(status().isForbidden());
        verifyNoInteractions(clients);
    }

    @Test
    void tenantComesFromTheTokenSoAnotherCompanyIsNotFound() throws Exception {
        when(find.byId(TENANT, OTHER_COMPANY)).thenThrow(new NotFoundException("Empresa", OTHER_COMPANY));

        mvc.perform(get("/companies/{id}", OTHER_COMPANY).param("tenantId", UUID.randomUUID().toString())
                .header("Authorization", "Bearer tenant-admin")).andExpect(status().isNotFound());

        verify(find).byId(TENANT, OTHER_COMPANY);
    }

    @ParameterizedTest
    @ValueSource(strings = {"tenant-user", "platform-admin", "partner-professional", "sin-rol"})
    void onlyTheCompanyAdminEditsIt(String role) throws Exception {
        mvc.perform(editWith("{}").header("Authorization", "Bearer " + role)).andExpect(status().isForbidden());
        verifyNoInteractions(update);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"x\":null}",
            "{\"x\":{\"anidado\":true}}",
            "{\"x\":[1,2]}",
            "{\"<script>\":true}"})
    void rejectsAttributesThatAreNotSimpleValues(String attributes) throws Exception {
        mvc.perform(editWith(attributes).header("Authorization", "Bearer tenant-admin")).andExpect(status().isBadRequest());
        verifyNoInteractions(update);
    }

    @Test
    void rejectsHugeAttributes() throws Exception {
        mvc.perform(editWith("{\"x\":\"" + "A".repeat(201) + "\"}").header("Authorization", "Bearer tenant-admin"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(update);
    }

    private static MockHttpServletRequestBuilder editWith(String attributes) {
        return put("/companies/{id}/profile", OTHER_COMPANY).contentType(MediaType.APPLICATION_JSON).content(PROFILE.formatted(attributes));
    }
}
