package com.letsconnect.app.service;

import java.util.Map;

public interface NotificationProvider {
    SendResult send(String deviceToken, String title, String body, Map<String, String> data);

    record SendResult(String messageId, boolean invalidToken) {}
}
