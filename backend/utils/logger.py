"""
GeM Procurement System - Logger Configuration
Structured logging with loguru.
"""

import sys
from loguru import logger


def setup_logger(log_level: str = "INFO") -> None:
    """Configure application-wide structured logging."""
    logger.remove()
    logger.add(
        sys.stdout,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan> | <level>{message}</level>",
        level=log_level,
        colorize=True,
    )
    logger.add(
        "logs/gem_procurement.log",
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function} | {message}",
        level=log_level,
        rotation="10 MB",
        retention="30 days",
        compression="gz",
    )
    logger.info("Logger initialized")
