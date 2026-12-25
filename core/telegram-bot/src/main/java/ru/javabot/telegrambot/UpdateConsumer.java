package ru.javabot.telegrambot;

import lombok.RequiredArgsConstructor;
import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.telegram.telegrambots.longpolling.util.LongPollingSingleThreadUpdateConsumer;
import org.telegram.telegrambots.meta.api.methods.send.SendMessage;
import org.telegram.telegrambots.meta.api.objects.CallbackQuery;
import org.telegram.telegrambots.meta.api.objects.Update;
import org.telegram.telegrambots.meta.api.objects.User;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.ReplyKeyboardMarkup;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardButton;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardRow;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.KeyboardRow;
import org.telegram.telegrambots.meta.exceptions.TelegramApiException;
import org.telegram.telegrambots.meta.generics.TelegramClient;
import ru.javabot.interaction_api.model.wishlist.client.WishlistClient;
import ru.javabot.interaction_api.model.wishlist.dto.AccessRights;
import ru.javabot.interaction_api.model.wishlist.dto.CreateWishlistRequest;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import ru.javabot.interaction_api.model.identity.client.AccountIdentityClient;
import ru.javabot.interaction_api.model.identity.dto.TelegramUserRequest;
import ru.javabot.interaction_api.model.user.dto.UserDto;

@Slf4j
@Component
@RequiredArgsConstructor
public class UpdateConsumer implements LongPollingSingleThreadUpdateConsumer {

    private final TelegramClient telegramClient;
    private final AccountIdentityClient identities;
    @Value("${WISHLY_BOT_KEY}")
    private String botKey;
    private final WishlistClient wishlistClient;


    @SneakyThrows
    @Override
    public void consume(Update update) {
        try {
            process(update);
        } catch (feign.FeignException ex) {
            log.warn("Wishly request failed, status {}", ex.status(), ex);
            if (update.hasMessage()) {
                sendMessage(update.getMessage().getChatId(), "Не удалось подтвердить результат операции.");
            } else if (update.hasCallbackQuery() && update.getCallbackQuery().getMessage() != null) {
                sendMessage(update.getCallbackQuery().getMessage().getChatId(), "Не удалось подтвердить результат операции.");
            }
        }
    }

    private void process(Update update) throws TelegramApiException {
        if (update.hasMessage() && update.getMessage().hasText()) {
            String messageText = update.getMessage().getText();
            Long chatId = update.getMessage().getChatId();

            switch (messageText) {
                case "/start" -> {
                    resolve(update.getMessage().getFrom());
                    sendMainMenu(chatId);
                }
                case "/keyboard" -> sendKeyBoard(chatId);
                case "Привет" -> sendMyName(chatId, update.getMessage().getFrom());
                case "Создать вишлист" -> createWishlist(chatId, update.getMessage().getFrom());
                default -> {
                    sendMessage(chatId, "Я пока не знаю как отвечать на такие сообщения, но я быстро учусь!"
                    );
                }
            }
        } else if (update.hasCallbackQuery()) {
            var callback = update.getCallbackQuery();
            telegramClient.execute(org.telegram.telegrambots.meta.api.methods.AnswerCallbackQuery.builder()
                    .callbackQueryId(callback.getId()).build());
            handleCallBackQuery(callback);

        }
    }

    private UserDto resolve(User user) {
        String name = user.getFirstName();
        if (name != null && name.length() > 100) {
            name = null;
        }
        return identities.resolveTelegram(botKey, new TelegramUserRequest(user.getId(), name));
    }

    private void createWishlist(Long chatId, User user) {
        Long ownerId = resolve(user).getId();
        var request = new CreateWishlistRequest("Мой вишлист", AccessRights.PRIVATE);
        wishlistClient.addNewWishlist(ownerId, request);
        sendMessage(chatId, "Личный список создан.");
    }

    private void sendMyName(Long chatId, User user) {
        var text = "Привет!\n\nТебя зовут: %s\nВаш ник: @%s"
                .formatted(
                        user.getFirstName() + " " + user.getLastName(),
                        user.getUserName()
                );

        sendMessage(chatId, text);
    }

    private void sendKeyBoard(Long chatId) throws TelegramApiException {

        SendMessage message = SendMessage.builder()
                .text("Обычная клавиатура")
                .chatId(chatId)
                .build();

        List<KeyboardRow> keyboardRows = List.of(
                new KeyboardRow("Привет", "Пока", "Ариведерчи")
        );

        ReplyKeyboardMarkup markup = new ReplyKeyboardMarkup(keyboardRows);
        message.setReplyMarkup(markup);
        telegramClient.execute(message);
    }


    private void handleCallBackQuery(CallbackQuery callbackQuery) {
        var data = callbackQuery.getData();
        if (callbackQuery.getMessage() == null || data == null) {
            return;
        }
        var chatId = callbackQuery.getMessage().getChatId();
        var user = callbackQuery.getFrom();

        switch (data) {
            case "first_button" -> createWishlist(chatId, user);
            case "second_button" -> sendMessage(chatId, "Добавление пока недоступно");
            case "third_button" -> sendMessage(chatId, "Удаление пока недоступно");
            default -> sendMessage(chatId, "Нажмите на кнопку");
        }
    }

    @SneakyThrows
    private void sendMessage(Long chatId, String messageText) {
        SendMessage message = SendMessage.builder()
                .text(messageText)
                .chatId(chatId)
                .build();

        telegramClient.execute(message);
    }

    private void sendMainMenu(Long chatId) throws TelegramApiException {
        SendMessage message = SendMessage.builder()
                .text("Выберите действие:")
                .chatId(chatId)
                .build();
        var button1 = InlineKeyboardButton.builder()
                .text("Создать новый список")
                .callbackData("first_button")
                .build();

        var button2 = InlineKeyboardButton.builder()
                .text("Добавить желание")
                .callbackData("second_button")
                .build();

        var button3 = InlineKeyboardButton.builder()
                .text("Удалить список")
                .callbackData("third_button")
                .build();
        List<InlineKeyboardRow> keyboardRows = List.of(
                new InlineKeyboardRow(button1),
                new InlineKeyboardRow(button2),
                new InlineKeyboardRow(button3)

        );
        InlineKeyboardMarkup markup = new InlineKeyboardMarkup(keyboardRows);

        message.setReplyMarkup(markup);
        telegramClient.execute(message);
    }
}
