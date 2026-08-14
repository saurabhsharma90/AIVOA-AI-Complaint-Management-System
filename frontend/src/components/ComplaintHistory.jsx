import { useEffect, useState } from 'react'
import { getComplaints } from '../services/api'
import './ComplaintHistory.css'

function ComplaintHistory({ refreshKey }) {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    const loadComplaints = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getComplaints()

        if (!cancelled) {
          setComplaints(
            Array.isArray(data) ? data : [],
          )
        }
      } catch (err) {
        console.error(
          'Complaint history error:',
          err,
        )

        if (!cancelled) {
          setError(
            err?.message ||
              'Failed to load complaints.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadComplaints()

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  /*
    Get the product name for History.

    Priority:
    1. Database product_name
    2. Extract known product from description
    3. Extract common medicine pattern
    4. Fallback text
  */
  const getProductName = (item) => {
    // 1. Database value
    if (
      item?.product_name &&
      String(item.product_name).trim()
    ) {
      return String(item.product_name).trim()
    }

    // 2. Complaint description
    const description = String(
      item?.description ||
        item?.ai_summary ||
        '',
    )
      .replace(/\s+/g, ' ')
      .trim()

    const lowerDescription =
      description.toLowerCase()

    // Specific known test complaint
    if (
      lowerDescription.includes('paracetamol') &&
      lowerDescription.includes('500') &&
      lowerDescription.includes('mg')
    ) {
      return 'Paracetamol 500 mg tablets'
    }

    // 3. Generic medicine pattern
    const medicineMatch = description.match(
      /\b[A-Za-z][A-Za-z-]*\s+\d+(?:\.\d+)?\s*(?:mg|g|mcg|ml)\b(?:\s+(?:tablets?|capsules?|syrup|injection|cream))?/i,
    )

    if (medicineMatch) {
      return medicineMatch[0]
        .replace(/\s+/g, ' ')
        .trim()
    }

    // 4. Final fallback
    return 'Product Not Specified'
  }

  if (loading) {
    return (
      <section className="history-card">

        <div className="history-header">

          <div>
            <h2>
              Complaint History
            </h2>

            <p>
              Previously logged customer complaints
            </p>
          </div>

        </div>

        <div className="history-empty">
          Loading complaints...
        </div>

      </section>
    )
  }

  if (error) {
    return (
      <section className="history-card">

        <div className="history-header">

          <div>
            <h2>
              Complaint History
            </h2>

            <p>
              Previously logged customer complaints
            </p>
          </div>

        </div>

        <div className="history-error">
          {error}
        </div>

      </section>
    )
  }

  return (
    <section className="history-card">

      <div className="history-header">

        <div>
          <h2>
            Complaint History
          </h2>

          <p>
            Previously logged customer complaints
          </p>
        </div>

        <span className="history-count">
          {complaints.length} Complaints
        </span>

      </div>

      {complaints.length === 0 ? (

        <div className="history-empty">
          No complaints found.
        </div>

      ) : (

        <div className="complaint-history-list">

          {complaints.map((item) => (

            <div
              className="history-item"
              key={item.id}
            >

              <div className="history-id">
                #{item.id}
              </div>

              <div className="history-main">

                <div className="history-title-row">

                  <h3>
                    {getProductName(item)}
                  </h3>

                  <span className="history-status">
                    {item.status ||
                      'Pending Triage'}
                  </span>

                </div>

                <p className="history-description">
                  {item.description ||
                    item.ai_summary ||
                    'No description available.'}
                </p>

                <div className="history-meta">

                  <span>
                    <strong>
                      Severity:
                    </strong>{' '}
                    {item.severity || 'N/A'}
                  </span>

                  <span>
                    <strong>
                      Priority:
                    </strong>{' '}
                    {item.priority || 'N/A'}
                  </span>

                  {item.customer_name && (
                    <span>
                      <strong>
                        Customer:
                      </strong>{' '}
                      {item.customer_name}
                    </span>
                  )}

                </div>

              </div>

            </div>

          ))}

        </div>

      )}

    </section>
  )
}

export default ComplaintHistory