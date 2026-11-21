package com.coinwise;

import com.coinwise.infrastructure.config.DotenvConfig;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CoinwiseApplication {

    public static void main(String[] args) {
        // Load .env configuration before Spring context initializes
        DotenvConfig.load();

        SpringApplication.run(CoinwiseApplication.class, args);
    }
}
