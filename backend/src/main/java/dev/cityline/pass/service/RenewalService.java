package dev.cityline.pass.service;

import dev.cityline.pass.common.ApiException;
import dev.cityline.pass.common.PageResponse;
import dev.cityline.pass.domain.BusPass;
import dev.cityline.pass.domain.NotificationType;
import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Payment;
import dev.cityline.pass.domain.PaymentStatus;
import dev.cityline.pass.domain.RenewalApplication;
import dev.cityline.pass.domain.RenewalStatus;
import dev.cityline.pass.domain.Role;
import dev.cityline.pass.domain.Route;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.PassTypeRepository;
import dev.cityline.pass.repo.PaymentRepository;
import dev.cityline.pass.repo.RenewalApplicationRepository;
import dev.cityline.pass.repo.RouteRepository;
import dev.cityline.pass.repo.UserRepository;
import dev.cityline.pass.web.dto.CatalogDtos.FareQuoteDto;
import dev.cityline.pass.web.dto.RenewalDtos.CreateRenewalRequest;
import dev.cityline.pass.web.dto.RenewalDtos.DecisionRequest;
import dev.cityline.pass.web.dto.RenewalDtos.PaymentRequest;
import dev.cityline.pass.web.dto.RenewalDtos.ReceiptDto;
import dev.cityline.pass.web.dto.RenewalDtos.RenewalDto;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class RenewalService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMM yyyy");
    private static final long PAYMENT_WINDOW_DAYS = 7;

    private final RenewalApplicationRepository renewalRepository;
    private final PassTypeRepository passTypeRepository;
    private final RouteRepository routeRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final PassService passService;
    private final FareService fareService;
    private final NotificationService notificationService;

    public RenewalService(RenewalApplicationRepository renewalRepository,
                          PassTypeRepository passTypeRepository,
                          RouteRepository routeRepository,
                          PaymentRepository paymentRepository,
                          UserRepository userRepository,
                          PassService passService,
                          FareService fareService,
                          NotificationService notificationService) {
        this.renewalRepository = renewalRepository;
        this.passTypeRepository = passTypeRepository;
        this.routeRepository = routeRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.passService = passService;
        this.fareService = fareService;
        this.notificationService = notificationService;
    }

    @Transactional
    public RenewalDto create(User user, CreateRenewalRequest request) {
        PassType passType = passTypeRepository.findById(request.passTypeId())
                .filter(PassType::isActive)
                .orElseThrow(() -> ApiException.badRequest("That pass type is not available."));
        Route route = routeRepository.findById(request.routeId())
                .filter(Route::isActive)
                .orElseThrow(() -> ApiException.badRequest("That route is not in service."));

        List<Integer> allowed = fareService.durations();
        if (!allowed.contains(request.durationMonths())) {
            throw ApiException.badRequest("Choose a validity of " + humanJoin(allowed) + " months.");
        }

        BusPass existing = null;
        if (request.busPassId() != null) {
            existing = passService.findForHolder(user, request.busPassId());
            boolean inFlight = renewalRepository.existsByUserAndBusPassAndStatusIn(
                    user, existing, List.of(RenewalStatus.PENDING_REVIEW, RenewalStatus.APPROVED));
            if (inFlight) {
                throw ApiException.conflict("A renewal for this pass is already in progress.");
            }
        }

        if (passType.isRequiresVerification()
                && (request.documentName() == null || request.documentName().isBlank())) {
            throw ApiException.badRequest("Tell us which supporting document you will present for verification.");
        }

        FareQuoteDto quote = fareService.quote(passType, route, request.durationMonths());

        RenewalApplication application = new RenewalApplication();
        application.setReference(nextReference());
        application.setUser(user);
        application.setBusPass(existing);
        application.setPassType(passType);
        application.setRoute(route);
        application.setDurationMonths(request.durationMonths());
        application.setBaseFare(quote.baseFare());
        application.setConcessionAmount(quote.concessionAmount());
        application.setProcessingFee(quote.processingFee());
        application.setTaxAmount(quote.taxAmount());
        application.setTotalAmount(quote.totalAmount());
        application.setDocumentName(request.documentName());
        application.setContactPhone(request.contactPhone());
        application.setPassengerNote(request.passengerNote());

        boolean autoApprove = !passType.isRequiresVerification();
        application.setStatus(autoApprove ? RenewalStatus.APPROVED : RenewalStatus.PENDING_REVIEW);
        if (autoApprove) {
            application.setDecidedAt(Instant.now());
            application.setDecisionRemark("Auto-approved: no concession documents required.");
        }
        renewalRepository.save(application);

        if (autoApprove) {
            notificationService.push(user,
                    "Renewal approved — one step left",
                    "Application %s was approved instantly. Pay ₹%s to activate your new term."
                            .formatted(application.getReference(), money(quote.totalAmount())),
                    NotificationType.SUCCESS,
                    "/applications/" + application.getId());
        } else {
            notificationService.push(user,
                    "Application received",
                    "We are verifying your %s. Reference %s."
                            .formatted(passType.getName(), application.getReference()),
                    NotificationType.INFO,
                    "/applications/" + application.getId());
            notifyClerks(application);
        }

        return RenewalDto.from(application, null);
    }

    @Transactional
    public List<RenewalDto> listMine(User user) {
        expireStale();
        return renewalRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public RenewalDto getMine(User user, Long id) {
        RenewalApplication application = renewalRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> ApiException.notFound("That application could not be found."));
        return toDto(application);
    }

    @Transactional
    public RenewalDto cancel(User user, Long id) {
        RenewalApplication application = renewalRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> ApiException.notFound("That application could not be found."));
        if (application.getStatus() != RenewalStatus.PENDING_REVIEW) {
            throw ApiException.conflict("Only applications still in verification can be withdrawn.");
        }
        application.setStatus(RenewalStatus.CANCELLED);
        application.setDecidedAt(Instant.now());
        application.setDecisionRemark("Withdrawn by the applicant.");
        renewalRepository.save(application);
        return toDto(application);
    }

    @Transactional
    public ReceiptDto pay(User user, Long id, PaymentRequest request) {
        RenewalApplication application = renewalRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> ApiException.notFound("That application could not be found."));
        if (application.getStatus() == RenewalStatus.COMPLETED) {
            Payment existing = paymentRepository.findByRenewalId(application.getId()).orElse(null);
            return new ReceiptDto(existing == null ? null : dev.cityline.pass.web.dto.RenewalDtos.PaymentDto.from(existing),
                    application.getBusPass() == null ? null : application.getBusPass().getPassNumber(),
                    application.getPaidAt());
        }
        if (application.getStatus() != RenewalStatus.APPROVED) {
            throw ApiException.conflict("This application is not ready for payment.");
        }

        BusPass issued = passService.issue(user, application.getPassType(), application.getRoute(),
                application.getBusPass(), application.getDurationMonths());

        Payment payment = new Payment();
        payment.setReference(nextPaymentReference());
        payment.setRenewal(application);
        payment.setAmount(application.getTotalAmount());
        payment.setMethod(request.method());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setGatewayReference("GW-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT));
        paymentRepository.save(payment);

        application.setStatus(RenewalStatus.COMPLETED);
        application.setBusPass(issued);
        application.setPaidAt(Instant.now());
        renewalRepository.save(application);

        notificationService.push(user,
                "Pass renewed",
                "Pass %s is valid until %s. Your digital pass is ready to show."
                        .formatted(issued.getPassNumber(), issued.getValidTo().format(DATE)),
                NotificationType.SUCCESS,
                "/passes/" + issued.getId());

        return new ReceiptDto(dev.cityline.pass.web.dto.RenewalDtos.PaymentDto.from(payment),
                issued.getPassNumber(), application.getPaidAt());
    }

    @Transactional
    public RenewalDto decide(User clerk, Long id, DecisionRequest request) {
        RenewalApplication application = renewalRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("That application could not be found."));
        if (application.getUser().getId().equals(clerk.getId())) {
            throw ApiException.forbidden("You cannot review your own application.");
        }
        if (application.getStatus() != RenewalStatus.PENDING_REVIEW) {
            throw ApiException.conflict("This application has already been decided.");
        }
        String remark = request.remark() == null ? "" : request.remark().trim();
        if (!request.approve() && remark.length() < 5) {
            throw ApiException.badRequest("Add a short reason so the applicant knows what to fix.");
        }

        application.setStatus(request.approve() ? RenewalStatus.APPROVED : RenewalStatus.REJECTED);
        application.setDecidedBy(clerk);
        application.setDecidedAt(Instant.now());
        application.setDecisionRemark(remark.isEmpty()
                ? "Documents verified against the concession criteria."
                : remark);
        renewalRepository.save(application);

        if (request.approve()) {
            notificationService.push(application.getUser(),
                    "Documents verified",
                    "Application %s is approved. Pay ₹%s within %d days to activate it."
                            .formatted(application.getReference(),
                                    money(application.getTotalAmount()), PAYMENT_WINDOW_DAYS),
                    NotificationType.SUCCESS,
                    "/applications/" + application.getId());
        } else {
            notificationService.push(application.getUser(),
                    "Application needs attention",
                    "We could not approve %s. %s".formatted(application.getReference(), remark),
                    NotificationType.WARNING,
                    "/applications/" + application.getId());
        }
        return toDto(application);
    }

    @Transactional
    public PageResponse<RenewalDto> queue(RenewalStatus status, Long passTypeId, String query, int page, int size) {
        expireStale();
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        boolean pendingFirst = status == null || status == RenewalStatus.PENDING_REVIEW;
        Sort sort = Sort.by(pendingFirst ? Sort.Direction.ASC : Sort.Direction.DESC, "createdAt");

        Specification<RenewalApplication> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (passTypeId != null) {
                predicates.add(cb.equal(root.get("passType").get("id"), passTypeId));
            }
            if (query != null && !query.isBlank()) {
                String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
                Path<User> holder = root.get("user");
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("reference")), like),
                        cb.like(cb.lower(holder.get("fullName")), like),
                        cb.like(cb.lower(holder.get("email")), like),
                        cb.like(cb.lower(holder.get("phone")), like)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<RenewalApplication> result = renewalRepository.findAll(spec, PageRequest.of(safePage, safeSize, sort));
        return PageResponse.of(result, this::toDto);
    }

    @Transactional
    public RenewalDto getForStaff(Long id) {
        return toDto(renewalRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("That application could not be found.")));
    }

    @Transactional
    public Map<String, Long> counts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        long total = 0;
        for (RenewalStatus status : RenewalStatus.values()) {
            long count = renewalRepository.countByStatus(status);
            counts.put(status.name(), count);
            total += count;
        }
        counts.put("ALL", total);
        return counts;
    }

    private void expireStale() {
        Instant cutoff = Instant.now().minus(Duration.ofDays(PAYMENT_WINDOW_DAYS));
        List<RenewalApplication> stale = renewalRepository
                .findByStatusAndDecidedAtBefore(RenewalStatus.APPROVED, cutoff);
        if (stale.isEmpty()) {
            return;
        }
        stale.forEach(application -> application.setStatus(RenewalStatus.EXPIRED));
        renewalRepository.saveAll(stale);
    }

    private RenewalDto toDto(RenewalApplication application) {
        Payment payment = paymentRepository.findByRenewalId(application.getId()).orElse(null);
        return RenewalDto.from(application, payment);
    }

    private void notifyClerks(RenewalApplication application) {
        userRepository.findByRoleAndActiveTrue(Role.CLERK).stream().limit(3).forEach(clerk ->
                notificationService.push(clerk,
                        "New application to verify",
                        "%s · %s · %s".formatted(application.getUser().getFullName(),
                                application.getPassType().getName(), application.getReference()),
                        NotificationType.INFO,
                        "/console/" + application.getId()));
    }

    private String nextReference() {
        String year = String.valueOf(Year.now().getValue());
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = "RN-%s-%s".formatted(year, randomCode(6));
            if (renewalRepository.findByReference(candidate).isEmpty()) {
                return candidate;
            }
        }
        return "RN-%s-%s".formatted(year, UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
    }

    private String nextPaymentReference() {
        return "PY-%s-%s".formatted(Year.now().getValue(), randomCode(6));
    }

    private static String randomCode(int length) {
        StringBuilder builder = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            builder.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return builder.toString();
    }

    private static String money(java.math.BigDecimal value) {
        return value.setScale(0, java.math.RoundingMode.HALF_UP).toPlainString();
    }

    private static String humanJoin(List<Integer> values) {
        if (values.size() == 1) {
            return String.valueOf(values.get(0));
        }
        return String.join(", ", values.subList(0, values.size() - 1).stream().map(String::valueOf).toList())
                + " or " + values.get(values.size() - 1);
    }
}
