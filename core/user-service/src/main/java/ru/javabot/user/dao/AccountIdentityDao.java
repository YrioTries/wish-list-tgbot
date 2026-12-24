package ru.javabot.user.dao;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;

@Entity
@Table(
        name = "account_identities",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_provider_external_id",
                        columnNames = {"provider", "external_id"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AccountIdentityDao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    UserDao user;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider", nullable = false, length = 30)
    AccountProvider provider;

    @Column(name = "external_id", nullable = false, length = 255)
    String externalId;
}
