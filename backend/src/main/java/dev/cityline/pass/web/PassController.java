package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.PassService;
import dev.cityline.pass.web.dto.PassDtos.PassDto;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/passes")
public class PassController {

    private final PassService passService;

    public PassController(PassService passService) {
        this.passService = passService;
    }

    @GetMapping
    public List<PassDto> mine(@AuthenticationPrincipal User user) {
        return passService.listFor(user);
    }

    @GetMapping("/current")
    public PassDto current(@AuthenticationPrincipal User user) {
        return passService.currentFor(user);
    }

    @GetMapping("/{id}")
    public PassDto one(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return passService.getFor(user, id);
    }
}
