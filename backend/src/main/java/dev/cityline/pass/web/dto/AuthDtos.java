package dev.cityline.pass.web.dto;

import dev.cityline.pass.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 3, max = 100, message = "Name should be 3-100 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 72, message = "Use at least 8 characters")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Include at least one letter and one number")
            String password,

            @Pattern(regexp = "^$|^[0-9+\\-\\s]{8,18}$", message = "Enter a valid phone number")
            String phone
    ) {
    }

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String role,
            String phone,
            LocalDate dateOfBirth,
            String address,
            String initials,
            Instant createdAt
    ) {
        public static UserDto from(User user) {
            return new UserDto(
                    user.getId(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getRole().name(),
                    user.getPhone(),
                    user.getDateOfBirth(),
                    user.getAddress(),
                    user.initials(),
                    user.getCreatedAt()
            );
        }
    }

    public record AuthResponse(String token, long expiresIn, UserDto user) {
    }
}
