package dev.cityline.pass.web;

import dev.cityline.pass.common.PageResponse;
import dev.cityline.pass.domain.RenewalStatus;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.InsightService;
import dev.cityline.pass.service.RenewalService;
import dev.cityline.pass.web.dto.InsightDtos.ClerkStats;
import dev.cityline.pass.web.dto.RenewalDtos.DecisionRequest;
import dev.cityline.pass.web.dto.RenewalDtos.RenewalDto;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/review")
@PreAuthorize("hasAnyRole('CLERK','ADMIN')")
public class ReviewController {

    private final RenewalService renewalService;
    private final InsightService insightService;

    public ReviewController(RenewalService renewalService, InsightService insightService) {
        this.renewalService = renewalService;
        this.insightService = insightService;
    }

    @GetMapping("/queue")
    public PageResponse<RenewalDto> queue(@RequestParam(required = false) RenewalStatus status,
                                          @RequestParam(required = false) Long passTypeId,
                                          @RequestParam(required = false) String q,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "10") int size) {
        return renewalService.queue(status, passTypeId, q, page, size);
    }

    @GetMapping("/queue/{id}")
    public RenewalDto detail(@PathVariable Long id) {
        return renewalService.getForStaff(id);
    }

    @PostMapping("/queue/{id}/decision")
    public RenewalDto decide(@AuthenticationPrincipal User clerk,
                             @PathVariable Long id,
                             @Valid @RequestBody DecisionRequest request) {
        return renewalService.decide(clerk, id, request);
    }

    @GetMapping("/counts")
    public Map<String, Long> counts() {
        return renewalService.counts();
    }

    @GetMapping("/stats")
    public ClerkStats stats() {
        return insightService.clerkStats();
    }
}
