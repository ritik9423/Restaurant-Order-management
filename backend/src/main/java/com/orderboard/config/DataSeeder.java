package com.orderboard.config;

import com.orderboard.model.*;
import com.orderboard.repository.MenuItemRepository;
import com.orderboard.repository.OrderRepository;
import com.orderboard.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MenuItemRepository menuItemRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }

        User manager = ensureUser("Ananya Sharma", "manager@orderboard.local", "Manager@123", UserRole.MANAGER);
        User staff1 = ensureUser("Rohan Verma", "staff1@orderboard.local", "Staff@123", UserRole.COUNTER_STAFF);
        User staff2 = ensureUser("Priya Nair", "staff2@orderboard.local", "Staff@123", UserRole.COUNTER_STAFF);

        MenuItem paneerRoll = ensureMenu("Paneer Tikka Roll", "220.00");
        MenuItem butterChicken = ensureMenu("Butter Chicken Bowl", "340.00");
        MenuItem masalaDosa = ensureMenu("Masala Dosa", "160.00");
        MenuItem vegBiryani = ensureMenu("Hyderabadi Veg Biryani", "280.00");
        MenuItem garlicNaan = ensureMenu("Garlic Naan", "65.00");
        MenuItem coldCoffee = ensureMenu("Classic Cold Coffee", "140.00");

        if (orderRepository.count() > 0) {
            return;
        }

        Instant now = Instant.now();

        // 1. LATE DINE_IN (placed 32m ago, limit 20m, still PLACED)
        Order o1 = createOrder("Aarav Mehta", "9876543101", OrderType.DINE_IN, OrderStatus.PLACED,
                now.minus(32, ChronoUnit.MINUTES), null, staff1,
                List.of(item(paneerRoll, 2), item(coldCoffee, 2)));
        addNote(o1, staff1, "Table 4 requested less spice in one roll.", now.minus(28, ChronoUnit.MINUTES));

        // 2. LATE TAKEAWAY (placed 42m ago, limit 30m, still PREPARING)
        Order o2 = createOrder("Sneha Kapoor", "9876543102", OrderType.TAKEAWAY, OrderStatus.PREPARING,
                now.minus(42, ChronoUnit.MINUTES), null, staff2,
                List.of(item(butterChicken, 1), item(garlicNaan, 3)));
        addNote(o2, manager, "Customer called to ask ETA — prioritized at kitchen.", now.minus(10, ChronoUnit.MINUTES));

        // 3. LATE DELIVERY (placed 58m ago, limit 45m, still PREPARING)
        Order o3 = createOrder("Vikram Joshi", "9876543103", OrderType.DELIVERY, OrderStatus.PREPARING,
                now.minus(58, ChronoUnit.MINUTES), null, staff1,
                List.of(item(vegBiryani, 2), item(coldCoffee, 1)));
        addNote(o3, staff1, "Include extra raita and cutlery.", now.minus(50, ChronoUnit.MINUTES));

        // 4. On-time PLACED DINE_IN
        createOrder("Kavya Iyer", "9876543104", OrderType.DINE_IN, OrderStatus.PLACED,
                now.minus(6, ChronoUnit.MINUTES), null, staff2,
                List.of(item(masalaDosa, 2), item(coldCoffee, 1)));

        // 5. On-time PREPARING TAKEAWAY
        createOrder("Arjun Malhotra", "9876543105", OrderType.TAKEAWAY, OrderStatus.PREPARING,
                now.minus(12, ChronoUnit.MINUTES), null, staff1,
                List.of(item(paneerRoll, 1), item(masalaDosa, 1)));

        // 6. READY DINE_IN
        Order o6 = createOrder("Neha Kulkarni", "9876543106", OrderType.DINE_IN, OrderStatus.READY,
                now.minus(18, ChronoUnit.MINUTES), null, staff2,
                List.of(item(butterChicken, 1), item(garlicNaan, 2)));
        addNote(o6, manager, "Plated and ready at pass counter.", now.minus(3, ChronoUnit.MINUTES));

        // 7. READY DELIVERY
        createOrder("Siddharth Rao", "9876543107", OrderType.DELIVERY, OrderStatus.READY,
                now.minus(29, ChronoUnit.MINUTES), null, staff1,
                List.of(item(vegBiryani, 1), item(paneerRoll, 2)));

        // 8. HANDED_OVER TAKEAWAY
        Order o8 = createOrder("Meera Deshmukh", "9876543108", OrderType.TAKEAWAY, OrderStatus.HANDED_OVER,
                now.minus(65, ChronoUnit.MINUTES), "Meera Deshmukh", staff2,
                List.of(item(masalaDosa, 3), item(coldCoffee, 2)));
        addNote(o8, staff2, "Packed in paper bag and handed over at counter.", now.minus(40, ChronoUnit.MINUTES));

        // 9. HANDED_OVER DELIVERY
        Order o9 = createOrder("Kabir Sengupta", "9876543109", OrderType.DELIVERY, OrderStatus.HANDED_OVER,
                now.minus(90, ChronoUnit.MINUTES), "Amit (Delivery Partner)", staff1,
                List.of(item(butterChicken, 2), item(garlicNaan, 4)));
        addNote(o9, staff1, "Verified order seal before rider pickup.", now.minus(55, ChronoUnit.MINUTES));

        log.info("Seeded demo users, menu items, and 9 orders.");
    }

    private User ensureUser(String name, String email, String rawPassword, UserRole role) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> userRepository.save(User.builder()
                        .name(name)
                        .email(email)
                        .passwordHash(passwordEncoder.encode(rawPassword))
                        .role(role)
                        .build()));
    }

    private MenuItem ensureMenu(String name, String price) {
        return menuItemRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> menuItemRepository.save(MenuItem.builder()
                        .name(name)
                        .price(new BigDecimal(price))
                        .build()));
    }

    private OrderItem item(MenuItem menu, int qty) {
        return OrderItem.builder()
                .menuItem(menu)
                .itemName(menu.getName())
                .quantity(qty)
                .unitPrice(menu.getPrice())
                .build();
    }

    private Order createOrder(
            String customerName,
            String phone,
            OrderType type,
            OrderStatus status,
            Instant placedAt,
            String receivedBy,
            User creator,
            List<OrderItem> items
    ) {
        BigDecimal total = items.stream()
                .map(i -> i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Order order = Order.builder()
                .customerName(customerName)
                .customerPhone(phone)
                .orderType(type)
                .status(status)
                .totalAmount(total)
                .receivedBy(receivedBy)
                .placedAt(placedAt)
                .updatedAt(placedAt)
                .createdBy(creator)
                .build();

        for (OrderItem i : items) {
            i.setOrder(order);
            order.getItems().add(i);
        }

        return orderRepository.save(order);
    }

    private void addNote(Order order, User author, String body, Instant createdAt) {
        order.getNotes().add(OrderNote.builder()
                .order(order)
                .author(author)
                .body(body)
                .createdAt(createdAt)
                .build());
        orderRepository.save(order);
    }
}
