package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.InsightService;
import dev.cityline.pass.web.dto.InsightDtos.ActivityItem;
import dev.cityline.pass.web.dto.InsightDtos.AdminOverview;
import dev.cityline.pass.web.dto.PassDtos.PassSummaryDto;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/insights")
public class InsightController {

    private final InsightService insightService;

    public InsightController(InsightService insightService) {
        this.insightService = insightService;
    }

    @GetMapping("/summary")
    public PassSummaryDto summary(@AuthenticationPrincipal User user) {
        return insightService.passengerSummary(user);
    }

    @GetMapping("/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminOverview overview() {
        return insightService.adminOverview();
    }

    @GetMapping("/activity")
    @PreAuthorize("hasAnyRole('CLERK','ADMIN')")
    public List<ActivityItem> activity() {
        return insightService.recentActivity();
    }
}
