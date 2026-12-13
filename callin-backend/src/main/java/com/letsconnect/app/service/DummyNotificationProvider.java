package com.letsconnect.app.service;

import lombok.extern.slf4j.Slf4j;

import java.util.Map;

@Slf4j
public class DummyNotificationProvider implements NotificationProvider {
    @Override
    public SendResult send(String deviceToken, String title, String body, Map<String, String> data) {
        log.info("DUMMY PROVIDER notification token={} title={}", deviceToken, title);
        return new SendResult("dummy", false);
    }
}
