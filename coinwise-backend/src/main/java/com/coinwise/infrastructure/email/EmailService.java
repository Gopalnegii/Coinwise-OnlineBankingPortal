package com.coinwise.infrastructure.email;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * Transactional email sender using Mailjet Send API v3.1 (HTTP API — compatible with Render free tier).
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final String MAILJET_API_URL = "https://api.mailjet.com/v3.1/send";

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${MAILJET_API_KEY:}")
    private String apiKey;

    @Value("${MAILJET_SECRET_KEY:}")
    private String secretKey;

    @Value("${MAILJET_SENDER_EMAIL:noreply@coinwise.com}")
    private String senderEmail;

    @Value("${MAILJET_SENDER_NAME:Coinwise Bank}")
    private String senderName;

    public EmailService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean sendPasswordResetEmail(String toEmail, String username, String resetLink) {
        String subject = "Reset your Coinwise password";
        String htmlContent = """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #F5F4F0; padding: 28px;">
                  <div style="background: #111C18; padding: 22px 28px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #B5945B;">
                    <span style="color: #FFFFFF; font-size: 18px; font-weight: 700; letter-spacing: 1.5px;">COINWISE</span>
                    <span style="color: #C9A96E; font-size: 10px; font-weight: 600; letter-spacing: 2px; margin-left: 8px;">PRIVATE BANKING</span>
                  </div>
                  <div style="background: #FFFFFF; padding: 28px; border: 1px solid #E5E2DA; border-top: none; border-radius: 0 0 10px 10px; color: #1A2420;">
                    <h2 style="margin: 0 0 12px; font-size: 19px; color: #1C4535;">Password Reset Request</h2>
                    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
                      Hello <strong>%s</strong>, we received a request to reset the password for your Coinwise account.
                    </p>
                    <p style="margin: 24px 0;">
                      <a href="%s" style="background: #1C4535; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 14px; display: inline-block;">
                        Reset Password
                      </a>
                    </p>
                    <p style="margin: 0 0 10px; font-size: 12.5px; color: #5C6862; line-height: 1.5;">
                      This link will expire in <strong>30 minutes</strong> and can only be used once. If you did not request a password reset, you can safely ignore this email.
                    </p>
                    <p style="margin: 16px 0 0; font-size: 11px; color: #8A948E; word-break: break-all;">
                      Link: %s
                    </p>
                  </div>
                </div>
                """.formatted(escapeHtml(username), resetLink, resetLink);

        return sendEmail(toEmail, subject, htmlContent, "password reset link for " + toEmail + " -> " + resetLink);
    }

    public boolean sendTransferOtpEmail(String toEmail, String username, String otp, String receiverAccount, BigDecimal amount) {
        String formattedAmount = "INR " + String.format("%,.2f", amount);
        String subject = "Your Coinwise Transfer Verification Code";
        String htmlContent = """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #F5F4F0; padding: 28px;">
                  <div style="background: #111C18; padding: 22px 28px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #B5945B;">
                    <span style="color: #FFFFFF; font-size: 18px; font-weight: 700; letter-spacing: 1.5px;">COINWISE</span>
                    <span style="color: #C9A96E; font-size: 10px; font-weight: 600; letter-spacing: 2px; margin-left: 8px;">PRIVATE BANKING</span>
                  </div>
                  <div style="background: #FFFFFF; padding: 28px; border: 1px solid #E5E2DA; border-top: none; border-radius: 0 0 10px 10px; color: #1A2420;">
                    <h2 style="margin: 0 0 10px; font-size: 19px; color: #1C4535;">Authorize Your Transfer</h2>
                    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
                      Hello <strong>%s</strong>, please use the verification code below to authorize this transfer:
                    </p>
                    <div style="background: #F5F4F0; border: 1px solid #E5E2DA; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px; font-size: 13px;">
                      <div style="margin-bottom: 6px;"><strong>Recipient Account:</strong> <span style="font-family: monospace;">%s</span></div>
                      <div><strong>Amount:</strong> <span style="color: #1C4535; font-weight: 700;">%s</span></div>
                    </div>
                    <div style="text-align: center; background: #111C18; color: #FFFFFF; padding: 18px; border-radius: 8px; letter-spacing: 10px; font-size: 28px; font-weight: 700; font-family: monospace; margin: 20px 0;">
                      %s
                    </div>
                    <p style="margin: 0; font-size: 12.5px; color: #5C6862; line-height: 1.5;">
                      This code expires in <strong>5 minutes</strong>. Never share this code with anyone. Coinwise will never ask for your OTP over a call.
                    </p>
                  </div>
                </div>
                """.formatted(escapeHtml(username), escapeHtml(receiverAccount), formattedAmount, otp);

        return sendEmail(toEmail, subject, htmlContent, "transfer OTP for " + toEmail + " (receiver " + receiverAccount + ")");
    }

    public boolean sendWelcomeEmail(String toEmail, String fullName, String username, String accountNumber, String setPasswordLink) {
        String subject = "Welcome to Coinwise — Set Your Password";
        String accountRow = (accountNumber != null && !accountNumber.isBlank())
                ? "<div style=\"margin-bottom: 6px;\"><strong>Account Number:</strong> <span style=\"font-family: monospace;\">" + escapeHtml(accountNumber) + "</span></div>"
                : "";
        String htmlContent = """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #F5F4F0; padding: 28px;">
                  <div style="background: #111C18; padding: 22px 28px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #B5945B;">
                    <span style="color: #FFFFFF; font-size: 18px; font-weight: 700; letter-spacing: 1.5px;">COINWISE</span>
                    <span style="color: #C9A96E; font-size: 10px; font-weight: 600; letter-spacing: 2px; margin-left: 8px;">PRIVATE BANKING</span>
                  </div>
                  <div style="background: #FFFFFF; padding: 28px; border: 1px solid #E5E2DA; border-top: none; border-radius: 0 0 10px 10px; color: #1A2420;">
                    <h2 style="margin: 0 0 10px; font-size: 19px; color: #1C4535;">Welcome to Coinwise, %s</h2>
                    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
                      Your Coinwise account has been created. For your security, please set your own password using the one-time link below.
                    </p>
                    <div style="background: #F5F4F0; border: 1px solid #E5E2DA; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px; font-size: 13px;">
                      <div style="margin-bottom: 6px;"><strong>Username:</strong> <span style="font-family: monospace;">%s</span></div>
                      %s
                    </div>
                    <p style="margin: 24px 0;">
                      <a href="%s" style="background: #1C4535; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 14px; display: inline-block;">
                        Set Your Password
                      </a>
                    </p>
                    <p style="margin: 0 0 10px; font-size: 12.5px; color: #5C6862; line-height: 1.5;">
                      This link expires in <strong>24 hours</strong> and can only be used once. If it expires, you can always use <em>Forgot password?</em> on the sign-in page.
                    </p>
                    <p style="margin: 16px 0 0; font-size: 11px; color: #8A948E; word-break: break-all;">
                      Link: %s
                    </p>
                  </div>
                </div>
                """.formatted(escapeHtml(fullName), escapeHtml(username), accountRow, setPasswordLink, setPasswordLink);

        return sendEmail(toEmail, subject, htmlContent, "welcome set-password link for " + toEmail + " -> " + setPasswordLink);
    }

    public boolean sendOnboardingOtpEmail(String toEmail, String otp) {
        String subject = "Verify Your Email — Coinwise Account Opening";
        String htmlContent = """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #F5F4F0; padding: 28px;">
                  <div style="background: #111C18; padding: 22px 28px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #B5945B;">
                    <span style="color: #FFFFFF; font-size: 18px; font-weight: 700; letter-spacing: 1.5px;">COINWISE</span>
                    <span style="color: #C9A96E; font-size: 10px; font-weight: 600; letter-spacing: 2px; margin-left: 8px;">PRIVATE BANKING</span>
                  </div>
                  <div style="background: #FFFFFF; padding: 28px; border: 1px solid #E5E2DA; border-top: none; border-radius: 0 0 10px 10px; color: #1A2420;">
                    <h2 style="margin: 0 0 10px; font-size: 19px; color: #1C4535;">Confirm Your Email Address</h2>
                    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
                      A Coinwise Bank Officer is opening an account with this email address. Please share the verification code below <strong>only</strong> if you requested this account.
                    </p>
                    <div style="text-align: center; background: #111C18; color: #FFFFFF; padding: 18px; border-radius: 8px; letter-spacing: 10px; font-size: 28px; font-weight: 700; font-family: monospace; margin: 20px 0;">
                      %s
                    </div>
                    <p style="margin: 0; font-size: 12.5px; color: #5C6862; line-height: 1.5;">
                      This code expires in <strong>10 minutes</strong>. If you did not authorize opening a Coinwise account, do not share this code.
                    </p>
                  </div>
                </div>
                """.formatted(otp);

        return sendEmail(toEmail, subject, htmlContent, "onboarding email OTP for " + toEmail);
    }

    private boolean sendEmail(String toEmail, String subject, String htmlContent, String fallbackLog) {
        if (apiKey == null || apiKey.isBlank() || secretKey == null || secretKey.isBlank()) {
            log.warn("MAILJET_API_KEY / MAILJET_SECRET_KEY not configured. Email skipped (dev mode): {}", fallbackLog);
            return false;
        }

        try {
            String credentials = apiKey.trim() + ":" + secretKey.trim();
            String basicAuth = "Basic " + Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8));

            Map<String, Object> message = Map.of(
                    "From", Map.of("Email", senderEmail.trim(), "Name", senderName.trim()),
                    "To", List.of(Map.of("Email", toEmail)),
                    "Subject", subject,
                    "HTMLPart", htmlContent
            );
            Map<String, Object> body = Map.of("Messages", List.of(message));

            String json = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(MAILJET_API_URL))
                    .header("Authorization", basicAuth)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Email sent via Mailjet from '{}' to '{}' (status {}, response={})",
                        senderEmail, toEmail, response.statusCode(), response.body());
                return true;
            }

            log.error("Mailjet API returned status {} from '{}' to '{}': {}",
                    response.statusCode(), senderEmail, toEmail, response.body());
            return false;
        } catch (Exception ex) {
            log.error("Failed to send email via Mailjet to {}: {}", toEmail, ex.getMessage());
            return false;
        }
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
