
import re
from collections import Counter

STOP_WORDS = {
    "about", "above", "after", "again", "against", "also",
    "among", "because", "before", "being", "below", "between",
    "both", "could", "during", "each", "from", "further",
    "have", "having", "here", "into", "itself", "more",
    "most", "other", "over", "same", "should", "some",
    "such", "than", "that", "their", "them", "then",
    "there", "these", "they", "this", "those", "through",
    "under", "until", "very", "what", "when", "where",
    "which", "while", "with", "would", "your", "will",
    "been", "were", "was", "are", "and", "the", "for",
    "not", "but", "can", "you", "all", "any", "its",
    "our", "out", "use", "used", "using", "has", "had",
    "his", "her", "she", "him", "who", "why", "how",
    "one", "two", "three", "four", "five", "per",
    "fig", "figure", "table", "chapter", "page"
}


def extract_topics(text, limit=10):
    if not text or not text.strip():
        return []

    # Convert text to lowercase
    text = text.lower()

    # Extract meaningful words
    words = re.findall(r'\b[a-z][a-z0-9-]{2,}\b', text)

    # Remove common words
    keywords = [
        word for word in words
        if word not in STOP_WORDS and not word.isdigit()
    ]

    # Count keyword frequency
    word_counts = Counter(keywords)

    # Extract two-word phrases
    phrases = []

    for first, second in zip(words, words[1:]):
        if (
            first not in STOP_WORDS
            and second not in STOP_WORDS
            and len(first) > 2
            and len(second) > 2
        ):
            phrases.append(f"{first} {second}")

    phrase_counts = Counter(phrases)

    # Rank keywords and phrases by frequency
    ranked_topics = []

    for phrase, count in phrase_counts.most_common(limit):
        ranked_topics.append({
            "topic": phrase.title(),
            "frequency": count
        })

    for word, count in word_counts.most_common(limit):
        ranked_topics.append({
            "topic": word.title(),
            "frequency": count
        })

    # Remove duplicate topics
    unique_topics = {}
    for item in ranked_topics:
        key = item["topic"].lower()
        if key not in unique_topics:
            unique_topics[key] = item

    return sorted(
        unique_topics.values(),
        key=lambda item: item["frequency"],
        reverse=True
    )[:limit]
