package com.shopflick;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ShopflickApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopflickApplication.class, args);
    }
}
