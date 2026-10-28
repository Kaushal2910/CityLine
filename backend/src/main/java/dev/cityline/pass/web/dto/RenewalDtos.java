package dev.cityline.pass.web.dto;

import dev.cityline.pass.domain.Payment;
import dev.cityline.pass.domain.PaymentMethod;
import dev.cityline.pass.domain.PaymentStatus;
import dev.cityline.pass.domain.RenewalApplication;
import dev.cityline.pass.domain.RenewalStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class RenewalDtos {

    private RenewalDtos() {
    }

    public record CreateRenewalRequest(
            @NotNull(message = "Pass type is required") Long passTypeId,
            @NotNull(message = "Route is required") Long routeId,
            @NotNull(message = "Duration is required")
            @Min(value = 1, message = "Minimum duration is 1 month")
            @Max(value = 12, message = "Maximum duration is 12 months") Integer durationMonths,
            Long busPassId,
            @Size(max = 160) String documentName,
            @Size(max = 24) String contactPhone,
            @Size(max = 400) String passengerNote
    ) {
    }

    public record DecisionRequest(
            @NotNull(message = "Decision is required") Boolean approve,
            @Size(max = 400, message = "Remark is too long") String remark
    ) {
    }

    public record PaymentRequest(
            @NotNull(message = "Payment method is required") PaymentMethod method
    ) {
    }

    public record RenewalDto(
            Long id,
            String reference,
            RenewalStatus status,
            String statusLabel,
            AuthDtos.UserDto applicant,
            String passNumber,
            CatalogDtos.PassTypeDto passType,
            CatalogDtos.RouteDto route,
            int durationMonths,
            String durationLabel,
            BigDecimal baseFare,
            BigDecimal concessionAmount,
            BigDecimal processingFee,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            String documentName,
            String contactPhone,
            String passengerNote,
            String decisionRemark,
            String decidedBy,
            Instant createdAt,
            Instant decidedAt,
            Instant paidAt,
            boolean canPay,
            boolean canCancel,
            PaymentDto payment
    ) {
        public static RenewalDto from(RenewalApplication r, Payment payment) {
            String durationLabel = r.getDurationMonths() + (r.getDurationMonths() == 1 ? " month" : " months");
            boolean canPay = r.getStatus() == RenewalStatus.APPROVED;
            boolean canCancel = r.getStatus() == RenewalStatus.PENDING_REVIEW;
            return new RenewalDto(
                    r.getId(),
                    r.getReference(),
                    r.getStatus(),
                    switch (r.getStatus()) {
                        case PENDING_REVIEW -> "In verification";
                        case APPROVED -> "Ready to pay";
                        case COMPLETED -> "Pass issued";
                        case REJECTED -> "Declined";
                        case CANCELLED -> "Withdrawn";
                        case EXPIRED -> "Payment window closed";
                    },
                    AuthDtos.UserDto.from(r.getUser()),
                    r.getBusPass() == null ? null : r.getBusPass().getPassNumber(),
                    CatalogDtos.PassTypeDto.from(r.getPassType()),
                    CatalogDtos.RouteDto.from(r.getRoute()),
                    r.getDurationMonths(),
                    durationLabel,
                    r.getBaseFare(),
                    r.getConcessionAmount(),
                    r.getProcessingFee(),
                    r.getTaxAmount(),
                    r.getTotalAmount(),
                    r.getDocumentName(),
                    r.getContactPhone(),
                    r.getPassengerNote(),
                    r.getDecisionRemark(),
                    r.getDecidedBy() == null ? null : r.getDecidedBy().getFullName(),
                    r.getCreatedAt(),
                    r.getDecidedAt(),
                    r.getPaidAt(),
                    canPay,
                    canCancel,
                    payment == null ? null : PaymentDto.from(payment)
            );
        }
    }

    public record PaymentDto(
            Long id,
            String reference,
            BigDecimal amount,
            PaymentMethod method,
            PaymentStatus status,
            String gatewayReference,
            Instant paidAt,
            String renewalReference
    ) {
        public static PaymentDto from(Payment p) {
            return new PaymentDto(
                    p.getId(),
                    p.getReference(),
                    p.getAmount(),
                    p.getMethod(),
                    p.getStatus(),
                    p.getGatewayReference(),
                    p.getPaidAt(),
                    p.getRenewal().getReference()
            );
        }
    }

    public record ReceiptDto(
            PaymentDto payment,
            String passNumber,
            Instant issuedAt
    ) {
    }
}
