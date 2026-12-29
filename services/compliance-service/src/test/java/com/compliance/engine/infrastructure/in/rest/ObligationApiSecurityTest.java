package com.compliance.engine.infrastructure.in.rest;

import com.compliance.common.domain.TenantId;
import com.compliance.common.web.CommonWebAutoConfiguration;
import com.compliance.engine.domain.model.Obligation.Status;
import com.compliance.engine.domain.model.Tracking;
import com.compliance.engine.domain.port.in.EvaluateObligationsUseCase;
import com.compliance.engine.domain.port.in.ManageCustomObligationsUseCase;
import com.compliance.engine.domain.port.in.TrackObligationUseCase;
import com.compliance.engine.domain.port.in.TrackObligationUseCase.TrackObligationCommand;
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

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Quién puede ver y anotar obligaciones. Cada caso es un ataque que tiene que seguir fallando. */
@WebMvcTest({ObligationController.class, CustomObligationController.class, AdminObligationController.class})
@ImportAutoConfiguration({PlatformSecurityAutoConfiguration.class, CommonWebAutoConfiguration.class})
class ObligationApiSecurityTest {

    private static final TenantId TENANT = new TenantId(UUID.randomUUID());
    private static final UUID COMPANY = UUID.randomUUID();

    @Autowired MockMvc mvc;
    @MockitoBean JwtDecoder decoder;
    @MockitoBean EvaluateObligationsUseCase evaluate;
    @MockitoBean TrackObligationUseCase track;
    @MockitoBean ManageCustomObligationsUseCase custom;

    /** El "token" de cada prueba es el nombre de su rol. */
    @BeforeEach
    void tokens() {
        when(decoder.decode(any())).thenAnswer(call -> Jwt.withTokenValue(call.getArgument(0))
                .header("alg", "RS256")
                .claim("preferred_username", "lucia@tallerruiz.test")
                .claim("tenant_id", TENANT.toString())
                .claim("realm_access", Map.of("roles", List.of(call.<String>getArgument(0))))
                .build());
    }

    @ParameterizedTest
    @ValueSource(strings = {"tenant-admin", "tenant-user", "partner-professional", "sin-rol"})
    void onlyThePlatformReadsAnyClient(String role) throws Exception {
        mvc.perform(get("/admin/companies/{id}/obligations", COMPANY).header("Authorization", "Bearer " + role))
                .andExpect(status().isForbidden());
        verifyNoInteractions(evaluate);
    }

    @ParameterizedTest
    @ValueSource(strings = {"tenant-user", "platform-admin", "partner-professional", "sin-rol"})
    void onlyTheCompanyAdminWrites(String role) throws Exception {
        String auth = "Bearer " + role;
        mvc.perform(put("/companies/{id}/obligations/AEAT_303/tracking", COMPANY).header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content("{\"periodKey\":\"2026-Q4\",\"status\":\"DONE\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/companies/{id}/obligations/custom", COMPANY).header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\",\"firstDate\":\"2027-01-01\",\"repeat\":\"ONCE\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/companies/{id}/obligations/custom/PROPIA_1", COMPANY).header("Authorization", auth))
                .andExpect(status().isForbidden());
        verifyNoInteractions(track, custom);
    }

    @Test
    void tenantAndAuthorComeFromTheTokenNotFromTheBody() throws Exception {
        mvc.perform(put("/companies/{id}/obligations/AEAT_303/tracking", COMPANY).header("Authorization", "Bearer tenant-admin")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periodKey\":\"2026-Q4\",\"status\":\"DONE\",\"updatedBy\":\"otro\",\"tenantId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isNoContent());

        verify(track).track(new TrackObligationCommand(TENANT, COMPANY, "AEAT_303", "2026-Q4",
                new Tracking.Change(Status.DONE, null, null, null), "lucia@tallerruiz.test"));
    }
}
