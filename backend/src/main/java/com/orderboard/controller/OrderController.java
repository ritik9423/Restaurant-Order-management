package com.orderboard.controller;

import com.orderboard.dto.Dtos.*;
import com.orderboard.model.OrderStatus;
import com.orderboard.model.OrderType;
import com.orderboard.security.AuthUser;
import com.orderboard.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public List<OrderSummaryDto> listOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) OrderType orderType
    ) {
        return orderService.listOrders(search, status, orderType);
    }

    @GetMapping("/{id}")
    public OrderDetailDto getOrder(@PathVariable Long id) {
        return orderService.getOrderDetail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetailDto createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return orderService.createOrder(request, authUser);
    }

    @PatchMapping("/{id}/status")
    public OrderDetailDto updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return orderService.updateStatus(id, request, authUser);
    }

    @PatchMapping("/{id}/total")
    @PreAuthorize("hasRole('MANAGER')")
    public OrderDetailDto updateTotal(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTotalRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return orderService.updateTotal(id, request, authUser);
    }

    @PostMapping("/{id}/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderNoteDto addNote(
            @PathVariable Long id,
            @Valid @RequestBody CreateNoteRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return orderService.addNote(id, request, authUser);
    }
}
