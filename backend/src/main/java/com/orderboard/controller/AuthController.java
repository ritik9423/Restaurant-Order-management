package com.orderboard.controller;

import com.orderboard.dto.Dtos.AuthResponse;
import com.orderboard.dto.Dtos.LoginRequest;
import com.orderboard.dto.Dtos.RegisterRequest;
import com.orderboard.dto.Dtos.UserDto;
import com.orderboard.security.AuthUser;
import com.orderboard.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal AuthUser authUser) {
        return authService.currentUser(authUser);
    }
}
