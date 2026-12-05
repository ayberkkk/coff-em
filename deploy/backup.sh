#!/bin/sh
# Coff'em — günlük veritabanı yedeği (sunucuda, repo kökünden çağrılır).
#
#   Elle:  sh deploy/backup.sh
#   Her gece 03:30 (crontab -e):
#     30 3 * * * cd /home/coffem && sh deploy/backup.sh >> backups/backup.log 2>&1
#
# Yedekler backups/ altında gzip'li SQL olarak durur; KEEP_DAYS günden eskiler silinir.
# Geri yükleme (DİKKAT: mevcut veriyi ezer):
#   gunzip -c backups/coffem-YYYY-MM-DD_HHMM.sql.gz | \
#     docker compose -f docker-compose.prod.yml exec -T db psql -U coffem -d coffem
set -eu

cd "$(dirname "$0")/.."
KEEP_DAYS="${KEEP_DAYS:-14}"
DIR="backups"
mkdir -p "$DIR"

FILE="$DIR/coffem-$(date +%Y-%m-%d_%H%M).sql.gz"
TMP="$FILE.part"

# --clean --if-exists: geri yüklerken tabloları önce düşürür, böylece dosya tek başına yeterli olur.
docker compose -f docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' | gzip > "$TMP"

# Boş/yarım dosyayı yedek sayma
if [ ! -s "$TMP" ] || [ "$(gzip -dc "$TMP" | head -c 100 | wc -c)" -lt 100 ]; then
  rm -f "$TMP"
  echo "$(date '+%F %T') HATA: yedek boş, silindi" >&2
  exit 1
fi
mv "$TMP" "$FILE"

find "$DIR" -name 'coffem-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
echo "$(date '+%F %T') ok: $FILE ($(du -h "$FILE" | cut -f1))"
