"""Tabla SQLAlchemy para películas."""
from sqlalchemy import Column, Float, Integer, String
from bd.database import Base


class MovieDB(Base):
    __tablename__ = "movies"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(60), nullable=False)
    overview = Column(String(500), nullable=False)
    year = Column(Integer, nullable=False)
    rating = Column(Float, nullable=False)
    category = Column(String(15), nullable=False)
