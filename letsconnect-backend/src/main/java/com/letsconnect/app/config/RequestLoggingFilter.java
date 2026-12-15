package com.letsconnect.app.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Assigns a correlation ID (X-Request-Id) to every HTTP request and emits
 * structured request/response debug logs without logging secrets or credentials.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestLoggingFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String REQUEST_ID_ATTR = "letsconnect.requestId";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String requestId = resolveRequestId(request.getHeader(REQUEST_ID_HEADER));
        MDC.put("requestId", requestId);
        request.setAttribute(REQUEST_ID_ATTR, requestId);
        response.setHeader(REQUEST_ID_HEADER, requestId);

        long startNs = System.nanoTime();
        String method = request.getMethod();
        String uri = request.getRequestURI();
        String query = request.getQueryString();
        String fullPath = (query == null || query.isBlank()) ? uri : uri + "?" + sanitizeQuery(query);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNs) / 1_000_000L;
            int status = response.getStatus();

            if (!isNoisyStaticAsset(uri)) {
                String principal = resolvePrincipal();
                String clientIp = resolveClientIp(request);

                if (status >= 500) {
                    log.error("HTTP {} {} -> {} ({}ms) user={} ip={}",
                            method, fullPath, status, durationMs, principal, clientIp);
                } else if (status >= 400) {
                    log.warn("HTTP {} {} -> {} ({}ms) user={} ip={}",
                            method, fullPath, status, durationMs, principal, clientIp);
                } else {
                    log.info("HTTP {} {} -> {} ({}ms) user={} ip={}",
                            method, fullPath, status, durationMs, principal, clientIp);
                }
            }
            MDC.remove("requestId");
        }
    }

    private String resolveRequestId(String incoming) {
        if (incoming != null && !incoming.isBlank()) {
            String sanitized = incoming.trim().replaceAll("[^a-zA-Z0-9._-]", "");
            if (!sanitized.isEmpty()) {
                return sanitized.length() > 64 ? sanitized.substring(0, 64) : sanitized;
            }
        }
        return UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private String sanitizeQuery(String query) {
        return query.replaceAll("(?i)(token|otp|secret|password|key)=[^&]*", "$1=***");
    }

    private boolean isNoisyStaticAsset(String uri) {
        return uri.startsWith("/swagger-ui/") && (uri.endsWith(".js") || uri.endsWith(".css") || uri.endsWith(".png"));
    }

    private String resolvePrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return "anonymous";
        }
        return String.valueOf(auth.getPrincipal());
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
