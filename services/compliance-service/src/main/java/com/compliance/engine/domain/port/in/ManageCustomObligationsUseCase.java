package com.compliance.engine.domain.port.in;

import com.compliance.common.domain.TenantId;
import com.compliance.engine.domain.model.CustomObligation;

/**
 * El cliente añade o quita obligaciones propias de su calendario (revisar la caldera, pagar el seguro del local…).
 * Solo puede borrar las suyas, nunca las de los sector packs.
 */
public interface ManageCustomObligationsUseCase {

    /** Devuelve el código de la regla creada, que sirve para borrarla. */
    String add(TenantId tenantId, CustomObligation obligation);

    void remove(TenantId tenantId, String ruleCode);
}
