from pydantic import BaseModel
from typing import List
from difflib import SequenceMatcher
from datetime import datetime, timedelta
import re
from math import sqrt


class MatchScore(BaseModel):
    """Score for a matched item"""
    candidate_id: str
    score: float  # 0-1
    category_match: float
    color_match: float
    brand_match: float
    description_match: float
    location_proximity: float
    date_proximity: float
    reason: str


def normalize_text(text: str) -> str:
    """Normalize text for comparison"""
    if not text:
        return ""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s]', '', text)
    return text


def text_similarity(text1: str, text2: str) -> float:
    """Calculate text similarity using sequence matching"""
    text1 = normalize_text(text1)
    text2 = normalize_text(text2)
    
    if not text1 or not text2:
        return 1.0 if text1 == text2 else 0.0
    
    return SequenceMatcher(None, text1, text2).ratio()


def color_similarity(color1: str, color2: str) -> float:
    """Calculate color similarity"""
    if not color1 or not color2:
        return 0.0
    
    # Exact match
    if normalize_text(color1) == normalize_text(color2):
        return 1.0
    
    # Use text similarity for partial matches
    similarity = text_similarity(color1, color2)
    
    # Color combinations (e.g., "red and white" matches "red white")
    color1_parts = set(normalize_text(color1).split())
    color2_parts = set(normalize_text(color2).split())
    
    if color1_parts and color2_parts:
        intersection = len(color1_parts & color2_parts)
        union = len(color1_parts | color2_parts)
        jaccard = intersection / union if union > 0 else 0
        similarity = max(similarity, jaccard)
    
    return similarity


def brand_similarity(brand1: str, brand2: str) -> float:
    """Calculate brand similarity"""
    if not brand1 or not brand2:
        return 0.0
    return text_similarity(brand1, brand2)


def description_similarity(desc1: str, desc2: str) -> float:
    """Calculate description similarity using multiple keywords"""
    if not desc1 or not desc2:
        return 0.0
    
    # Extract keywords (words > 3 chars)
    keywords1 = set(w for w in normalize_text(desc1).split() if len(w) > 3)
    keywords2 = set(w for w in normalize_text(desc2).split() if len(w) > 3)
    
    if not keywords1 or not keywords2:
        return text_similarity(desc1, desc2)
    
    # Jaccard similarity for keywords
    intersection = len(keywords1 & keywords2)
    union = len(keywords1 | keywords2)
    keyword_similarity = intersection / union if union > 0 else 0
    
    # Combine with overall text similarity
    text_sim = text_similarity(desc1, desc2)
    return (keyword_similarity * 0.7) + (text_sim * 0.3)


def location_proximity(loc1: str, loc2: str) -> float:
    """Calculate location proximity (simplified - same building/area)"""
    if not loc1 or not loc2:
        return 0.0
    
    # Normalize locations
    loc1_norm = normalize_text(loc1)
    loc2_norm = normalize_text(loc2)
    
    # Extract building/area (first word usually)
    loc1_parts = loc1_norm.split()
    loc2_parts = loc2_norm.split()
    
    if not loc1_parts or not loc2_parts:
        return 0.0
    
    # Check if same building
    if loc1_parts[0] == loc2_parts[0]:
        return 1.0
    
    # Check for partial match (nearby buildings)
    if any(part in loc2_norm for part in loc1_parts[:2]):
        return 0.7
    
    return 0.0


def date_proximity(date1: str, date2: str, days_threshold: int = 7) -> float:
    """Calculate date proximity - items found/lost close in time are more likely matches"""
    try:
        # Try parsing common date formats
        for fmt in ["%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f"]:
            try:
                d1 = datetime.strptime(date1.split('T')[0], "%Y-%m-%d")
                d2 = datetime.strptime(date2.split('T')[0], "%Y-%m-%d")
                break
            except:
                continue
        
        days_diff = abs((d1 - d2).days)
        
        # Closer in time = higher score
        if days_diff == 0:
            return 1.0
        elif days_diff <= 1:
            return 0.95
        elif days_diff <= 3:
            return 0.8
        elif days_diff <= days_threshold:
            return 0.5
        else:
            return 0.1
    except:
        return 0.5  # Default if parsing fails


def find_matches(item, candidates, threshold: float = 0.5) -> List[MatchScore]:
    """
    Find matching items from candidates list.
    
    Returns list of MatchScore objects sorted by score (highest first).
    """
    matches = []
    
    for candidate in candidates:
        # Skip matching same item or same type (lost-to-lost or found-to-found)
        if item.id == candidate.id or item.type == candidate.type:
            continue
        
        # Category must match or be very similar
        category_match = 1.0 if normalize_text(item.category) == normalize_text(candidate.category) else 0.3
        if category_match == 0.3:
            category_match = text_similarity(item.category, candidate.category) * 0.5
        
        # Calculate component scores
        color_match = color_similarity(item.color or "", candidate.color or "")
        brand_match = brand_similarity(item.brand or "", candidate.brand or "")
        description_match = description_similarity(item.description, candidate.description)
        location_prox = location_proximity(item.location, candidate.location)
        date_prox = date_proximity(item.date, candidate.date)
        
        # Weighted scoring
        # Weights: category (30%), description (25%), location (20%), color (10%), date (10%), brand (5%)
        total_score = (
            category_match * 0.30 +
            description_match * 0.25 +
            location_prox * 0.20 +
            color_match * 0.10 +
            date_prox * 0.10 +
            brand_match * 0.05
        )
        
        # Only include if score meets threshold
        if total_score >= threshold:
            reason = _generate_reason(
                category_match, description_match, location_prox,
                color_match, date_prox, brand_match, item, candidate
            )
            
            matches.append(MatchScore(
                candidate_id=candidate.id,
                score=round(total_score, 3),
                category_match=round(category_match, 2),
                color_match=round(color_match, 2),
                brand_match=round(brand_match, 2),
                description_match=round(description_match, 2),
                location_proximity=round(location_prox, 2),
                date_proximity=round(date_prox, 2),
                reason=reason
            ))
    
    # Sort by score descending
    matches.sort(key=lambda x: x.score, reverse=True)
    return matches


def _generate_reason(cat, desc, loc, color, date, brand, item, candidate) -> str:
    """Generate human-readable match reason"""
    reasons = []
    
    if cat >= 0.8:
        reasons.append(f"same category ({item.category})")
    
    if desc >= 0.7:
        reasons.append("similar description")
    
    if loc >= 0.7:
        reasons.append(f"same location ({item.location})")
    
    if color >= 0.6 and color > 0:
        reasons.append(f"color match ({item.color})")
    
    if brand >= 0.6 and brand > 0:
        reasons.append(f"brand match ({item.brand})")
    
    if date >= 0.8:
        reasons.append("close date match")
    
    if not reasons:
        reasons.append("partial match on multiple attributes")
    
    return "; ".join(reasons)
