package com.compliance.engine.domain.port.out;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.Tracking;

import java.util.List;
import java.util.UUID;

/** Anotaciones de cada empresa sobre sus obligaciones. Siempre con tenant, para que no haya fugas entre clientes. */
public interface Trackings {

    List<Tracking> find(TenantId tenantId, UUID companyId);

    /** Guarda la anotación; si ya había una para esa obligación y periodo, la sustituye. */
    void save(TenantId tenantId, UUID companyId, Tracking tracking);
}
