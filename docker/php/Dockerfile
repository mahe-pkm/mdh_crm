FROM composer:2 AS composer
FROM php:8.3-apache-bookworm
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite
COPY docker/php/mdh.conf /etc/apache2/conf-available/mdh.conf
RUN a2enconf mdh
