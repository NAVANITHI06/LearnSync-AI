import { useEffect, useMemo, useState } from 'react'
import AIAssistant from './AIAssistant'
import './App.css'

const API = 'http://127.0.0.1:8000'

const MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'materials', label: 'My Materials', icon: '▤' },
  { id: 'knowledge', label: 'Knowledge Hub', icon: '✧' },
  { id: 'assistant', label: 'AI Study Assistant', icon: '✦' },
  { id: 'roadmap', label: 'My Roadmap', icon: '⌁' },
  { id: 'learn', label: 'Learn', icon: '▹' },
  { id: 'quiz', label: 'Practice & Quiz', icon: '✓' },
  { id: 'progress', label: 'My Progress', icon: '▥' }
]

function readSavedData(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function getToday() {
  return new Date().toLocaleDateString('en-CA')
}

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [backendStatus, setBackendStatus] = useState('Connecting...')

  // Materials
  const [materials, setMaterials] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [selectedMaterialIds, setSelectedMaterialIds] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadErrors, setUploadErrors] = useState([])

  // Roadmap
  const [minutesPerDay, setMinutesPerDay] = useState(60)
  const [deadlineDays, setDeadlineDays] = useState(7)
  const [roadmap, setRoadmap] = useState([])
  const [roadmapStatus, setRoadmapStatus] = useState('')
  const [generating, setGenerating] = useState(false)

  // Knowledge
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState('')
  const [knowledgeContent, setKnowledgeContent] = useState('')
  const [knowledgeLoading, setKnowledgeLoading] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')

  // Learning
  const [selectedLearnId, setSelectedLearnId] = useState('')
  const [selectedLearnTopic, setSelectedLearnTopic] = useState('')
  const [learnContent, setLearnContent] = useState('')
  const [learnLoading, setLearnLoading] = useState(false)
  const [learnError, setLearnError] = useState('')

  // Persistent learning data
  const [completedTopics, setCompletedTopics] = useState(
    () => readSavedData('learnsync_completed_topics', [])
  )

  const [quizHistory, setQuizHistory] = useState(
    () => readSavedData('learnsync_quiz_history', [])
  )

  const [activityDates, setActivityDates] = useState(
    () => readSavedData('learnsync_activity_dates', [])
  )

  // Quiz
  const [selectedQuizId, setSelectedQuizId] = useState('')
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizLoading, setQuizLoading] = useState(false)
  const [quizError, setQuizError] = useState('')

  // Save progress automatically
  useEffect(() => {
    localStorage.setItem(
      'learnsync_completed_topics',
      JSON.stringify(completedTopics)
    )
  }, [completedTopics])

  useEffect(() => {
    localStorage.setItem(
      'learnsync_quiz_history',
      JSON.stringify(quizHistory)
    )
  }, [quizHistory])

  useEffect(() => {
    localStorage.setItem(
      'learnsync_activity_dates',
      JSON.stringify(activityDates)
    )
  }, [activityDates])

  // Record a study activity only once per day
  const recordActivity = () => {
    const today = getToday()

    setActivityDates(previous =>
      previous.includes(today)
        ? previous
        : [...previous, today].sort()
    )
  }

  // Selected materials
  const selectedMaterials = useMemo(
    () => materials.filter(item => selectedMaterialIds.includes(item.id)),
    [materials, selectedMaterialIds]
  )

  // Combine unique topics for roadmap
  const combinedTopics = useMemo(() => {
    const uniqueTopics = new Map()

    selectedMaterials.forEach(material => {
      (material.topics || []).forEach(item => {
        const key = item.topic.toLowerCase()

        if (uniqueTopics.has(key)) {
          uniqueTopics.get(key).frequency += item.frequency || 1
        } else {
          uniqueTopics.set(key, { ...item })
        }
      })
    })

    return Array.from(uniqueTopics.values())
  }, [selectedMaterials])

  // Selected learning material
  const selectedLearnMaterial = materials.find(
    item => item.id === selectedLearnId
  )

  const learnTopics = selectedLearnMaterial?.topics || []

  const selectedTopicData = learnTopics.find(
    item => item.topic === selectedLearnTopic
  )

  // Find paragraphs matching the selected topic
  const matchingParagraphs = useMemo(() => {
    if (!learnContent || !selectedLearnTopic) return []

    const paragraphs = learnContent
      .split(/\n+/)
      .map(text => text.trim())
      .filter(text => text.length > 30)

    const topicWords = selectedLearnTopic
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2)

    return paragraphs.filter(paragraph => {
      const lower = paragraph.toLowerCase()
      return topicWords.some(word => lower.includes(word))
    }).slice(0, 20)
  }, [learnContent, selectedLearnTopic])

  // All unique document topics
  const allTopics = useMemo(() => {
    const unique = new Map()

    materials.forEach(material => {
      (material.topics || []).forEach(topic => {
        const key = `${material.id}:${topic.topic}`

        unique.set(key, {
          key,
          topic: topic.topic,
          material: material.filename
        })
      })
    })

    return Array.from(unique.values())
  }, [materials])

  const completedCount = completedTopics.filter(key =>
    allTopics.some(topic => topic.key === key)
  ).length

  const totalTopics = allTopics.length

  const progressPercentage = totalTopics
    ? Math.round((completedCount / totalTopics) * 100)
    : 0

  // Quiz calculations
  const quizScore = quizQuestions.filter(
    (question, index) =>
      quizAnswers[index]?.toLowerCase() === question.answer.toLowerCase()
  ).length

  const quizAttempts = quizHistory.length

  const averageScore = quizAttempts
    ? Math.round(
        quizHistory.reduce(
          (total, item) => total + item.percentage,
          0
        ) / quizAttempts
      )
    : 0

  const bestScore = quizAttempts
    ? Math.max(...quizHistory.map(item => item.percentage))
    : 0

  const strongResults = quizHistory.filter(
    item => item.percentage >= 80
  ).length

  const revisionResults = quizHistory.filter(
    item => item.percentage < 60
  ).length

  const recentQuizzes = [...quizHistory]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5)

  // Learning streak calculations
  const sortedActivityDates = [...new Set(activityDates)].sort()

  const activeDays = sortedActivityDates.length

  const today = getToday()
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = yesterdayDate.toLocaleDateString('en-CA')

  let currentStreak = 0

  if (
    sortedActivityDates.includes(today) ||
    sortedActivityDates.includes(yesterday)
  ) {
    let checkDate = new Date(
      sortedActivityDates.includes(today) ? today : yesterday
    )

    const dateSet = new Set(sortedActivityDates)

    while (dateSet.has(checkDate.toLocaleDateString('en-CA'))) {
      currentStreak++

      checkDate.setDate(checkDate.getDate() - 1)
    }
  }

  // Load documents from backend
  const loadMaterials = async () => {
    try {
      const response = await fetch(`${API}/api/materials`)

      if (!response.ok) {
        throw new Error('Could not load documents.')
      }

      const data = await response.json()
      const list = data.materials || []

      setMaterials(list)

      setSelectedMaterialIds(previous => {
        const valid = previous.filter(id =>
          list.some(item => item.id === id)
        )

        return valid.length ? valid : list.map(item => item.id)
      })

      if (list.length) {
        setSelectedKnowledgeId(previous =>
          previous && list.some(item => item.id === previous)
            ? previous
            : list[0].id
        )

        setSelectedLearnId(previous =>
          previous && list.some(item => item.id === previous)
            ? previous
            : list[0].id
        )

        setSelectedQuizId(previous =>
          previous && list.some(item => item.id === previous)
            ? previous
            : list[0].id
        )
      }
    } catch (error) {
      console.error(error)
    }
  }

  // Backend connection
  useEffect(() => {
    fetch(`${API}/health`)
      .then(response => {
        if (!response.ok) throw new Error('Offline')
        return response.json()
      })
      .then(data => setBackendStatus(data.status))
      .catch(() => setBackendStatus('Offline'))

    loadMaterials()
  }, [])

  // Load Knowledge Hub content
  useEffect(() => {
    if (activePage !== 'knowledge' || !selectedKnowledgeId) return

    let cancelled = false

    const loadContent = async () => {
      try {
        setKnowledgeLoading(true)
        setKnowledgeError('')
        setKnowledgeContent('')

        const response = await fetch(
          `${API}/api/materials/${selectedKnowledgeId}`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Could not load document content.')
        }

        if (!cancelled) {
          setKnowledgeContent(data.extracted_text || '')
        }
      } catch (error) {
        if (!cancelled) setKnowledgeError(error.message)
      } finally {
        if (!cancelled) setKnowledgeLoading(false)
      }
    }

    loadContent()

    return () => {
      cancelled = true
    }
  }, [activePage, selectedKnowledgeId])

  // Load Learn page content
  useEffect(() => {
    if (activePage !== 'learn' || !selectedLearnId) return

    let cancelled = false

    const loadLearnContent = async () => {
      try {
        setLearnLoading(true)
        setLearnError('')
        setLearnContent('')

        const response = await fetch(
          `${API}/api/materials/${selectedLearnId}`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Could not load learning material.')
        }

        if (!cancelled) {
          setLearnContent(data.extracted_text || '')

          const topics = data.topics || []

          if (topics.length) {
            setSelectedLearnTopic(previous =>
              topics.some(item => item.topic === previous)
                ? previous
                : topics[0].topic
            )
          } else {
            setSelectedLearnTopic('')
          }
        }
      } catch (error) {
        if (!cancelled) setLearnError(error.message)
      } finally {
        if (!cancelled) setLearnLoading(false)
      }
    }

    loadLearnContent()

    return () => {
      cancelled = true
    }
  }, [activePage, selectedLearnId])

  // File selection
  const handleFileSelection = event => {
    setSelectedFiles(Array.from(event.target.files || []))
    setUploadStatus('')
    setUploadErrors([])
  }

  // Upload multiple documents
  const handleUpload = async () => {
    if (!selectedFiles.length) {
      setUploadStatus('Please select at least one PDF or DOCX file.')
      return
    }

    const invalidFile = selectedFiles.find(file => {
      const extension = file.name.split('.').pop().toLowerCase()

      return !['pdf', 'docx'].includes(extension) ||
        file.size === 0 ||
        file.size > 10 * 1024 * 1024
    })

    if (invalidFile) {
      setUploadStatus(
        `Please check ${invalidFile.name}. Only non-empty PDF/DOCX files up to 10 MB are accepted.`
      )
      return
    }

    const formData = new FormData()

    selectedFiles.forEach(file => {
      formData.append('files', file)
    })

    try {
      setUploading(true)
      setUploadStatus('Uploading and extracting knowledge...')
      setUploadErrors([])

      const response = await fetch(`${API}/api/materials/upload`, {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Upload failed.')
      }

      const newIds = (data.materials || []).map(item => item.id)

      await loadMaterials()

      if (newIds.length) {
        setSelectedMaterialIds(previous =>
          [...new Set([...previous, ...newIds])]
        )

        setSelectedKnowledgeId(newIds[0])
        setSelectedLearnId(newIds[0])
        setSelectedQuizId(newIds[0])
      }

      setUploadErrors(data.errors || [])
      setSelectedFiles([])

      const successCount = data.materials?.length || 0

      setUploadStatus(
        `${successCount} document(s) processed successfully.`
      )

      if (successCount > 0) {
        setActivePage('materials')
      }
    } catch (error) {
      setUploadStatus(error.message)
    } finally {
      setUploading(false)
    }
  }

  // Select roadmap documents
  const toggleMaterial = id => {
    setSelectedMaterialIds(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    )

    setRoadmap([])
  }

  // Generate roadmap
  const handleGenerateRoadmap = async () => {
    if (!combinedTopics.length) {
      setRoadmapStatus('Select at least one document containing topics.')
      return
    }

    if (Number(minutesPerDay) <= 0 || Number(deadlineDays) <= 0) {
      setRoadmapStatus('Enter valid study time and deadline.')
      return
    }

    try {
      setGenerating(true)
      setRoadmapStatus('Creating your personalized roadmap...')
      setRoadmap([])

      const response = await fetch(`${API}/api/roadmap/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topics: combinedTopics,
          minutes_per_day: Number(minutesPerDay),
          deadline_days: Number(deadlineDays)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Roadmap generation failed.')
      }

      setRoadmap(data.roadmap || [])
      setRoadmapStatus('Your learning roadmap has been generated!')
    } catch (error) {
      setRoadmapStatus(error.message)
    } finally {
      setGenerating(false)
    }
  }

  // Mark topic completed
  const markTopicCompleted = () => {
    const completionKey = `${selectedLearnId}:${selectedLearnTopic}`

    setCompletedTopics(previous =>
      previous.includes(completionKey)
        ? previous
        : [...previous, completionKey]
    )

    recordActivity()
  }

  // Generate quiz
  const handleGenerateQuiz = async () => {
    const materialId = selectedQuizId || materials[0]?.id

    if (!materialId) {
      setQuizError('Please upload a study document first.')
      return
    }

    try {
      setQuizLoading(true)
      setQuizError('')
      setQuizQuestions([])
      setQuizAnswers({})
      setQuizSubmitted(false)

      const response = await fetch(
        `${API}/api/materials/${materialId}/quiz?number_of_questions=5`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Could not generate quiz.')
      }

      if (!data.questions || data.questions.length === 0) {
        throw new Error(
          'Not enough suitable content was found. Try another document.'
        )
      }

      setQuizQuestions(data.questions)
    } catch (error) {
      setQuizError(error.message)
    } finally {
      setQuizLoading(false)
    }
  }

  // Submit quiz and save result exactly once
  const submitQuiz = () => {
    if (
      quizSubmitted ||
      !quizQuestions.length ||
      Object.keys(quizAnswers).length !== quizQuestions.length
    ) {
      return
    }

    const percentage = Math.round(
      (quizScore / quizQuestions.length) * 100
    )

    const material = materials.find(
      item => item.id === selectedQuizId
    )

    const attempt = {
      id: `${Date.now()}`,
      materialId: selectedQuizId,
      materialName: material?.filename || 'Study Material',
      score: quizScore,
      total: quizQuestions.length,
      percentage,
      date: new Date().toISOString()
    }

    setQuizHistory(previous => [...previous, attempt])
    setQuizSubmitted(true)
    recordActivity()
  }

  const pageTitle = MENU.find(
    item => item.id === activePage
  )?.label

  // DASHBOARD
  const renderDashboard = () => (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">YOUR PERSONAL LEARNING SPACE</span>
          <h1>Learn smarter. Grow faster.</h1>
          <p>
            Turn your study materials into knowledge, personalized
            learning plans and measurable progress.
          </p>

          <button
            className="primary-button"
            onClick={() => setActivePage('materials')}
          >
            Upload Study Materials →
          </button>
        </div>

        <div className="hero-illustration">📚</div>
      </section>

      <div className="section-heading">
        <div>
          <h2>Your Learning Overview</h2>
          <p>See how your learning journey is progressing.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Learning Streak</span>
          <h2>{currentStreak} Days 🔥</h2>
          <small>Consecutive active study days</small>
        </div>

        <div className="stat-card">
          <span>Topics Identified</span>
          <h2>{totalTopics}</h2>
          <small>From uploaded documents</small>
        </div>

        <div className="stat-card">
          <span>Study Materials</span>
          <h2>{materials.length}</h2>
          <small>Documents in your library</small>
        </div>

        <div className="stat-card">
          <span>Topics Completed</span>
          <h2>{completedCount}</h2>
          <small>Successfully completed</small>
        </div>

        <div className="stat-card">
          <span>Quiz Average</span>
          <h2>{averageScore}%</h2>
          <small>{quizAttempts} quiz attempts</small>
        </div>

        <div className="stat-card">
          <span>Active Study Days</span>
          <h2>{activeDays}</h2>
          <small>Total days with recorded activity</small>
        </div>
      </div>

      <div className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Overall Learning Progress</h2>
            <p>{completedCount} of {totalTopics} topics completed.</p>
          </div>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>

        <h3>{progressPercentage}% completed</h3>

        <button
          className="secondary-button"
          onClick={() => setActivePage('progress')}
        >
          View Detailed Progress →
        </button>
      </div>

      <div className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Get Started</h2>
            <p>Continue building your learning journey.</p>
          </div>
        </div>

        <div className="action-grid">
          <button onClick={() => setActivePage('materials')}>
            <span>📂</span>
            <strong>Upload Materials</strong>
            <small>Add multiple PDF or Word documents</small>
          </button>

          <button onClick={() => setActivePage('knowledge')}>
            <span>🧠</span>
            <strong>Explore Knowledge</strong>
            <small>View topics extracted from your files</small>
          </button>

          <button onClick={() => setActivePage('learn')}>
            <span>📖</span>
            <strong>Start Learning</strong>
            <small>Study topics from your documents</small>
          </button>
        </div>
      </div>
    </>
  )

  // MY MATERIALS
  const renderMaterials = () => (
    <div className="content-panel">
      <div className="section-heading">
        <div>
          <h2>My Study Materials</h2>
          <p>Upload multiple learning resources and extract knowledge.</p>
        </div>
      </div>

      <div className="upload-area">
        <div className="upload-icon">☁️</div>
        <h3>Upload your study materials</h3>
        <p>Select one or more PDF or Word documents from your computer.</p>

        <label className="primary-button file-picker">
          Browse Files
          <input
            type="file"
            accept=".pdf,.docx"
            multiple
            onChange={handleFileSelection}
          />
        </label>

        <small>
          Supported formats: PDF and DOCX · Maximum 10 MB per file
        </small>

        {selectedFiles.length > 0 && (
          <div className="selected-file-list">
            {selectedFiles.map((file, index) => (
              <div
                className="selected-file"
                key={`${file.name}-${index}`}
              >
                <span>📄</span>
                <div>
                  <strong>{file.name}</strong>
                  <small>{(file.size / 1024).toFixed(1)} KB</small>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          className="primary-button"
          onClick={handleUpload}
          disabled={uploading || !selectedFiles.length}
        >
          {uploading
            ? 'Processing Documents...'
            : 'Upload and Extract Knowledge'}
        </button>

        {uploadStatus && (
          <p className="status-message">{uploadStatus}</p>
        )}

        {uploadErrors.length > 0 && (
          <div className="result-panel">
            <h3>Files that need attention</h3>

            {uploadErrors.map((item, index) => (
              <p key={index}>
                <strong>{item.filename}:</strong> {item.error}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="section-heading">
        <div>
          <h2>Your Document Library</h2>
          <p>{materials.length} document(s) saved in this application.</p>
        </div>

        <button className="secondary-button" onClick={loadMaterials}>
          Refresh Library
        </button>
      </div>

      {materials.length === 0 ? (
        <div className="empty-state">
          <span>📁</span>
          <h3>Your library is empty</h3>
          <p>Uploaded documents will appear here.</p>
        </div>
      ) : (
        <div className="topic-grid">
          {materials.map(material => (
            <div className="topic-card" key={material.id}>
              <span className="topic-number">STUDY MATERIAL</span>
              <h3>📄 {material.filename}</h3>

              <p>
                {(material.character_count || 0).toLocaleString()}
                {' '}characters extracted
              </p>

              <p>{material.topics?.length || 0} topics identified</p>

              <button
                className="secondary-button"
                onClick={() => {
                  setSelectedKnowledgeId(material.id)
                  setActivePage('knowledge')
                }}
              >
                Explore Knowledge →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  // KNOWLEDGE HUB
  const renderKnowledge = () => {
    const currentMaterial = materials.find(
      item => item.id === selectedKnowledgeId
    )

    return (
      <div className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Knowledge Hub</h2>
            <p>
              Explore topics and read content from your uploaded study materials.
            </p>
          </div>
        </div>

        {materials.length === 0 ? (
          <div className="empty-state">
            <span>🧠</span>
            <h3>Your knowledge library is empty</h3>
            <p>Upload a document to start extracting learning topics.</p>

            <button
              className="primary-button"
              onClick={() => setActivePage('materials')}
            >
              Upload Materials
            </button>
          </div>
        ) : (
          <>
            <div className="roadmap-settings">
              <div>
                <label>Select a study document</label>

                <select
                  value={selectedKnowledgeId}
                  onChange={event =>
                    setSelectedKnowledgeId(event.target.value)
                  }
                >
                  {materials.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.filename}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {currentMaterial && (
              <>
                <div className="knowledge-summary">
                  <h3>{currentMaterial.filename}</h3>
                  <p>{currentMaterial.topics?.length || 0} topics identified</p>
                  <p>
                    {(currentMaterial.character_count || 0).toLocaleString()}
                    {' '}characters extracted
                  </p>
                </div>

                <h3>Identified Topics</h3>

                <div className="topic-grid">
                  {(currentMaterial.topics || []).map((item, index) => (
                    <div
                      className="topic-card"
                      key={`${item.topic}-${index}`}
                    >
                      <span className="topic-number">
                        TOPIC {index + 1}
                      </span>

                      <h3>{item.topic}</h3>
                      <p>Found {item.frequency} times in the document</p>
                    </div>
                  ))}
                </div>

                <div className="extracted-content-panel">
                  <h3>Full Document Content</h3>

                  {knowledgeLoading && (
                    <p className="status-message">
                      Loading document content...
                    </p>
                  )}

                  {knowledgeError && (
                    <p className="status-message">{knowledgeError}</p>
                  )}

                  {!knowledgeLoading && !knowledgeError && (
                    knowledgeContent ? (
                      <details className="extracted-content">
                        <summary>View extracted document text</summary>
                        <pre>{knowledgeContent}</pre>
                      </details>
                    ) : (
                      <p>No readable text was found.</p>
                    )
                  )}
                </div>

                <p className="helper-text">
                  Topic identification currently uses keyword and phrase
                  frequency. Advanced AI analysis will be added later.
                </p>
              </>
            )}
          </>
        )}
      </div>
    )
  }

  // LEARN
  const renderLearn = () => (
    <div className="content-panel">
      <div className="section-heading">
        <div>
          <h2>My Learning Space</h2>
          <p>Study topics using the content in your uploaded documents.</p>
        </div>
      </div>

      {materials.length === 0 ? (
        <div className="empty-state">
          <span>📖</span>
          <h3>No study materials available</h3>
          <p>Upload a PDF or DOCX document to start learning.</p>

          <button
            className="primary-button"
            onClick={() => setActivePage('materials')}
          >
            Upload Materials
          </button>
        </div>
      ) : (
        <>
          <div className="roadmap-settings">
            <div>
              <label>Select your study document</label>

              <select
                value={selectedLearnId}
                onChange={event => {
                  setSelectedLearnId(event.target.value)
                  setSelectedLearnTopic('')
                }}
              >
                {materials.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.filename}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Select a topic to study</label>

              <select
                value={selectedLearnTopic}
                onChange={event =>
                  setSelectedLearnTopic(event.target.value)
                }
                disabled={!learnTopics.length}
              >
                {learnTopics.length === 0 && (
                  <option value="">No topics available</option>
                )}

                {learnTopics.map((item, index) => (
                  <option key={`${item.topic}-${index}`} value={item.topic}>
                    {item.topic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {learnLoading && (
            <p className="status-message">Loading your study material...</p>
          )}

          {learnError && (
            <p className="status-message">{learnError}</p>
          )}

          {!learnLoading && !learnError && selectedTopicData && (
            <div className="learn-topic-panel">
              <span className="topic-number">YOUR SELECTED TOPIC</span>

              <h2>{selectedLearnTopic}</h2>

              <p>
                This topic was identified {selectedTopicData.frequency} times
                in your uploaded document.
              </p>

              <div className="extracted-content-panel">
                <h3>Study Material</h3>

                <p>
                  The following passages are taken from your uploaded document
                  and selected using matching topic keywords.
                </p>

                {matchingParagraphs.length > 0 ? (
                  matchingParagraphs.map((paragraph, index) => (
                    <div className="learn-paragraph" key={index}>
                      <p>{paragraph}</p>
                    </div>
                  ))
                ) : (
                  <p>
                    No matching paragraph was found. You can read the complete
                    extracted document below.
                  </p>
                )}
              </div>

              <details className="extracted-content">
                <summary>Read the complete document</summary>
                <pre>{learnContent}</pre>
              </details>

              <div className="completion-panel">
                {completedTopics.includes(
                  `${selectedLearnId}:${selectedLearnTopic}`
                ) ? (
                  <p className="status-message">
                    ✓ You have marked this topic as completed.
                  </p>
                ) : (
                  <button
                    className="primary-button"
                    onClick={markTopicCompleted}
                  >
                    Mark Topic as Completed
                  </button>
                )}
              </div>
            </div>
          )}

          {!learnLoading && !learnError && learnTopics.length === 0 && (
            <div className="empty-state">
              <h3>No topics identified</h3>
              <p>
                This document does not currently contain topics that the
                topic extractor could identify.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )

  // ROADMAP
  const renderRoadmap = () => (
    <div className="content-panel">
      <div className="section-heading">
        <div>
          <h2>My Learning Roadmap</h2>
          <p>Choose your study materials and create a learning schedule.</p>
        </div>
      </div>

      {materials.length === 0 ? (
        <div className="empty-state">
          <span>🗺️</span>
          <h3>Let's build your learning roadmap</h3>
          <p>Upload your study materials first.</p>

          <button
            className="primary-button"
            onClick={() => setActivePage('materials')}
          >
            Upload Materials
          </button>
        </div>
      ) : (
        <>
          <h3>Select documents for your roadmap</h3>

          <p className="helper-text">
            Select one or more documents. Their detected topics will be combined.
          </p>

          <div className="document-selection">
            {materials.map(item => (
              <label className="document-option" key={item.id}>
                <input
                  type="checkbox"
                  checked={selectedMaterialIds.includes(item.id)}
                  onChange={() => toggleMaterial(item.id)}
                />

                <span>📄 {item.filename}</span>
                <small>{item.topics?.length || 0} topics</small>
              </label>
            ))}
          </div>

          <p>
            <strong>{combinedTopics.length}</strong> unique topics selected.
          </p>

          <div className="roadmap-settings">
            <div>
              <label>How many minutes can you study each day?</label>

              <input
                type="number"
                min="1"
                value={minutesPerDay}
                onChange={event => setMinutesPerDay(event.target.value)}
              />
            </div>

            <div>
              <label>How many days do you have?</label>

              <input
                type="number"
                min="1"
                value={deadlineDays}
                onChange={event => setDeadlineDays(event.target.value)}
              />
            </div>
          </div>

          <button
            className="primary-button"
            onClick={handleGenerateRoadmap}
            disabled={generating || combinedTopics.length === 0}
          >
            {generating ? 'Creating Roadmap...' : 'Generate My Roadmap'}
          </button>

          {roadmapStatus && (
            <p className="status-message">{roadmapStatus}</p>
          )}

          {roadmap.length > 0 && (
            <div className="roadmap-list">
              <h3>Your Study Plan</h3>

              {roadmap.map((item, index) => (
                <div
                  className="roadmap-item"
                  key={`${item.topic}-${index}`}
                >
                  <div className="roadmap-day">Day {item.day}</div>

                  <div className="roadmap-detail">
                    <strong>{item.topic}</strong>

                    <small>
                      {item.estimated_minutes} minutes · {item.status}
                    </small>
                  </div>

                  <span className={`priority ${item.priority.toLowerCase()}`}>
                    {item.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )

  // PRACTICE AND QUIZ
  const renderQuiz = () => (
    <div className="content-panel">
      <div className="section-heading">
        <div>
          <h2>Practice & Quiz</h2>
          <p>Test your understanding using your uploaded study materials.</p>
        </div>
      </div>

      {materials.length === 0 ? (
        <div className="empty-state">
          <span>📝</span>
          <h3>No study materials available</h3>
          <p>Upload a document to generate your first quiz.</p>

          <button
            className="primary-button"
            onClick={() => setActivePage('materials')}
          >
            Upload Materials
          </button>
        </div>
      ) : (
        <>
          <div className="roadmap-settings">
            <div>
              <label>Select your study document</label>

              <select
                value={selectedQuizId || materials[0].id}
                onChange={event => {
                  setSelectedQuizId(event.target.value)
                  setQuizQuestions([])
                  setQuizAnswers({})
                  setQuizSubmitted(false)
                  setQuizError('')
                }}
              >
                {materials.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.filename}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            className="primary-button"
            onClick={handleGenerateQuiz}
            disabled={quizLoading}
          >
            {quizLoading ? 'Generating Quiz...' : 'Generate My Quiz'}
          </button>

          {quizError && (
            <p className="status-message">{quizError}</p>
          )}

          {quizQuestions.length > 0 && (
            <div className="quiz-container">
              <div className="section-heading">
                <div>
                  <h3>Your Practice Questions</h3>
                  <p>{quizQuestions.length} questions generated</p>
                </div>
              </div>

              {quizQuestions.map((question, index) => (
                <div className="quiz-question" key={index}>
                  <h3>
                    {index + 1}. {question.question}
                  </h3>

                  <div className="quiz-options">
                    {question.options.map((option, optionIndex) => {
                      const isCorrect =
                        option.toLowerCase() === question.answer.toLowerCase()

                      const isSelected = quizAnswers[index] === option

                      let optionClass = ''

                      if (quizSubmitted && isCorrect) {
                        optionClass = 'correct-answer'
                      } else if (
                        quizSubmitted &&
                        isSelected &&
                        !isCorrect
                      ) {
                        optionClass = 'wrong-answer'
                      }

                      return (
                        <label
                          className={`quiz-option ${optionClass}`}
                          key={optionIndex}
                        >
                          <input
                            type="radio"
                            name={`question-${index}`}
                            value={option}
                            checked={isSelected}
                            disabled={quizSubmitted}
                            onChange={() =>
                              setQuizAnswers(previous => ({
                                ...previous,
                                [index]: option
                              }))
                            }
                          />

                          {option}
                        </label>
                      )
                    })}
                  </div>

                  {quizSubmitted && (
                    <p className="quiz-feedback">
                      {quizAnswers[index]?.toLowerCase() ===
                      question.answer.toLowerCase()
                        ? '✓ Correct answer!'
                        : `✗ Correct answer: ${question.answer}`}
                    </p>
                  )}
                </div>
              ))}

              {!quizSubmitted ? (
                <button
                  className="primary-button"
                  onClick={submitQuiz}
                  disabled={
                    Object.keys(quizAnswers).length !== quizQuestions.length
                  }
                >
                  Submit Answers
                </button>
              ) : (
                <div className="quiz-result">
                  <h2>Your Quiz Result</h2>

                  <h1>
                    {quizScore} / {quizQuestions.length}
                  </h1>

                  <p>
                    {quizScore === quizQuestions.length
                      ? 'Excellent work! You answered everything correctly.'
                      : 'Keep practising to improve your understanding.'}
                  </p>

                  <button
                    className="primary-button"
                    onClick={handleGenerateQuiz}
                    disabled={quizLoading}
                  >
                    Try Another Quiz
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )

  // MY PROGRESS
  const renderProgress = () => {
    const latestByMaterial = new Map()

    ;[...quizHistory]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .forEach(item => {
        if (!latestByMaterial.has(item.materialId)) {
          latestByMaterial.set(item.materialId, item)
        }
      })

    return (
      <div className="content-panel">
        <div className="section-heading">
          <div>
            <h2>My Learning Progress</h2>
            <p>Track your learning activity and quiz performance.</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Study Materials</span>
            <h2>{materials.length}</h2>
            <small>Documents in your library</small>
          </div>

          <div className="stat-card">
            <span>Topics Completed</span>
            <h2>{completedCount}</h2>
            <small>Out of {totalTopics} topics</small>
          </div>

          <div className="stat-card">
            <span>Overall Progress</span>
            <h2>{progressPercentage}%</h2>
            <small>Topic completion</small>
          </div>

          <div className="stat-card">
            <span>Learning Streak</span>
            <h2>{currentStreak} Days 🔥</h2>
            <small>Consecutive study days</small>
          </div>

          <div className="stat-card">
            <span>Quiz Attempts</span>
            <h2>{quizAttempts}</h2>
            <small>Completed quizzes</small>
          </div>

          <div className="stat-card">
            <span>Average Quiz Score</span>
            <h2>{averageScore}%</h2>
            <small>Across all attempts</small>
          </div>
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Topic Completion</h3>
              <p>{completedCount} completed out of {totalTopics} topics.</p>
            </div>

            <strong>{progressPercentage}%</strong>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Quiz Performance</h3>
              <p>Your average and best quiz results.</p>
            </div>
          </div>

          <div className="performance-grid">
            <div className="performance-card">
              <span>Average Score</span>
              <h2>{averageScore}%</h2>
            </div>

            <div className="performance-card">
              <span>Best Score</span>
              <h2>{bestScore}%</h2>
            </div>

            <div className="performance-card">
              <span>Strong Results</span>
              <h2>{strongResults}</h2>
              <small>Scores of 80% or higher</small>
            </div>

            <div className="performance-card">
              <span>Revision Needed</span>
              <h2>{revisionResults}</h2>
              <small>Scores below 60%</small>
            </div>
          </div>
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Learning Streak</h3>
              <p>Your recorded learning activity.</p>
            </div>
          </div>

          <div className="insight-card">
            <strong>🔥 {currentStreak} consecutive day(s)</strong>
            <p>Total active study days: {activeDays}</p>
            <p>
              {currentStreak > 0
                ? 'Great job! Keep learning every day to maintain your streak.'
                : 'Start learning today to begin your streak.'}
            </p>
          </div>
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Completed Topics</h3>
              <p>Topics you have marked as completed.</p>
            </div>
          </div>

          {completedCount === 0 ? (
            <div className="empty-state">
              <span>📖</span>
              <h3>No completed topics yet</h3>
              <p>
                Go to Learn, study a topic, and click Mark Topic as Completed.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage('learn')}
              >
                Start Learning
              </button>
            </div>
          ) : (
            <div className="progress-topic-list">
              {allTopics
                .filter(item => completedTopics.includes(item.key))
                .map(item => (
                  <div className="progress-topic-item" key={item.key}>
                    <span className="completion-check">✓</span>

                    <div>
                      <strong>{item.topic}</strong>
                      <small>{item.material}</small>
                    </div>

                    <span className="completion-label">Completed</span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Recent Quiz Activity</h3>
              <p>Your latest five quiz attempts.</p>
            </div>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="empty-state">
              <span>📝</span>
              <h3>No quiz activity yet</h3>
              <p>Complete a quiz to see your results here.</p>

              <button
                className="primary-button"
                onClick={() => setActivePage('quiz')}
              >
                Take a Quiz
              </button>
            </div>
          ) : (
            <div className="progress-topic-list">
              {recentQuizzes.map(item => (
                <div className="progress-topic-item" key={item.id}>
                  <span className="completion-check">✓</span>

                  <div>
                    <strong>{item.materialName}</strong>
                    <small>
                      {item.score}/{item.total} correct ·{' '}
                      {new Date(item.date).toLocaleString()}
                    </small>
                  </div>

                  <strong>{item.percentage}%</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Smart Revision Recommendations</h3>
              <p>Suggestions based on your latest quiz score for each document.</p>
            </div>
          </div>

          {latestByMaterial.size === 0 ? (
            <div className="empty-state">
              <span>📚</span>
              <h3>No recommendations yet</h3>
              <p>Complete a quiz to receive revision suggestions.</p>

              <button
                className="primary-button"
                onClick={() => setActivePage('quiz')}
              >
                Take a Quiz
              </button>
            </div>
          ) : (
            <div className="progress-topic-list">
              {Array.from(latestByMaterial.values()).map(item => (
                <div className="insight-card" key={item.materialId}>
                  <strong>
                    {item.percentage < 60
                      ? '📚 Revision recommended'
                      : item.percentage < 80
                        ? '💡 More practice recommended'
                        : '🌟 Excellent progress'}
                  </strong>

                  <p>Document: <b>{item.materialName}</b></p>
                  <p>
                    Latest score: {item.score}/{item.total} ({item.percentage}%)
                  </p>

                  <p>
                    {item.percentage < 60
                      ? 'Revisit this document and study its concepts before attempting another quiz.'
                      : item.percentage < 80
                        ? 'Review incorrect answers and practise this document again.'
                        : 'You are performing well. Continue practising to maintain your understanding.'}
                  </p>

                  <button
                    className="secondary-button"
                    onClick={() => {
                      setSelectedLearnId(item.materialId)
                      setActivePage('learn')
                    }}
                  >
                    Revise This Document →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="progress-section">
          <div className="section-heading">
            <div>
              <h3>Performance Insights</h3>
              <p>Your overall quiz performance.</p>
            </div>
          </div>

          {quizAttempts === 0 ? (
            <p className="helper-text">
              Complete quizzes to receive performance insights.
            </p>
          ) : (
            <div className="insight-card">
              <strong>
                {averageScore >= 80
                  ? '🌟 Excellent performance!'
                  : averageScore >= 60
                    ? '👍 Good progress!'
                    : '📚 More revision recommended'}
              </strong>

              <p>
                Your average quiz score is {averageScore}% across
                {` ${quizAttempts} `}attempt(s).
              </p>

              <p>
                {averageScore >= 80
                  ? 'Keep practising to maintain your performance.'
                  : averageScore >= 60
                    ? 'Review incorrect answers and continue practising.'
                    : 'Revisit your study documents and attempt the quizzes again.'}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  // MAIN APPLICATION
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <span>LearnSync <b>AI</b></span>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav className="side-menu">
          {MENU.map(item => (
            <button
              key={item.id}
              className={
                activePage === item.id ? 'menu-item active' : 'menu-item'
              }
              onClick={() => setActivePage(item.id)}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="connection-dot"></span>
          Backend: {backendStatus}
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{pageTitle}</h1>
            <p>Your personal AI-powered learning workspace</p>
          </div>

          <div className="profile">N</div>
        </header>

        <div className="page-content">
          {activePage === 'dashboard' && renderDashboard()}
          {activePage === 'materials' && renderMaterials()}
          {activePage === 'knowledge' && renderKnowledge()}
          {activePage === 'assistant' && <AIAssistant />}
          {activePage === 'learn' && renderLearn()}
          {activePage === 'roadmap' && renderRoadmap()}
          {activePage === 'quiz' && renderQuiz()}
          {activePage === 'progress' && renderProgress()}
        </div>
      </main>
    </div>
  )
}

export default App
