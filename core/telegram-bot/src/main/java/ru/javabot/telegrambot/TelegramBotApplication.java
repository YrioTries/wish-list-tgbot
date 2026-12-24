package ru.javabot.telegrambot;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableFeignClients(basePackages = "ru.javabot.interaction_api")
@SpringBootApplication
public class TelegramBotApplication {
	public static void main(String[] args) {
		System.setProperty("http.proxyHost", "206.189.130.35");
		System.setProperty("http.proxyPort", "3128");

		SpringApplication.run(TelegramBotApplication.class, args);
	}
}