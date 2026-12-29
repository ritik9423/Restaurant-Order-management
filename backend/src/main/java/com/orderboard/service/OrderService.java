package com.orderboard.service;

import com.orderboard.dto.Dtos.*;
import com.orderboard.exception.ApiException;
import com.orderboard.model.*;
import com.orderboard.repository.MenuItemRepository;
import com.orderboard.repository.OrderNoteRepository;
import com.orderboard.repository.OrderRepository;
import com.orderboard.repository.UserRepository;
import com.orderboard.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final MenuItemRepository menuItemRepository;
    private final OrderNoteRepository orderNoteRepository;
    private final OrderMapper orderMapper;

    @Transactional(readOnly = true)
    public DashboardSummaryDto getDashboard() {
        List<Order> allOrders = orderRepository.findAll();
        Instant now = Instant.now();

        long placed = 0;
        long preparing = 0;
        long ready = 0;
        long handedOver = 0;
        long late = 0;

        for (Order order : allOrders) {
            switch (order.getStatus()) {
                case PLACED -> placed++;
                case PREPARING -> preparing++;
                case READY -> ready++;
                case HANDED_OVER -> handedOver++;
            }
            if (orderMapper.isLate(order, now)) {
                late++;
            }
        }

        return new DashboardSummaryDto(placed, preparing, ready, handedOver, late, allOrders.size());
    }

    @Transactional(readOnly = true)
    public List<OrderSummaryDto> listOrders(String search, OrderStatus status, OrderType orderType) {
        String cleanSearch = (search == null || search.trim().isEmpty()) ? null : search.trim();
        return orderRepository.searchOrders(cleanSearch, status, orderType).stream()
                .map(orderMapper::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderDetailDto getOrderDetail(Long id) {
        Order order = findOrder(id);
        return orderMapper.toDetail(order);
    }

    @Transactional
    public OrderDetailDto createOrder(CreateOrderRequest request, AuthUser authUser) {
        User creator = userRepository.findById(authUser.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found."));

        Order order = Order.builder()
                .customerName(request.customerName().trim())
                .customerPhone(request.customerPhone().trim())
                .orderType(request.orderType())
                .status(OrderStatus.PLACED)
                .totalAmount(request.totalAmount().setScale(2, RoundingMode.HALF_UP))
                .placedAt(Instant.now())
                .updatedAt(Instant.now())
                .createdBy(creator)
                .build();

        for (OrderItemRequest itemReq : request.items()) {
            MenuItem menuItem = null;
            if (itemReq.menuItemId() != null) {
                menuItem = menuItemRepository.findById(itemReq.menuItemId())
                        .orElseThrow(() -> new ApiException(
                                HttpStatus.BAD_REQUEST,
                                "Menu item not found: " + itemReq.menuItemId()
                        ));
            }
            OrderItem item = OrderItem.builder()
                    .order(order)
                    .menuItem(menuItem)
                    .itemName(itemReq.itemName().trim())
                    .quantity(itemReq.quantity())
                    .unitPrice(itemReq.unitPrice().setScale(2, RoundingMode.HALF_UP))
                    .build();
            order.getItems().add(item);
        }

        Order saved = orderRepository.save(order);
        return orderMapper.toDetail(saved);
    }

    @Transactional
    public OrderDetailDto updateStatus(Long id, UpdateStatusRequest request, AuthUser authUser) {
        Order order = findOrder(id);
        OrderStatus current = order.getStatus();
        OrderStatus target = request.status();

        // Rule 1: Status moves one step at a time: PLACED -> PREPARING -> READY -> HANDED_OVER
        if (!current.canTransitionTo(target)) {
            OrderStatus nextAllowed = current.nextAllowed();
            String msg = nextAllowed == null
                    ? "Order is already Handed over and cannot change status."
                    : "Invalid status transition from " + current + " to " + target
                      + ". Allowed next step: " + nextAllowed + ".";
            throw new ApiException(HttpStatus.CONFLICT, msg);
        }

        // Rule 3: Only a Manager can start preparing an order
        if (target == OrderStatus.PREPARING && authUser.getRole() != UserRole.MANAGER) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Only a Manager can start preparing an order."
            );
        }

        // Rule 2: Cannot be Handed over without the recipient's name
        if (target == OrderStatus.HANDED_OVER) {
            String recipient = request.receivedBy() == null ? "" : request.receivedBy().trim();
            if (recipient.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Name of the person who received the order is required before marking it Handed over."
                );
            }
            order.setReceivedBy(recipient);
        }

        order.setStatus(target);
        order.setUpdatedAt(Instant.now());
        return orderMapper.toDetail(orderRepository.save(order));
    }

    @Transactional
    public OrderDetailDto updateTotal(Long id, UpdateTotalRequest request, AuthUser authUser) {
        // Rule 3: Only a Manager can change an order's total amount
        if (authUser.getRole() != UserRole.MANAGER) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Only a Manager can change an order's total amount."
            );
        }

        BigDecimal total = request.totalAmount();
        if (total == null || total.compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Total amount cannot be negative.");
        }

        Order order = findOrder(id);
        order.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        order.setUpdatedAt(Instant.now());
        return orderMapper.toDetail(orderRepository.save(order));
    }

    @Transactional
    public OrderNoteDto addNote(Long id, CreateNoteRequest request, AuthUser authUser) {
        Order order = findOrder(id);
        User author = userRepository.findById(authUser.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found."));

        String body = request.body().trim();
        if (body.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Note text cannot be empty.");
        }

        OrderNote note = OrderNote.builder()
                .order(order)
                .author(author)
                .body(body)
                .createdAt(Instant.now())
                .build();

        return orderMapper.toNoteDto(orderNoteRepository.save(note));
    }

    private Order findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order #" + id + " not found."));
    }
}
