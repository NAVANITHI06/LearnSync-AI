
import re
import random


def generate_quiz(text, number_of_questions=5):
    if not text or not text.strip():
        return []

    sentences = re.split(r'(?<=[.!?])\s+', text)

    valid_sentences = [
        sentence.strip()
        for sentence in sentences
        if len(sentence.split()) >= 6
    ]

    questions = []

    for sentence in valid_sentences:
        if len(questions) >= number_of_questions:
            break

        words = re.findall(r'\b[A-Za-z]{5,}\b', sentence)

        if not words:
            continue

        answer = max(words, key=len)

        question_text = re.sub(
            r'\b' + re.escape(answer) + r'\b',
            '________',
            sentence,
            count=1,
            flags=re.IGNORECASE
        )

        other_words = list(set(
            re.findall(r'\b[A-Za-z]{5,}\b', text)
        ))

        distractors = [
            word for word in other_words
            if word.lower() != answer.lower()
        ]

        distractors = list(set(distractors))

        if len(distractors) < 3:
            continue

        options = random.sample(distractors, 3)
        options.append(answer)
        random.shuffle(options)

        questions.append({
            "question": question_text,
            "options": options,
            "answer": answer
        })

    return questions
