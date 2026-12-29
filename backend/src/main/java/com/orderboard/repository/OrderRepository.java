package com.orderboard.repository;

import com.orderboard.model.Order;
import com.orderboard.model.OrderStatus;
import com.orderboard.model.OrderType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.createdBy
            WHERE (:search IS NULL OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:status IS NULL OR o.status = :status)
              AND (:orderType IS NULL OR o.orderType = :orderType)
            ORDER BY o.placedAt DESC
            """)
    List<Order> searchOrders(
            @Param("search") String search,
            @Param("status") OrderStatus status,
            @Param("orderType") OrderType orderType
    );

    long countByStatus(OrderStatus status);
}
