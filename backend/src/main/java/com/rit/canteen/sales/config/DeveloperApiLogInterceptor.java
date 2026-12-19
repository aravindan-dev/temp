package com.rit.canteen.sales.config;

import com.rit.canteen.sales.model.DeveloperApiKey;
import com.rit.canteen.sales.model.DeveloperApiLog;
import com.rit.canteen.sales.repository.DeveloperApiKeyRepository;
import com.rit.canteen.sales.repository.DeveloperApiLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Optional;

@Component
public class DeveloperApiLogInterceptor implements HandlerInterceptor {

    @Autowired
    private DeveloperApiKeyRepository keyRepository;

    @Autowired
    private DeveloperApiLogRepository logRepository;

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) throws Exception {
        String uri = request.getRequestURI();
        if (uri.startsWith("/api/developer/v1/")) {
            String apiKeyHeader = request.getHeader("X-Developer-Key");
            String method = request.getMethod();
            int status = response.getStatus();
            String clientIp = request.getHeader("X-Forwarded-For");
            if (clientIp == null || clientIp.isEmpty()) {
                clientIp = request.getRemoteAddr();
            }

            DeveloperApiLog log = new DeveloperApiLog();
            log.setEndpoint(uri);
            log.setMethod(method);
            log.setStatus(status);
            log.setClientIp(clientIp);

            String responseBody = (String) request.getAttribute("developer_api_response_body");
            if (responseBody != null) {
                log.setResponseBody(responseBody);
            }

            if (apiKeyHeader != null && !apiKeyHeader.trim().isEmpty()) {
                log.setApiKey(apiKeyHeader);
                Optional<DeveloperApiKey> keyOpt = keyRepository.findByApiKey(apiKeyHeader);
                if (keyOpt.isPresent()) {
                    DeveloperApiKey key = keyOpt.get();
                    log.setAppId(key.getAppId());
                    log.setUserId(key.getUserId());
                    log.setUserType(key.getUserType());
                }
            }

            logRepository.save(log);
        }
    }
}
