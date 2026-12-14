

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy.types import String, TypeDecorator

from api.config import TOKEN_ENCRYPTION_KEY

_fernet = Fernet(TOKEN_ENCRYPTION_KEY)

# Every Fernet token starts like this (a version byte, then a timestamp).
# Real Google/Slack tokens start with "ya29.", "1//" or "xoxp-", never with this.
FERNET_PREFIX = "gAAAAA"


def encrypt(text: str) -> str:
    return _fernet.encrypt(text.encode()).decode()


def decrypt(stored: str) -> str | None:
    if not stored.startswith(FERNET_PREFIX):
        return stored  # saved before encryption was added; the migration encrypts these
    try:
        return _fernet.decrypt(stored.encode()).decode()
    except InvalidToken:
        # Encrypted with a different key (or edited). Return None instead of crashing:
        # the provider then rejects the request, the token is deleted, and the user reconnects.
        print("A saved token couldn't be decrypted. Was TOKEN_ENCRYPTION_KEY changed?")
        return None


class EncryptedString(TypeDecorator):
    """A text column that is encrypted in the database and plain in Python."""

    impl = String  # still a plain text column in Postgres: no table change needed
    cache_ok = True

    def process_bind_param(self, value, dialect):  # Python -> database
        return None if value is None else encrypt(value)

    def process_result_value(self, value, dialect):  # database -> Python
        return None if value is None else decrypt(value)
