package com.refound.common;

import com.refound.auth.application.JwtIssuer;
import com.refound.auth.infrastructure.UserRepository;
import java.security.Principal;
import java.util.UUID;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * STOMP qua WebSocket thuần ở {@code /ws} (06 §6.3, ADR-07). Xác thực ở frame {@code CONNECT} bằng JWT của app
 * (X20); tài khoản không còn {@code active} cũng bị từ chối như REST (X19). Client chỉ được SUBSCRIBE
 * {@code /user/queue/events}, không được SEND: mọi ghi đi qua REST.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    static final String EVENTS = "/user/queue/events";
    private static final long[] HEARTBEAT = {20_000, 20_000};

    private final JwtDecoder jwt;
    private final UserRepository users;

    public WebSocketConfig(JwtIssuer issuer, UserRepository users) {
        this.jwt = issuer.decoder();
        this.users = users;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").setAllowedOriginPatterns("*"); // app native không gửi Origin của trình duyệt
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        ThreadPoolTaskScheduler heartbeat = new ThreadPoolTaskScheduler();
        heartbeat.setPoolSize(1);
        heartbeat.setThreadNamePrefix("ws-heartbeat-");
        heartbeat.initialize();
        registry.enableSimpleBroker("/queue").setHeartbeatValue(HEARTBEAT).setTaskScheduler(heartbeat);
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor stomp = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (stomp == null || stomp.getCommand() == null) {
                    return message;
                }
                switch (stomp.getCommand()) {
                    case CONNECT -> stomp.setUser(authenticate(stomp.getFirstNativeHeader("Authorization")));
                    case SUBSCRIBE -> {
                        if (!EVENTS.equals(stomp.getDestination())) {
                            throw new MessageDeliveryException("Chỉ được nghe " + EVENTS);
                        }
                    }
                    case SEND -> throw new MessageDeliveryException("Gửi dữ liệu qua REST, không qua WebSocket");
                    default -> { }
                }
                return message;
            }
        });
    }

    /** Principal là {@code userId}: {@code convertAndSendToUser(userId, ...)} chỉ tới đúng người đó (X21). */
    private Principal authenticate(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new MessageDeliveryException("Thiếu JWT");
        }
        try {
            String subject = jwt.decode(header.substring(7)).getSubject();
            UUID id = UUID.fromString(subject);
            boolean active = users.findStatusAndRole(id).map(s -> "active".equals(s.status())).orElse(false);
            if (!active) {
                throw new MessageDeliveryException("Tài khoản không còn hoạt động");
            }
            return () -> subject;
        } catch (JwtException | IllegalArgumentException e) {
            throw new MessageDeliveryException("JWT không hợp lệ");
        }
    }
}
