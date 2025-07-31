'use client'

import { useState } from 'react'
import { TeamMember, ClientTask, TaskStatus, TaskPriority } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { AlertTriangle } from 'lucide-react'
import { useTaskFilters } from '@/hooks/useTaskFilters'
import { useFilteredTasks } from '@/hooks/useFilteredTasks'
import { useTaskGroups, useClientGroups } from '@/hooks/useTaskGroups'
import { useUpdateTaskStatus, useUpdateTaskAssignment, useUpdateTaskPriority, useDeleteTask } from '@/hooks/useTasks'
import { TaskCard } from './task-management/TaskCard'
import { TaskFilters } from './task-management/TaskFilters'
import { TaskLoadingState } from './task-management/TaskLoadingState'
import { ErrorBoundary } from './ErrorBoundary'
import { getStatusColor } from './task-management/utils'

interface Client {
  id: string
  name: string
}

interface EnhancedTaskManagementProps {
  teamMembers: TeamMember[]
  clients: Client[]
  tasks: ClientTask[]
  currentUser: TeamMember
}

export function EnhancedTaskManagement({
  teamMembers,
  clients,
  tasks: initialTasks,
}: EnhancedTaskManagementProps) {

  // Use the existing filter hooks
  const filters = useTaskFilters()
  const {
    viewMode,
    updateSearchTerm, updateFilterClient, updateFilterStatus, updateFilterCategory, 
    updateViewMode, updateShowCompleted
  } = filters

  // Use React Query hooks for task operations
  const updateTaskStatusMutation = useUpdateTaskStatus()
  const updateTaskAssignmentMutation = useUpdateTaskAssignment()
  
  // Use existing hooks for filtering and grouping
  const filteredTasks = useFilteredTasks(initialTasks, filters)
  const taskGroups = useTaskGroups(filteredTasks)
  const clientGroups = useClientGroups(filteredTasks)

  const handleTaskStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await updateTaskStatusMutation.mutateAsync({ taskId, status: newStatus })
    } catch (error) {
      console.error('Error updating task status:', error)
      // Error handling is managed by React Query's built-in error state
    }
  }

  const handleTaskAssignment = async (taskId: string, memberIds: string[]) => {
    try {
      await updateTaskAssignmentMutation.mutateAsync({ taskId, memberIds })
    } catch (error) {
      console.error('Error updating task assignment:', error)
      // Error handling is managed by React Query's built-in error state
    }
  }


  // Additional task operations
  const updateTaskPriorityMutation = useUpdateTaskPriority()
  const deleteTaskMutation = useDeleteTask()
  const [selectedTasks, setSelectedTasks] = useState<string[]>([])
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)

  const handleTaskPriorityUpdate = async (taskId: string, priority: TaskPriority) => {
    try {
      await updateTaskPriorityMutation.mutateAsync({ taskId, priority })
    } catch (error) {
      console.error('Error updating task priority:', error)
      // Error handling is managed by React Query's built-in error state
    }
  }

  const handleTaskDelete = async (taskId: string, taskName: string) => {
    if (!confirm(`Are you sure you want to delete "${taskName}"? This action cannot be undone.`)) {
      return
    }
    
    try {
      setDeletingTaskId(taskId)
      await deleteTaskMutation.mutateAsync(taskId)
      setSelectedTasks(prev => prev.filter(id => id !== taskId))
    } catch (error) {
      console.error('Error deleting task:', error)
      // Error handling is managed by React Query's built-in error state
    } finally {
      setDeletingTaskId(null)
    }
  }

  const handleToggleTaskSelect = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    )
  }

  // Keep this for potential future use
  const refreshTasks = () => {
    setShowTemplates(false)
    window.location.reload()
  }
  // Suppress lint warning
  void refreshTasks

  // Check for any critical errors
  const hasErrors = updateTaskStatusMutation.isError || 
                    updateTaskAssignmentMutation.isError || 
                    updateTaskPriorityMutation.isError || 
                    deleteTaskMutation.isError

  const isLoading = !initialTasks || initialTasks.length === 0

  if (isLoading) {
    return <TaskLoadingState />
  }

  return (
    <ErrorBoundary>
      <div className="space-y-8">
        {/* Error Alert */}
        {hasErrors && (
          <Alert className="border-red-500/50 bg-red-900/20">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-slate-300">
              Some operations failed. Please check the console for details and try again.
            </AlertDescription>
          </Alert>
        )}
      {/* Enhanced Header with Filters */}
      <Card className="glass-card border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
        <CardContent className="p-6">
          <TaskFilters
            filters={filters}
            teamMembers={teamMembers}
            clients={clients}
            onSearchChange={updateSearchTerm}
            onStatusChange={updateFilterStatus}
            onCategoryChange={updateFilterCategory}
            onClientChange={updateFilterClient}
            onAssigneeChange={filters.updateFilterAssignee}
            onPriorityChange={filters.updateFilterPriority}
            onViewModeChange={updateViewMode}
            onShowCompletedChange={updateShowCompleted}
            onShowAdvancedFiltersChange={filters.updateShowAdvancedFilters}
          />

          {/* Statistics */}
          <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-slate-700/50">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"></div>
              <span className="text-slate-300">Total Tasks: </span>
              <span className="text-white font-medium">{filteredTasks.length}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-purple-500 to-purple-600"></div>
              <span className="text-slate-300">
                {viewMode === 'tasks' ? 'Task Groups' : 'Active Clients'}:
              </span>
              <span className="text-white font-medium">
                {viewMode === 'tasks' ? taskGroups.length : clientGroups.length}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-500 to-green-500"></div>
              <span className="text-slate-300">Completed: </span>
              <span className="text-white font-medium">{filteredTasks.filter(t => t.status === 'completed').length}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Task Display */}
      {viewMode === 'tasks' ? (
        <div className="space-y-6">
          {taskGroups.map(group => (
            <Card key={group.name} className="glass-card border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
              <CardHeader className="border-b border-slate-700/50">
                <div className="flex items-center gap-4">
                  <CardTitle className="text-lg text-white">{group.name}</CardTitle>
                  <Badge variant="outline" className="text-slate-300">
                    {group.count} task{group.count !== 1 ? 's' : ''}
                  </Badge>
                  <div className="flex gap-1">
                    {group.statuses.map(status => (
                      <Badge key={status} className={`${getStatusColor(status)} text-xs px-2 py-1`}>
                        {status.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid gap-4">
                  {group.tasks.map(task => (
                    <TaskCard 
                      key={task.id} 
                      task={task}
                      teamMembers={teamMembers}
                      isSelected={selectedTasks.includes(task.id)}
                      isDeleting={deletingTaskId === task.id}
                      onToggleSelect={handleToggleTaskSelect}
                      onStatusUpdate={handleTaskStatusUpdate}
                      onPriorityUpdate={handleTaskPriorityUpdate}
                      onAssignmentUpdate={handleTaskAssignment}
                      onDelete={handleTaskDelete}
                      isUpdatingStatus={updateTaskStatusMutation.isPending}
                      isUpdatingPriority={updateTaskPriorityMutation.isPending}
                      isUpdatingAssignment={updateTaskAssignmentMutation.isPending}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {clientGroups.map(group => (
            <Card key={group.id} className="glass-card border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
              <CardHeader className="border-b border-slate-700/50">
                <div className="flex items-center gap-4">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    {group.name === 'Internal Tasks' ? '⚙️' : '🏢'}
                    {group.name}
                  </CardTitle>
                  <Badge variant="outline" className="text-slate-300">
                    {group.count} task{group.count !== 1 ? 's' : ''}
                  </Badge>
                  <div className="flex gap-1">
                    {group.statuses.map(status => (
                      <Badge key={status} className={`${getStatusColor(status)} text-xs px-2 py-1`}>
                        {status.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid gap-4">
                  {group.tasks.map(task => (
                    <TaskCard 
                      key={task.id} 
                      task={task}
                      teamMembers={teamMembers}
                      isSelected={selectedTasks.includes(task.id)}
                      isDeleting={deletingTaskId === task.id}
                      onToggleSelect={handleToggleTaskSelect}
                      onStatusUpdate={handleTaskStatusUpdate}
                      onPriorityUpdate={handleTaskPriorityUpdate}
                      onAssignmentUpdate={handleTaskAssignment}
                      onDelete={handleTaskDelete}
                      isUpdatingStatus={updateTaskStatusMutation.isPending}
                      isUpdatingPriority={updateTaskPriorityMutation.isPending}
                      isUpdatingAssignment={updateTaskAssignmentMutation.isPending}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </ErrorBoundary>
  )
}