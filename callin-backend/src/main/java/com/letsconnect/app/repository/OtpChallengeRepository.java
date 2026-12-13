package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.OtpChallenge;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OtpChallengeRepository extends JpaRepository<OtpChallenge, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT challenge FROM OtpChallenge challenge WHERE challenge.phoneNumber = :phoneNumber")
    Optional<OtpChallenge> findByPhoneNumberForUpdate(@Param("phoneNumber") String phoneNumber);
}
