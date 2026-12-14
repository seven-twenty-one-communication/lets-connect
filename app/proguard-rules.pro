# ProGuard rules for LetsConnect
-keepattributes *Annotation*, Signature
-keepclassmembers class * {
    @kotlinx.serialization.SerialName <fields>;
}
