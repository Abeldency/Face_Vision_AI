import os, sys, asyncio
sys.path.append(os.path.abspath(os.path.dirname(__file__)))
from app.core.security import get_password_hash
from app.core.database import engine
from app.models.user import User
from sqlalchemy.ext.asyncio import AsyncSession

async def main():
    async with AsyncSession(engine) as session:
        hashed = get_password_hash("admin123")
        user = User(username="admin", hashed_password=hashed, is_active=True, is_admin=True)
        session.add(user)
        await session.commit()
        print("Admin user created")

if __name__ == "__main__":
    asyncio.run(main())
