package com.orderboard.repository;

import com.orderboard.model.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    Optional<MenuItem> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    List<MenuItem> findAllByOrderByNameAsc();
}
