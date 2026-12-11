package com.letsconnect.app.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class UnavailableOtpProvider implements OtpProvider {
    @Override
    public void deliver(String phoneNumber, String otp) {
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "OTP provider is not configured");
    }
}
