package com.taskpilot.service;

import com.taskpilot.dto.AuthResponse;
import com.taskpilot.dto.LoginRequest;
import com.taskpilot.dto.RegisterRequest;
import com.taskpilot.dto.UserResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.model.Role;
import com.taskpilot.model.User;
import com.taskpilot.repository.UserRepository;
import com.taskpilot.security.JwtService;
import com.taskpilot.security.LoginAttemptService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final org.springframework.security.core.userdetails.UserDetailsService userDetailsService;
    private final LoginAttemptService loginAttemptService;

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BadRequestException("Username already taken");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already registered");
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword())) // hash it — never store plain text
                .fullName(request.getFullName())
                .role(Role.MEMBER)
                .build();
        user = userRepository.save(user);

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder().token(token).user(UserResponse.from(user)).build();
    }

    public AuthResponse login(LoginRequest request, String clientAddress) {
        loginAttemptService.checkAllowed(clientAddress, request.getUsername()); // 429 while rate limited

        // Delegates to Spring Security: checks the username exists and the password matches
        // the stored BCrypt hash. Throws BadCredentialsException if not.
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
        } catch (AuthenticationException ex) {
            loginAttemptService.recordFailure(clientAddress, request.getUsername());
            throw new BadCredentialsException("Invalid username or password");
        }
        loginAttemptService.recordSuccess(clientAddress, request.getUsername());

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadRequestException("Invalid username or password"));

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder().token(token).user(UserResponse.from(user)).build();
    }
}