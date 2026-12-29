package com.orderboard.controller;

import com.orderboard.dto.Dtos.CreateMenuItemRequest;
import com.orderboard.dto.Dtos.MenuItemDto;
import com.orderboard.security.AuthUser;
import com.orderboard.service.MenuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/menu")
@RequiredArgsConstructor
public class MenuController {

    private final MenuService menuService;

    @GetMapping
    public List<MenuItemDto> listMenu() {
        return menuService.listMenu();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    public MenuItemDto createMenuItem(
            @Valid @RequestBody CreateMenuItemRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return menuService.createMenuItem(request, authUser);
    }
}
