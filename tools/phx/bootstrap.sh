#!/bin/bash
# Once as root, passing the deployment PUBLIC key as one argument.
set -euo pipefail
umask 022
[[ $EUID == 0 && $# == 1 && $1 =~ ^ssh-ed25519\ [A-Za-z0-9+/]{68}$ ]] || exit 2
python=/usr/libexec/platform-python
"$python" -I -c 'import tarfile, http.server, fcntl'
key=$(mktemp)
candidate=$(mktemp /etc/ssh/sshd_config.phx.XXXXXXXX)
trap 'rm -f "$key" "$candidate"' EXIT
echo "$1" > "$key"
ssh-keygen -lf "$key" >/dev/null
home=/home/pnwdeploy
if ! id pnwdeploy >/dev/null 2>&1; then
  [[ ! -e "$home" ]]
  useradd -M -U -d "$home" -s /bin/bash -c 'PNW release account' pnwdeploy
fi
[[ $(getent passwd pnwdeploy | cut -d: -f5-) == "PNW release account:$home:/bin/bash" ]]
[[ $(id -Gn pnwdeploy) == pnwdeploy && $(id -u pnwdeploy) != 0 ]]
install -d -m 755 "$home" "$home/.ssh" /var/lib/pnw-angler
install -d -m 755 -o pnwdeploy -g pnwdeploy /var/lib/pnw-angler/releases

cat > /usr/local/bin/pnw-private.py <<'PYTHON'
import fcntl
import http.server
import mimetypes
import os
from pathlib import Path
import re
import shutil
import socketserver
import sys
import tarfile
import tempfile
from urllib.parse import urlsplit

root = Path('/var/lib/pnw-angler/releases')
current = root / 'current'
previous = root / 'previous'

def point(link, target):
    temporary = root / '.next'
    if temporary.is_symlink():
        temporary.unlink()
    temporary.symlink_to(target.name)
    os.replace(str(temporary), str(link))

def unpack(folder, sha):
    # Never call extractall. Also cap raw input before parsing tar metadata.
    with tempfile.TemporaryFile() as raw:
        raw.write(sys.stdin.buffer.read(32 * 1024 * 1024 + 1))
        if raw.tell() > 32 * 1024 * 1024:
            raise ValueError()
        raw.seek(0)
        with tarfile.open(fileobj=raw, mode='r:') as archive:
            for i, entry in enumerate(archive):
                path = Path(entry.name)
                if (i >= 1000 or path.is_absolute() or '..' in path.parts or
                        any(not re.fullmatch(r'[A-Za-z0-9_-][A-Za-z0-9._-]*', p) for p in path.parts)):
                    raise ValueError()
                dest = folder / path
                if entry.isdir():
                    dest.mkdir(parents=True, exist_ok=True)
                elif entry.type in (tarfile.REGTYPE, tarfile.AREGTYPE) and not entry.issparse() and entry.size >= 0:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    with archive.extractfile(entry) as source, dest.open('xb') as output:
                        shutil.copyfileobj(source, output)
                else:
                    raise ValueError()
    if not (folder / 'index.html').is_file():
        raise ValueError()
    (folder / 'release.txt').write_text(sha + '\n')
    folder.chmod(0o755)

def deploy():
    action, sha = re.fullmatch(r'(deploy|rollback) ([a-f0-9]{40})', os.environ.get('SSH_ORIGINAL_COMMAND', '')).groups()
    os.umask(0o022)
    with (root / '.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if action == 'rollback':
            if (current / 'release.txt').read_text().strip() != sha:
                raise ValueError()
            if previous.is_dir():
                point(current, previous.resolve())
            else:
                current.unlink()
            return
        for stale in root.glob('release-*'):
            if stale not in (current.resolve(), previous.resolve()):
                shutil.rmtree(str(stale))
        stage = Path(tempfile.mkdtemp(prefix='release-', dir=str(root)))
        try:
            unpack(stage, sha)
            if current.is_dir():
                point(previous, current.resolve())
            point(current, stage)
        except Exception:
            shutil.rmtree(str(stage))
            raise

class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True

class Static(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/preview/guide-catalog.json':
            return self.send_error(404)
        if path == '/':
            path = '/index.html'
        elif path == '/preview/':
            path = '/preview/index.html'
        if not re.fullmatch(r'(/[A-Za-z0-9_-][A-Za-z0-9._-]*)+', path):
            return self.send_error(404)
        try:
            asset = current / path[1:]
            with asset.open('rb') as f:
                self.send_response(200)
                self.send_header('Content-Type', mimetypes.guess_type(asset.name)[0] or 'application/octet-stream')
                self.send_header('Content-Length', str(os.fstat(f.fileno()).st_size))
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                shutil.copyfileobj(f, self.wfile)
        except (FileNotFoundError, IsADirectoryError, NotADirectoryError):
            self.send_error(404)

if __name__ == '__main__':
    if sys.argv[1:] == ['serve']:
        Server(('127.0.0.1', 18443), Static).serve_forever()
    else:
        try:
            deploy()
        except Exception:
            sys.exit('Invalid command, archive or release')
PYTHON
"$python" -I -m py_compile /usr/local/bin/pnw-private.py

cat > /etc/systemd/system/pnw-private.service <<'UNIT'
[Unit]
Description=PNW Angler private static site
[Service]
DynamicUser=yes
ExecStart=/usr/libexec/platform-python -I /usr/local/bin/pnw-private.py serve
Restart=on-failure
NoNewPrivileges=yes
ProtectHome=yes
ProtectSystem=strict
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
UNIT

# Preserve the existing daemon configuration and validate the effective Match rules.
config=/etc/ssh/sshd_config
cat "$config" > "$candidate"
if ! grep -qx '# PNW Angler deployment account' "$candidate"; then
  cat >> "$candidate" <<'SSH'

# PNW Angler deployment account
Match User pnwdeploy
    AuthenticationMethods publickey
    AuthorizedKeysFile .ssh/authorized_keys
    ForceCommand /usr/libexec/platform-python -I /usr/local/bin/pnw-private.py
    AllowTcpForwarding local
    PermitOpen 127.0.0.1:18443
    AllowStreamLocalForwarding no
    AllowAgentForwarding no
    PermitTunnel no
    PermitTTY no
    PermitUserRC no
    X11Forwarding no
SSH
fi
/usr/sbin/sshd -t -f "$candidate"
effective=$(/usr/sbin/sshd -T -f "$candidate" -C user=pnwdeploy,host=localhost,addr=10.84.1.224)
for setting in 'allowtcpforwarding local' 'permitopen 127.0.0.1:18443' 'allowstreamlocalforwarding no' 'forcecommand /usr/libexec/platform-python -I /usr/local/bin/pnw-private.py'; do
  grep -Fqx "$setting" <<< "$effective"
done
if ! cmp -s "$config" "$candidate"; then
  cp --preserve=all "$config" "$config.before-pnw"
  cat "$candidate" > "$config"
fi
restorecon /usr/local/bin/pnw-private.py /etc/systemd/system/pnw-private.service
systemctl daemon-reload
systemctl enable --now pnw-private.service
systemctl restart pnw-private.service
systemctl reload sshd
printf 'restrict,port-forwarding,permitopen="127.0.0.1:18443",command="/usr/libexec/platform-python -I /usr/local/bin/pnw-private.py" %s\n' "$1" > "$home/.ssh/authorized_keys"
restorecon -R "$home"
systemctl is-active --quiet pnw-private.service
