import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import {
  updateComplaintField,
  setAiStatus,
  setAiMessage,
  setSelectedFile,
  resetComplaint,
} from './store/complaintSlice'

import {
  analyzeComplaint,
  uploadComplaintPdf,
  createComplaint,
} from './services/api'

import ComplaintHistory from './components/ComplaintHistory'

import './App.css'

function App() {
  const dispatch = useDispatch()

  const complaint = useSelector(
    (state) => state.complaint.complaint,
  )

  const aiStatus = useSelector(
    (state) => state.complaint.aiStatus,
  )

  const aiMessage = useSelector(
    (state) => state.complaint.aiMessage,
  )

  const selectedFile = useSelector(
    (state) => state.complaint.selectedFile,
  )

  const [complaintText, setComplaintText] = useState('')
  const [uploadedFile, setUploadedFile] = useState(null)

  // Prevent duplicate complaint saving
  const [isSaved, setIsSaved] = useState(false)

  // Used to refresh Complaint History after saving
  const [historyRefresh, setHistoryRefresh] = useState(0)

  const [aiResult, setAiResult] = useState({
    summary: '',
    severity: '',
    priority: '',
    risk_assessment: '',
  })

  const handleChange = (event) => {
    const { name, value } = event.target

    // If user edits the complaint after saving,
    // allow saving it again as a new complaint.
    if (isSaved) {
      setIsSaved(false)
    }

    dispatch(
      updateComplaintField({
        field: name,
        value,
      }),
    )
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    // New file means a new complaint can be saved
    setIsSaved(false)

    setUploadedFile(file)

    dispatch(setSelectedFile(file.name))

    dispatch(
      setAiMessage(
        'Complaint file selected. Ready for AI analysis.',
      ),
    )
  }

  const handleAnalyze = async () => {
    if (!complaintText.trim() && !uploadedFile) {
      dispatch(
        setAiMessage(
          'Please upload a complaint or paste complaint text first.',
        ),
      )

      return
    }

    dispatch(setAiStatus('analyzing'))

    dispatch(
      setAiMessage(
        'Analyzing complaint with AI...',
      ),
    )

    try {
      let result

      if (uploadedFile) {
        const uploadResult =
          await uploadComplaintPdf(uploadedFile)

        result = {
          summary:
            uploadResult?.ai_analysis?.summary || '',

          severity:
            uploadResult?.ai_analysis?.severity || '',

          priority:
            uploadResult?.ai_analysis?.priority || '',

          risk_assessment:
            uploadResult?.ai_analysis?.risk_assessment || '',

          extracted_text:
            uploadResult?.extracted_text || '',
        }
      } else {
        result = await analyzeComplaint(complaintText)
      }

      setAiResult({
        summary: result?.summary || '',
        severity: result?.severity || '',
        priority: result?.priority || '',
        risk_assessment:
          result?.risk_assessment || '',
      })

      // Extract product name from AI result or complaint text
let extractedProductName = result?.product_name || ''

if (!extractedProductName) {
  const text =
    result?.extracted_text ||
    complaintText ||
    ''

  const productMatch = text.match(
    /(Paracetamol\s+\d+\s*mg(?:\s+tablets?)?)/i
  )

  if (productMatch) {
    extractedProductName = productMatch[1]
  }
}

if (extractedProductName) {
  dispatch(
    updateComplaintField({
      field: 'productName',
      value: extractedProductName,
    }),
  )
}

      dispatch(
        updateComplaintField({
          field: 'description',
          value:
            result?.extracted_text ||
            complaintText ||
            result?.summary ||
            '',
        }),
      )

      dispatch(
        updateComplaintField({
          field: 'severity',
          value: result?.severity || '',
        }),
      )

      dispatch(
        updateComplaintField({
          field: 'priority',
          value: result?.priority || '',
        }),
      )

      dispatch(setAiStatus('success'))

      dispatch(
        setAiMessage(
          `AI analysis completed. Severity: ${
            result?.severity || 'N/A'
          } | Priority: ${
            result?.priority || 'N/A'
          }`,
        ),
      )
    } catch (error) {
      console.error(
        'AI analysis error:',
        error,
      )

      dispatch(setAiStatus('error'))

      dispatch(
        setAiMessage(
          error?.message ||
            'AI analysis failed. Please try again.',
        ),
      )
    }
  }

  const handleSave = async () => {
    // Prevent duplicate save
    if (isSaved) {
      return
    }

    dispatch(setAiStatus('analyzing'))

    dispatch(
      setAiMessage(
        'Saving complaint to database...',
      ),
    )

    try {
      const savedComplaint = await createComplaint(
        complaint,
        aiResult,
      )

      // Mark complaint as saved
      setIsSaved(true)

      // Refresh Complaint History
      setHistoryRefresh(
        (previous) => previous + 1,
      )

      dispatch(setAiStatus('success'))

      dispatch(
        setAiMessage(
          `Complaint saved successfully. Complaint ID: ${savedComplaint.id}`,
        ),
      )
    } catch (error) {
      console.error(
        'Save complaint error:',
        error,
      )

      dispatch(setAiStatus('error'))

      dispatch(
        setAiMessage(
          error?.message ||
            'Failed to save complaint. Please try again.',
        ),
      )
    }
  }

  const handleReset = () => {
    dispatch(resetComplaint())

    setComplaintText('')

    setUploadedFile(null)

    setIsSaved(false)

    setAiResult({
      summary: '',
      severity: '',
      priority: '',
      risk_assessment: '',
    })

    dispatch(
      setAiMessage(
        'Form reset. Ready for a new complaint.',
      ),
    )
  }

  return (
    <div className="app">

      <header className="topbar">

        <div>
          <h1>AIVOA</h1>

          <p>
            AI-Powered Quality Management
          </p>
        </div>

        <div className="status-badge">
          <span className="status-dot"></span>
          Complaint Intake
        </div>

      </header>

      <main className="dashboard">

        <section className="complaint-card">

          <div className="card-header">

            <div>

              <h2>
                Log Customer Complaint
              </h2>

              <p>
                API &amp; FDF Quality Assurance Module
              </p>

            </div>

            <span className="pending-badge">
              Pending Triage
            </span>

          </div>

          {/* SECTION 01 */}

          <div className="form-section">

            <div className="section-title">
              <span>01</span>
              Origin &amp; Customer Details
            </div>

            <div className="form-grid">

              <div className="field">

                <label htmlFor="complaintSource">
                  Complaint Source
                </label>

                <input
                  id="complaintSource"
                  name="complaintSource"
                  value={complaint.complaintSource}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                />

              </div>

              <div className="field">

                <label htmlFor="customerName">
                  Customer Name
                </label>

                <input
                  id="customerName"
                  name="customerName"
                  value={complaint.customerName}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                />

              </div>

            </div>

          </div>

          {/* SECTION 02 */}

          <div className="form-section">

            <div className="section-title">
              <span>02</span>
              Product &amp; Batch Identification
            </div>

            <div className="form-grid">

              <div className="field">

                <label htmlFor="productName">
                  Product Name
                </label>

                <input
                  id="productName"
                  name="productName"
                  value={complaint.productName}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                />

              </div>

              <div className="field">

                <label htmlFor="productStrength">
                  Product Strength / Grade
                </label>

                <input
                  id="productStrength"
                  name="productStrength"
                  value={complaint.productStrength}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                />

              </div>

              <div className="field">

                <label htmlFor="batchNumber">
                  Batch / Lot Number
                </label>

                <input
                  id="batchNumber"
                  name="batchNumber"
                  value={complaint.batchNumber}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                />

              </div>

              <div className="field">

                <label htmlFor="manufacturingDate">
                  Manufacturing Date
                </label>

                <input
                  id="manufacturingDate"
                  type="date"
                  name="manufacturingDate"
                  value={complaint.manufacturingDate}
                  onChange={handleChange}
                />

              </div>

              <div className="field">

                <label htmlFor="expiryDate">
                  Expiry Date
                </label>

                <input
                  id="expiryDate"
                  type="date"
                  name="expiryDate"
                  value={complaint.expiryDate}
                  onChange={handleChange}
                />

              </div>

              <div className="field">

                <label htmlFor="quantityAffected">
                  Quantity Affected
                </label>

                <input
                  id="quantityAffected"
                  type="number"
                  name="quantityAffected"
                  value={complaint.quantityAffected}
                  onChange={handleChange}
                  placeholder="Quantity"
                />

              </div>

            </div>

          </div>

          {/* SECTION 03 */}

          <div className="form-section">

            <div className="section-title">
              <span>03</span>
              Complaint Details
            </div>

            <div className="form-grid">

              <div className="field">

                <label htmlFor="complaintType">
                  Complaint Type
                </label>

                <select
                  id="complaintType"
                  name="complaintType"
                  value={complaint.complaintType}
                  onChange={handleChange}
                >

                  <option value="">
                    Awaiting AI extraction...
                  </option>

                  <option value="Product Quality">
                    Product Quality
                  </option>

                  <option value="Packaging">
                    Packaging
                  </option>

                  <option value="Labeling">
                    Labeling
                  </option>

                  <option value="Delivery">
                    Delivery
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

              <div className="field">

                <label htmlFor="complaintDate">
                  Complaint Date
                </label>

                <input
                  id="complaintDate"
                  type="date"
                  name="complaintDate"
                  value={complaint.complaintDate}
                  onChange={handleChange}
                />

              </div>

              <div className="field full-width">

                <label htmlFor="description">
                  Detailed Complaint Description
                </label>

                <textarea
                  id="description"
                  name="description"
                  value={complaint.description}
                  onChange={handleChange}
                  placeholder="Awaiting AI extraction..."
                  rows="4"
                />

              </div>

            </div>

          </div>

          {/* SECTION 04 */}

          <div className="form-section">

            <div className="section-title">
              <span>04</span>
              Initial Assessment &amp; Priority
            </div>

            <div className="form-grid">

              <div className="field">

                <label htmlFor="severity">
                  Initial Severity
                </label>

                <select
                  id="severity"
                  name="severity"
                  value={complaint.severity}
                  onChange={handleChange}
                >

                  <option value="">
                    Awaiting AI extraction...
                  </option>

                  <option value="Low">
                    Low
                  </option>

                  <option value="Medium">
                    Medium
                  </option>

                  <option value="High">
                    High
                  </option>

                  <option value="Critical">
                    Critical
                  </option>

                </select>

              </div>

              <div className="field">

                <label htmlFor="priority">
                  Priority
                </label>

                <select
                  id="priority"
                  name="priority"
                  value={complaint.priority}
                  onChange={handleChange}
                >

                  <option value="">
                    Awaiting AI extraction...
                  </option>

                  <option value="Low">
                    Low
                  </option>

                  <option value="Medium">
                    Medium
                  </option>

                  <option value="High">
                    High
                  </option>

                  <option value="Critical">
                    Critical
                  </option>

                </select>

              </div>

            </div>

          </div>

          {/* FORM ACTIONS */}

          <div className="form-actions">

            <button
              type="button"
              className="secondary-button"
              onClick={handleReset}
            >
              Reset Form
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={handleSave}
              disabled={
                aiStatus === 'analyzing' ||
                isSaved
              }
            >

              {aiStatus === 'analyzing'
                ? 'Saving...'
                : isSaved
                  ? 'Complaint Saved ✓'
                  : 'Save Complaint'}

            </button>

          </div>

        </section>

        {/* AI ASSISTANT */}

        <aside className="assistant-card">

          <div className="assistant-header">

            <div>

              <h2>

                <span className="ai-icon">
                  ✦
                </span>

                AI Complaint Intake Assistant

              </h2>

              <p>
                AI-powered complaint extraction
              </p>

            </div>

            <span className="beta-badge">
              BETA
            </span>

          </div>

          {/* FILE UPLOAD */}

          <div className="upload-box">

            <div className="upload-icon">
              ↑
            </div>

            <h3>
              Drop &amp; drop complaint document here
            </h3>

            <label
              htmlFor="complaint-file"
              className="browse-link"
            >
              or click to browse
            </label>

            <input
              id="complaint-file"
              type="file"
              accept=".pdf,.doc,.docx,.txt,.eml"
              onChange={handleFileChange}
              hidden
            />

            {selectedFile && (

              <div className="selected-file">

                <span>
                  📄
                </span>

                <span>
                  {selectedFile}
                </span>

              </div>

            )}

          </div>

          <div className="or-divider">
            <span>OR</span>
          </div>

          {/* TEXT INPUT */}

          <div className="paste-area">

            <textarea
              value={complaintText}
              onChange={(event) =>
                setComplaintText(
                  event.target.value,
                )
              }
              placeholder="Paste Complaint Text / Email"
              rows="6"
            />

          </div>

          <div className="supported-format">

            <strong>
              ✓ Supported format:
            </strong>{' '}

            PDF, DOCX, TXT, EML

            <br />

            Max file size: 10MB

          </div>

          {/* EXTRACTION PROGRESS */}

          <div className="extraction-section">

            <div className="progress-heading">

              <span>
                EXTRACTION PROGRESS
              </span>

              <span>

                {aiStatus === 'analyzing'
                  ? 'Analyzing...'
                  : aiStatus === 'success'
                    ? 'Completed'
                    : 'Ready'}

              </span>

            </div>

            <div className="progress-bar">

              <div
                className={`progress-fill ${
                  aiStatus === 'analyzing'
                    ? 'progress-active'
                    : ''
                }`}
              ></div>

            </div>

            <p>

              {aiMessage ||
                'Upload a complaint or paste complaint text to begin AI extraction.'}

            </p>

          </div>

          {/* AI COPILOT RISK ASSESSMENT */}

          <div className="risk-assessment-card">

            <div className="risk-header">

              <div>

                <span className="risk-label">
                  AI COPILOT
                </span>

                <h3>
                  Risk Assessment
                </h3>

              </div>

              <span className="risk-icon">
                ⚠
              </span>

            </div>

            {aiResult.risk_assessment ? (

              <div className="risk-content">

                <div className="risk-level-row">

                  <div>

                    <span className="risk-field-label">
                      Severity
                    </span>

                    <strong>
                      {aiResult.severity ||
                        'Not assessed'}
                    </strong>

                  </div>

                  <div>

                    <span className="risk-field-label">
                      Priority
                    </span>

                    <strong>
                      {aiResult.priority ||
                        'Not assessed'}
                    </strong>

                  </div>

                </div>

                <div className="risk-description">

                  <span className="risk-field-label">
                    Risk Assessment
                  </span>

                  <p>
                    {aiResult.risk_assessment}
                  </p>

                </div>

                {aiResult.summary && (

                  <div className="risk-summary">

                    <span className="risk-field-label">
                      AI Summary
                    </span>

                    <p>
                      {aiResult.summary}
                    </p>

                  </div>

                )}

              </div>

            ) : (

              <div className="risk-empty">

                <span className="risk-empty-icon">
                  ✦
                </span>

                <p>
                  Analyze a complaint to generate
                  the AI Copilot risk assessment.
                </p>

              </div>

            )}

          </div>

          {/* AI ASSISTANT MESSAGE */}

          <div className="assistant-message">

            <div className="bot-icon">
              ✦
            </div>

            <div>

              <strong>
                AI ASSISTANT
              </strong>

              <p>
                Upload a complaint document or paste
                text above. I will automatically extract
                the details and populate the form for you.
              </p>

            </div>

          </div>

          {/* ANALYZE BUTTON */}

          <button
            type="button"
            className="analyze-button"
            onClick={handleAnalyze}
            disabled={aiStatus === 'analyzing'}
          >

            {aiStatus === 'analyzing'
              ? 'Analyzing Complaint...'
              : 'Analyze Complaint with AI'}

          </button>

          {/* CHAT */}

          <div className="chat-area">

            <input
              type="text"
              placeholder="Ask me anything about this complaint..."
            />

            <button
              type="button"
              aria-label="Send"
            >
              →
            </button>

          </div>

          <p className="disclaimer">
            AI responses may contain errors.
            Please verify information.
          </p>

        </aside>

      </main>

      {/* COMPLAINT HISTORY */}

      <ComplaintHistory
        refreshKey={historyRefresh}
      />

    </div>
  )
}

export default App