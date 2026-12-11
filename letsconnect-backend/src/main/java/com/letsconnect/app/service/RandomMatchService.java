package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.RandomMatchRequest;
import com.letsconnect.app.model.entity.RandomMatchSession;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.RandomMatchRequestStatus;
import com.letsconnect.app.model.enums.RandomMatchSessionStatus;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.RandomMatchRequestRepository;
import com.letsconnect.app.repository.RandomMatchSessionRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RandomMatchService {
    private static final List<RandomMatchRequestStatus> ACTIVE_REQUEST_STATUSES = List.of(
            RandomMatchRequestStatus.WAITING,
            RandomMatchRequestStatus.MATCHED
    );

    private final RandomMatchRequestRepository requestRepository;
    private final RandomMatchSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final CategoryRepository categoryRepository;

    @Transactional
    public RandomMatchRequest startMatch(
            UUID userId,
            Integer topicId,
            String preferredGender,
            String preferredAgeGroup
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only active users can start matching");
        }
        expireActiveRequestIfNeeded(userId);
        List<RandomMatchRequest> existing = requestRepository.findActiveByUserIdForUpdate(userId, ACTIVE_REQUEST_STATUSES);
        if (!existing.isEmpty()) {
            return existing.get(0);
        }
        if (sessionRepository.existsByUserAndStatus(userId, RandomMatchSessionStatus.PENDING_ACCEPT)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User already has a pending match");
        }

        var topic = topicId == null ? null : categoryRepository.findById(topicId)
                .filter(category -> Boolean.TRUE.equals(category.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid topic"));

        RandomMatchRequest request = RandomMatchRequest.builder()
                .user(user)
                .topic(topic)
                .preferredGender(normalize(preferredGender))
                .preferredAgeGroup(normalize(preferredAgeGroup))
                .status(RandomMatchRequestStatus.WAITING)
                .expiresAt(ZonedDateTime.now().plusMinutes(2))
                .build();
        request = requestRepository.save(request);

        var candidates = requestRepository.findWaitingCandidatesForUpdate(
                RandomMatchRequestStatus.WAITING,
                userId,
                ZonedDateTime.now(),
                PageRequest.of(0, 20)
        );
        for (RandomMatchRequest candidate : candidates) {
            if (!isCompatible(request, candidate)) {
                continue;
            }
            if (userBlockRepository.existsBlockBetween(userId, candidate.getUser().getId())) {
                continue;
            }
            RandomMatchSession session = RandomMatchSession.builder()
                    .userA(request.getUser())
                    .userB(candidate.getUser())
                    .topic(request.getTopic() != null ? request.getTopic() : candidate.getTopic())
                    .status(RandomMatchSessionStatus.PENDING_ACCEPT)
                    .expiresAt(ZonedDateTime.now().plusMinutes(2))
                    .build();
            session = sessionRepository.save(session);
            request.setStatus(RandomMatchRequestStatus.MATCHED);
            request.setMatchedSessionId(session.getId());
            candidate.setStatus(RandomMatchRequestStatus.MATCHED);
            candidate.setMatchedSessionId(session.getId());
            requestRepository.save(request);
            requestRepository.save(candidate);
            break;
        }
        return request;
    }

    @Transactional
    public RandomMatchRequest getStatus(UUID userId) {
        expireActiveRequestIfNeeded(userId);
        List<RandomMatchRequest> existing = requestRepository.findActiveByUserIdForUpdate(userId, ACTIVE_REQUEST_STATUSES);
        return existing.isEmpty() ? null : existing.get(0);
    }

    @Transactional
    public RandomMatchSession accept(UUID userId, UUID sessionId) {
        RandomMatchSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match session not found"));
        if (!isParticipant(session, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only participants can accept");
        }
        if (isExpired(session)) {
            session.setStatus(RandomMatchSessionStatus.EXPIRED);
            return sessionRepository.save(session);
        }
        if (session.getStatus() != RandomMatchSessionStatus.PENDING_ACCEPT) {
            return session;
        }
        if (session.getUserA().getId().equals(userId)) {
            session.setAcceptedA(true);
        } else {
            session.setAcceptedB(true);
        }
        if (session.isAcceptedA() && session.isAcceptedB()) {
            session.setStatus(RandomMatchSessionStatus.ACCEPTED);
            session.setAcceptedAt(ZonedDateTime.now());
        }
        return sessionRepository.save(session);
    }

    @Transactional
    public RandomMatchSession reject(UUID userId, UUID sessionId) {
        RandomMatchSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match session not found"));
        if (!isParticipant(session, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only participants can reject");
        }
        if (session.getStatus() == RandomMatchSessionStatus.PENDING_ACCEPT) {
            session.setStatus(RandomMatchSessionStatus.REJECTED);
            releaseRequestsForSession(session.getId(), RandomMatchRequestStatus.CANCELLED);
        }
        return sessionRepository.save(session);
    }

    @Transactional
    public void cancel(UUID userId) {
        List<RandomMatchRequest> requests = requestRepository.findActiveByUserIdForUpdate(userId, ACTIVE_REQUEST_STATUSES);
        for (RandomMatchRequest request : requests) {
            request.setStatus(RandomMatchRequestStatus.CANCELLED);
            requestRepository.save(request);
            if (request.getMatchedSessionId() != null) {
                RandomMatchSession session = sessionRepository.findByIdForUpdate(request.getMatchedSessionId()).orElse(null);
                if (session != null && session.getStatus() == RandomMatchSessionStatus.PENDING_ACCEPT) {
                    session.setStatus(RandomMatchSessionStatus.CANCELLED);
                    sessionRepository.save(session);
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public List<RandomMatchSession> history(UUID userId, int page, int size) {
        return sessionRepository.findHistoryByUser(userId, PageRequest.of(page, size));
    }

    private boolean isParticipant(RandomMatchSession session, UUID userId) {
        return session.getUserA().getId().equals(userId) || session.getUserB().getId().equals(userId);
    }

    private boolean isExpired(RandomMatchSession session) {
        return session.getExpiresAt().isBefore(ZonedDateTime.now());
    }

    private boolean isCompatible(RandomMatchRequest current, RandomMatchRequest candidate) {
        if (candidate.getUser().getId().equals(current.getUser().getId())) {
            return false;
        }
        if (current.getTopic() != null && candidate.getTopic() != null
                && !current.getTopic().getId().equals(candidate.getTopic().getId())) {
            return false;
        }
        if (current.getPreferredGender() != null
                && candidate.getUser().getGender() != null
                && !current.getPreferredGender().equalsIgnoreCase(candidate.getUser().getGender())) {
            return false;
        }
        if (candidate.getPreferredGender() != null
                && current.getUser().getGender() != null
                && !candidate.getPreferredGender().equalsIgnoreCase(current.getUser().getGender())) {
            return false;
        }
        if (current.getPreferredAgeGroup() != null
                && candidate.getUser().getAgeGroup() != null
                && !current.getPreferredAgeGroup().equalsIgnoreCase(candidate.getUser().getAgeGroup())) {
            return false;
        }
        if (candidate.getPreferredAgeGroup() != null
                && current.getUser().getAgeGroup() != null
                && !candidate.getPreferredAgeGroup().equalsIgnoreCase(current.getUser().getAgeGroup())) {
            return false;
        }
        return true;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String normalized = value.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private void releaseRequestsForSession(UUID sessionId, RandomMatchRequestStatus status) {
        for (RandomMatchRequest request : requestRepository.findByMatchedSessionId(sessionId)) {
            if (sessionId.equals(request.getMatchedSessionId())
                    && request.getStatus() == RandomMatchRequestStatus.MATCHED) {
                request.setStatus(status);
                requestRepository.save(request);
            }
        }
    }

    private void expireActiveRequestIfNeeded(UUID userId) {
        List<RandomMatchRequest> active = requestRepository.findActiveByUserIdForUpdate(userId, ACTIVE_REQUEST_STATUSES);
        ZonedDateTime now = ZonedDateTime.now();
        for (RandomMatchRequest request : active) {
            if (request.getExpiresAt().isBefore(now)) {
                request.setStatus(RandomMatchRequestStatus.TIMED_OUT);
                requestRepository.save(request);
                if (request.getMatchedSessionId() != null) {
                    RandomMatchSession session = sessionRepository.findByIdForUpdate(request.getMatchedSessionId()).orElse(null);
                    if (session != null && session.getStatus() == RandomMatchSessionStatus.PENDING_ACCEPT) {
                        session.setStatus(RandomMatchSessionStatus.EXPIRED);
                        sessionRepository.save(session);
                    }
                }
            }
        }
    }
}
