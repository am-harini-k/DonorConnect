"""Domain exceptions mapped cleanly to HTTP error responses."""


class DomainError(Exception):
    """Base domain error with safe client-facing detail and HTTP status."""

    status_code: int = 400

    def __init__(self, detail: str, status_code: int | None = None) -> None:
        super().__init__(detail)
        self.detail = detail
        if status_code is not None:
            self.status_code = status_code


class AuthenticationError(DomainError):
    status_code = 401


class ForbiddenError(DomainError):
    status_code = 403


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    status_code = 409


class ValidationDomainError(DomainError):
    status_code = 422


class ExternalServiceError(DomainError):
    status_code = 502
