#!/usr/bin/env sh
set -e

# Render (and Railway/Fly) injects PORT; default to 10000
PORT="${PORT:-10000}"

sed -ri "s/Listen [0-9]+/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

# Ensure runtime directories exist and are writable
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

# Cache Laravel config, routes, and views for faster production responses
php artisan config:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Run database migrations automatically only when explicitly enabled
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    php artisan migrate --force
fi

exec apache2-foreground
