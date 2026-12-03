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
import java.util.UUID;

@RestController
@RequestMapping({"/api/admin", "/api/v1/admin"})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final ListenerProfileRepository listenerProfileRepository;
    private final UserRepository userRepository;
    private final UserReportRepository userReportRepository;
    private final com.letsconnect.app.repository.ExpertLeadRepository expertLeadRepository;
    private final com.letsconnect.app.repository.CallSessionRepository callSessionRepository;
    private final com.letsconnect.app.repository.PayoutRequestRepository payoutRequestRepository;

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getOverview() {
        long totalUsers = userRepository.count();
        var listeners = listenerProfileRepository.findAll();
        long onlineListeners = listeners.stream().filter(l -> Boolean.TRUE.equals(l.getIsOnline())).count();
        long pendingKyc = listeners.stream().filter(l -> l.getKycStatus() == KycStatus.PENDING).count();
        long pendingLeads = expertLeadRepository.findAll().stream()
                .filter(lead -> "PENDING_REVIEW".equals(lead.getStatus()))
                .count();
        long openReports = userReportRepository.findAll().stream()
                .filter(report -> "OPEN".equals(report.getStatus()))
                .count();
        long pendingPayouts = payoutRequestRepository.findAll().stream()
                .filter(p -> "REQUESTED".equals(p.getStatus()))
                .count();
        long totalCalls = callSessionRepository.count();

        return ResponseEntity.ok(Map.of(
                "totalUsers", totalUsers,
                "totalListeners", listeners.size(),
                "onlineListeners", onlineListeners,
                "pendingKyc", pendingKyc,
                "pendingLeads", pendingLeads,
                "openReports", openReports,
                "pendingPayouts", pendingPayouts,
                "totalCalls", totalCalls
        ));
    }

    @GetMapping("/listeners")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getListeners(
            @RequestParam(required = false) KycStatus kycStatus
    ) {
        List<Map<String, Object>> result = listenerProfileRepository.findAll().stream()
                .filter(l -> kycStatus == null || l.getKycStatus() == kycStatus)
                .map(l -> {
                    Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("userId", l.getUser().getId());
                    row.put("nickname", l.getUser().getNickname());
                    row.put("phoneNumber", l.getUser().getPhoneNumber());
                    row.put("bio", l.getBio() == null ? "" : l.getBio());
                    row.put("pricePerMinuteCoins", l.getPricePerMinuteCoins());
                    row.put("kycStatus", l.getKycStatus());
                    row.put("isOnline", Boolean.TRUE.equals(l.getIsOnline()));
                    row.put("isOnCall", Boolean.TRUE.equals(l.getIsOnCall()));
                    row.put("ratingAvg", l.getRatingAvg());
                    row.put("totalCallsCompleted", l.getTotalCallsCompleted());
                    return row;
                })
                .toList();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/payouts")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getPayouts() {
        List<Map<String, Object>> list = payoutRequestRepository.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(p -> {
                    Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("id", p.getId());
                    row.put("listenerId", p.getListener().getId());
                    row.put("listenerNickname", p.getListener().getNickname());
                    row.put("coinsRedeemed", p.getCoinsRedeemed());
                    row.put("grossAmountInr", p.getGrossAmountInr());
                    row.put("tdsPercentage", p.getTdsPercentage());
                    row.put("netAmountInr", p.getNetAmountInr());
                    row.put("upiId", p.getUpiId());
                    row.put("status", p.getStatus());
                    row.put("payoutReference", p.getPayoutReference() == null ? "" : p.getPayoutReference());
                    row.put("createdAt", p.getCreatedAt());
                    return row;
                })
                .toList();
        return ResponseEntity.ok(list);
    }

    @PatchMapping("/payouts/{payoutId}/status")
    @Transactional
    public ResponseEntity<?> updatePayoutStatus(
            @PathVariable UUID payoutId,
            @RequestBody Map<String, String> body
    ) {
        var payout = payoutRequestRepository.findById(payoutId).orElse(null);
        if (payout == null) {
            return ResponseEntity.notFound().build();
        }
        String status = body.get("status");
        if (status != null && !status.isBlank()) {
            payout.setStatus(status.toUpperCase());
        }
        if (body.containsKey("payoutReference")) {
            payout.setPayoutReference(body.get("payoutReference"));
        }
        if (body.containsKey("rejectionReason")) {
            payout.setRejectionReason(body.get("rejectionReason"));
        }
        payout.setProcessedAt(java.time.ZonedDateTime.now());
        payoutRequestRepository.save(payout);
        return ResponseEntity.ok(Map.of("payoutId", payoutId, "status", payout.getStatus()));
    }

    @GetMapping("/leads")
    @Transactional(readOnly = true)
    public ResponseEntity<List<com.letsconnect.app.model.entity.ExpertLead>> getExpertLeads(
            @RequestParam(required = false) String status
    ) {
        if (status != null && !status.isBlank()) {
            return ResponseEntity.ok(expertLeadRepository.findByStatusOrderByCreatedAtDesc(status, org.springframework.data.domain.Pageable.unpaged()).getContent());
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
            lead.setStatus(newStatus.toUpperCase());
        }
        if (body.containsKey("notes")) {
            lead.setNotes(body.get("notes"));
        }
        lead.setReviewedAt(java.time.ZonedDateTime.now());
        expertLeadRepository.save(lead);
        return ResponseEntity.ok(Map.of("leadId", leadId, "status", lead.getStatus()));
    }

    @PatchMapping("/listeners/{userId}/kyc")
    @Transactional
    public ResponseEntity<?> updateListenerKyc(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateKycRequest request
    ) {
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        if (profile.getKycStatus() != KycStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only pending applications can be reviewed"));
        }
        profile.setKycStatus(request.getStatus());
        if (request.getStatus() == KycStatus.REJECTED) {
            profile.setIsOnline(false);
            profile.getUser().setRole(UserRole.USER);
            userRepository.save(profile.getUser());
        }
        listenerProfileRepository.save(profile);
        return ResponseEntity.ok(Map.of("userId", userId, "kycStatus", profile.getKycStatus()));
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
