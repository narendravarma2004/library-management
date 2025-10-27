package com.librario.librarymanagement.controller;

import com.librario.librarymanagement.entity.User;
import com.librario.librarymanagement.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;
import java.util.Collections;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    public ResponseEntity<Map<String,String>> register(@RequestBody User userRequest) {
        if (userService.findByEmail(userRequest.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("message", "Email already registered!"));
        }

        User user = new User();
        user.setName(userRequest.getName());
        user.setEmail(userRequest.getEmail());
        user.setPassword(userRequest.getPassword());

        // Accept role from request. For security, validate allowed roles here.
        String requestedRole = userRequest.getRole();
        if (requestedRole != null && (requestedRole.equals("ADMIN") || requestedRole.equals("LIBRARIAN") || requestedRole.equals("USER"))) {
            user.setRole(requestedRole);
        } else {
            user.setRole("USER");  // default fallback role
        }

        user.setVerified(false);

        userService.saveUser(user);
        userService.generateAndSendOtp(user);

        return ResponseEntity.ok(Collections.singletonMap("message", "OTP sent to your email. Please verify before login."));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String,String>> verifyOtp(@RequestParam String email, @RequestParam String otp) {
        boolean verified = userService.verifyOtp(email, otp);
        if (!verified) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("message", "Invalid or expired OTP!"));
        }
        return ResponseEntity.ok(Collections.singletonMap("message", "OTP verified successfully! You can now log in."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User loginRequest) {
        return userService.findByEmail(loginRequest.getEmail())
                .map(user -> {
                    if (!user.isVerified()) {
                        return ResponseEntity.badRequest().body(
                                Collections.singletonMap("message", "Account not verified. Please verify via OTP.")
                        );
                    }
                    if (userService.checkPassword(loginRequest.getPassword(), user.getPassword())) {
                        // Generate JWT token passing user instance (to include role)
                        String token = userService.generateJwtToken(user);
                        return ResponseEntity.ok(
                                Map.of("message", "Login successful!", "token", token)
                        );
                    } else {
                        return ResponseEntity.badRequest().body(
                                Collections.singletonMap("message", "Invalid password!")
                        );
                    }
                })
                .orElse(ResponseEntity.badRequest().body(
                        Collections.singletonMap("message", "User not found!")
                ));
    }


    @PostMapping("/request-password-reset")
    public ResponseEntity<Map<String,String>> requestPasswordReset(@RequestParam String email) {
        Optional<User> userOpt = userService.findByEmail(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("message", "Email not found"));
        }
        User user = userOpt.get();
        userService.generateAndSendOtp(user);  // reuse OTP sending logic for reset
        return ResponseEntity.ok(Collections.singletonMap("message", "OTP sent to your email."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String,String>> resetPassword(@RequestParam String email, @RequestParam String otp, @RequestBody Map<String, String> payload) {
        String newPassword = payload.get("newPassword");
        if (!userService.verifyOtp(email, otp)) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("message", "Invalid or expired OTP"));
        }
        Optional<User> userOpt = userService.findByEmail(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("message", "User not found"));
        }
        User user = userOpt.get();
        user.setPassword(new BCryptPasswordEncoder().encode(newPassword));
        user.setOtp(null);
        user.setOtpExpiryTime(null);
        userService.saveUser(user);
        return ResponseEntity.ok(Collections.singletonMap("message", "Password reset successful"));
    }
}
