package com.letsconnect.app.config;

import com.letsconnect.app.model.entity.AppSession;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.AppSessionRepository;
import com.letsconnect.app.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final byte[] secret;
    private final UserRepository userRepository;
    private final AppSessionRepository appSessionRepository;

    public JwtAuthenticationFilter(
            @Value("${jwt.secret}") String secret,
            UserRepository userRepository,
            AppSessionRepository appSessionRepository
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.userRepository = userRepository;
        this.appSessionRepository = appSessionRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims claims = Jwts.parser()
                        .verifyWith(Keys.hmacShaKeyFor(secret))
                        .build()
                        .parseSignedClaims(header.substring(7))
                        .getPayload();

                String subject = claims.getSubject();
                String sessionIdClaim = claims.get("sessionId", String.class);
                if (subject != null) {
                    UUID userId = UUID.fromString(subject);
                    User user = userRepository.findById(userId).orElse(null);
                    boolean sessionValid = isSessionValid(sessionIdClaim, userId);
                    if (user != null && user.getStatus() == UserStatus.ACTIVE && sessionValid) {
                        UsernamePasswordAuthenticationToken authentication =
                                new UsernamePasswordAuthenticationToken(
                                        userId.toString(),
                                        null,
                                        List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
                                );
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    } else {
                        SecurityContextHolder.clearContext();
                    }
                }
            } catch (JwtException | IllegalArgumentException ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean isSessionValid(String sessionIdClaim, UUID userId) {
        if (sessionIdClaim == null || sessionIdClaim.isBlank()) {
            return true;
        }
        UUID sessionId = UUID.fromString(sessionIdClaim);
        AppSession session = appSessionRepository.findById(sessionId).orElse(null);
        return session != null
                && session.getUser().getId().equals(userId)
                && session.getRevokedAt() == null
                && !session.getExpiresAt().isBefore(ZonedDateTime.now());
    }
}
