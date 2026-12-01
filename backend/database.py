from sqlalchemy import create_engine, text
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

def ensure_schema_and_seed():
    """Safely adds new columns to existing SQLite tables and ensures a default admin exists."""
    import models
    Base.metadata.create_all(bind=engine)

    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(land_assessments)")).fetchall()}
        migrations = {
            "latitude": "ALTER TABLE land_assessments ADD COLUMN latitude FLOAT",
            "longitude": "ALTER TABLE land_assessments ADD COLUMN longitude FLOAT",
            "submitted_for_verification": "ALTER TABLE land_assessments ADD COLUMN submitted_for_verification BOOLEAN DEFAULT 0",
            "verification_status": "ALTER TABLE land_assessments ADD COLUMN verification_status VARCHAR(30) DEFAULT 'NOT_SUBMITTED'",
            "admin_notes": "ALTER TABLE land_assessments ADD COLUMN admin_notes TEXT",
            "submitted_at": "ALTER TABLE land_assessments ADD COLUMN submitted_at DATETIME",
            "verified_at": "ALTER TABLE land_assessments ADD COLUMN verified_at DATETIME",
            "verified_by": "ALTER TABLE land_assessments ADD COLUMN verified_by VARCHAR(120)",
        }
        for col, ddl in migrations.items():
            if col not in cols:
                conn.execute(text(ddl))

    db = SessionLocal()
    try:
        admin_exists = db.query(models.User).filter(models.User.role == "admin").first()
        if not admin_exists:
            default_admin = models.User(
                full_name="System Admin",
                email="admin@parking.com",
                phone="+91 98620 00001",
                role="admin",
            )
            default_admin.set_password("admin123")
            db.add(default_admin)
            db.commit()
    finally:
        db.close()

def init_db():
    """Create all tables defined in models.py if they do not exist."""
    ensure_schema_and_seed()

def get_registered_tables():
    """Return a list of all table names registered in SQLAlchemy metadata."""
    import models
    return list(Base.metadata.tables.keys())
