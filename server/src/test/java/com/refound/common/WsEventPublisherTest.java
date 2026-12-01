package com.refound.common;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.SimpMessagingTemplate;

class WsEventPublisherTest {

    @Test
    void brokerLoiKhongNemRaNgoai() {
        SimpMessagingTemplate template = mock(SimpMessagingTemplate.class);
        doThrow(new MessageDeliveryException("broker dừng"))
                .when(template).convertAndSendToUser(anyString(), anyString(), any(Object.class));

        assertThatCode(() -> new WsEventPublisher(template).send(UUID.randomUUID(), Map.of("type", "claim.updated")))
                .doesNotThrowAnyException();
    }
}
