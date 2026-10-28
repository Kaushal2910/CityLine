package dev.cityline.pass.config;

import dev.cityline.pass.domain.*;
import dev.cityline.pass.repo.*;
import dev.cityline.pass.service.FareService;
import dev.cityline.pass.web.dto.CatalogDtos.FareQuoteDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.UUID;

/**
 * Seeds a believable operating dataset: a live network, four pass products,
 * passengers with history, and a review queue with work in it.
 */
@Component
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final AppProperties properties;
    private final UserRepository userRepository;
    private final RouteRepository routeRepository;
    private final PassTypeRepository passTypeRepository;
    private final FareConfigRepository fareConfigRepository;
    private final BusPassRepository busPassRepository;
    private final RenewalApplicationRepository renewalRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final FareService fareService;

    private final Random random = new Random(29);
    private int passSequence = 1;

    public DemoDataSeeder(AppProperties properties,
                          UserRepository userRepository,
                          RouteRepository routeRepository,
                          PassTypeRepository passTypeRepository,
                          FareConfigRepository fareConfigRepository,
                          BusPassRepository busPassRepository,
                          RenewalApplicationRepository renewalRepository,
                          PaymentRepository paymentRepository,
                          NotificationRepository notificationRepository,
                          PasswordEncoder passwordEncoder,
                          FareService fareService) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.routeRepository = routeRepository;
        this.passTypeRepository = passTypeRepository;
        this.fareConfigRepository = fareConfigRepository;
        this.busPassRepository = busPassRepository;
        this.renewalRepository = renewalRepository;
        this.paymentRepository = paymentRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.fareService = fareService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!properties.seed().demoData() || userRepository.count() > 0) {
            return;
        }
        log.info("Seeding CityLine demo dataset");

        if (fareConfigRepository.count() == 0) {
            fareConfigRepository.save(new FareConfig());
        }

        List<Route> routes = seedRoutes();
        List<PassType> types = seedPassTypes();
        PassType general = types.get(0);
        PassType student = types.get(1);
        PassType senior = types.get(2);

        User admin = seedUser("Meera Joshi", "admin@cityline.app", "Admin@2026", Role.ADMIN,
                "+91 98220 41120", "Pass Office, Swargate Depot");
        User clerk = seedUser("Sameer Patil", "clerk@cityline.app", "Clerk@2026", Role.CLERK,
                "+91 98220 77341", "Verification Desk 2, Swargate Depot");
        User riya = seedUser("Riya Kulkarni", "rider@cityline.app", "Rider@2026", Role.PASSENGER,
                "+91 98765 40122", "14 Sahyadri Residency, Kothrud, Pune");
        User aditya = seedUser("Aditya Rao", "aditya.rao@example.com", "Rider@2026", Role.PASSENGER,
                "+91 99870 22119", "7 Ashiyana Park, Baner, Pune");
        User fatima = seedUser("Fatima Sheikh", "fatima.sheikh@example.com", "Rider@2026", Role.PASSENGER,
                "+91 90045 88310", "22 Rose Villa, Camp, Pune");

        LocalDate today = LocalDate.now(ZONE);

        BusPass riyaPass = seedPass(riya, student, route(routes, "R-212"),
                today.minusDays(24), today.plusDays(6));
        seedPass(riya, general, route(routes, "R-101"),
                today.minusMonths(15), today.minusMonths(12).plusDays(6));
        BusPass adityaPass = seedPass(aditya, senior, route(routes, "R-147"),
                today.minusMonths(5).minusDays(10), today.plusDays(47));
        seedPass(fatima, general, route(routes, "R-204"),
                today.minusMonths(2), today.plusMonths(10));

        List<RenewalApplication> queueCandidates = new ArrayList<>();

        queueCandidates.add(seedApplication(riya, riyaPass, student, route(routes, "R-212"), 1,
                "College ID card (2026-27)", "Front and back of my college ID are with me at the desk.",
                RenewalStatus.PENDING_REVIEW, today.minusDays(1).atTime(9, 40), null, null, null));
        queueCandidates.add(seedApplication(aditya, adityaPass, senior, route(routes, "R-147"), 6,
                "Senior citizen card", "Renewing early so I do not lose the concessional rate.",
                RenewalStatus.PENDING_REVIEW, today.minusDays(2).atTime(16, 5), null, null, null));
        queueCandidates.add(seedApplication(fatima, null, general, route(routes, "R-204"), 3,
                null, "First time applying for a quarterly pass.",
                RenewalStatus.PENDING_REVIEW, LocalDateTime.now().minusHours(5), null, null, null));

        seedApplication(riya, riyaPass, student, route(routes, "R-212"), 3,
                "College ID card (2025-26)", null,
                RenewalStatus.REJECTED, today.minusDays(9).atTime(11, 20),
                clerk, "The uploaded ID expired in June. Please bring the current card.",
                today.minusDays(8).atTime(10, 0));

        seedApplication(aditya, adityaPass, senior, route(routes, "R-147"), 6,
                "Senior citizen card", "Would like the 6 month term.",
                RenewalStatus.APPROVED, today.minusDays(1).atTime(15, 10),
                clerk, "Verified against the senior citizen register.",
                LocalDateTime.now().minusHours(3));

        // Historical completed terms to give the ledger and charts real shape.
        Object[][] history = {
                {0, 5, 1}, {1, 5, 3}, {2, 4, 1}, {0, 4, 6}, {1, 3, 3}, {2, 3, 1},
                {0, 2, 3}, {1, 2, 12}, {2, 2, 1}, {0, 1, 3}, {1, 1, 1}, {2, 1, 6},
                {0, 0, 3}, {1, 0, 1}
        };
        User[] holders = {riya, aditya, fatima};
        PassType[] holderTypes = {student, senior, general};
        for (Object[] row : history) {
            int holderIndex = (Integer) row[0];
            int monthsAgo = (Integer) row[1];
            int months = (Integer) row[2];
            LocalDate created = today.minusMonths(monthsAgo).withDayOfMonth(3 + random.nextInt(20));
            User holder = holders[holderIndex];
            PassType type = holderTypes[holderIndex];
            Route route = routes.get(random.nextInt(routes.size()));
            seedCompleted(holder, type, route, months, created.atTime(10 + random.nextInt(7), random.nextInt(50)),
                    created.plusDays(1).atTime(12, 0));
        }

        seedNotification(riya, "Your pass expires in 6 days",
                "Renew now to keep travelling without a break. Your new term starts the day after expiry.",
                NotificationType.WARNING, "/renew");
        seedNotification(riya, "Student concession verified",
                "Your college ID was accepted for the 2025-26 academic year.",
                NotificationType.SUCCESS, "/passes");
        seedNotification(clerk, "3 applications waiting",
                "The verification queue has 3 concession applications older than 24 hours.",
                NotificationType.INFO, "/console");
        seedNotification(admin, "Monthly reconciliation ready",
                "Collections for the current month are available in the revenue overview.",
                NotificationType.INFO, "/admin");

        log.info("Seeded {} routes, {} pass types, {} applications",
                routes.size(), types.size(), renewalRepository.count());
    }

    private List<Route> seedRoutes() {
        record RouteSeed(String code, String name, String origin, String destination, String km, int zone, String accent) {
        }
        List<RouteSeed> seeds = List.of(
                new RouteSeed("R-101", "Deccan – Hinjawadi Express", "Deccan Gymkhana", "Hinjawadi Phase 1", "18.4", 3, "forest"),
                new RouteSeed("R-112", "Swargate – Hadapsar Link", "Swargate", "Hadapsar Gadital", "11.2", 2, "brass"),
                new RouteSeed("R-147", "Pimpri – Nigdi Circular", "Pimpri Chowk", "Nigdi Bhakti Shakti", "9.6", 2, "clay"),
                new RouteSeed("R-166", "Katraj – Swargate City", "Katraj Depot", "Swargate", "8.1", 1, "forest"),
                new RouteSeed("R-188", "Kothrud – Koregaon Park", "Kothrud Depot", "Koregaon Park", "13.7", 2, "brass"),
                new RouteSeed("R-204", "Camp – Viman Nagar", "Camp MG Road", "Viman Nagar", "10.9", 2, "clay"),
                new RouteSeed("R-212", "Shivajinagar – Baner", "Shivajinagar ST Stand", "Baner Gaon", "7.4", 1, "forest"),
                new RouteSeed("R-233", "Warje – Deccan Night Service", "Warje Malwadi", "Deccan Gymkhana", "12.3", 2, "brass")
        );
        List<Route> routes = new ArrayList<>();
        for (RouteSeed seed : seeds) {
            Route route = new Route();
            route.setCode(seed.code());
            route.setName(seed.name());
            route.setOrigin(seed.origin());
            route.setDestination(seed.destination());
            route.setDistanceKm(new BigDecimal(seed.km()));
            route.setZone(seed.zone());
            route.setAccent(seed.accent());
            route.setActive(true);
            routes.add(routeRepository.save(route));
        }
        return routes;
    }

    private List<PassType> seedPassTypes() {
        List<PassType> types = new ArrayList<>();
        types.add(passType("GENERAL", "General Season Pass", "Unrestricted travel on any CityLine route for the chosen term.",
                "0.00", false, 0));
        types.add(passType("STUDENT", "Student Concession", "50% concession for students enrolled in a recognised institution.",
                "0.50", true, 1));
        types.add(passType("SENIOR", "Senior Citizen", "60% concession for residents aged 60 and above.",
                "0.60", true, 2));
        types.add(passType("ACCESS", "Accessibility Pass", "75% concession for passengers with a valid disability certificate.",
                "0.75", true, 3));
        return types;
    }

    private PassType passType(String code, String name, String description, String concession,
                              boolean verification, int order) {
        PassType type = new PassType();
        type.setCode(code);
        type.setName(name);
        type.setDescription(description);
        type.setConcessionPercent(new BigDecimal(concession));
        type.setRequiresVerification(verification);
        type.setDisplayOrder(order);
        type.setActive(true);
        return passTypeRepository.save(type);
    }

    private User seedUser(String name, String email, String password, Role role, String phone, String address) {
        User user = new User();
        user.setFullName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        user.setPhone(phone);
        user.setAddress(address);
        user.setDateOfBirth(role == Role.PASSENGER ? LocalDate.of(2003, 7, 18) : LocalDate.of(1988, 2, 11));
        return userRepository.save(user);
    }

    private BusPass seedPass(User holder, PassType type, Route route, LocalDate from, LocalDate to) {
        BusPass pass = new BusPass();
        pass.setPassNumber("BP-%d-%05d".formatted(from.getYear(), passSequence++));
        pass.setUser(holder);
        pass.setPassType(type);
        pass.setRoute(route);
        pass.setValidFrom(from);
        pass.setValidTo(to);
        pass.setStatus(to.isBefore(LocalDate.now(ZONE)) ? PassStatus.EXPIRED : PassStatus.ACTIVE);
        pass.setQrToken(UUID.randomUUID().toString().replace("-", ""));
        pass.setIssuedAt(from.atStartOfDay(ZONE).toInstant());
        return busPassRepository.save(pass);
    }

    private RenewalApplication seedApplication(User holder, BusPass pass, PassType type, Route route, int months,
                                               String document, String note, RenewalStatus status,
                                               java.time.LocalDateTime created, User decider, String remark,
                                               java.time.LocalDateTime decided) {
        FareQuoteDto quote = fareService.quote(type, route, months);
        RenewalApplication application = new RenewalApplication();
        application.setReference("RN-%d-%s".formatted(created.getYear(), referenceCode()));
        application.setUser(holder);
        application.setBusPass(pass);
        application.setPassType(type);
        application.setRoute(route);
        application.setDurationMonths(months);
        application.setBaseFare(quote.baseFare());
        application.setConcessionAmount(quote.concessionAmount());
        application.setProcessingFee(quote.processingFee());
        application.setTaxAmount(quote.taxAmount());
        application.setTotalAmount(quote.totalAmount());
        application.setDocumentName(document);
        application.setPassengerNote(note);
        application.setContactPhone(holder.getPhone());
        application.setStatus(status);
        application.setCreatedAt(created.atZone(ZONE).toInstant());
        application.setUpdatedAt(application.getCreatedAt());
        if (decider != null) {
            application.setDecidedBy(decider);
            application.setDecidedAt(decided == null ? created.plusHours(6).atZone(ZONE).toInstant()
                    : decided.atZone(ZONE).toInstant());
            application.setDecisionRemark(remark);
        }
        return renewalRepository.save(application);
    }

    private void seedCompleted(User holder, PassType type, Route route, int months,
                               java.time.LocalDateTime created, java.time.LocalDateTime paid) {
        RenewalApplication application = seedApplication(holder, null, type, route, months,
                type.isRequiresVerification() ? "Concession document on file" : null, null,
                RenewalStatus.COMPLETED, created, null, null, null);
        application.setDecidedAt(created.plusHours(3).atZone(ZONE).toInstant());
        application.setPaidAt(paid.atZone(ZONE).toInstant());
        application.setDecisionRemark("Auto-approved: no concession documents required.");
        renewalRepository.save(application);

        Payment payment = new Payment();
        payment.setReference("PY-%d-%s".formatted(created.getYear(), referenceCode()));
        payment.setRenewal(application);
        payment.setAmount(application.getTotalAmount());
        payment.setMethod(PaymentMethod.values()[random.nextInt(PaymentMethod.values().length)]);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setGatewayReference("GW-" + referenceCode() + referenceCode());
        payment.setPaidAt(paid.atZone(ZONE).toInstant());
        paymentRepository.save(payment);
    }

    private void seedNotification(User user, String title, String message, NotificationType type, String link) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setLink(link);
        notification.setCreatedAt(Instant.now().minus(2, ChronoUnit.HOURS));
        notificationRepository.save(notification);
    }

    private static Route route(List<Route> routes, String code) {
        return routes.stream().filter(route -> route.getCode().equals(code)).findFirst().orElse(routes.get(0));
    }

    private String referenceCode() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder builder = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            builder.append(alphabet.charAt(random.nextInt(alphabet.length())));
        }
        return builder.toString();
    }

    static LocalTime time(int hour, int minute) {
        return LocalTime.of(hour, minute);
    }
}
