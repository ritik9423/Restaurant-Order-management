package com.orderboard.model;

public enum OrderStatus {
    PLACED,
    PREPARING,
    READY,
    HANDED_OVER;

    public OrderStatus nextAllowed() {
        return switch (this) {
            case PLACED -> PREPARING;
            case PREPARING -> READY;
            case READY -> HANDED_OVER;
            case HANDED_OVER -> null;
        };
    }

    public boolean canTransitionTo(OrderStatus target) {
        OrderStatus next = nextAllowed();
        return next != null && next == target;
    }
}
