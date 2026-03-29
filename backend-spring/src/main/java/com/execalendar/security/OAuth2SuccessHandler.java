package com.execalendar.security;

import com.execalendar.model.AppUser;
import com.execalendar.repository.AppUserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final JwtTokenProvider jwtTokenProvider;
    private final AppUserRepository appUserRepository;

    @Value("${app.base-url}")
    private String appBaseUrl;

    @Value("${app.allowed-domain}")
    private String allowedDomain;

    @Value("${app.admin-email}")
    private String adminEmail;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        String email     = oAuth2User.getAttribute("email");
        String googleId  = oAuth2User.getAttribute("sub");
        String name      = oAuth2User.getAttribute("name");
        String picture   = oAuth2User.getAttribute("picture");

        // Domain restriction: Only @mykaarma.com
        if (email == null || !email.toLowerCase().endsWith("@" + allowedDomain)) {
            log.warn("Blocked login attempt from unauthorized domain: {}", email);
            response.sendRedirect(appBaseUrl + "/login?error=unauthorized_domain");
            return;
        }

        // Upsert user in DB
        AppUser.Role role = adminEmail.equalsIgnoreCase(email)
                ? AppUser.Role.ADMIN
                : AppUser.Role.VIEWER;

        AppUser user = appUserRepository.findByGoogleId(googleId).orElseGet(() ->
            AppUser.builder()
                .googleId(googleId)
                .email(email)
                .name(name)
                .pictureUrl(picture)
                .role(role)
                .build()
        );
        user.setName(name);
        user.setPictureUrl(picture);
        user.setLastLogin(LocalDateTime.now());
        // Preserve ADMIN role if already set
        if (user.getRole() != AppUser.Role.ADMIN) {
            user.setRole(role);
        }
        appUserRepository.save(user);

        // Generate JWT and set as HttpOnly cookie
        String jwt = jwtTokenProvider.generateToken(email, name, user.getRole().name(), picture);

        Cookie cookie = new Cookie("auth_token", jwt);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(86400); // 24 hours
        // cookie.setSecure(true); // Enable in production (HTTPS)
        response.addCookie(cookie);

        log.info("Successful Google SSO login: {} ({})", name, email);
        getRedirectStrategy().sendRedirect(request, response, appBaseUrl + "/dashboard");
    }
}
