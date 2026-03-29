package com.execalendar;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ExecCalendarApplication {
    public static void main(String[] args) {
        SpringApplication.run(ExecCalendarApplication.class, args);
    }
}
