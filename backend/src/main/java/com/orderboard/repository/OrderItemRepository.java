package com.orderboard.repository;

import com.orderboard.model.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    @Query("""
            SELECT oi.menuItem.id, COALESCE(SUM(oi.quantity), 0)
            FROM OrderItem oi
            WHERE oi.menuItem IS NOT NULL
            GROUP BY oi.menuItem.id
            """)
    List<Object[]> countQuantitiesByMenuItem();
}
