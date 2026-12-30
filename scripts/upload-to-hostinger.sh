#!/bin/sh
# Uploads the built website (dist/) to Hostinger over FTP.
#
#   sh scripts/upload-to-hostinger.sh <ftp-username> <ftp-host>
#
# Find both in hPanel -> Files -> FTP Accounts. lftp asks for the FTP
# password itself - it is never stored in this script or on disk.
#
# Uploads into public_html (or straight into the FTP root if the FTP account
# already starts inside public_html). Existing files are overwritten; old
# files that are no longer in dist/ are left alone (harmless, and it keeps
# browser tabs opened before the upload working).
#
# File permissions are uploaded as they are in dist/ (the build makes them
# 644/755). The chmod at the end also fixes the root files that once went up
# owner-only and made Hostinger answer 403 (robots.txt, sitemap.xml, ads.txt,
# .htaccess).

set -e
USER_NAME="$1"
HOST="$2"
if [ -z "$USER_NAME" ] || [ -z "$HOST" ]; then
  echo "usage: sh scripts/upload-to-hostinger.sh <ftp-username> <ftp-host>"
  exit 1
fi

DIST_DIR="$(cd "$(dirname "$0")/.." && pwd)/dist"
if [ ! -f "$DIST_DIR/index.html" ]; then
  echo "dist/ not found - run 'npm run build' first"
  exit 1
fi

echo "Uploading $(find "$DIST_DIR" -type f | wc -l | tr -d ' ') files from $DIST_DIR to $HOST ..."
lftp -u "$USER_NAME" "$HOST" -e "
set ssl:verify-certificate no;
set net:max-retries 3;
set net:timeout 30;
set cmd:fail-exit no;
cd public_html;
set cmd:fail-exit yes;
echo Uploading into: ; pwd;
mirror --reverse --parallel=8 --verbose=1 --exclude-glob .DS_Store '$DIST_DIR' .;
set cmd:fail-exit no;
echo Making key files readable by the web server ;
chmod 644 .htaccess robots.txt sitemap.xml sitemap.txt ads.txt _redirects llms.txt index.html;
bye
"
echo "Done. Open https://bookoceanbd.com and press Cmd+Shift+R."
