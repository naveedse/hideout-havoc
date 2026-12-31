#!/bin/bash
# Installs or updates Hideout Havoc on the server. Run with sudo from the uploaded folder. Safe to run again.
# Touches only its own site, service, user and settings file. Other sites are left alone.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Please run this with sudo."; exit 1; }
SITE=hideout-havoc.aivon.co
DIR=/var/www/$SITE
ENV=/etc/hideout-havoc.env
UP=$(cd "$(dirname "$0")/.." && pwd)

id hideout &>/dev/null || useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin hideout
mkdir -p "$DIR"
# Older /v.../ links stay, so a game that is open during an update still finds its files.
rsync -a --delete --filter='P /v*' --chown=root:root --chmod=D755,F644 "$UP/public/" "$DIR/public/"
rsync -a --delete --chown=root:root --chmod=D755,F644 "$UP/server/" "$DIR/server/"

if [ ! -f $ENV ]; then
  read -rp "Email address that receives registrations and feedback: " MAIL_TO
  while :; do
    read -rsp "Password for the mailbox info@aivon.co (nothing shows while you type): " PASS; echo
    case $PASS in ''|*\'*) echo "Empty, or it has a ' in it, which this file can't hold. Try again."; continue;; esac
    if SMTP_PASS=$PASS node --input-type=module -e "
      import { createRequire } from 'node:module'
      const mail = createRequire('$DIR/server/')('nodemailer')
      await mail.createTransport({ host: 'smtp.hostinger.com', port: 465, secure: true, auth: { user: 'info@aivon.co', pass: process.env.SMTP_PASS } }).verify().catch(e => { console.error(e.message); process.exit(1) })"
    then break; fi
    echo "The mail server did not accept that. Try again, or press Ctrl+C to stop."
  done
  (umask 077; cat > $ENV <<S
PORT=8787
DB_FILE=/var/lib/hideout-havoc/players.db
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=info@aivon.co
SMTP_PASS='$PASS'
MAIL_TO=$MAIL_TO
S
  )
  echo "Mailbox works."
fi

cp "$UP/deploy/hideout-havoc.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --quiet hideout-havoc
systemctl restart hideout-havoc

CONF=/etc/nginx/sites-available/$SITE
LINK=/etc/nginx/sites-enabled/$SITE
OLD=$(mktemp)
[ ! -f $CONF ] || cp $CONF "$OLD"
# A mistake here must never take the other sites down, so anything that fails brings back what was there.
undo() {
  if [ -s "$OLD" ]; then cp "$OLD" $CONF; else rm -f $LINK $CONF; fi
  nginx -t 2>/dev/null && systemctl reload nginx
  echo "$1 The web server is back to how it was."; exit 1
}
cp "$UP/deploy/nginx.conf" $CONF
ln -sfn $CONF $LINK
nginx -t || undo "nginx refused the new settings."
# A first install needs the plain site running before the certificate. An update goes live only once certbot has added HTTPS again.
[ -s "$OLD" ] || systemctl reload nginx
certbot --nginx -d $SITE --redirect --keep-until-expiring --non-interactive || undo "The certificate step failed."
rm -f "$OLD"

sleep 2
systemctl is-active hideout-havoc
curl -fsS https://$SITE/api/awards >/dev/null && echo "DONE: https://$SITE is online."
