package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.entity.UserPrivacySettings;
import com.letsconnect.app.model.enums.MessagePermission;
import com.letsconnect.app.model.enums.PhotoVisibility;
import com.letsconnect.app.model.enums.ProfileVisibility;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.ChatMessageRepository;
import com.letsconnect.app.repository.UserPrivacySettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class PrivacyService {
    private final UserPrivacySettingsRepository privacySettingsRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final CallSessionRepository callSessionRepository;

    public PrivacyService(
            UserPrivacySettingsRepository privacySettingsRepository,
            ChatMessageRepository chatMessageRepository,
            CallSessionRepository callSessionRepository
    ) {
        this.privacySettingsRepository = privacySettingsRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.callSessionRepository = callSessionRepository;
    }

    @Transactional
    public UserPrivacySettings getOrCreate(User user) {
        return privacySettingsRepository.findById(user.getId())
                .orElseGet(() -> privacySettingsRepository.save(UserPrivacySettings.builder()
                        .user(user)
                        .photoVisibility(PhotoVisibility.NOBODY)
                        .showOnlineStatus(false)
                        .profileVisibility(ProfileVisibility.PUBLIC)
                        .messagePermission(MessagePermission.CONTACTS)
                        .pushNewMessagesEnabled(true)
                        .pushIncomingCallsEnabled(true)
                        .pushPayoutUpdatesEnabled(true)
                        .build()));
    }

    @Transactional(readOnly = true)
    public UserPrivacySettings getOrDefault(User user) {
        return privacySettingsRepository.findById(user.getId())
                .orElseGet(() -> UserPrivacySettings.builder()
                        .user(user)
                        .userId(user.getId())
                        .photoVisibility(PhotoVisibility.NOBODY)
                        .showOnlineStatus(false)
                        .profileVisibility(ProfileVisibility.PUBLIC)
                        .messagePermission(MessagePermission.CONTACTS)
                        .pushNewMessagesEnabled(true)
                        .pushIncomingCallsEnabled(true)
                        .pushPayoutUpdatesEnabled(true)
                        .build());
    }

    @Transactional(readOnly = true)
    public boolean canViewProfile(User owner, UUID viewerId) {
        if (owner.getId().equals(viewerId)) {
            return true;
        }
        UserPrivacySettings settings = getOrDefault(owner);
        if (settings.getProfileVisibility() == ProfileVisibility.HIDDEN) {
            return false;
        }
        if (settings.getProfileVisibility() == ProfileVisibility.MATCHES_ONLY) {
            return areContacts(owner.getId(), viewerId);
        }
        return true;
    }

    @Transactional(readOnly = true)
    public boolean canViewPhoto(User owner, UUID viewerId) {
        if (owner.getId().equals(viewerId)) {
            return true;
        }
        UserPrivacySettings settings = getOrDefault(owner);
        return switch (settings.getPhotoVisibility()) {
            case EVERYONE -> true;
            case CONTACTS -> areContacts(owner.getId(), viewerId);
            case NOBODY -> false;
        };
    }

    @Transactional(readOnly = true)
    public boolean canViewOnlineStatus(User owner, UUID viewerId) {
        if (owner.getId().equals(viewerId)) {
            return true;
        }
        return getOrDefault(owner).isShowOnlineStatus();
    }

    @Transactional(readOnly = true)
    public boolean canSendMessage(User sender, User recipient) {
        if (sender.getId().equals(recipient.getId())) {
            return true;
        }
        UserPrivacySettings settings = getOrDefault(recipient);
        return switch (settings.getMessagePermission()) {
            case EVERYONE -> true;
            case CONTACTS -> areContacts(sender.getId(), recipient.getId());
            case NOBODY -> false;
        };
    }

    @Transactional(readOnly = true)
    public boolean areContacts(UUID userA, UUID userB) {
        return chatMessageRepository.existsConversationBetween(userA, userB)
                || callSessionRepository.existsInteractionBetween(userA, userB);
    }
}
