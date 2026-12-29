package com.compliance.engine.infrastructure.out.persistence;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.Obligation;
import com.compliance.engine.domain.model.Tracking;
import com.compliance.engine.domain.port.out.Trackings;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Guarda las anotaciones en {@code obligation_instance}: una fila por empresa, regla y periodo. */
@Component
class JdbcTrackings implements Trackings {

    private static final String FIND = """
            select rule_code, period_key, status, due_date, done_on, reference, updated_by
            from obligation_instance where tenant_id = :tenant and company_id = :company""";

    /** El where del update impide pisar la fila de otro tenant aunque alguien acierte el id de su empresa. */
    private static final String UPSERT = """
            insert into obligation_instance(tenant_id, company_id, rule_code, period_key, status, due_date, done_on, reference, updated_by)
            values (:tenant, :company, :rule, :period, :status, cast(:due as date), cast(:doneOn as date), :reference, :user)
            on conflict (company_id, rule_code, period_key) do update set status = excluded.status, due_date = excluded.due_date,
                done_on = excluded.done_on, reference = excluded.reference, updated_by = excluded.updated_by, updated_at = now()
            where obligation_instance.tenant_id = excluded.tenant_id""";

    private final JdbcClient jdbc;

    JdbcTrackings(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Tracking> find(TenantId tenantId, UUID companyId) {
        return jdbc.sql(FIND)
                .param("tenant", tenantId.value())
                .param("company", companyId)
                .query((rs, n) -> toTracking(rs))
                .list();
    }

    @Override
    public void save(TenantId tenantId, UUID companyId, Tracking tracking) {
        // HashMap porque las fechas y la referencia pueden ser null (Map.of no admite nulls).
        Map<String, Object> params = new HashMap<>();
        params.put("tenant", tenantId.value());
        params.put("company", companyId);
        params.put("rule", tracking.ruleCode());
        params.put("period", tracking.periodKey());
        params.put("status", tracking.status().name());
        params.put("due", tracking.expiresOn());
        params.put("doneOn", tracking.doneOn());
        params.put("reference", tracking.reference());
        params.put("user", tracking.updatedBy());
        jdbc.sql(UPSERT).params(params).update();
    }

    private static Tracking toTracking(ResultSet rs) throws SQLException {
        return new Tracking(rs.getString("rule_code"), rs.getString("period_key"),
                Obligation.Status.valueOf(rs.getString("status")), rs.getObject("due_date", LocalDate.class),
                rs.getObject("done_on", LocalDate.class), rs.getString("reference"), rs.getString("updated_by"));
    }
}
