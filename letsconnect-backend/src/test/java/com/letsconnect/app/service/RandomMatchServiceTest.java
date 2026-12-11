package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.RandomMatchRequest;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.RandomMatchRequestStatus;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.RandomMatchRequestRepository;
import com.letsconnect.app.repository.RandomMatchSessionRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RandomMatchServiceTest {
    private RandomMatchRequestRepository requestRepository;
    private RandomMatchService randomMatchService;
    private UUID userId;

    @BeforeEach
    void setUp() {
        requestRepository = mock(RandomMatchRequestRepository.class);
        RandomMatchSessionRepository sessionRepository = mock(RandomMatchSessionRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        UserBlockRepository blockRepository = mock(UserBlockRepository.class);
        CategoryRepository categoryRepository = mock(CategoryRepository.class);
        randomMatchService = new RandomMatchService(
                requestRepository,
                sessionRepository,
                userRepository,
                blockRepository,
                categoryRepository
        );
        userId = UUID.randomUUID();
        User user = User.builder().phoneNumber("+91999").nickname("self").status(UserStatus.ACTIVE).build();
        user.setId(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(sessionRepository.existsByUserAndStatus(any(), any())).thenReturn(false);
        when(requestRepository.findWaitingCandidatesForUpdate(any(), any(), any(), any())).thenReturn(List.of());
        when(requestRepository.save(any(RandomMatchRequest.class))).thenAnswer(invocation -> {
            RandomMatchRequest request = invocation.getArgument(0);
            if (request.getId() == null) {
                request.setId(UUID.randomUUID());
            }
            if (request.getCreatedAt() == null) {
                request.setCreatedAt(ZonedDateTime.now());
            }
            return request;
        });
    }

    @Test
    void startMatchReturnsExistingActiveRequestIfPresent() {
        RandomMatchRequest existing = RandomMatchRequest.builder()
                .id(UUID.randomUUID())
                .status(RandomMatchRequestStatus.WAITING)
                .expiresAt(ZonedDateTime.now().plusMinutes(1))
                .build();
        when(requestRepository.findActiveByUserIdForUpdate(eq(userId), any())).thenReturn(List.of(existing));

        RandomMatchRequest request = randomMatchService.startMatch(userId, null, null, null);

        assertEquals(existing.getId(), request.getId());
        assertEquals(RandomMatchRequestStatus.WAITING, request.getStatus());
    }
}
