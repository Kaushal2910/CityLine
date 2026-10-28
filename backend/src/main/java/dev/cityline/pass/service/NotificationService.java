package dev.cityline.pass.service;

import dev.cityline.pass.domain.Notification;
import dev.cityline.pass.domain.NotificationType;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.NotificationRepository;
import dev.cityline.pass.web.dto.InsightDtos.NotificationDto;
import dev.cityline.pass.web.dto.InsightDtos.NotificationFeed;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void push(User user, String title, String message, NotificationType type, String link) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setLink(link);
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public NotificationFeed feed(User user) {
        List<NotificationDto> items = notificationRepository.findTop20ByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(NotificationDto::from)
                .toList();
        return new NotificationFeed(items, notificationRepository.countByUserAndReadFlagFalse(user));
    }

    @Transactional
    public void markAllRead(User user) {
        List<Notification> unread = notificationRepository.findByUserAndReadFlagFalse(user);
        unread.forEach(item -> item.setReadFlag(true));
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public void markRead(User user, Long id) {
        notificationRepository.findById(id)
                .filter(item -> item.getUser().getId().equals(user.getId()))
                .ifPresent(item -> {
                    item.setReadFlag(true);
                    notificationRepository.save(item);
                });
    }
}
