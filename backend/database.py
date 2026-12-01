from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """Create all tables defined in models.py if they do not exist."""
    import models  # Ensure all model tables are registered with Base metadata
    Base.metadata.create_all(bind=engine)

def get_registered_tables():
    """Return a list of all table names registered in SQLAlchemy metadata."""
    import models
    return list(Base.metadata.tables.keys())
