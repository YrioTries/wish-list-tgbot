package ru.javabot.user.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import ru.javabot.interaction_api.exeption.NotFoundException;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.interaction_api.model.user.dto.UserDto;
import ru.javabot.user.dao.AccountIdentityDao;
import ru.javabot.user.dao.UserDao;
import ru.javabot.user.dao.UserMapper;
import ru.javabot.user.repository.AccountIdentityRepository;
import ru.javabot.user.repository.UserRepository;

import java.util.Optional;

@Service
public class AccountIdentityServiceImpl implements AccountIdentityService {
    private final AccountIdentityRepository identities;
    private final UserRepository users;
    private final UserMapper mapper;
    private final TransactionTemplate transaction;

    public AccountIdentityServiceImpl(AccountIdentityRepository identities, UserRepository users,
                                      UserMapper mapper, PlatformTransactionManager manager) {
        this.identities = identities;
        this.users = users;
        this.mapper = mapper;
        transaction = new TransactionTemplate(manager);
        transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    private Optional<UserDto> lookup(AccountProvider provider, String externalId) {
        return identities.findByProviderAndExternalId(provider, externalId)
                .map(identity -> mapper.toDto(identity.getUser()));
    }

    @Override
    public UserDto findByIdentity(AccountProvider provider, String externalId) {
        return transaction.execute(status -> lookup(provider, externalId)
                .orElseThrow(() -> new NotFoundException("Привязка аккаунта не найдена")));
    }

    @Override
    public UserDto getOrCreateUser(AccountProvider provider, String externalId, String displayName) {
        try {
            return transaction.execute(status -> lookup(provider, externalId).orElseGet(() -> {
                String name = displayName == null || displayName.isBlank() ? null : displayName.strip();
                UserDao user = users.save(UserDao.builder().displayName(name).build());
                identities.saveAndFlush(AccountIdentityDao.builder().provider(provider)
                        .externalId(externalId).user(user).build());
                return mapper.toDto(user);
            }));
        } catch (DataIntegrityViolationException conflict) {
            // A concurrent insert may have won. The failed transaction has already rolled back.
            return transaction.execute(status -> lookup(provider, externalId).orElseThrow(() -> conflict));
        }
    }
}
