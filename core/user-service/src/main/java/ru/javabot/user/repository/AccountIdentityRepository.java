package ru.javabot.user.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.user.dao.AccountIdentityDao;

import java.util.List;
import java.util.Optional;

public interface AccountIdentityRepository
        extends JpaRepository<AccountIdentityDao, Long> {

    Optional<AccountIdentityDao> findByProviderAndExternalId(
            AccountProvider provider,
            String externalId
    );

    List<AccountIdentityDao> findAllByUser_Id(Long userId);
}