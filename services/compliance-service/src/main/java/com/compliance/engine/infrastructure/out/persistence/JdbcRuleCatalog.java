package com.compliance.engine.infrastructure.out.persistence;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.*;
import com.compliance.engine.domain.port.out.RuleCatalog;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.sql.Array;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.*;

/**
 * Adaptador del catálogo de reglas sobre PostgreSQL con JdbcClient.
 * Se usa SQL en lugar de JPA porque el modelo se apoya en tipos de Postgres (daterange, jsonb, text[])
 * que JPA no mapea bien, y las consultas quedan más claras así.
 */
@Component
class JdbcRuleCatalog implements RuleCatalog {

    private static final TypeReference<Map<String, Object>> JSON_MAP = new TypeReference<>() { };

    private static final String FIND_PACK = """
            select p.*, exists(select 1 from rule r where r.pack_code = p.code and r.scope = 'MUNICIPAL') as has_municipal
            from sector_pack p where p.code = :code""";

    private static final String ACTIVE_VERSIONS = """
            select r.code, r.pack_code, r.scope, r.authority, r.title, r.tenant_id, r.notes,
                   v.id, lower(v.validity) as valid_from, upper(v.validity) as valid_to,
                   v.periodicity, v.condition::text as condition, v.schedule::text as schedule, v.legal_ref
            from rule r
            join rule_version v on v.rule_id = r.id
            left join tenant_rule_override o on o.rule_id = r.id and o.tenant_id = :tenant
            where ((r.tenant_id is null and r.pack_code in (:packs)) or r.tenant_id = :tenant)
              and v.validity && daterange(cast(:from as date), cast(:to as date), '[]')
              and coalesce(o.enabled, true)""";

    private static final String UPSERT_PACK = """
            insert into sector_pack(code, name, pack_version, extends_codes, covered_municipalities, attribute_schema)
            values (:code, :name, :version, cast(:extends as text[]), cast(:municipalities as text[]), cast(:schema as jsonb))
            on conflict (code) do update set name = excluded.name, pack_version = excluded.pack_version,
                extends_codes = excluded.extends_codes, covered_municipalities = excluded.covered_municipalities,
                attribute_schema = excluded.attribute_schema, imported_at = now()""";

    private static final String UPSERT_RULE = """
            insert into rule(code, pack_code, tenant_id, scope, authority, title, notes)
            values (:code, :pack, :tenant, :scope, :authority, :title, :notes)
            on conflict (code, tenant_id) do update set pack_code = excluded.pack_code, scope = excluded.scope,
                authority = excluded.authority, title = excluded.title, notes = excluded.notes
            returning id""";

    /** Una versión con la misma fecha de inicio se actualiza; nunca se borra (el histórico es la prueba legal). */
    private static final String UPDATE_VERSION = """
            update rule_version set validity = daterange(cast(:from as date), cast(:to as date)), periodicity = :periodicity,
                condition = cast(:condition as jsonb), schedule = cast(:schedule as jsonb), legal_ref = :legalRef
            where rule_id = :ruleId and lower(validity) = cast(:from as date)""";

    private static final String INSERT_VERSION = """
            insert into rule_version(rule_id, validity, periodicity, condition, schedule, legal_ref)
            values (:ruleId, daterange(cast(:from as date), cast(:to as date)), :periodicity, cast(:condition as jsonb), cast(:schedule as jsonb), :legalRef)""";

    private final JdbcClient jdbc;
    private final ObjectMapper json;

    JdbcRuleCatalog(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public Optional<SectorPack> findPack(String code) {
        return jdbc.sql(FIND_PACK).param("code", code).query((rs, n) -> toPack(rs)).optional();
    }

    @Override
    public List<RuleVersion> activeVersions(Collection<String> packCodes, TenantId tenantId, DateRange range) {
        if (packCodes.isEmpty()) {
            return List.of();
        }
        return jdbc.sql(ACTIVE_VERSIONS)
                .param("packs", packCodes)
                .param("tenant", tenantId.value())
                .param("from", range.from())
                .param("to", range.to())
                .query((rs, n) -> toVersion(rs))
                .list();
    }

    @Override
    public void savePack(SectorPack pack, List<RuleVersion> versions) {
        jdbc.sql(UPSERT_PACK)
                .param("code", pack.code())
                .param("name", pack.name())
                .param("version", pack.version())
                .param("extends", pack.extendsCodes().toArray(String[]::new))
                .param("municipalities", pack.coveredMunicipalities().toArray(String[]::new))
                .param("schema", write(pack.attributeSchema()))
                .update();
        versions.forEach(this::saveVersion);
    }

    @Override
    public void saveCustomRule(RuleVersion version) {
        saveVersion(version);
    }

    @Override
    public int countCustomRules(TenantId tenantId) {
        return jdbc.sql("select count(*) from rule where tenant_id = :tenant")
                .param("tenant", tenantId.value())
                .query(Integer.class).single();
    }

    @Override
    public boolean deleteCustomRule(TenantId tenantId, String ruleCode) {
        return jdbc.sql("delete from rule where code = :code and tenant_id = :tenant")
                .param("code", ruleCode)
                .param("tenant", tenantId.value())
                .update() > 0;
    }

    private void saveVersion(RuleVersion version) {
        Rule rule = version.rule();
        long ruleId = jdbc.sql(UPSERT_RULE)
                .param("code", rule.code())
                .param("pack", rule.packCode())
                .param("tenant", rule.tenantId() == null ? null : rule.tenantId().value())
                .param("scope", rule.scope().name())
                .param("authority", rule.authority())
                .param("title", rule.title())
                .param("notes", rule.notes())
                .query(Long.class).single();

        // HashMap porque validTo y legalRef pueden ser null (Map.of no admite nulls).
        Map<String, Object> params = new HashMap<>();
        params.put("ruleId", ruleId);
        params.put("from", version.validFrom());
        params.put("to", version.validTo());            // null = vigente sin fecha de fin
        params.put("periodicity", version.periodicity().name());
        params.put("condition", write(version.condition().toJson()));
        params.put("schedule", write(version.schedule()));
        params.put("legalRef", version.legalRef());
        boolean updated = jdbc.sql(UPDATE_VERSION).params(params).update() > 0;
        if (!updated) {
            jdbc.sql(INSERT_VERSION).params(params).update();
        }
    }

    private SectorPack toPack(ResultSet rs) throws SQLException {
        return new SectorPack(
                rs.getString("code"),
                rs.getString("name"),
                rs.getString("pack_version"),
                List.of(strings(rs.getArray("extends_codes"))),
                Set.of(strings(rs.getArray("covered_municipalities"))),
                read(rs.getString("attribute_schema"), JSON_MAP),
                rs.getBoolean("has_municipal"));
    }

    private RuleVersion toVersion(ResultSet rs) throws SQLException {
        String tenant = rs.getString("tenant_id");
        Rule rule = new Rule(rs.getString("code"), rs.getString("pack_code"),
                Rule.Scope.valueOf(rs.getString("scope")), rs.getString("authority"), rs.getString("title"),
                tenant == null ? null : TenantId.of(tenant), rs.getString("notes"));
        return new RuleVersion(
                rs.getLong("id"),
                rule,
                rs.getDate("valid_from").toLocalDate(),
                toLocalDate(rs.getDate("valid_to")),
                Periodicity.valueOf(rs.getString("periodicity")),
                Condition.parse(read(rs.getString("condition"), JSON_MAP)),
                read(rs.getString("schedule"), Schedule.class),
                rs.getString("legal_ref"));
    }

    /** Un rango abierto devuelve upper() = null: en el dominio significa "sin fecha de fin". */
    private static LocalDate toLocalDate(Date date) {
        return date == null ? null : date.toLocalDate();
    }

    private static String[] strings(Array array) throws SQLException {
        return array == null ? new String[0] : (String[]) array.getArray();
    }

    private String write(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar a JSON", e);
        }
    }

    private <T> T read(String raw, Class<T> type) {
        try {
            return json.readValue(raw, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("JSON no válido en la base de datos", e);
        }
    }

    private <T> T read(String raw, TypeReference<T> type) {
        try {
            return json.readValue(raw, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("JSON no válido en la base de datos", e);
        }
    }
}
