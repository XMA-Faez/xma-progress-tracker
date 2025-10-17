'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { TaskTemplate, TaskType, Stage } from '@/types'
import { Button } from '@/components/ui/button'
import { Plus, Save, X, Undo, Redo, GripVertical, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

const stageOrder: Stage[] = ['onboarding', 'pre-production', 'production', 'launch']
const stageLabels: Record<Stage, string> = {
  onboarding: 'Onboarding',
  'pre-production': 'Pre-Production',
  production: 'Production',
  launch: 'Launch'
}

const taskTypeColors: Record<TaskType, string> = {
  call: 'bg-red-500/20 text-red-300 border-red-500/30',
  project: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  revision: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
}

type EditableTemplate = TaskTemplate & { _localId?: string }

interface SortableItemProps {
  template: EditableTemplate
  onUpdate: (id: string, field: keyof EditableTemplate, value: string) => void
  onDelete: (id: string) => void
}

function SortableItem({ template, onUpdate, onDelete }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: template.id || template._localId || '' })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-start gap-3 p-3 rounded-lg border border-slate-700/50 bg-slate-900/20"
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing pt-2">
        <GripVertical className="h-5 w-5 text-slate-500" />
      </div>

      <div className="flex-1 space-y-3">
        <Input
          value={template.name}
          onChange={(e) => onUpdate(template.id || template._localId || '', 'name', e.target.value)}
          placeholder="Task name"
          className="font-medium bg-slate-900"
        />

        <Textarea
          value={template.description || ''}
          onChange={(e) => onUpdate(template.id || template._localId || '', 'description', e.target.value)}
          placeholder="Description"
          rows={2}
          className="text-sm"
        />

        <div className="flex gap-2">
          <Select
            value={template.type}
            onValueChange={(value: TaskType) => onUpdate(template.id || template._localId || '', 'type', value)}
          >
            <SelectTrigger className="w-32 bg-input">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="call">Call</SelectItem>
              <SelectItem value="project">Project</SelectItem>
              <SelectItem value="revision">Revision</SelectItem>
            </SelectContent>
          </Select>

        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDelete(template.id || template._localId || '')}
        className="mt-2"
      >
        <Trash2 className="h-4 w-4 text-red-400" />
      </Button>
    </div>
  )
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TaskTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [isEditMode, setIsEditMode] = useState(false)
  const [editedTemplates, setEditedTemplates] = useState<EditableTemplate[]>([])
  const [history, setHistory] = useState<EditableTemplate[][]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    type: 'project' as TaskType,
    stage: 'onboarding' as Stage,
    description: ''
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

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
    setLoading(false)
  }

  const enterEditMode = () => {
    const initialState = templates.map(t => ({ ...t }))
    setEditedTemplates(initialState)
    setHistory([initialState])
    setHistoryIndex(0)
    setIsEditMode(true)
  }

  const exitEditMode = () => {
    // Check if there have been changes (history length > 1 means changes were made)
    const hasChanges = history.length > 1

    if (hasChanges && !confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      return
    }

    setIsEditMode(false)
    setEditedTemplates([])
    setHistory([])
    setHistoryIndex(-1)
  }

  const saveToHistory = (newState: EditableTemplate[]) => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push(newState)
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1)
      setEditedTemplates(history[historyIndex - 1])
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1)
      setEditedTemplates(history[historyIndex + 1])
    }
  }

  const handleUpdate = (id: string, field: keyof EditableTemplate, value: string) => {
    const newState = editedTemplates.map(t =>
      (t.id === id || t._localId === id) ? { ...t, [field]: value } : t
    )
    setEditedTemplates(newState)
    saveToHistory(newState)
  }

  const handleDelete = (id: string) => {
    const newState = editedTemplates.filter(t => t.id !== id && t._localId !== id)
    setEditedTemplates(newState)
    saveToHistory(newState)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = editedTemplates.findIndex(t => (t.id || t._localId) === active.id)
      const newIndex = editedTemplates.findIndex(t => (t.id || t._localId) === over.id)

      const newState = arrayMove(editedTemplates, oldIndex, newIndex)
      setEditedTemplates(newState)
      saveToHistory(newState)
    }
  }

  const handleAddNew = () => {
    if (!formData.name) return

    const maxOrderIndex = editedTemplates.length > 0
      ? Math.max(...editedTemplates.map(t => t.order_index), 0)
      : 0

    const newTemplate: EditableTemplate = {
      id: '',
      _localId: `temp-${Date.now()}`,
      name: formData.name,
      type: formData.type,
      stage: formData.stage,
      description: formData.description,
      order_index: maxOrderIndex + 1,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const newState = [...editedTemplates, newTemplate]
    setEditedTemplates(newState)
    saveToHistory(newState)
    setIsDialogOpen(false)
    setFormData({
      name: '',
      type: 'project',
      stage: 'onboarding',
      description: ''
    })
  }

  const handleSaveAll = async () => {
    setSaving(true)
    const supabase = createClient()

    try {
      // Delete all existing templates
      await supabase
        .from('task_templates')
        .update({ is_active: false })
        .eq('is_active', true)

      // Insert all templates with new order
      const templatesToInsert = editedTemplates.map((t, index) => ({
        id: t.id || undefined,
        name: t.name,
        type: t.type,
        stage: t.stage,
        description: t.description || null,
        order_index: index + 1,
        is_active: true
      }))

      const { error } = await supabase
        .from('task_templates')
        .upsert(templatesToInsert, { onConflict: 'id' })

      if (!error) {
        await fetchTemplates()
        exitEditMode()
      }
    } catch (error) {
      console.error('Error saving templates:', error)
    } finally {
      setSaving(false)
    }
  }

  const groupedTemplates = stageOrder.reduce((acc, stage) => {
    acc[stage] = templates.filter(t => t.stage === stage)
    return acc
  }, {} as Record<Stage, TaskTemplate[]>)

  const groupedEditedTemplates = stageOrder.reduce((acc, stage) => {
    acc[stage] = editedTemplates.filter(t => t.stage === stage)
    return acc
  }, {} as Record<Stage, EditableTemplate[]>)

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Task Templates</h1>
          <p className="text-slate-400 mt-2">
            Manage default tasks that will be created for new clients
          </p>
        </div>

        {!isEditMode ? (
          <div className="flex gap-2">
            <Button onClick={enterEditMode} variant="outline">
              Edit All
            </Button>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Template
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
            >
              <Undo className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
            >
              <Redo className="h-4 w-4" />
            </Button>
            <Button onClick={exitEditMode} variant="outline">
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            <Button onClick={handleSaveAll} disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving...' : 'Save All'}
            </Button>
          </div>
        )}
      </div>

      {!isEditMode ? (
        <div className="grid gap-6">
          {stageOrder.map(stage => (
            <div key={stage} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">{stageLabels[stage]}</h2>
                <span className="text-sm text-slate-400">
                  {groupedTemplates[stage].length} tasks
                </span>
              </div>

              {groupedTemplates[stage].length === 0 ? (
                <p className="text-slate-400 text-sm italic">No tasks in this stage</p>
              ) : (
                <div className="space-y-2">
                  {groupedTemplates[stage].map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-700/50 hover:border-slate-600/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{template.name}</span>
                          <span className={`px-2 py-0.5 rounded-md text-xs border ${taskTypeColors[template.type]}`}>
                            {template.type}
                          </span>
                        </div>
                        {template.description && (
                          <p className="text-sm text-slate-400 truncate">
                            {template.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Quick Add Form in Edit Mode */}
          <div className="p-4 rounded-lg border border-slate-700/50 bg-slate-900/20">
            <h3 className="text-sm font-semibold mb-3 text-slate-300">Quick Add Task</h3>
            <div className="space-y-2">
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Task name"
                className="bg-slate-900"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleAddNew()
                  }
                }}
              />
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Description (optional)"
                rows={2}
                className="resize-none"
              />
              <div className="flex gap-2 items-center">
                <Select
                  value={formData.type}
                  onValueChange={(value: TaskType) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger className="bg-input w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="call">Call</SelectItem>
                    <SelectItem value="project">Project</SelectItem>
                    <SelectItem value="revision">Revision</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={formData.stage}
                  onValueChange={(value: Stage) => setFormData({ ...formData, stage: value })}
                >
                  <SelectTrigger className="bg-input w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onboarding">Onboarding</SelectItem>
                    <SelectItem value="pre-production">Pre-Production</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                    <SelectItem value="launch">Launch</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleAddNew} disabled={!formData.name} size="default" className="ml-auto">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Task
                </Button>
              </div>
            </div>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="grid gap-6">
            {stageOrder.map(stage => (
              <div key={stage} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">{stageLabels[stage]}</h2>
                  <span className="text-sm text-slate-400">
                    {groupedEditedTemplates[stage].length} tasks
                  </span>
                </div>

                {groupedEditedTemplates[stage].length === 0 ? (
                  <p className="text-slate-400 text-sm italic">No tasks in this stage</p>
                ) : (
                  <SortableContext
                    items={groupedEditedTemplates[stage].map(t => t.id || t._localId || '')}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {groupedEditedTemplates[stage].map((template) => (
                        <SortableItem
                          key={template.id || template._localId}
                          template={template}
                          onUpdate={handleUpdate}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  </SortableContext>
                )}
              </div>
            ))}
          </div>
        </DndContext>
        </>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Task Template</DialogTitle>
            <DialogDescription>
              Create a new task template that will be added to all future clients
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Task Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Onboarding call"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Task Type</label>
              <Select
                value={formData.type}
                onValueChange={(value: TaskType) => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="call">Call</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                  <SelectItem value="revision">Revision</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Stage</label>
              <Select
                value={formData.stage}
                onValueChange={(value: Stage) => setFormData({ ...formData, stage: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="onboarding">Onboarding</SelectItem>
                  <SelectItem value="pre-production">Pre-Production</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="launch">Launch</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what this task involves..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={isEditMode ? handleAddNew : handleAddNew} disabled={!formData.name}>
              Create Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
