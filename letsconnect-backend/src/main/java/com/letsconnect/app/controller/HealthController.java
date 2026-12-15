package com.letsconnect.app.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.lang.management.ManagementFactory;
import java.sql.Connection;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping({"/api/health", "/api/v1/health"})
@RequiredArgsConstructor
@Tag(name = "Health", description = "Public service and database health check diagnostics")
public class HealthController {

    private final DataSource dataSource;
    private final Environment environment;

    @Value("${spring.application.name:letsconnect-backend}")
    private String serviceName;

    @Value("${integrations.mock.otp:false}")
    private boolean mockOtp;

    @Value("${integrations.mock.voice:false}")
    private boolean mockVoice;

    @Value("${integrations.mock.play-billing:false}")
    private boolean mockPlayBilling;

    @GetMapping
    @Operation(summary = "Check API & database health", description = "Returns live service uptime, database ping latency, and sandbox status.")
    public ResponseEntity<Map<String, Object>> health() {
        long dbStartNs = System.nanoTime();
        boolean dbUp = false;
        String dbError = null;

        try (Connection connection = dataSource.getConnection()) {
            dbUp = connection.isValid(2);
        } catch (Exception ex) {
            dbError = ex.getClass().getSimpleName();
            log.error("Health check database ping failed", ex);
        }

        long dbLatencyMs = (System.nanoTime() - dbStartNs) / 1_000_000L;
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;

        Map<String, Object> dbInfo = new LinkedHashMap<>();
        dbInfo.put("status", dbUp ? "UP" : "DOWN");
        dbInfo.put("latencyMs", dbLatencyMs);
        if (dbError != null) {
            dbInfo.put("error", dbError);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", dbUp ? "UP" : "DEGRADED");
        body.put("service", serviceName);
        body.put("timestamp", Instant.now().toString());
        body.put("uptimeSeconds", uptimeSeconds);
        body.put("database", dbInfo);
        body.put("profiles", List.of(environment.getActiveProfiles()));
        body.put("sandboxMode", mockOtp || mockVoice || mockPlayBilling);
        body.put("swaggerUi", "/swagger-ui.html");
        body.put("actuatorHealth", "/actuator/health");

        return ResponseEntity
                .status(dbUp ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
                .body(body);
    }
}
