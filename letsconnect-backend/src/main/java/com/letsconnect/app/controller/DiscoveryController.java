package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.enums.KycStatus;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PrivacyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/discover")
@RequiredArgsConstructor
public class DiscoveryController {
    private final ListenerProfileRepository listenerProfileRepository;
    private final CategoryRepository categoryRepository;
    private final UserBlockRepository userBlockRepository;
    private final AuthenticatedUser authenticatedUser;
    private final PrivacyService privacyService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> discover(
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language
    ) {
        UUID viewerId = authenticatedUser.currentUserId();
        Integer categoryId = null;
        if (topic != null && !topic.isBlank() && !"all".equalsIgnoreCase(topic)) {
            categoryId = categoryRepository.findBySlug(topic.trim().toLowerCase())
                    .map(category -> Boolean.TRUE.equals(category.getIsActive()) ? category.getId() : null)
                    .orElse(null);
            if (categoryId == null) {
                return ResponseEntity.badRequest().build();
            }
        }

        return ResponseEntity.ok(listenerProfileRepository.findFilteredListeners(
                        KycStatus.VERIFIED,
                        categoryId,
                        true
                ).stream()
                .filter(profile -> !viewerId.equals(profile.getUser().getId()))
                .filter(profile -> !userBlockRepository.existsBlockBetween(
                        viewerId,
                        profile.getUser().getId()
                ))
                .filter(profile -> privacyService.canViewProfile(profile.getUser(), viewerId))
                .filter(profile -> language == null || language.isBlank()
                        || profile.getUser().getPreferredLanguages().contains(language.trim()))
                .map(profile -> publicProjection(profile, viewerId))
                .toList());
    }

    private Map<String, Object> publicProjection(ListenerProfile profile, UUID viewerId) {
        boolean canViewPhoto = privacyService.canViewPhoto(profile.getUser(), viewerId);
        boolean canViewOnline = privacyService.canViewOnlineStatus(profile.getUser(), viewerId);
        Map<String, Object> response = new java.util.HashMap<>();
        response.put("userId", profile.getUser().getId());
        response.put("nickname", profile.getUser().getNickname());
        response.put("avatarUrl", canViewPhoto ? profile.getUser().getAvatarUrl() : null);
        response.put("photoHidden", !canViewPhoto);
        response.put("languages", profile.getUser().getPreferredLanguages());
        response.put("bio", profile.getBio() == null ? "" : profile.getBio());
        response.put("pricePerMinuteCoins", profile.getPricePerMinuteCoins());
        response.put("isOnline", canViewOnline ? profile.getIsOnline() : false);
        response.put("isOnCall", canViewOnline ? profile.getIsOnCall() : false);
        response.put("ratingAvg", profile.getRatingAvg());
        response.put("categories", profile.getCategories().stream()
                .filter(category -> Boolean.TRUE.equals(category.getIsActive()))
                .map(category -> Map.of(
                        "id", category.getId(),
                        "name", category.getName(),
                        "slug", category.getSlug()
                ))
                .toList());
        return response;
    }
}
