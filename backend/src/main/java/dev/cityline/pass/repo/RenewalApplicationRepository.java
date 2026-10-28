package dev.cityline.pass.repo;

import dev.cityline.pass.domain.RenewalApplication;
import dev.cityline.pass.domain.RenewalStatus;
import dev.cityline.pass.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface RenewalApplicationRepository extends JpaRepository<RenewalApplication, Long>,
        JpaSpecificationExecutor<RenewalApplication> {

    List<RenewalApplication> findByUserOrderByCreatedAtDesc(User user);

    Optional<RenewalApplication> findByIdAndUser(Long id, User user);

    Optional<RenewalApplication> findByReference(String reference);

    List<RenewalApplication> findByUserAndBusPass(User user, dev.cityline.pass.domain.BusPass pass);

    boolean existsByUserAndBusPassAndStatusIn(User user,
                                              dev.cityline.pass.domain.BusPass pass,
                                              List<RenewalStatus> statuses);

    long countByStatus(RenewalStatus status);

    List<RenewalApplication> findByStatusAndDecidedAtBefore(RenewalStatus status, java.time.Instant cutoff);

    long countByStatusIn(List<RenewalStatus> statuses);

    @Query("select coalesce(sum(p.totalAmount), 0) from RenewalApplication p where p.status = dev.cityline.pass.domain.RenewalStatus.COMPLETED")
    BigDecimal totalCollected();

    @Query("""
            select r.passType.name, count(r), coalesce(sum(r.totalAmount), 0)
            from RenewalApplication r
            where r.status = dev.cityline.pass.domain.RenewalStatus.COMPLETED
            group by r.passType.name
            """)
    List<Object[]> revenueByPassType();
}
