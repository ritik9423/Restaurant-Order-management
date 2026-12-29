package com.orderboard.controller;

import com.orderboard.dto.Dtos.DashboardSummaryDto;
import com.orderboard.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final OrderService orderService;

    @GetMapping
    public DashboardSummaryDto getDashboard() {
        return orderService.getDashboard();
    }
}
