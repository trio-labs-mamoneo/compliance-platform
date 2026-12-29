package com.compliance.engine.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.Tracking;

import java.util.UUID;

/**
 * La empresa anota en qué punto está una obligación: en preparación, presentada (con su justificante)
 * o cuándo caduca el documento. Solo admite obligaciones que el motor calcula para esa empresa.
 */
public interface TrackObligationUseCase {

    void track(TrackObligationCommand command);

    /** {@code user} sale del token: queda como prueba de quién hizo la anotación. */
    record TrackObligationCommand(TenantId tenantId, UUID companyId, String ruleCode, String periodKey,
                                  Tracking.Change change, String user) {
    }
}
