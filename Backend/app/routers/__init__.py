from fastapi import APIRouter

from app.routers import (
    admin,
    auth,
    availability,
    badges,
    discovery,
    messages,
    notifications,
    payments,
    progress,
    requests,
    reviews,
    sessions,
    skills,
    users,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(skills.router)
api_router.include_router(discovery.router)
api_router.include_router(availability.router)
api_router.include_router(requests.router)
api_router.include_router(sessions.router)
api_router.include_router(payments.router)
api_router.include_router(messages.router)
api_router.include_router(reviews.router)
api_router.include_router(badges.router)
api_router.include_router(notifications.router)
api_router.include_router(progress.router)
api_router.include_router(admin.router)
