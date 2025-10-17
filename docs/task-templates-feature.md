# Task Templates Feature

## Overview
Task templates are now managed via database instead of hardcoded in `utils/defaultTasks.ts`. This allows admins to create, edit, and delete task templates that will be used when creating new clients.

## Database Schema

### `task_templates` Table
- `id` (UUID): Primary key
- `name` (TEXT): Task name
- `type` (TEXT): Task type - 'call', 'project', or 'revision'
- `stage` (TEXT): Stage - 'onboarding', 'pre-production', 'production', or 'launch'
- `description` (TEXT): Task description
- `order_index` (INTEGER): Order within all tasks
- `is_active` (BOOLEAN): Soft delete flag
- `created_at` (TIMESTAMP): Creation timestamp
- `updated_at` (TIMESTAMP): Last update timestamp

## Important Business Rules

### Task Ordering
- Tasks are ordered by `order_index` field
- Templates do not store touchpoint - it's calculated when creating client tasks
- When creating a client, touchpoints are auto-assigned sequentially (1, 2, 3...)

## User Interface

### Template Management (`/admin/templates`)
- View all templates grouped by stage
- Create new templates with auto order_index assignment
- Edit existing templates (name, type, stage, description)
- Soft delete templates (sets `is_active = false`)
- Visual indicators:
  - Red badge: call tasks
  - Blue badge: project tasks
  - Yellow badge: revision tasks

### Client Creation (`/admin/clients/new`)
- Left panel: Client information form
- Right panel: Template preview showing all tasks that will be created
- Empty state if no templates exist with link to create templates

## Implementation Files

### Database
- `supabase/migrations/001_task_templates.sql`: Migration to create table and seed data

### Types
- `types/index.ts`: Added `TaskTemplate` interface

### Components
- `app/admin/templates/page.tsx`: Template management UI
- `app/admin/clients/new/page.tsx`: Updated to fetch templates from database
- `components/AdminSidebar.tsx`: Added Templates navigation link

### Migration Path
1. Run migration to create `task_templates` table
2. Default tasks are seeded automatically
3. Client creation now queries database instead of using hardcoded data
4. `utils/defaultTasks.ts` can be deprecated (kept for reference)

## RLS Policies
- Admin-only access (authenticated users)
- Public cannot access task templates
- CRUD operations require authentication

## Future Enhancements
- Drag-and-drop reordering of templates
- Multiple template sets (different templates for different client types)
- Bulk import/export of templates
- Template versioning/history
