package com.shopflick.analytics;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Dev only: {@code --shopflick.demo.orders=10000} adds that many demo orders at start-up (T7.03). */
@Component
@Profile("dev")
class DemoOrdersOnStartup implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoOrdersOnStartup.class);

    private final DemoOrderGenerator generator;
    private final int count;

    DemoOrdersOnStartup(DemoOrderGenerator generator, @Value("${shopflick.demo.orders:0}") int count) {
        this.generator = generator;
        this.count = count;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (count > 0) {
            log.info("Added {} demo orders", generator.generate(count, 42));
        }
    }
}
