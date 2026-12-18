#!/usr/bin/env python3
"""Install a Fishial credential pair from a trusted pipe on the Phoenix VM."""

import grp
import json
import os
from pathlib import Path
import re
import secrets
import sys
import tempfile


def write_credential(directory, name, value, group):
    fd, temporary = tempfile.mkstemp(prefix=".new-", dir=directory)
    try:
        with os.fdopen(fd, "w", encoding="ascii") as output:
            os.fchmod(output.fileno(), 0o640)
            os.fchown(output.fileno(), 0, group)
            output.write(value + "\n")
            output.flush()
            os.fsync(output.fileno())
        os.replace(temporary, directory / name)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def install():
    if os.geteuid() != 0 or sys.stdin.isatty():
        raise ValueError("Run as root with decrypted credentials on standard input")
    try:
        raw = sys.stdin.buffer.read(1025)
        if len(raw) > 1024:
            raise ValueError()
        pair = json.loads(raw)
        if not isinstance(pair, dict) or set(pair) != {"clientId", "clientSecret"} or not all(
            isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9_-]{1,128}", value)
            for value in pair.values()
        ):
            raise ValueError()
    except (UnicodeError, ValueError):
        raise ValueError("Invalid Fishial credential payload") from None

    group = grp.getgrnam("pnw-fish-id").gr_gid
    base = Path("/etc/pnw-fish-id")
    base.mkdir(mode=0o755, exist_ok=True)
    directory = base / "credentials"
    directory.mkdir(mode=0o750, exist_ok=True)
    if directory.is_symlink() or directory.stat().st_uid != 0:
        raise ValueError("Unexpected credential directory ownership")
    os.chown(directory, 0, group)
    os.chmod(directory, 0o750)

    write_credential(directory, "FISHIAL_CLIENT_ID", pair["clientId"], group)
    write_credential(directory, "FISHIAL_CLIENT_SECRET", pair["clientSecret"], group)
    if not (directory / "FISHIAL_ACCESS_CODE").exists():
        write_credential(directory, "FISHIAL_ACCESS_CODE", secrets.token_urlsafe(32), group)
    print("Fishial runtime credential files installed")


if __name__ == "__main__":
    try:
        install()
    except (KeyError, OSError, ValueError) as error:
        exit(str(error))
