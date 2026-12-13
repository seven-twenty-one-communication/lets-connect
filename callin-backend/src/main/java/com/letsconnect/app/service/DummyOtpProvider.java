package com.letsconnect.app.service;

import lombok.extern.slf4j.Slf4j;

import java.util.Set;

@Slf4j
public class DummyOtpProvider implements OtpProvider {
    private final Set<String> allowedPhoneNumbers;
    private final String otp;

    public DummyOtpProvider(Set<String> allowedPhoneNumbers, String otp) {
        if (otp == null || !otp.matches("\\d{6}")) {
            throw new IllegalStateException("Dummy OTP must contain exactly six digits");
        }
        this.allowedPhoneNumbers = Set.copyOf(allowedPhoneNumbers);
        this.otp = otp;
    }

    @Override
    public void deliver(String phoneNumber, String otp) {
        log.info("DUMMY PROVIDER otp delivery phoneNumber={}", phoneNumber);
    }

    @Override
    public boolean isDummy() {
        return true;
    }

    @Override
    public boolean allowsPhoneNumber(String phoneNumber) {
        return allowedPhoneNumbers.contains(phoneNumber);
    }

    @Override
    public String dummyCode() {
        return otp;
    }
}
