package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.NotificationService;
import dev.cityline.pass.web.dto.InsightDtos.NotificationFeed;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationFeed feed(@AuthenticationPrincipal User user) {
        return notificationService.feed(user);
    }

    @PostMapping("/read-all")
    public Map<String, String> readAll(@AuthenticationPrincipal User user) {
        notificationService.markAllRead(user);
        return Map.of("status", "ok");
    }

    @PostMapping("/{id}/read")
    public Map<String, String> read(@AuthenticationPrincipal User user, @PathVariable Long id) {
        notificationService.markRead(user, id);
        return Map.of("status", "ok");
    }
}
