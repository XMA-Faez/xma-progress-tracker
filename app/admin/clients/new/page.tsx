'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { nanoid } from 'nanoid'
import { createClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TaskTemplate, Stage } from '@/types'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'

const stageLabels: Record<Stage, string> = {
  onboarding: 'Onboarding',
  'pre-production': 'Pre-Production',
  production: 'Production',
  launch: 'Launch'
}

export default function NewClientPage() {
  const [name, setName] = useState('')
  const [frameLink, setFrameLink] = useState('')
  const [googleDriveLink, setGoogleDriveLink] = useState('')
  const [launchDate, setLaunchDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [templates, setTemplates] = useState<TaskTemplate[]>([])
  const [loadingTemplates, setLoadingTemplates] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetchTemplates()
  }, [])

  const fetchTemplates = async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('task_templates')
      .select('*')
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (!error && data) {
      setTemplates(data)
    }
    setLoadingTemplates(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Generate unique link
      const uniqueLink = nanoid(10)

      // Create client
      const supabase = createClient()
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .insert({
          name,
          unique_link: uniqueLink,
          frame_link: frameLink || null,
          google_drive_link: googleDriveLink || null,
          launch_date: launchDate || null,
        })
        .select()
        .single()

      if (clientError) throw clientError

      // Fetch task templates from database
      const { data: templates, error: templatesError } = await supabase
        .from('task_templates')
        .select('*')
        .eq('is_active', true)
        .order('order_index', { ascending: true })

      if (templatesError) throw templatesError

      // Get assignment rules
      const { data: assignmentRules } = await supabase
        .from('assignment_rules')
        .select('*')

      // Create tasks with assignments using templates from database
      const tasksWithAssignments = (templates || []).map(task => {
        // Find matching assignment rule
        const rule = assignmentRules?.find(r =>
          r.task_name === task.name &&
          r.task_type === task.type &&
          r.stage === task.stage
        )

        // Calculate touchpoint as the index + 1 for sequential numbering
        const touchpoint = templates?.indexOf(task) + 1 || 0

        return {
          name: task.name,
          type: task.type,
          stage: task.stage,
          touchpoint: touchpoint,
          description: task.description,
          order_index: task.order_index,
          completed: false,
          client_id: client.id,
          assigned_to: rule?.assigned_to || null,
          status: 'not_started' as const,
          priority: 'medium' as const,
          due_date: null,
          notes: null
        }
      })

      const { error: tasksError } = await supabase
        .from('client_tasks')
        .insert(tasksWithAssignments)

      if (tasksError) throw tasksError

      router.push('/admin')
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const groupedByStage = templates.reduce((acc, template) => {
    if (!acc[template.stage]) {
      acc[template.stage] = []
    }
    acc[template.stage].push(template)
    return acc
  }, {} as Record<Stage, TaskTemplate[]>)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin" className="inline-flex items-center text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Create New Client</CardTitle>
            <CardDescription>
              Add a new client and their project tracking page
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                Client Name / Business Name
              </label>
              <Input
                id="name"
                placeholder="Enter client or business name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="frameLink" className="text-sm font-medium">
                Frame Link (Optional)
              </label>
              <Input
                id="frameLink"
                type="url"
                placeholder="https://frame.io/..."
                value={frameLink}
                onChange={(e) => setFrameLink(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="googleDriveLink" className="text-sm font-medium">
                Google Drive Link (Optional)
              </label>
              <Input
                id="googleDriveLink"
                type="url"
                placeholder="https://drive.google.com/..."
                value={googleDriveLink}
                onChange={(e) => setGoogleDriveLink(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="launchDate" className="text-sm font-medium">
                Launch Date (Optional)
              </label>
              <Input
                id="launchDate"
                type="date"
                value={launchDate}
                onChange={(e) => setLaunchDate(e.target.value)}
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-900/20 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <div className="flex gap-4">
              <Button
                type="submit"
                disabled={loading || !name}
                className="flex-1"
              >
                {loading ? 'Creating...' : 'Create Client'}
              </Button>
              <Link href="/admin" className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Task Template Preview</CardTitle>
          <CardDescription>
            {loadingTemplates ? 'Loading...' : `${templates.length} tasks will be created for this client`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingTemplates ? (
            <div className="text-center py-8 text-slate-400">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-400 mb-4">No task templates found</p>
              <Link href="/admin/templates">
                <Button variant="outline" size="sm">
                  Create Templates
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {Object.keys(groupedByStage).map((stage) => (
                <div key={stage}>
                  <h3 className="text-sm font-semibold text-slate-300 mb-2">
                    {stageLabels[stage as Stage]} ({groupedByStage[stage as Stage].length})
                  </h3>
                  <div className="space-y-1">
                    {groupedByStage[stage as Stage].map((template) => (
                      <div
                        key={template.id}
                        className="text-sm p-2 rounded bg-slate-800/40 border border-slate-700/30"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-slate-200">{template.name}</span>
                          <span className={`ml-auto px-2 py-0.5 rounded text-xs ${
                            template.type === 'call' ? 'bg-red-500/20 text-red-300' :
                            template.type === 'project' ? 'bg-blue-500/20 text-blue-300' :
                            'bg-yellow-500/20 text-yellow-300'
                          }`}>
                            {template.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
