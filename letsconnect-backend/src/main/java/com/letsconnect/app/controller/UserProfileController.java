package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.entity.UserPrivacySettings;
import com.letsconnect.app.model.enums.AvatarMode;
import com.letsconnect.app.model.enums.MessagePermission;
import com.letsconnect.app.model.enums.PhotoVisibility;
import com.letsconnect.app.model.enums.ProfileVisibility;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.AppSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PrivacyService;
import com.letsconnect.app.service.StorageProvider;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/users", "/api/v1", "/api/v1/profiles"})
@RequiredArgsConstructor
public class UserProfileController {
    private static final long MAX_AVATAR_BYTES = 5 * 1024 * 1024;
    private static final List<String> SUPPORTED_AVATAR_TYPES = List.of(
            "image/png", "image/jpeg", "image/webp"
    );

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final UserBlockRepository userBlockRepository;
    private final AuthenticatedUser authenticatedUser;
    private final AppSessionRepository appSessionRepository;
    private final PrivacyService privacyService;
    private final StorageProvider storageProvider;

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMe() {
        return getProfile(authenticatedUser.currentUserId());
    }

    @PatchMapping("/me")
    @Transactional
    public ResponseEntity<?> updateMe(@Valid @RequestBody UpdateProfileRequest request) {
        return updateProfile(authenticatedUser.currentUserId(), request);
    }

    @DeleteMapping("/me")
    @Transactional
    public ResponseEntity<?> deleteMe() {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        user.setStatus(UserStatus.SUSPENDED);
        user.setNickname("Deleted User");
        user.setPhoneNumber("deleted-" + user.getId());
        user.setBio(null);
        user.setCity(null);
        user.setDeviceToken(null);
        user.setGender(null);
        user.setAgeGroup(null);
        user.setPreferredLanguages(List.of());
        user.setTopics(List.of());
        user.setAvatarMode(AvatarMode.GENERATED);
        String generatedSeed = user.getGeneratedAvatarSeed() == null || user.getGeneratedAvatarSeed().isBlank()
                ? "deleted-" + user.getId()
                : user.getGeneratedAvatarSeed();
        user.setGeneratedAvatarSeed(generatedSeed);
        user.setAvatarUrl(generatedAvatarUrl(generatedSeed));
        if (user.getAvatarStorageKey() != null) {
            storageProvider.delete(user.getAvatarStorageKey());
        }
        user.setAvatarStorageProvider(null);
        user.setAvatarStorageKey(null);
        userRepository.save(user);
        appSessionRepository.deleteByUser(user);
        return ResponseEntity.ok(Map.of("status", "DELETION_REQUESTED"));
    }

    @GetMapping("/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getProfile(@PathVariable UUID userId) {
        UUID viewerId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (userBlockRepository.existsBlockBetween(viewerId, userId)) {
            return ResponseEntity.notFound().build();
        }
        if (!privacyService.canViewProfile(user, viewerId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(profileResponse(user, viewerId));
    }

    @PatchMapping("/{userId}")
    @Transactional
    public ResponseEntity<?> updateProfile(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        authenticatedUser.require(userId);
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getNickname() != null) {
            user.setNickname(request.getNickname().trim());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl().trim());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio().trim());
        }
        if (request.getCity() != null) {
            user.setCity(request.getCity().trim());
        }
        if (request.getGender() != null) {
            user.setGender(request.getGender().trim());
        }
        if (request.getAgeGroup() != null) {
            user.setAgeGroup(request.getAgeGroup().trim());
        }
        if (request.getPreferredLanguages() != null) {
            user.setPreferredLanguages(request.getPreferredLanguages().stream()
                    .map(String::trim)
                    .filter(language -> !language.isEmpty())
                    .distinct()
                    .limit(10)
                    .toList());
        }
        if (request.getTopics() != null) {
            List<String> requestedSlugs = request.getTopics().stream()
                    .map(String::trim)
                    .filter(slug -> !slug.isBlank())
                    .map(String::toLowerCase)
                    .distinct()
                    .toList();
            List<com.letsconnect.app.model.entity.Category> categories = categoryRepository.findAllBySlugIn(requestedSlugs);
            if (categories.size() != requestedSlugs.size()
                    || categories.stream().anyMatch(category -> !Boolean.TRUE.equals(category.getIsActive()))) {
                throw new IllegalArgumentException("One or more topics are invalid");
            }
            user.setTopics(categories);
        }
        if (request.getAvatarMode() != null) {
            user.setAvatarMode(request.getAvatarMode());
        }
        if (request.getGeneratedAvatarSeed() != null) {
            user.setGeneratedAvatarSeed(request.getGeneratedAvatarSeed().trim());
        }
        if (request.getGeneratedAvatarColor() != null) {
            user.setGeneratedAvatarColor(request.getGeneratedAvatarColor().trim());
        }
        if (user.getAvatarMode() == AvatarMode.GENERATED && user.getGeneratedAvatarSeed() != null && !user.getGeneratedAvatarSeed().isBlank()) {
            user.setAvatarUrl(generatedAvatarUrl(user.getGeneratedAvatarSeed()));
            if (user.getAvatarStorageKey() != null) {
                storageProvider.delete(user.getAvatarStorageKey());
            }
            user.setAvatarStorageProvider(null);
            user.setAvatarStorageKey(null);
        }
        userRepository.save(user);
        return getProfile(userId);
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<?> uploadAvatar(@RequestPart("file") MultipartFile file) {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Avatar file is required"));
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            return ResponseEntity.badRequest().body(Map.of("message", "Avatar exceeds max size of 5MB"));
        }
        String contentType = file.getContentType();
        if (contentType == null || !SUPPORTED_AVATAR_TYPES.contains(contentType.toLowerCase())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Unsupported avatar file type"));
        }

        if (user.getAvatarStorageKey() != null) {
            storageProvider.delete(user.getAvatarStorageKey());
        }
        StorageProvider.StoredObject stored = storageProvider.uploadAvatar(userId, file);
        user.setAvatarMode(AvatarMode.UPLOADED);
        user.setAvatarStorageProvider(stored.provider());
        user.setAvatarStorageKey(stored.storageKey());
        user.setAvatarUrl(stored.publicUrl());
        userRepository.save(user);
        return ResponseEntity.ok(Map.of(
                "status", "UPDATED",
                "provider", stored.provider(),
                "avatarUrl", stored.publicUrl()
        ));
    }

    @DeleteMapping("/me/avatar")
    @Transactional
    public ResponseEntity<?> deleteAvatar() {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (user.getAvatarStorageKey() != null) {
            storageProvider.delete(user.getAvatarStorageKey());
        }
        String seed = user.getGeneratedAvatarSeed();
        if (seed == null || seed.isBlank()) {
            seed = "user-" + user.getId();
            user.setGeneratedAvatarSeed(seed);
        }
        user.setAvatarMode(AvatarMode.GENERATED);
        user.setAvatarStorageProvider(null);
        user.setAvatarStorageKey(null);
        user.setAvatarUrl(generatedAvatarUrl(seed));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "DELETED"));
    }

    @GetMapping("/me/settings")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMySettings() {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(settingsResponse(privacyService.getOrDefault(user)));
    }

    @PutMapping("/me/settings")
    @Transactional
    public ResponseEntity<?> updateMySettings(@Valid @RequestBody UpdatePrivacySettingsRequest request) {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        UserPrivacySettings settings = privacyService.getOrCreate(user);
        settings.setPhotoVisibility(request.getPhotoVisibility());
        settings.setShowOnlineStatus(request.isShowOnlineStatus());
        settings.setProfileVisibility(request.getProfileVisibility());
        settings.setMessagePermission(request.getMessagePermission());
        settings.setPushNewMessagesEnabled(request.isPushNewMessagesEnabled());
        settings.setPushIncomingCallsEnabled(request.isPushIncomingCallsEnabled());
        settings.setPushPayoutUpdatesEnabled(request.isPushPayoutUpdatesEnabled());
        return ResponseEntity.ok(settingsResponse(settings));
    }

    @PostMapping("/me/devices")
    @Transactional
    public ResponseEntity<?> registerDevice(@Valid @RequestBody RegisterDeviceRequest request) {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        user.setDeviceToken(request.getDeviceToken().trim());
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "REGISTERED"));
    }

    private Map<String, Object> profileResponse(User user, UUID viewerId) {
        boolean canViewPhoto = privacyService.canViewPhoto(user, viewerId);
        Map<String, Object> response = new HashMap<>();
        response.put("userId", user.getId());
        response.put("nickname", user.getNickname());
        response.put("avatarUrl", canViewPhoto ? user.getAvatarUrl() : null);
        response.put("photoHidden", !canViewPhoto);
        response.put("gender", user.getGender());
        response.put("ageGroup", user.getAgeGroup());
        response.put("bio", user.getBio() == null ? "" : user.getBio());
        response.put("city", user.getCity() == null ? "" : user.getCity());
        response.put("preferredLanguages", user.getPreferredLanguages() == null ? List.of() : user.getPreferredLanguages());
        response.put("topics", user.getTopics() == null ? List.of() : user.getTopics().stream().map(topic -> topic.getSlug()).toList());
        response.put("avatarMode", user.getAvatarMode());
        response.put("generatedAvatarSeed", user.getGeneratedAvatarSeed());
        response.put("generatedAvatarColor", user.getGeneratedAvatarColor());
        response.put("role", user.getRole());
        return response;
    }

    private Map<String, Object> settingsResponse(UserPrivacySettings settings) {
        Map<String, Object> response = new HashMap<>();
        response.put("photoVisibility", settings.getPhotoVisibility());
        response.put("showOnlineStatus", settings.isShowOnlineStatus());
        response.put("profileVisibility", settings.getProfileVisibility());
        response.put("messagePermission", settings.getMessagePermission());
        response.put("pushNewMessagesEnabled", settings.isPushNewMessagesEnabled());
        response.put("pushIncomingCallsEnabled", settings.isPushIncomingCallsEnabled());
        response.put("pushPayoutUpdatesEnabled", settings.isPushPayoutUpdatesEnabled());
        response.put("updatedAt", settings.getUpdatedAt());
        return response;
    }

    private String generatedAvatarUrl(String seed) {
        return "https://api.dicebear.com/7.x/bottts/png?seed=" + seed;
    }

    @Data
    public static class UpdatePrivacySettingsRequest {
        private PhotoVisibility photoVisibility = PhotoVisibility.NOBODY;
        private boolean showOnlineStatus = false;
        private ProfileVisibility profileVisibility = ProfileVisibility.PUBLIC;
        private MessagePermission messagePermission = MessagePermission.CONTACTS;
        private boolean pushNewMessagesEnabled = true;
        private boolean pushIncomingCallsEnabled = true;
        private boolean pushPayoutUpdatesEnabled = true;
    }

    @Data
    public static class UpdateProfileRequest {
        @Size(min = 2, max = 50)
        private String nickname;
        @Size(max = 2000)
        private String avatarUrl;
        @Size(max = 300)
        private String bio;
        @Size(max = 50)
        private String city;
        @Size(max = 20)
        private String gender;
        @Size(max = 20)
        private String ageGroup;
        @Size(max = 10)
        private List<@Size(max = 30) String> preferredLanguages;
        @Size(max = 10)
        private List<@Size(max = 100) String> topics;
        private AvatarMode avatarMode;
        @Size(max = 100)
        private String generatedAvatarSeed;
        @Size(max = 32)
        private String generatedAvatarColor;
    }

    @Data
    public static class RegisterDeviceRequest {
        @NotBlank
        @Size(min = 16, max = 4096)
        private String deviceToken;
    }
}
