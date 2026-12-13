package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.PhotoVisibility;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.AppSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PrivacyService;
import com.letsconnect.app.service.StorageProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserProfileControllerTest {
    private UserRepository userRepository;
    private AuthenticatedUser authenticatedUser;
    private AppSessionRepository appSessionRepository;
    private PrivacyService privacyService;
    private UserProfileController controller;
    private UUID userId;
    private User user;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        authenticatedUser = mock(AuthenticatedUser.class);
        appSessionRepository = mock(AppSessionRepository.class);
        privacyService = mock(PrivacyService.class);
        controller = new UserProfileController(
                userRepository,
                mock(CategoryRepository.class),
                mock(UserBlockRepository.class),
                authenticatedUser,
                appSessionRepository,
                privacyService,
                mock(StorageProvider.class)
        );
        userId = UUID.randomUUID();
        user = User.builder()
                .phoneNumber("+919876543210")
                .nickname("Friend_123")
                .avatarUrl("https://example.com/avatar.png")
                .preferredLanguages(List.of("Hindi"))
                .role(UserRole.USER)
                .status(UserStatus.ACTIVE)
                .build();
        user.setId(userId);
        when(authenticatedUser.currentUserId()).thenReturn(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(privacyService.canViewProfile(user, userId)).thenReturn(true);
        when(privacyService.canViewPhoto(user, userId)).thenReturn(true);
    }

    @Test
    void getMeReturnsOnlyTheAuthenticatedProfile() {
        var response = controller.getMe();
        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        verify(authenticatedUser, org.mockito.Mockito.atLeastOnce()).currentUserId();
    }

    @Test
    void updateMeMutatesOnlySelfProfileFields() {
        var request = new UserProfileController.UpdateProfileRequest();
        request.setNickname("  New Friend  ");
        request.setPreferredLanguages(List.of(" Hindi ", "", "Hindi"));

        var response = controller.updateMe(request);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        assertEquals("New Friend", user.getNickname());
        assertEquals(List.of("Hindi"), user.getPreferredLanguages());
        verify(authenticatedUser).require(userId);
        verify(userRepository).save(user);
    }

    @Test
    void hiddenPhotoNeverReturnsAvatarUrlInProfilePayload() {
        when(privacyService.canViewPhoto(user, userId)).thenReturn(false);
        var response = controller.getProfile(userId);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        var body = (java.util.Map<?, ?>) response.getBody();
        assertNull(body.get("avatarUrl"));
        assertEquals(Boolean.TRUE, body.get("photoHidden"));
    }
}
