package com.orderboard.repository;

import com.orderboard.model.OrderNote;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderNoteRepository extends JpaRepository<OrderNote, Long> {
}
