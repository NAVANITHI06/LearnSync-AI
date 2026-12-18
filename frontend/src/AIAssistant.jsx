
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:8000'

function AIAssistant() {
  const [materials, setMaterials] = useState([])
  const [selectedMaterialId, setSelectedMaterialId] = useState('')
  const [question, setQuestion] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [loadingMaterials, setLoadingMaterials] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [asking, setAsking] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(true)
  const [speaking, setSpeaking] = useState(false)

  // Load study materials
  useEffect(() => {
    const loadMaterials = async () => {
      try {
        const response = await fetch(`${API}/api/materials`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Could not load study materials.')
        }

        const list = data.materials || []
        setMaterials(list)

        if (list.length > 0) {
          setSelectedMaterialId(list[0].id)
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setLoadingMaterials(false)
      }
    }

    loadMaterials()

    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  // Load saved conversation whenever document changes
  useEffect(() => {
    if (!selectedMaterialId) {
      setChatHistory([])
      return
    }

    let cancelled = false

    const loadChatHistory = async () => {
      try {
        setLoadingHistory(true)
        setError('')
        setChatHistory([])

        const response = await fetch(
          `${API}/api/materials/${selectedMaterialId}/chat-history`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Could not load saved chat history.')
        }

        if (!cancelled) {
          setChatHistory(data.chat_history || [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message)
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false)
        }
      }
    }

    loadChatHistory()

    return () => {
      cancelled = true
    }
  }, [selectedMaterialId])

  // Voice input
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setVoiceSupported(false)
      setError('Voice input is not supported. Please use Chrome or Edge.')
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang = 'en-IN'
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onstart = () => {
      setListening(true)
      setError('')
    }

    recognition.onresult = event => {
      const transcript = event.results[0][0].transcript
      setQuestion(transcript)
    }

    recognition.onerror = event => {
      setError(`Microphone error: ${event.error}`)
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognition.start()
  }

  // Read Gemini answer aloud
  const speakAnswer = text => {
    if (!('speechSynthesis' in window)) {
      setError('Text-to-speech is not supported in this browser.')
      return
    }

    window.speechSynthesis.cancel()

    const speech = new SpeechSynthesisUtterance(text)

    speech.lang = 'en-IN'
    speech.rate = 1
    speech.pitch = 1

    speech.onstart = () => setSpeaking(true)
    speech.onend = () => setSpeaking(false)
    speech.onerror = () => setSpeaking(false)

    window.speechSynthesis.speak(speech)
  }

  // Stop speaking
  const stopSpeaking = () => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }

  // Ask Gemini and save conversation
  const askGemini = async () => {
    if (!selectedMaterialId) {
      setError('Please select a study document.')
      return
    }

    if (!question.trim()) {
      setError('Please enter your question.')
      return
    }

    const currentQuestion = question.trim()

    try {
      setAsking(true)
      setError('')

      const response = await fetch(
        `${API}/api/materials/${selectedMaterialId}/ask`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            question: currentQuestion,
            history: chatHistory.slice(-10).map(chat => ({
              question: chat.question,
              answer: chat.answer
            }))
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Gemini could not answer your question.')
      }

      const newChat = {
        question: currentQuestion,
        answer: data.answer || 'No answer was returned.',
        timestamp: data.timestamp || new Date().toISOString()
      }

      setChatHistory(previous => [...previous, newChat])
      setQuestion('')
    } catch (err) {
      setError(err.message)
    } finally {
      setAsking(false)
    }
  }

  // Clear saved conversation
  const clearChat = async () => {
    if (!selectedMaterialId) return

    const confirmed = window.confirm(
      'Are you sure you want to permanently clear this document conversation?'
    )

    if (!confirmed) return

    try {
      setClearing(true)
      setError('')
      stopSpeaking()

      const response = await fetch(
        `${API}/api/materials/${selectedMaterialId}/chat-history`,
        {
          method: 'DELETE'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Could not clear chat history.')
      }

      setChatHistory([])
    } catch (err) {
      setError(err.message)
    } finally {
      setClearing(false)
    }
  }

  if (loadingMaterials) {
    return (
      <div className="content-panel">
        <p className="status-message">
          Loading your study materials...
        </p>
      </div>
    )
  }

  return (
    <div className="content-panel">

      <div className="section-heading">
        <div>
          <h2>AI Study Assistant</h2>
          <p>
            Ask questions about your uploaded study documents.
            Your conversations are saved automatically.
          </p>
        </div>

        <span style={{ fontSize: '35px' }}>✨</span>
      </div>

      {materials.length === 0 ? (
        <div className="empty-state">
          <span>📚</span>
          <h3>No study documents found</h3>
          <p>
            Upload a PDF or DOCX document to start asking questions.
          </p>
        </div>
      ) : (
        <>

          <div className="roadmap-settings">
            <div>
              <label>Select your study document</label>

              <select
                value={selectedMaterialId}
                onChange={event => {
                  stopSpeaking()
                  setSelectedMaterialId(event.target.value)
                  setQuestion('')
                  setError('')
                }}
              >
                {materials.map(material => (
                  <option key={material.id} value={material.id}>
                    {material.filename}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginTop: '25px' }}>
            <label htmlFor="ai-question">
              What would you like to understand?
            </label>

            <textarea
              id="ai-question"
              value={question}
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (!asking && question.trim()) askGemini()
                }
              }}
              placeholder="Ask anything about your study material..."
              rows={5}
              style={{
                width: '100%',
                padding: '15px',
                marginTop: '10px',
                borderRadius: '10px',
                border: '1px solid #d8dce5',
                fontFamily: 'inherit',
                fontSize: '15px',
                resize: 'vertical'
              }}
            />

            <p style={{ fontSize: '12px', color: '#777', marginTop: '5px' }}>
              Press Enter to send. Use Shift + Enter for a new line.
            </p>
          </div>

          <div
            style={{
              marginTop: '15px',
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap'
            }}
          >
            <button
              className="primary-button"
              onClick={askGemini}
              disabled={asking || loadingHistory || !question.trim()}
            >
              {asking ? 'Gemini is thinking...' : '✨ Ask Gemini'}
            </button>

            <button
              className="secondary-button"
              onClick={startVoiceInput}
              disabled={listening || asking || !voiceSupported}
            >
              {listening ? '🎙️ Listening...' : '🎤 Speak Question'}
            </button>
          </div>

          {error && (
            <div className="status-message" style={{ marginTop: '20px' }}>
              {error}
            </div>
          )}

          {asking && (
            <p style={{ marginTop: '20px' }}>
              ✨ Gemini is preparing your answer. Please wait...
            </p>
          )}

          {loadingHistory && (
            <p style={{ marginTop: '20px' }}>
              Loading your saved conversations...
            </p>
          )}

          {!loadingHistory && chatHistory.length > 0 && (
            <div
              className="extracted-content-panel"
              style={{ marginTop: '25px' }}
            >
              <div className="section-heading">
                <div>
                  <h3>💬 Conversation History</h3>
                  <p>
                    {chatHistory.length} saved conversation(s)
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={clearChat}
                  disabled={clearing || asking}
                >
                  {clearing ? 'Clearing...' : 'Clear Chat'}
                </button>
              </div>

              {chatHistory.map((chat, index) => (
                <div
                  key={index}
                  style={{
                    padding: '18px 0',
                    borderBottom: '1px solid #e5e7eb'
                  }}
                >
                  <h4>🙋 Your Question</h4>

                  <p style={{ marginTop: '8px', lineHeight: '1.7' }}>
                    {chat.question}
                  </p>

                  <h4 style={{ marginTop: '18px' }}>
                    ✨ Gemini's Answer
                  </h4>

                  <div
                    style={{
                      whiteSpace: 'pre-wrap',
                      lineHeight: '1.8',
                      marginTop: '8px'
                    }}
                  >
                    {chat.answer}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginTop: '15px'
                    }}
                  >
                    <button
                      className="secondary-button"
                      onClick={() => speakAnswer(chat.answer)}
                    >
                      🔊 Read Answer
                    </button>

                    {speaking && (
                      <button
                        className="secondary-button"
                        onClick={stopSpeaking}
                      >
                        ⏹ Stop Speaking
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loadingHistory && chatHistory.length === 0 && (
            <div className="empty-state" style={{ marginTop: '25px' }}>
              <span>💬</span>
              <h3>Start a conversation</h3>
              <p>
                Your questions and Gemini's answers will appear here
                and be saved automatically.
              </p>
            </div>
          )}

        </>
      )}
    </div>
  )
}

export default AIAssistant
