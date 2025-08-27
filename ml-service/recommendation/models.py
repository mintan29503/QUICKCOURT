from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime

class SportCenter(BaseModel):
    id: str
    name: str
    address: Dict[str, str]
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    amenities: List[str] = []
    courtTypes: List[str] = []
    avgRating: float = 0.0
    totalReviews: int = 0

class Booking(BaseModel):
    id: str
    customerId: str
    courtId: str
    sportCenterId: str
    bookingDate: datetime
    status: str
    price: float
    rating: Optional[float] = None

class RecommendationRequest(BaseModel):
    userId: str
    count: int = 5

class RecommendationResponse(BaseModel):
    userId: str
    recommendations: List[Dict[str, Any]]
    createdAt: datetime = datetime.now()