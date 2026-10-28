package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.RenewalService;
import dev.cityline.pass.web.dto.RenewalDtos.CreateRenewalRequest;
import dev.cityline.pass.web.dto.RenewalDtos.PaymentRequest;
import dev.cityline.pass.web.dto.RenewalDtos.ReceiptDto;
import dev.cityline.pass.web.dto.RenewalDtos.RenewalDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/renewals")
public class RenewalController {

    private final RenewalService renewalService;

    public RenewalController(RenewalService renewalService) {
        this.renewalService = renewalService;
    }

    @GetMapping
    public List<RenewalDto> mine(@AuthenticationPrincipal User user) {
        return renewalService.listMine(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RenewalDto create(@AuthenticationPrincipal User user,
                             @Valid @RequestBody CreateRenewalRequest request) {
        return renewalService.create(user, request);
    }

    @GetMapping("/{id}")
    public RenewalDto one(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return renewalService.getMine(user, id);
    }

    @PostMapping("/{id}/cancel")
    public RenewalDto cancel(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return renewalService.cancel(user, id);
    }

    @PostMapping("/{id}/pay")
    public ReceiptDto pay(@AuthenticationPrincipal User user,
                          @PathVariable Long id,
                          @Valid @RequestBody PaymentRequest request) {
        return renewalService.pay(user, id, request);
    }
}
