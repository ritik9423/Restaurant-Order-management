package com.orderboard.service;

import com.orderboard.dto.Dtos.AuthResponse;
import com.orderboard.dto.Dtos.LoginRequest;
import com.orderboard.dto.Dtos.RegisterRequest;
import com.orderboard.dto.Dtos.UserDto;
import com.orderboard.exception.ApiException;
import com.orderboard.model.User;
import com.orderboard.model.UserRole;
import com.orderboard.repository.UserRepository;
import com.orderboard.security.AuthUser;
import com.orderboard.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserDto(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String cleanEmail = request.email().trim().toLowerCase();
        String cleanName = request.name().trim();

        if (cleanName.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name is required.");
        }
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        // Self-service signups always receive COUNTER_STAFF role to prevent privilege escalation
        User user = userRepository.save(User.builder()
                .name(cleanName)
                .email(cleanEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(UserRole.COUNTER_STAFF)
                .build());

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserDto(user));
    }

    @Transactional(readOnly = true)
    public UserDto currentUser(AuthUser authUser) {
        return new UserDto(authUser.getId(), authUser.getName(), authUser.getEmail(), authUser.getRole());
    }

    private UserDto toUserDto(User user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
