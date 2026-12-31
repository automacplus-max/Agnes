from uuid import uuid4

from app.security import create_access_token, hash_password, verify_password


def test_password_hash_verifies_and_is_not_plaintext():
    password = "correct-horse-battery-staple"
    hashed = hash_password(password)

    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("wrong-password", hashed)


def test_access_token_contains_user_identity():
    user_id = uuid4()
    token = create_access_token(user_id)

    import jwt
    from app.config import settings

    payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    assert payload["sub"] == str(user_id)
