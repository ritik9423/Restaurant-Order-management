package com.orderboard.service;

import com.orderboard.dto.Dtos.UpdateStatusRequest;
import com.orderboard.dto.Dtos.UpdateTotalRequest;
import com.orderboard.exception.ApiException;
import com.orderboard.model.*;
import com.orderboard.repository.MenuItemRepository;
import com.orderboard.repository.OrderNoteRepository;
import com.orderboard.repository.OrderRepository;
import com.orderboard.repository.UserRepository;
import com.orderboard.security.AuthUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceRulesTest {

    @Mock private OrderRepository orderRepository;
    @Mock private UserRepository userRepository;
    @Mock private MenuItemRepository menuItemRepository;
    @Mock private OrderNoteRepository orderNoteRepository;

    private OrderMapper orderMapper;
    private OrderService orderService;
    private AuthUser manager;
    private AuthUser staff;

    @BeforeEach
    void setUp() {
        orderMapper = new OrderMapper();
        orderService = new OrderService(
                orderRepository, userRepository, menuItemRepository, orderNoteRepository, orderMapper
        );

        manager = new AuthUser(User.builder()
                .id(1L).name("Manager User").email("manager@orderboard.local")
                .passwordHash("hashed").role(UserRole.MANAGER).build());

        staff = new AuthUser(User.builder()
                .id(2L).name("Staff User").email("staff1@orderboard.local")
                .passwordHash("hashed").role(UserRole.COUNTER_STAFF).build());
    }

    private Order makeOrder(OrderStatus status, OrderType type, Instant placedAt) {
        User creator = User.builder().id(2L).name("Staff User").email("staff1@orderboard.local")
                .passwordHash("hashed").role(UserRole.COUNTER_STAFF).build();
        return Order.builder()
                .id(10L)
                .customerName("Test Customer")
                .customerPhone("9999999999")
                .orderType(type)
                .status(status)
                .totalAmount(new BigDecimal("250.00"))
                .placedAt(placedAt)
                .updatedAt(placedAt)
                .createdBy(creator)
                .build();
    }

    @Test
    void rule1_rejectSkippingStatusFromPlacedToReady() {
        Order order = makeOrder(OrderStatus.PLACED, OrderType.DINE_IN, Instant.now());
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        ApiException ex = assertThrows(ApiException.class, () ->
                orderService.updateStatus(10L, new UpdateStatusRequest(OrderStatus.READY, null), manager));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertTrue(ex.getMessage().contains("PREPARING"));
    }

    @Test
    void rule1_rejectBackwardTransition() {
        Order order = makeOrder(OrderStatus.READY, OrderType.TAKEAWAY, Instant.now());
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        ApiException ex = assertThrows(ApiException.class, () ->
                orderService.updateStatus(10L, new UpdateStatusRequest(OrderStatus.PREPARING, null), manager));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void rule2_rejectHandedOverWithoutRecipientName() {
        Order order = makeOrder(OrderStatus.READY, OrderType.DELIVERY, Instant.now());
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        ApiException ex = assertThrows(ApiException.class, () ->
                orderService.updateStatus(10L, new UpdateStatusRequest(OrderStatus.HANDED_OVER, "   "), staff));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().toLowerCase().contains("received"));
    }

    @Test
    void rule2_allowHandedOverWithRecipientName() {
        Order order = makeOrder(OrderStatus.READY, OrderType.DELIVERY, Instant.now());
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

        var result = orderService.updateStatus(
                10L, new UpdateStatusRequest(OrderStatus.HANDED_OVER, "Rahul"), staff);

        assertEquals(OrderStatus.HANDED_OVER, result.status());
        assertEquals("Rahul", result.receivedBy());
    }

    @Test
    void rule3_rejectCounterStaffStartingPreparation() {
        Order order = makeOrder(OrderStatus.PLACED, OrderType.DINE_IN, Instant.now());
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        ApiException ex = assertThrows(ApiException.class, () ->
                orderService.updateStatus(10L, new UpdateStatusRequest(OrderStatus.PREPARING, null), staff));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    void rule3_rejectCounterStaffEditingTotalAmount() {
        ApiException ex = assertThrows(ApiException.class, () ->
                orderService.updateTotal(10L, new UpdateTotalRequest(new BigDecimal("100.00")), staff));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    void rule4_lateThresholdsCalculatedProperly() {
        Instant now = Instant.now();

        Order lateDineIn = makeOrder(OrderStatus.PLACED, OrderType.DINE_IN, now.minus(21, ChronoUnit.MINUTES));
        Order okDineIn = makeOrder(OrderStatus.PLACED, OrderType.DINE_IN, now.minus(19, ChronoUnit.MINUTES));
        Order lateTakeaway = makeOrder(OrderStatus.PREPARING, OrderType.TAKEAWAY, now.minus(31, ChronoUnit.MINUTES));
        Order lateDelivery = makeOrder(OrderStatus.PREPARING, OrderType.DELIVERY, now.minus(46, ChronoUnit.MINUTES));
        Order okBulk = makeOrder(OrderStatus.PREPARING, OrderType.BULK, now.minus(89, ChronoUnit.MINUTES));
        Order lateBulk = makeOrder(OrderStatus.PLACED, OrderType.BULK, now.minus(91, ChronoUnit.MINUTES));
        Order readyOldDelivery = makeOrder(OrderStatus.READY, OrderType.DELIVERY, now.minus(60, ChronoUnit.MINUTES));

        assertTrue(orderMapper.isLate(lateDineIn, now));
        assertFalse(orderMapper.isLate(okDineIn, now));
        assertTrue(orderMapper.isLate(lateTakeaway, now));
        assertTrue(orderMapper.isLate(lateDelivery, now));
        assertFalse(orderMapper.isLate(okBulk, now));
        assertTrue(orderMapper.isLate(lateBulk, now));
        assertFalse(orderMapper.isLate(readyOldDelivery, now));
    }
}
