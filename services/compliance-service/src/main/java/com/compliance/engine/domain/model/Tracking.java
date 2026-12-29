package com.compliance.engine.domain.model;

import com.compliance.common.domain.DomainException;

import java.time.LocalDate;

/**
 * Lo que la empresa anota sobre una obligación concreta: si la está preparando, si ya la presentó
 * (cuándo y con qué justificante) o cuándo caduca el documento. El motor calcula la obligación;
 * esto es lo único que se guarda de ella.
 *
 * @param periodKey periodo al que se refiere ("2026-Q4", "ONGOING"…), igual que en {@link Obligation}
 * @param expiresOn fecha de caducidad; solo en los documentos ({@link Periodicity#ON_EXPIRY})
 * @param updatedBy usuario que hizo la anotación, tomado siempre de su token
 */
public record Tracking(String ruleCode, String periodKey, Obligation.Status status, LocalDate expiresOn,
                       LocalDate doneOn, String reference, String updatedBy) {

    /**
     * Comprueba que la anotación tiene sentido para esa obligación y la crea.
     * Los estados OVERDUE y NOT_COVERED los calcula el motor, así que nadie puede ponerlos a mano.
     */
    public static Tracking of(Obligation obligation, Change change, String user, LocalDate today) {
        if (obligation.status() == Obligation.Status.NOT_COVERED) {
            throw new DomainException("NOT_TRACKABLE", "Esta obligación es un aviso y no se puede marcar");
        }
        return obligation.periodicity() == Periodicity.ON_EXPIRY
                ? expiry(obligation, change, user)
                : progress(obligation, change, user, today);
    }

    private static Tracking expiry(Obligation obligation, Change change, String user) {
        if (change.expiresOn() == null || !DateRange.isSupported(change.expiresOn())) {
            throw new DomainException("INVALID_DATE", "Indica una fecha de caducidad válida");
        }
        return new Tracking(obligation.ruleCode(), obligation.periodKey(), Obligation.Status.PENDING,
                change.expiresOn(), null, change.reference(), user);
    }

    private static Tracking progress(Obligation obligation, Change change, String user, LocalDate today) {
        LocalDate doneOn = switch (change.status()) {
            case DONE -> change.doneOn() == null ? today : change.doneOn();
            case PENDING, IN_PROGRESS -> null;
            default -> throw new DomainException("INVALID_STATUS", "Ese estado no se puede poner a mano");
        };
        if (doneOn != null && (doneOn.isAfter(today) || !DateRange.isSupported(doneOn))) {
            throw new DomainException("INVALID_DATE", "La fecha de presentación no puede ser futura");
        }
        return new Tracking(obligation.ruleCode(), obligation.periodKey(), change.status(), null, doneOn,
                doneOn == null ? null : change.reference(), user);
    }

    /** Lo que pide el usuario, todavía sin comprobar. */
    public record Change(Obligation.Status status, LocalDate expiresOn, LocalDate doneOn, String reference) {

        public Change {
            status = status == null ? Obligation.Status.PENDING : status;
            reference = reference == null || reference.isBlank() ? null : reference.strip();
        }
    }
}
