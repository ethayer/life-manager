#!/bin/sh
# Starts as root only to fix ownership of the data folders, then runs the
# app as the unprivileged node user.
#
# Docker creates a missing bind-mount folder (like ./data/db) as root, and
# the node user can't write there, so SQLite fails with "unable to open
# database file". Taking ownership here means a fresh server just works.
set -e

if [ "$(id -u)" = "0" ]; then
  for dir in "$(dirname "$DATABASE_PATH")" "$ATTACHMENTS_DIR"; do
    [ -n "$dir" ] || continue
    mkdir -p "$dir"
    # Only touch what isn't node's yet: cheap on a big attachments folder.
    find "$dir" ! -user node -exec chown node:node {} +
  done
  exec setpriv --reuid=node --regid=node --init-groups "$@"
fi

exec "$@"
