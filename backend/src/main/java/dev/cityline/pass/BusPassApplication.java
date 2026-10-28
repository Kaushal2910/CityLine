package dev.cityline.pass;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BusPassApplication {

    public static void main(String[] args) {
        SpringApplication.run(BusPassApplication.class, args);
    }
}
