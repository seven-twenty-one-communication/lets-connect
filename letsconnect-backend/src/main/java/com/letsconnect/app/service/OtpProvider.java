package com.letsconnect.app.service;

public interface OtpProvider {
    void deliver(String phoneNumber, String otp);

    default boolean isDummy() {
        return false;
    }

    default boolean allowsPhoneNumber(String phoneNumber) {
        return true;
    }

    default String dummyCode() {
        return null;
    }
}
