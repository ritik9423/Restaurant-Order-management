package com.orderboard.service;

import com.orderboard.dto.Dtos.OrderDetailDto;
import com.orderboard.dto.Dtos.OrderItemDto;
import com.orderboard.dto.Dtos.OrderNoteDto;
import com.orderboard.dto.Dtos.OrderSummaryDto;
import com.orderboard.model.Order;
import com.orderboard.model.OrderItem;
import com.orderboard.model.OrderNote;
import com.orderboard.model.OrderStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Component
public class OrderMapper {

    public boolean isLate(Order order, Instant now) {
        if (order.getStatus() == OrderStatus.READY || order.getStatus() == OrderStatus.HANDED_OVER) {
            return false;
        }
        return minutesElapsed(order, now) > order.getOrderType().getLimitMinutes();
    }

    public long minutesElapsed(Order order, Instant now) {
        return Math.max(0L, Duration.between(order.getPlacedAt(), now).toMinutes());
    }

    public OrderSummaryDto toSummary(Order order) {
        Instant now = Instant.now();
        long elapsed = minutesElapsed(order, now);
        int limit = order.getOrderType().getLimitMinutes();
        boolean late = (order.getStatus() == OrderStatus.PLACED
                || order.getStatus() == OrderStatus.PREPARING) && elapsed > limit;

        int itemCount = order.getItems().stream()
                .mapToInt(OrderItem::getQuantity)
                .sum();

        return new OrderSummaryDto(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getOrderType(),
                order.getStatus(),
                order.getTotalAmount(),
                order.getReceivedBy(),
                order.getPlacedAt(),
                order.getUpdatedAt(),
                order.getCreatedBy().getName(),
                itemCount,
                elapsed,
                limit,
                late
        );
    }

    public OrderDetailDto toDetail(Order order) {
        Instant now = Instant.now();
        long elapsed = minutesElapsed(order, now);
        int limit = order.getOrderType().getLimitMinutes();
        boolean late = (order.getStatus() == OrderStatus.PLACED
                || order.getStatus() == OrderStatus.PREPARING) && elapsed > limit;

        List<OrderItemDto> items = order.getItems().stream()
                .map(i -> new OrderItemDto(
                        i.getId(),
                        i.getMenuItem() != null ? i.getMenuItem().getId() : null,
                        i.getItemName(),
                        i.getQuantity(),
                        i.getUnitPrice()
                ))
                .toList();

        List<OrderNoteDto> notes = order.getNotes().stream()
                .map(this::toNoteDto)
                .toList();

        int itemCount = order.getItems().stream()
                .mapToInt(OrderItem::getQuantity)
                .sum();

        return new OrderDetailDto(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getOrderType(),
                order.getStatus(),
                order.getTotalAmount(),
                order.getReceivedBy(),
                order.getPlacedAt(),
                order.getUpdatedAt(),
                order.getCreatedBy().getName(),
                itemCount,
                elapsed,
                limit,
                late,
                items,
                notes
        );
    }

    public OrderNoteDto toNoteDto(OrderNote note) {
        return new OrderNoteDto(
                note.getId(),
                note.getAuthor().getId(),
                note.getAuthor().getName(),
                note.getAuthor().getRole(),
                note.getBody(),
                note.getCreatedAt()
        );
    }
}
