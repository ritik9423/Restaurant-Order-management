package com.orderboard.model;

import lombok.Getter;

@Getter
public enum OrderType {
    DINE_IN(20),
    TAKEAWAY(30),
    DELIVERY(45);

    private final int limitMinutes;

    OrderType(int limitMinutes) {
        this.limitMinutes = limitMinutes;
    }
}
