package com.letsconnect.app.model.entity;

import com.letsconnect.app.model.enums.MessagePermission;
import com.letsconnect.app.model.enums.PhotoVisibility;
import com.letsconnect.app.model.enums.ProfileVisibility;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.ZonedDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_privacy_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPrivacySettings {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @OneToOne(optional = false)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "photo_visibility", nullable = false, length = 20)
    @Builder.Default
    private PhotoVisibility photoVisibility = PhotoVisibility.NOBODY;

    @Column(name = "show_online_status", nullable = false)
    @Builder.Default
    private boolean showOnlineStatus = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "profile_visibility", nullable = false, length = 30)
    @Builder.Default
    private ProfileVisibility profileVisibility = ProfileVisibility.PUBLIC;

    @Enumerated(EnumType.STRING)
    @Column(name = "message_permission", nullable = false, length = 20)
    @Builder.Default
    private MessagePermission messagePermission = MessagePermission.CONTACTS;

    @Column(name = "push_new_messages_enabled", nullable = false)
    @Builder.Default
    private boolean pushNewMessagesEnabled = true;

    @Column(name = "push_incoming_calls_enabled", nullable = false)
    @Builder.Default
    private boolean pushIncomingCallsEnabled = true;

    @Column(name = "push_payout_updates_enabled", nullable = false)
    @Builder.Default
    private boolean pushPayoutUpdatesEnabled = true;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private ZonedDateTime updatedAt;
}
