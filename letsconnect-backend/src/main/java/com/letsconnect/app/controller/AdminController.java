package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.entity.UserReport;
import com.letsconnect.app.model.enums.KycStatus;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserReportRepository;
import com.letsconnect.app.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping({"/api/admin", "/api/v1/admin"})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private static final Set<String> ALLOWED_LEAD_STATUSES = Set.of(
            "PENDING_REVIEW", "CONTACTED", "APPROVED", "REJECTED"
    );

    private final ListenerProfileRepository listenerProfileRepository;
    private final UserRepository userRepository;
    private final UserReportRepository userReportRepository;
    private final com.letsconnect.app.repository.ExpertLeadRepository expertLeadRepository;

    @GetMapping("/leads")
    @Transactional(readOnly = true)
    public ResponseEntity<List<com.letsconnect.app.model.entity.ExpertLead>> getExpertLeads(
            @RequestParam(required = false) String status
    ) {
        if (status != null && !status.isBlank()) {
            String normalized = status.trim().toUpperCase();
            if (!ALLOWED_LEAD_STATUSES.contains(normalized)) {
                return ResponseEntity.badRequest().build();
            }
            return ResponseEntity.ok(expertLeadRepository.findByStatusOrderByCreatedAtDesc(normalized, org.springframework.data.domain.Pageable.unpaged()).getContent());
        }
        return ResponseEntity.ok(expertLeadRepository.findAllByOrderByCreatedAtDesc(org.springframework.data.domain.Pageable.unpaged()).getContent());
    }

    @PatchMapping("/leads/{leadId}/status")
    @Transactional
    public ResponseEntity<?> updateLeadStatus(
            @PathVariable UUID leadId,
            @RequestBody Map<String, String> body
    ) {
        com.letsconnect.app.model.entity.ExpertLead lead = expertLeadRepository.findById(leadId).orElse(null);
        if (lead == null) {
            return ResponseEntity.notFound().build();
        }
        String newStatus = body.get("status");
        if (newStatus != null && !newStatus.isBlank()) {
            String normalized = newStatus.trim().toUpperCase();
            if (!ALLOWED_LEAD_STATUSES.contains(normalized)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid lead status"));
            }
            lead.setStatus(normalized);
        }
        if (body.containsKey("notes")) {
            lead.setNotes(body.get("notes"));
        }
        lead.setReviewedAt(java.time.ZonedDateTime.now());
        expertLeadRepository.save(lead);
        return ResponseEntity.ok(Map.of("leadId", leadId, "status", lead.getStatus()));
    }

    @GetMapping("/listeners/pending")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getPendingHostApplications() {
        List<Map<String, Object>> pending = listenerProfileRepository.findAll().stream()
                .filter(profile -> profile.getKycStatus() == KycStatus.PENDING)
                .map(profile -> {
                    Map<String, Object> item = new java.util.HashMap<>();
                    item.put("userId", profile.getUser().getId());
                    item.put("fullName", profile.getUser().getNickname());
                    item.put("phoneNumber", profile.getUser().getPhoneNumber());
                    item.put("gender", profile.getUser().getGender());
                    item.put("languages", profile.getUser().getPreferredLanguages());
                    item.put("preferredTimeSlots", profile.getPreferredTimeSlots());
                    item.put("kycStatus", profile.getKycStatus());
                    item.put("pricePerMinuteCoins", profile.getPricePerMinuteCoins());
                    item.put("payoutPercentage", profile.getPayoutPercentage());
                    item.put("createdAt", profile.getCreatedAt());
                    return item;
                })
                .toList();
        return ResponseEntity.ok(pending);
    }

    @PatchMapping("/listeners/{userId}/kyc")
    @Transactional
    public ResponseEntity<?> updateListenerKyc(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateKycRequest request
    ) {
        if (request.getStatus() == KycStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "KYC decision must be VERIFIED or REJECTED"));
        }
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        if (profile.getKycStatus() != KycStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only pending applications can be reviewed"));
        }
        profile.setKycStatus(request.getStatus());
        if (request.getStatus() == KycStatus.VERIFIED) {
            if (request.getPricePerMinuteCoins() != null) {
                profile.setPricePerMinuteCoins(request.getPricePerMinuteCoins());
            }
            if (request.getPayoutPercentage() != null) {
                profile.setPayoutPercentage(request.getPayoutPercentage());
            }
            profile.getUser().setRole(UserRole.LISTENER);
            userRepository.save(profile.getUser());
        } else if (request.getStatus() == KycStatus.REJECTED) {
            profile.setIsOnline(false);
            profile.getUser().setRole(UserRole.USER);
            userRepository.save(profile.getUser());
        }
        listenerProfileRepository.save(profile);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "kycStatus", profile.getKycStatus(),
                "pricePerMinuteCoins", profile.getPricePerMinuteCoins(),
                "payoutPercentage", profile.getPayoutPercentage()
        ));
    }

    @GetMapping("/reports")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getReports(
            @RequestParam(defaultValue = "OPEN") String status
    ) {
        if (!List.of("OPEN", "REVIEWED", "ACTIONED").contains(status)) {
            return ResponseEntity.badRequest().build();
        }
        List<Map<String, Object>> reports = userReportRepository.findAll().stream()
                .filter(report -> status.equals(report.getStatus()))
                .map(this::reportResponse)
                .toList();
        return ResponseEntity.ok(reports);
    }

    @PatchMapping("/reports/{reportId}")
    @Transactional
    public ResponseEntity<?> updateReport(
            @PathVariable UUID reportId,
            @Valid @RequestBody UpdateReportRequest request
    ) {
        UserReport report = userReportRepository.findById(reportId).orElse(null);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }
        report.setStatus(request.getStatus().name());
        userReportRepository.save(report);
        return ResponseEntity.ok(Map.of("reportId", reportId, "status", report.getStatus()));
    }

    private Map<String, Object> reportResponse(UserReport report) {
        return Map.of(
                "reportId", report.getId(),
                "reporterId", report.getReporter().getId(),
                "reportedUserId", report.getReportedUser().getId(),
                "reason", report.getReason(),
                "details", report.getDetails() == null ? "" : report.getDetails(),
                "status", report.getStatus(),
                "createdAt", report.getCreatedAt()
        );
    }

    @Data
    public static class UpdateKycRequest {
        @NotNull
        private KycStatus status;
        @jakarta.validation.constraints.Min(1)
        @jakarta.validation.constraints.Max(10000)
        private Integer pricePerMinuteCoins;
        @jakarta.validation.constraints.DecimalMin("1.00")
        @jakarta.validation.constraints.DecimalMax("100.00")
        private java.math.BigDecimal payoutPercentage;
    }

    @Data
    public static class UpdateReportRequest {
        @NotNull
        private ReportStatus status;
    }

    public enum ReportStatus {
        REVIEWED,
        ACTIONED
    }
}
