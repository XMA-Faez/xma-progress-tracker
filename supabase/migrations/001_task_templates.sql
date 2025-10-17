-- Create task_templates table
CREATE TABLE task_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('call', 'project', 'revision')),
    stage TEXT NOT NULL CHECK (stage IN ('onboarding', 'pre-production', 'production', 'launch')),
    description TEXT,
    order_index INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_task_templates_stage ON task_templates(stage);
CREATE INDEX idx_task_templates_order ON task_templates(order_index);
CREATE INDEX idx_task_templates_active ON task_templates(is_active);

-- Create update timestamp trigger
CREATE TRIGGER update_task_templates_updated_at BEFORE UPDATE ON task_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE task_templates ENABLE ROW LEVEL SECURITY;

-- Admin-only policies for task_templates
CREATE POLICY "Authenticated users can read task_templates" ON task_templates
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert task_templates" ON task_templates
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update task_templates" ON task_templates
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete task_templates" ON task_templates
    FOR DELETE USING (auth.role() = 'authenticated');

-- Seed with existing default tasks
INSERT INTO task_templates (name, type, stage, description, order_index) VALUES
-- ONBOARDING
('Onboarding call', 'call', 'onboarding', 'Initial call to welcome the client and discuss project overview', 1),
('Creative Strategy & Writing', 'project', 'onboarding', 'Develop creative strategy and write initial content for the campaign', 2),
('Account setup call', 'call', 'onboarding', 'Set up client accounts and review access requirements', 3),
('Customized CRM setup', 'project', 'onboarding', 'Configure and customize CRM for client-specific needs', 4),

-- PRE-PRODUCTION
('Pre-production Call', 'call', 'pre-production', 'Discuss pre-production requirements and timeline', 5),
('Pre-production Revision Round', 'revision', 'pre-production', 'Review and revise pre-production materials based on client feedback', 6),
('Video Script and Graphic Brief Approval', 'project', 'pre-production', 'Finalize and get approval for video scripts and graphic briefs', 7),

-- PRODUCTION
('Production Start', 'project', 'production', 'Begin the production phase of the project', 8),
('Model & Location Selection', 'project', 'production', 'Select appropriate models and shooting locations', 9),
('Video Shoot', 'project', 'production', 'Execute the video shoot according to approved scripts', 10),
('Graphics Creation', 'project', 'production', 'Create graphics and visual assets for the campaign', 11),
('Video Editing', 'project', 'production', 'Edit video footage and create final video content', 12),
('Post Production Call', 'call', 'production', 'Review production outputs and discuss post-production needs', 13),
('Post-production Revision Round', 'revision', 'production', 'Implement revisions based on post-production feedback', 14),
('Post-production Creatives Approval', 'project', 'production', 'Get final approval on all creative assets', 15),

-- LAUNCH
('Pre-launch Call', 'call', 'launch', 'Final review before campaign launch', 16),
('Ads Launch', 'project', 'launch', 'Launch advertising campaign across all channels', 17);
