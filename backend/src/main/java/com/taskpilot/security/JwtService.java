package com.taskpilot.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Service
@Slf4j
public class JwtService {

    private static final int MIN_SECRET_BYTES = 32; // HS256 needs at least 256 bits

    @Value("${taskpilot.jwt.secret:}")
    private String secret;

    @Value("${taskpilot.jwt.expiration-ms}")
    private long expirationMs;

    private SecretKey key;

    // No secret configured: generate a random one so a forgeable default can never be used.
    // Tokens then stop working when the server restarts, which is fine for local development.
    // A configured secret that is too short is a misconfiguration: refuse to start.
    @PostConstruct
    void initKey() {
        if (secret == null || secret.isBlank()) {
            byte[] random = new byte[64];
            new SecureRandom().nextBytes(random);
            key = Keys.hmacShaKeyFor(random);
            log.warn("JWT_SECRET is not set: using a random signing key. Logins won't survive a restart. "
                    + "Set JWT_SECRET (at least {} bytes) in any shared or production environment.", MIN_SECRET_BYTES);
            return;
        }
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least " + MIN_SECRET_BYTES + " bytes long");
        }
        key = Keys.hmacShaKeyFor(bytes);
    }

    public String generateToken(UserDetails userDetails) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(userDetails.getUsername())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    /**
     * Verifies the signature and expiry, then returns the username.
     *
     * @throws JwtException if the token is malformed, tampered with or expired
     */
    public String extractUsername(String token) {
        return parse(token).getSubject();
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        Claims claims = parse(token); // parsing already rejects expired or badly signed tokens
        return userDetails.getUsername().equals(claims.getSubject());
    }

    private Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
