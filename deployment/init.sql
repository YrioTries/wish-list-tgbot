\set ON_ERROR_STOP on
\getenv user_pwd USER_DB_PASSWORD
\getenv wishlist_pwd WISHLIST_DB_PASSWORD
CREATE ROLE user_service LOGIN PASSWORD :'user_pwd';
CREATE ROLE wishlist_service LOGIN PASSWORD :'wishlist_pwd';
CREATE DATABASE user_db OWNER user_service;
CREATE DATABASE wishlist_db OWNER wishlist_service;
REVOKE CONNECT ON DATABASE user_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE wishlist_db FROM PUBLIC;
GRANT CONNECT ON DATABASE user_db TO user_service;
GRANT CONNECT ON DATABASE wishlist_db TO wishlist_service;
