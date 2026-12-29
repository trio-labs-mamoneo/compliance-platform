package com.compliance.security;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.autoconfigure.security.oauth2.resource.servlet.OAuth2ResourceServerAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Seguridad por defecto de los microservicios: resource server stateless que valida el JWT de Keycloak.
 * La URL del emisor se configura con {@code spring.security.oauth2.resourceserver.jwt.issuer-uri}.
 * Un servicio puede sustituir la cadena declarando su propio {@link SecurityFilterChain}.
 */
@AutoConfiguration(before = {SecurityAutoConfiguration.class, OAuth2ResourceServerAutoConfiguration.class})
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@EnableMethodSecurity
public class PlatformSecurityAutoConfiguration {

    private static final String[] PUBLIC_PATHS = {
            "/actuator/health/**", "/actuator/info", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html"
    };
    /** Segunda barrera: aunque un controlador de administración olvide su @PreAuthorize, la ruta sigue cerrada. */
    private static final String[] ADMIN_PATHS = {"/admin/**", "/api/admin/**"};

    @Bean
    @ConditionalOnMissingBean
    KeycloakJwtConverter keycloakJwtConverter() {
        return new KeycloakJwtConverter();
    }

    @Bean
    @ConditionalOnMissingBean
    CurrentTenant currentTenant() {
        return new CurrentTenant();
    }

    @Bean
    @ConditionalOnMissingBean(SecurityFilterChain.class)
    SecurityFilterChain platformSecurityFilterChain(HttpSecurity http, KeycloakJwtConverter converter) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)   // API stateless con JWT: no hay cookies de sesión que proteger
                .cors(Customizer.withDefaults())         // usa el CorsConfigurationSource si el servicio define uno (gateway)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_PATHS).permitAll()
                        .requestMatchers(ADMIN_PATHS).hasRole(Roles.PLATFORM_ADMIN)
                        // Un token válido pero sin rol de la plataforma no entra en ningún sitio.
                        .anyRequest().hasAnyRole(Roles.PLATFORM_ADMIN, Roles.TENANT_ADMIN, Roles.TENANT_USER,
                                Roles.PARTNER_PROFESSIONAL))
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(converter)))
                .build();
    }
}
