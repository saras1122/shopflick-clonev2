package com.shopflick.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Turns on {@code @Scheduled} jobs unless {@code shopflick.scheduling.enabled} is false (tests). */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnBooleanProperty(name = "shopflick.scheduling.enabled", matchIfMissing = true)
public class SchedulingConfig {
}
