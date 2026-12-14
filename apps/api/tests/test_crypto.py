"""Token encryption: no database needed."""

from cryptography.fernet import Fernet

from api import crypto

TOKEN = "xoxp-1234-fake-slack-token"


def test_round_trip():
    stored = crypto.encrypt(TOKEN)
    assert crypto.decrypt(stored) == TOKEN


def test_database_never_sees_the_plain_token():
    stored = crypto.encrypt(TOKEN)
    assert TOKEN not in stored
    assert stored.startswith(crypto.FERNET_PREFIX)
    # Fernet adds randomness: the same token encrypts differently each time,
    # so two equal tokens can't be spotted by comparing database values.
    assert crypto.encrypt(TOKEN) != stored


def test_tokens_saved_before_encryption_still_work():
    assert crypto.decrypt("ya29.old-plain-google-token") == "ya29.old-plain-google-token"


def test_wrong_key_gives_none_instead_of_crashing(monkeypatch):
    stored = crypto.encrypt(TOKEN)
    monkeypatch.setattr(crypto, "_fernet", Fernet(Fernet.generate_key()))  # a different key
    assert crypto.decrypt(stored) is None


def test_column_type_encrypts_on_save_and_decrypts_on_read():
    column = crypto.EncryptedString()
    saved = column.process_bind_param(TOKEN, dialect=None)  # what goes into Postgres
    assert saved != TOKEN
    assert column.process_result_value(saved, dialect=None) == TOKEN  # what the code gets back
    assert column.process_bind_param(None, dialect=None) is None  # an empty refresh_token stays empty
