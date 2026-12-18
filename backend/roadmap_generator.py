
from datetime import date


def generate_roadmap(topics, minutes_per_day=60, deadline_days=7):
    if not topics:
        return []

    if minutes_per_day <= 0:
        raise ValueError("Study time must be greater than zero.")

    if deadline_days <= 0:
        raise ValueError("Deadline must be at least one day.")

    total_available_minutes = minutes_per_day * deadline_days

    # Calculate the time available for each topic.
    topic_count = len(topics)
    minutes_per_topic = max(15, total_available_minutes // topic_count)

    roadmap = []

    for index, item in enumerate(topics):
        topic_name = item.get("topic", "Untitled Topic")
        frequency = item.get("frequency", 1)

        # More frequently detected topics receive higher priority.
        priority = "High" if frequency >= 5 else (
            "Medium" if frequency >= 2 else "Low"
        )

        roadmap.append({
            "day": (index * minutes_per_topic) // minutes_per_day + 1,
            "topic": topic_name,
            "priority": priority,
            "frequency": frequency,
            "estimated_minutes": minutes_per_topic,
            "status": "Not Started"
        })

    return roadmap
