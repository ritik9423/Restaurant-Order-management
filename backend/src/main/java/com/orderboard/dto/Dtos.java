package com.orderboard.dto;

import com.orderboard.model.OrderStatus;
import com.orderboard.model.OrderType;
import com.orderboard.model.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class Dtos {

    private Dtos() {}

    public record ErrorResponse(String error, int status, Instant timestamp) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required.")
            @Size(max = 100, message = "Name is too long.")
            String name,

            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            @Size(max = 150, message = "Email is too long.")
            String email,

            @NotBlank(message = "Password is required.")
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters.")
            String password
    ) {}

    public record UserDto(Long id, String name, String email, UserRole role) {}

    public record AuthResponse(String token, UserDto user) {}

    public record DashboardSummaryDto(
            long placed,
            long preparing,
            long ready,
            long handedOver,
            long late,
            long total
    ) {}

    public record OrderItemRequest(
            Long menuItemId,

            @NotBlank(message = "Item name is required.")
            String itemName,

            @NotNull(message = "Quantity is required.")
            @Min(value = 1, message = "Quantity must be at least 1.")
            Integer quantity,

            @NotNull(message = "Unit price is required.")
            @DecimalMin(value = "0.00", message = "Unit price cannot be negative.")
            BigDecimal unitPrice
    ) {}

    public record CreateOrderRequest(
            @NotBlank(message = "Customer name is required.")
            @Size(max = 120, message = "Customer name is too long.")
            String customerName,

            @NotBlank(message = "Customer phone is required.")
            @Size(max = 30, message = "Customer phone is too long.")
            String customerPhone,

            @NotNull(message = "Order type is required.")
            OrderType orderType,

            @NotNull(message = "Total amount is required.")
            @DecimalMin(value = "0.00", message = "Total amount cannot be negative.")
            BigDecimal totalAmount,

            @NotEmpty(message = "At least one item is required.")
            @Valid
            List<OrderItemRequest> items
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Target status is required.")
            OrderStatus status,

            String receivedBy
    ) {}

    public record UpdateTotalRequest(
            @NotNull(message = "Total amount is required.")
            @DecimalMin(value = "0.00", message = "Total amount cannot be negative.")
            BigDecimal totalAmount
    ) {}

    public record CreateNoteRequest(
            @NotBlank(message = "Note text cannot be empty.")
            @Size(max = 1000, message = "Note is too long.")
            String body
    ) {}

    public record OrderItemDto(
            Long id,
            Long menuItemId,
            String itemName,
            Integer quantity,
            BigDecimal unitPrice
    ) {}

    public record OrderNoteDto(
            Long id,
            Long authorId,
            String authorName,
            UserRole authorRole,
            String body,
            Instant createdAt
    ) {}

    public record OrderSummaryDto(
            Long id,
            String customerName,
            String customerPhone,
            OrderType orderType,
            OrderStatus status,
            BigDecimal totalAmount,
            String receivedBy,
            Instant placedAt,
            Instant updatedAt,
            String createdByName,
            int itemCount,
            long minutesElapsed,
            int limitMinutes,
            boolean isLate
    ) {}

    public record OrderDetailDto(
            Long id,
            String customerName,
            String customerPhone,
            OrderType orderType,
            OrderStatus status,
            BigDecimal totalAmount,
            String receivedBy,
            Instant placedAt,
            Instant updatedAt,
            String createdByName,
            int itemCount,
            long minutesElapsed,
            int limitMinutes,
            boolean isLate,
            List<OrderItemDto> items,
            List<OrderNoteDto> notes
    ) {}

    public record CreateMenuItemRequest(
            @NotBlank(message = "Menu item name is required.")
            @Size(max = 120, message = "Menu item name is too long.")
            String name,

            @NotNull(message = "Price is required.")
            @DecimalMin(value = "0.00", message = "Price cannot be negative.")
            BigDecimal price
    ) {}

    public record MenuItemDto(
            Long id,
            String name,
            BigDecimal price,
            long orderCount,
            Instant createdAt
    ) {}
}
