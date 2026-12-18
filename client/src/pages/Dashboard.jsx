import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { PageHeader } from '../components/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/Card'
import { Button } from '../components/Button'
import { Badge } from '../components/Badge'
import {
  getAllSymptoms,
  getHealthCheck,
  getHealthHistory,
  getRecommendationBySymptom,
  getTest,
} from '../utils/api'
import { getCurrentUser } from '../utils/storage'

function Dashboard() {
  const navigate = useNavigate()
  const user = useMemo(() => getCurrentUser() || {}, [])

  const [history, setHistory] = useState([])
  const [symptomDoshaMap, setSymptomDoshaMap] = useState({})
  const [apiData, setApiData] = useState({
    healthCheck: null,
    test: null,
    error: '',
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    const loadDashboard = async () => {
      try {
        const [healthRes, testRes, historyRes, symptomsRes] = await Promise.allSettled([
          getHealthCheck(),
          getTest(),
          getHealthHistory(),
          getAllSymptoms(),
        ])

        if (!active) return

        setApiData({
          healthCheck: healthRes.status === 'fulfilled' ? healthRes.value : null,
          test: testRes.status === 'fulfilled' ? testRes.value : null,
          error:
            healthRes.status === 'rejected'
              ? healthRes.reason?.message || 'Backend unreachable'
              : '',
        })

        if (historyRes.status === 'fulfilled') {
          setHistory(Array.isArray(historyRes.value?.data?.history) ? historyRes.value.data.history : [])
        }

        if (symptomsRes.status === 'fulfilled') {
          const map = {}
          for (const item of symptomsRes.value?.data?.symptoms || []) {
            map[item.symptom.toLowerCase()] = item.dosha
          }
          setSymptomDoshaMap(map)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [])

  const stats = useMemo(() => {
    const total = history.length
    const unique = new Set(history.map((item) => (item.symptom || '').toLowerCase())).size
    const avgSeverity =
      total > 0
        ? (
            history.reduce((sum, item) => sum + (item.severityScore || 1), 0) / total
          ).toFixed(1)
        : '0.0'
    return { total, unique, avgSeverity }
  }, [history])

  const doshaCounts = useMemo(() => {
    const counts = { Vata: 0, Pitta: 0, Kapha: 0 }
    for (const item of history) {
      const dosha = symptomDoshaMap[(item.symptom || '').toLowerCase()]
      if (dosha && counts[dosha] !== undefined) {
        counts[dosha] += 1
      }
    }
    const maxCount = Math.max(1, counts.Vata, counts.Pitta, counts.Kapha)
    return {
      Vata: Math.round((counts.Vata / maxCount) * 100),
      Pitta: Math.round((counts.Pitta / maxCount) * 100),
      Kapha: Math.round((counts.Kapha / maxCount) * 100),
      hasData: counts.Vata + counts.Pitta + counts.Kapha > 0,
    }
  }, [history, symptomDoshaMap])

  const handleViewAssessment = async (symptom) => {
    try {
      const res = await getRecommendationBySymptom(symptom)
      navigate('/result', { state: { assessment: res?.data?.recommendations } })
    } catch {
      navigate('/result')
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={`Welcome back, ${user.name || user.email || 'User'}.`}
      />

      <div className="mx-auto max-w-6xl space-y-8 px-6 py-8 lg:px-10">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Backend Health Check</CardTitle>
              <CardDescription>Live API connection status</CardDescription>
            </CardHeader>
            <CardContent>
              {apiData.healthCheck ? (
                <div className="flex items-center gap-2">
                  <Badge variant="success">Connected</Badge>
                  <span className="text-sm text-slate-600">
                    {apiData.healthCheck.data?.message}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-slate-500">
                  {apiData.error || 'Checking backend...'}
                </span>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">API Test Endpoint</CardTitle>
              <CardDescription>Express & MongoDB service check</CardDescription>
            </CardHeader>
            <CardContent>
              {apiData.test ? (
                <div className="flex items-center gap-2">
                  <Badge variant="primary">Active</Badge>
                  <span className="text-sm text-slate-600">
                    {apiData.test.data?.message}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-slate-500">
                  {apiData.error || 'Checking endpoint...'}
                </span>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">📋 {stats.total}</CardTitle>
              <CardDescription>Total Symptom Logs</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">🩺 {stats.unique}</CardTitle>
              <CardDescription>Unique Symptoms Tracked</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">📊 {stats.avgSeverity} / 5</CardTitle>
              <CardDescription>Average Severity Score</CardDescription>
            </CardHeader>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Dosha Signal Overview</CardTitle>
              <CardDescription>
                {doshaCounts.hasData
                  ? 'Distribution across your logged symptoms'
                  : 'Log your first symptom to calculate your dosha balance'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium text-slate-700">Vata</span>
                    <span className="text-sm text-slate-500">{doshaCounts.Vata}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${doshaCounts.Vata}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium text-slate-700">Pitta</span>
                    <span className="text-sm text-slate-500">{doshaCounts.Pitta}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${doshaCounts.Pitta}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium text-slate-700">Kapha</span>
                    <span className="text-sm text-slate-500">{doshaCounts.Kapha}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${doshaCounts.Kapha}%` }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Quick Actions</CardTitle>
              <CardDescription>Jump straight into TriDosha tools</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button
                  variant="primary"
                  className="w-full justify-start bg-emerald-600 hover:bg-emerald-700"
                  size="md"
                  onClick={() => navigate('/assessment')}
                >
                  🩺 New Symptom Assessment
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  size="md"
                  onClick={() => navigate('/result')}
                >
                  📋 View Latest Results
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  size="md"
                  onClick={() => navigate('/history')}
                >
                  📜 Check Health History
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  size="md"
                  onClick={() => navigate('/chat')}
                >
                  💬 Open AI Chat
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Recent Assessments</CardTitle>
            <CardDescription>Your latest logged symptoms from MongoDB</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading assessments...</p>
            ) : history.length === 0 ? (
              <p className="text-sm text-slate-500">
                No assessments logged yet. Click &ldquo;New Symptom Assessment&rdquo; to begin.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">
                        Symptom
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">
                        Profile
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">
                        Severity
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.slice(0, 5).map((item) => (
                      <tr
                        key={item._id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {new Date(item.date).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium capitalize text-slate-900">
                          {item.symptom}
                        </td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-600">
                          {item.ageGroup} • {item.lifestyle} • {item.activityLevel}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Badge
                            variant={
                              item.severityScore >= 4
                                ? 'danger'
                                : item.severityScore === 3
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {item.severityScore} / 5
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewAssessment(item.symptom)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}

export default Dashboard
