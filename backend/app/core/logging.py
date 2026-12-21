"""Structured logging configuration without exposing secrets."""

import logging
import sys


def configure_logging(level: int = logging.INFO) -> None:
    """Configure root logger format once for the FastAPI service."""
    root = logging.getLogger()
    if root.handlers:
        root.setLevel(level)
        return

    handler = logging.StreamHandler(sys.stdout)
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%SZ",
    )
    handler.setFormatter(formatter)
    root.addHandler(handler)
    root.setLevel(level)
