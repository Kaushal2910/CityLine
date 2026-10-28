package dev.cityline.pass.repo;

import dev.cityline.pass.domain.Notification;
import dev.cityline.pass.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop20ByUserOrderByCreatedAtDesc(User user);

    long countByUserAndReadFlagFalse(User user);

    List<Notification> findByUserAndReadFlagFalse(User user);
}
