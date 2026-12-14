package com.letsconnect.app.controller;

import com.letsconnect.app.model.enums.KycStatus;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/dev", "/api/v1/dev"})
@RequiredArgsConstructor
@ConditionalOnExpression("${integrations.mock.otp:false} or ${integrations.mock.play-billing:false} or ${integrations.mock.voice:false}")
public class DevToolsController {
    private final AuthenticatedUser authenticatedUser;
    private final ListenerProfileRepository listenerProfileRepository;
    private final UserRepository userRepository;

    @PostMapping("/listener/verify")
    @Transactional
    public ResponseEntity<?> verifyCurrentListener() {
        var userId = authenticatedUser.currentUserId();
        var profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Submit a listener application first"));
        }
        profile.setKycStatus(KycStatus.VERIFIED);
        listenerProfileRepository.save(profile);
        var user = profile.getUser();
        user.setRole(UserRole.LISTENER);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "VERIFIED", "userId", userId));
    }

    @PostMapping("/promote-admin")
    @Transactional
    public ResponseEntity<?> promoteCurrentUserToAdmin() {
        var userId = authenticatedUser.currentUserId();
        var user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        user.setRole(UserRole.ADMIN);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("role", "ADMIN", "userId", userId));
    }
}
