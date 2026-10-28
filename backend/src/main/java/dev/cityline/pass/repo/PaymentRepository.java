package dev.cityline.pass.repo;

import dev.cityline.pass.domain.Payment;
import dev.cityline.pass.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByRenewalId(Long renewalId);

    List<Payment> findByPaidAtBetween(Instant from, Instant to);

    List<Payment> findByRenewalUserOrderByPaidAtDesc(User user);

    @Query("""
            select coalesce(sum(p.amount), 0) from Payment p
            where p.renewal.user = :user and p.paidAt >= :from
              and p.status = dev.cityline.pass.domain.PaymentStatus.SUCCESS
            """)
    BigDecimal sumForUserSince(@Param("user") User user, @Param("from") Instant from);
}
