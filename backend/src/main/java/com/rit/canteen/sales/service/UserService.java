package com.rit.canteen.sales.service;

import com.rit.canteen.sales.model.*;
import com.rit.canteen.sales.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    /**
     * Check if a user exists by mobile number.
     * Returns a LoginResponse indicating whether the user exists.
     */
    public LoginResponse checkUserExists(String mobileNumber) {
        boolean exists = userRepository.existsByMobileNumber(mobileNumber);
        if (exists) {
            return new LoginResponse(true, "User found. Please enter your PIN.", true);
        } else {
            return new LoginResponse(true, "User not found. Please enter your name and create a PIN.", false);
        }
    }

    /**
     * Register a new user with name, mobile number and a 6-digit PIN.
     * Encrypts the PIN using BCrypt and marks the user as logged in.
     */
    public LoginResponse registerUser(String mobileNumber, String name, String pin) {
        if (userRepository.existsByMobileNumber(mobileNumber)) {
            return new LoginResponse(false, "User already exists. Please login instead.");
        }

        if (name == null || name.isBlank()) {
            return new LoginResponse(false, "Name is required for registration.");
        }

        if (pin == null || pin.length() != 6 || !pin.matches("^[0-9]{6}$")) {
            return new LoginResponse(false, "PIN must be exactly 6 digits.");
        }

        User user = new User();
        user.setMobileNumber(mobileNumber);
        user.setName(name);
        user.setPinHash(passwordEncoder.encode(pin));
        user.setLoggedIn(true);
        user.setLastLoginAt(LocalDateTime.now());
        user.setMembership("Guest User");

        userRepository.save(user);

        LoginResponse.UserDto userDto = new LoginResponse.UserDto(
                user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership()
        );

        return new LoginResponse(true, "Registration successful. You are now logged in.", userDto);
    }

    /**
     * Verify the PIN for an existing user and log them in.
     */
    public LoginResponse verifyPinAndLogin(String mobileNumber, String pin) {
        Optional<User> userOpt = userRepository.findByMobileNumber(mobileNumber);

        if (userOpt.isEmpty()) {
            return new LoginResponse(false, "User not found. Please register first.");
        }

        User user = userOpt.get();

        if (user.isSuspended()) {
            LoginResponse.UserDto userDto = new LoginResponse.UserDto(
                user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership()
            );
            return new LoginResponse(false, "Your account has been suspended. Please contact the administrator.", userDto);
        }

        if (!passwordEncoder.matches(pin, user.getPinHash())) {
            return new LoginResponse(false, "Incorrect PIN. Please try again.");
        }

        user.setLoggedIn(true);
        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        LoginResponse.UserDto userDto = new LoginResponse.UserDto(
                user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership()
        );

        return new LoginResponse(true, "Login successful.", userDto);
    }

    /**
     * Logout a user by updating their logged-in status.
     */
    public LoginResponse logout(String mobileNumber) {
        Optional<User> userOpt = userRepository.findByMobileNumber(mobileNumber);

        if (userOpt.isEmpty()) {
            return new LoginResponse(false, "User not found.");
        }

        User user = userOpt.get();
        user.setLoggedIn(false);
        userRepository.save(user);

        return new LoginResponse(true, "Logged out successfully.");
    }

    /**
     * Change a user's PIN after verifying the current one.
     */
    public LoginResponse changePin(String mobileNumber, String currentPin, String newPin) {
        Optional<User> userOpt = userRepository.findByMobileNumber(mobileNumber);

        if (userOpt.isEmpty()) {
            return new LoginResponse(false, "User not found.");
        }

        User user = userOpt.get();

        // Verify current PIN
        if (!passwordEncoder.matches(currentPin, user.getPinHash())) {
            return new LoginResponse(false, "Incorrect current PIN. Check and try again.");
        }

        // Validate new PIN format
        if (newPin == null || newPin.length() != 6 || !newPin.matches("^[0-9]{6}$")) {
            return new LoginResponse(false, "New PIN must be exactly 6 digits.");
        }

        // Check if new PIN is the same as current
        if (currentPin.equals(newPin)) {
            return new LoginResponse(false, "New PIN cannot be the same as the current one.");
        }

        // Update PIN
        user.setPinHash(passwordEncoder.encode(newPin));
        userRepository.save(user);

        return new LoginResponse(true, "Security PIN updated successfully.");
    }

    /**
     * Get user details by mobile number.
     */
    public LoginResponse.UserDto getUserByMobile(String mobileNumber) {
        Optional<User> userOpt = userRepository.findByMobileNumber(mobileNumber);
        if (userOpt.isEmpty()) {
            return null;
        }
        User user = userOpt.get();
        return new LoginResponse.UserDto(user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership());
    }

    /**
     * Get all registered users for administration dashboard (Paginated with Search).
     */
    public Page<LoginResponse.UserDto> getAllUsers(String search, Pageable pageable) {
        return getAllUsers(search, null, pageable);
    }

    public Page<LoginResponse.UserDto> getAllUsers(String search, String accountType, Pageable pageable) {
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        String cleanType = (accountType != null && !accountType.isBlank()) ? accountType.trim().toLowerCase() : null;
        Page<User> users = userRepository.findUsersFiltered(cleanSearch, cleanType, pageable);

        return users.map(user -> new LoginResponse.UserDto(
                user.getId(),
                user.getMobileNumber(),
                user.getName(),
                user.isLoggedIn(),
                user.isSuspended(),
                user.getRitzTokenBalance(),
                user.getMembership(),
                user.getAccountType(),
                user.getCollegeId(),
                user.getEmail()
        ));
    }

    /**
     * Update user details as an administrator or user.
     */
    public LoginResponse.UserDto updateUser(Long userId, String name, String mobileNumber, String newPin) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return null;
        }

        User user = userOpt.get();
        
        // Handle mobile number update with conflict check
        if (mobileNumber != null && !mobileNumber.equals(user.getMobileNumber())) {
            // Validate format
            if (!mobileNumber.matches("^[0-9]{10}$")) {
                return null; // Invalid format
            }
            
            // Check for conflict
            if (userRepository.existsByMobileNumber(mobileNumber)) {
                return null; // Conflict: mobile number already taken
            }
            user.setMobileNumber(mobileNumber);
        }
        
        if (name != null) user.setName(name);
        
        // Only update PIN if it is provided and valid
        if (newPin != null && !newPin.isBlank()) {
            if (newPin.length() == 6 && newPin.matches("^[0-9]{6}$")) {
                user.setPinHash(passwordEncoder.encode(newPin));
            }
        }

        userRepository.save(user);
        return new LoginResponse.UserDto(user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership());
    }

    /**
     * Toggle the suspension status of a user.
     */
    public LoginResponse.UserDto toggleSuspension(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return null;
        }

        User user = userOpt.get();
        user.setSuspended(!user.isSuspended());
        
        // If suspended, forcefully log them out
        if (user.isSuspended()) {
            user.setLoggedIn(false);
        }
        
        userRepository.save(user);
        return new LoginResponse.UserDto(user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership());
    }

    /**
     * Suspend a user by their mobile number.
     */
    public void suspendUserByMobile(String mobileNumber) {
        if (mobileNumber == null) return;
        userRepository.findByMobileNumber(mobileNumber).ifPresent(user -> {
            if (!user.isSuspended()) {
                user.setSuspended(true);
                user.setLoggedIn(false);
                userRepository.save(user);
            }
        });
    }

    /**
     * Delete a user from the system.
     */
    public void deleteUser(Long userId) {
        userRepository.deleteById(userId);
    }

    /**
     * Authenticate or create a customer user via Firebase/Google login.
     */
    public boolean existsByEmail(String email) {
        if (email == null) return false;
        return userRepository.existsByEmail(email.trim().toLowerCase());
    }

    public LoginResponse firebaseLoginOrCreate(String email, String name, String mobileNumber) {
        if (email == null || email.isBlank()) {
            return new LoginResponse(false, "Email is required for Google authentication.");
        }

        String cleanEmail = email.trim().toLowerCase();
        String finalName = name != null ? name : "Google User";
        String membership = (cleanEmail.endsWith("@ritchennai.edu.in") || cleanEmail.endsWith(".ritchennai.edu.in")) ? "RIT Student" : "Guest User";

        Optional<User> userOpt = userRepository.findByEmail(cleanEmail);
        User user;

        if (userOpt.isPresent()) {
            user = userOpt.get();
            if (user.isSuspended()) {
                return new LoginResponse(false, "Your account has been suspended. Please contact the administrator.");
            }
            user.setName(finalName);
            user.setMembership(membership);
            user.setLoggedIn(true);
            user.setLastLoginAt(LocalDateTime.now());
            userRepository.save(user);
        } else {
            if (mobileNumber == null || !mobileNumber.matches("^[0-9]{10}$")) {
                return new LoginResponse(false, "A valid 10-digit mobile number is required for first-time registration.");
            }
            if (userRepository.existsByMobileNumber(mobileNumber)) {
                return new LoginResponse(false, "This mobile number is already registered to another account.");
            }

            user = new User();
            user.setEmail(cleanEmail);
            user.setName(finalName);
            user.setMembership(membership);
            user.setMobileNumber(mobileNumber);
            user.setPinHash(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
            user.setLoggedIn(true);
            user.setLastLoginAt(LocalDateTime.now());
            userRepository.save(user);
        }

        LoginResponse.UserDto userDto = new LoginResponse.UserDto(
                user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership()
        );

        return new LoginResponse(true, "Login successful.", userDto);
    }

    /**
     * Authenticate or create a visitor guest user for the ordering site.
     * Supports both optional custom name and optional 10-digit mobile number.
     * If mobile number is omitted, generates a unique 10-digit guest mobile number (e.g. 90XXXXXXXX).
     */
    public LoginResponse guestLoginOrCreate(String name, String mobileNumber) {
        String cleanName = (name != null && !name.trim().isEmpty()) ? name.trim() : "Guest Visitor";
        User user;

        if (mobileNumber != null && !mobileNumber.trim().isEmpty()) {
            String cleanMobile = mobileNumber.trim();
            if (!cleanMobile.matches("^[0-9]{10}$")) {
                return new LoginResponse(false, "Mobile number must be a valid 10-digit number.");
            }

            Optional<User> existingUserOpt = userRepository.findByMobileNumber(cleanMobile);
            if (existingUserOpt.isPresent()) {
                user = existingUserOpt.get();
                if (user.isSuspended()) {
                    return new LoginResponse(false, "Your account has been suspended. Please contact the administrator.");
                }
                // If custom name was provided, update it
                if (name != null && !name.trim().isEmpty()) {
                    user.setName(cleanName);
                }
                if (user.getMembership() == null || user.getMembership().isBlank()) {
                    user.setMembership("Guest Visitor");
                }
                user.setLoggedIn(true);
                user.setLastLoginAt(LocalDateTime.now());
                user.setUpdatedAt(LocalDateTime.now());
                userRepository.save(user);
            } else {
                user = new User();
                user.setMobileNumber(cleanMobile);
                user.setName(cleanName);
                user.setMembership("Guest Visitor");
                user.setPinHash(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
                user.setLoggedIn(true);
                user.setCreatedAt(LocalDateTime.now());
                user.setUpdatedAt(LocalDateTime.now());
                user.setLastLoginAt(LocalDateTime.now());
                userRepository.save(user);
            }
        } else {
            // Instant 1-tap guest access: Generate a unique 10-digit guest number starting with 90
            String guestMobile = null;
            java.util.concurrent.ThreadLocalRandom random = java.util.concurrent.ThreadLocalRandom.current();
            for (int i = 0; i < 25; i++) {
                long randomSuffix = random.nextLong(10000000L, 99999999L);
                String candidate = "90" + randomSuffix;
                if (!userRepository.existsByMobileNumber(candidate)) {
                    guestMobile = candidate;
                    break;
                }
            }

            if (guestMobile == null) {
                return new LoginResponse(false, "Could not generate a unique guest session. Please try again.");
            }

            user = new User();
            user.setMobileNumber(guestMobile);
            user.setName(cleanName);
            user.setMembership("Guest Visitor");
            user.setPinHash(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
            user.setLoggedIn(true);
            user.setCreatedAt(LocalDateTime.now());
            user.setUpdatedAt(LocalDateTime.now());
            user.setLastLoginAt(LocalDateTime.now());
            userRepository.save(user);
        }

        LoginResponse.UserDto userDto = new LoginResponse.UserDto(
                user.getId(), user.getMobileNumber(), user.getName(), user.isLoggedIn(), user.isSuspended(), user.getRitzTokenBalance(), user.getMembership()
        );

        return new LoginResponse(true, "Guest login successful.", userDto);
    }
}
