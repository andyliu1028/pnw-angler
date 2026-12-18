#!/usr/bin/env python3
"""Install Fishial credentials and the tester invite verifier from a trusted pipe on the VM."""

import grp
import json
import os
from pathlib import Path
import re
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


FORMAT = r"[A-Za-z0-9_-]{1,128}"


def parse_primary(credentials):
    formats = {
        "clientId": FORMAT,
        "clientSecret": FORMAT,
        "accessCodeVerifier": r"[a-f0-9]{64}",
    }
    if not isinstance(credentials, dict) or set(credentials) != set(formats) or not all(
        isinstance(credentials[name], str) and re.fullmatch(pattern, credentials[name])
        for name, pattern in formats.items()
    ):
        raise ValueError()
    return credentials


def parse_extra_accounts(credentials):
    if not isinstance(credentials, dict) or set(credentials) != {"accounts"}:
        raise ValueError()
    entries = credentials["accounts"]
    if not isinstance(entries, list) or len(entries) != 2:
        raise ValueError()
    seen_slots = set()
    seen_ids = set()
    active = []
    for account in entries:
        if not isinstance(account, dict):
            raise ValueError()
        slot = account.get("slot")
        if type(slot) is not int or slot not in (2, 3) or slot in seen_slots:
            raise ValueError()
        seen_slots.add(slot)
        if set(account) == {"slot", "disabled"} and account["disabled"] is True:
            continue
        if set(account) != {"slot", "clientId", "clientSecret"} or not all(
            isinstance(account[name], str) and re.fullmatch(FORMAT, account[name])
            for name in ("clientId", "clientSecret")
        ):
            raise ValueError()
        if account["clientId"] in seen_ids:
            raise ValueError()
        seen_ids.add(account["clientId"])
        active.append(account)
    return sorted(active, key=lambda account: account["slot"])


def install(extras=False, invite_only=False):
    if os.geteuid() != 0 or sys.stdin.isatty():
        raise ValueError("Run as root with decrypted credentials on standard input")
    try:
        raw = sys.stdin.buffer.read(1025)
        if len(raw) > 1024:
            raise ValueError()
        body = json.loads(raw)
        credentials = parse_extra_accounts(body) if extras else parse_primary(body)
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

    if extras:
        primary_id = (directory / "FISHIAL_CLIENT_ID").read_text(encoding="ascii").strip()
        if any(account["clientId"] == primary_id for account in credentials):
            raise ValueError("An extra Fishial account repeats the primary key")
        write_credential(
            directory,
            "FISHIAL_EXTRA_ACCOUNTS.json",
            json.dumps({"accounts": credentials}, separators=(",", ":")),
            group,
        )
        print("Extra Fishial accounts installed")
        return

    if not invite_only:
        write_credential(directory, "FISHIAL_CLIENT_ID", credentials["clientId"], group)
        write_credential(directory, "FISHIAL_CLIENT_SECRET", credentials["clientSecret"], group)
    write_credential(directory, "FISHIAL_ACCESS_CODE_VERIFIER", credentials["accessCodeVerifier"], group)
    print("Fish ID invite verifier installed" if invite_only else "Fishial runtime credential files installed")


if __name__ == "__main__":
    try:
        options = sys.argv[1:]
        if options not in ([], ["--extra-accounts"], ["--invite-only"]):
            raise ValueError("Expected --extra-accounts, --invite-only, or no options")
        install(extras=options == ["--extra-accounts"], invite_only=options == ["--invite-only"])
    except (KeyError, OSError, ValueError) as error:
        exit(str(error))
