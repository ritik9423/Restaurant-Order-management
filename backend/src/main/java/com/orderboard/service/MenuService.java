package com.orderboard.service;

import com.orderboard.dto.Dtos.CreateMenuItemRequest;
import com.orderboard.dto.Dtos.MenuItemDto;
import com.orderboard.exception.ApiException;
import com.orderboard.model.MenuItem;
import com.orderboard.model.UserRole;
import com.orderboard.repository.MenuItemRepository;
import com.orderboard.repository.OrderItemRepository;
import com.orderboard.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class MenuService {

    private final MenuItemRepository menuItemRepository;
    private final OrderItemRepository orderItemRepository;

    @Transactional(readOnly = true)
    public List<MenuItemDto> listMenu() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : orderItemRepository.countQuantitiesByMenuItem()) {
            Long menuId = (Long) row[0];
            Long qty = ((Number) row[1]).longValue();
            counts.put(menuId, qty);
        }

        return menuItemRepository.findAllByOrderByNameAsc().stream()
                .map(item -> new MenuItemDto(
                        item.getId(),
                        item.getName(),
                        item.getPrice(),
                        counts.getOrDefault(item.getId(), 0L),
                        item.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public MenuItemDto createMenuItem(CreateMenuItemRequest request, AuthUser authUser) {
        if (authUser.getRole() != UserRole.MANAGER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only a Manager can add menu items.");
        }

        String cleanName = request.name().trim();
        if (menuItemRepository.existsByNameIgnoreCase(cleanName)) {
            throw new ApiException(HttpStatus.CONFLICT, "Menu item '" + cleanName + "' already exists.");
        }

        MenuItem saved = menuItemRepository.save(MenuItem.builder()
                .name(cleanName)
                .price(request.price().setScale(2, RoundingMode.HALF_UP))
                .build());

        return new MenuItemDto(saved.getId(), saved.getName(), saved.getPrice(), 0L, saved.getCreatedAt());
    }
}
