package com.letsconnect.app.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ChatRateLimiter {
    private final int maxMessages;
    private final Duration window;
    private final Map<UUID, ArrayDeque<Instant>> userWindows = new ConcurrentHashMap<>();

    public ChatRateLimiter(
            @Value("${chat.rate-limit.messages-per-window:20}") int maxMessages,
            @Value("${chat.rate-limit.window-seconds:60}") int windowSeconds
    ) {
        this.maxMessages = maxMessages;
        this.window = Duration.ofSeconds(windowSeconds);
    }

    public void check(UUID userId) {
        Instant now = Instant.now();
        ArrayDeque<Instant> queue = userWindows.computeIfAbsent(userId, key -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && queue.peekFirst().isBefore(now.minus(window))) {
                queue.removeFirst();
            }
            if (queue.size() >= maxMessages) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Chat rate limit exceeded");
            }
            queue.addLast(now);
        }
    }
}
