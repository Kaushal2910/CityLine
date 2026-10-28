package dev.cityline.pass.domain;

public enum RenewalStatus {
    /** Submitted, waiting for a clerk to verify concession documents. */
    PENDING_REVIEW,
    /** Verified and approved, waiting for the passenger to pay. */
    APPROVED,
    /** Paid and the pass has been issued. */
    COMPLETED,
    REJECTED,
    CANCELLED,
    /** Approved but never paid inside the payment window. */
    EXPIRED
}
