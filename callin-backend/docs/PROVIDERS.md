# Providers

All paid/3rd-party integrations are behind interfaces and are selected by properties.

| Capability | Interface | Dummy/default | Real/skeleton | Switch property | Real env vars |
|---|---|---|---|---|---|
| OTP/SMS | `OtpProvider` | `DummyOtpProvider` | `Msg91OtpProvider` | `otp.provider=dummy\|msg91` | `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` |
| Payments | `PaymentProvider` | `MockPaymentProvider` | `RazorpayPaymentProvider` | `payment.provider=mock\|razorpay` | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Voice token | `VoiceProvider` | `DummyVoiceProvider` | `AgoraVoiceProvider`/`ZegoVoiceProvider` | `voice.provider=mock\|agora\|zego` | `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `ZEGOCLOUD_APP_ID`, `ZEGOCLOUD_SERVER_SECRET` |
| Push notifications | `NotificationProvider` | `DummyNotificationProvider` | `FirebaseNotificationProvider` | `notification.provider=mock\|firebase` | `FIREBASE_PROJECT_ID`, Google ADC credentials |
| Avatar/object storage | `StorageProvider` | `DummyStorageProvider` | `S3StorageProvider` (skeleton) | `callin.providers.storage=dummy\|s3` | `S3_BUCKET_NAME`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` |

## Production guard

`ProviderProfileGuard` fails startup under `prod`/`production`/`staging` if any dummy/disabled provider is selected:

- `otp.provider=dummy`
- `payment.provider=mock|dummy`
- `notification.provider=mock|dummy|disabled`
- `voice.provider=mock|dummy`
- `callin.providers.storage=dummy|mock`

Dummy providers log `DUMMY PROVIDER` for traceability.
