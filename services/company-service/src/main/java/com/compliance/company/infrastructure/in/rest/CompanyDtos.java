package com.compliance.company.infrastructure.in.rest;

import com.compliance.company.domain.model.Company;
import com.compliance.company.domain.model.CompanyProfile;
import com.compliance.company.domain.model.LegalForm;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

/** Contratos HTTP de company-service. Se mantienen separados del dominio para poder versionar la API. */
final class CompanyDtos {

    private CompanyDtos() {
    }

    record ProfileDto(
            @NotNull LegalForm legalForm,
            @NotBlank @Pattern(regexp = "[A-Z0-9-]{1,60}", message = "código de sector no válido") String sectorPack,
            @Size(max = 10) String cnae,
            @NotBlank @Pattern(regexp = "ES(-[A-Z]{2})?", message = "código de comunidad no válido") String regionCode,
            @NotBlank @Pattern(regexp = "\\d{5}", message = "código INE de 5 dígitos") String municipalityCode,
            @Min(0) @Max(100_000) int employees,
            @Size(max = 50, message = "demasiados atributos") Map<String, Object> attributes) {

        private static final java.util.regex.Pattern ATTRIBUTE_KEY = java.util.regex.Pattern.compile("[a-z][a-z0-9_]{0,59}");
        private static final int MAX_TEXT = 200;

        /**
         * Los atributos son libres (cada sector tiene los suyos) pero solo admiten valores simples y cortos:
         * así nadie usa el JSONB para guardar megas de datos o estructuras que el motor no sabe evaluar.
         */
        @JsonIgnore
        @AssertTrue(message = "atributos no válidos: solo sí/no, números o textos cortos")
        boolean isAttributesSimple() {
            return attributes == null || attributes.entrySet().stream()
                    .allMatch(e -> ATTRIBUTE_KEY.matcher(e.getKey()).matches() && isSimple(e.getValue()));
        }

        private static boolean isSimple(Object value) {
            return value instanceof Boolean || value instanceof Number
                    || (value instanceof String text && text.length() <= MAX_TEXT);
        }

        CompanyProfile toDomain() {
            return new CompanyProfile(legalForm, sectorPack, cnae, regionCode, municipalityCode, employees, attributes);
        }

        static ProfileDto from(CompanyProfile p) {
            return new ProfileDto(p.legalForm(), p.sectorPack(), p.cnae(), p.regionCode(),
                    p.municipalityCode(), p.employees(), p.attributes());
        }
    }

    record RegisterCompanyRequest(@NotBlank @Size(max = 20) String taxId, @NotBlank @Size(max = 200) String legalName,
                                  @Valid @NotNull ProfileDto profile) {
    }

    record CompanyResponse(UUID id, String taxId, String legalName, ProfileDto profile, LocalDate registeredOn) {

        static CompanyResponse from(Company c) {
            return new CompanyResponse(c.id(), c.taxId(), c.legalName(), ProfileDto.from(c.profile()),
                    c.registeredOn());
        }
    }
}
