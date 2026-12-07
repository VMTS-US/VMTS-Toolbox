# Admin User Detail View

## Purpose
Create a dedicated admin page for viewing a single learner profile and all training activity tied to that user. This complements the existing course-based admin views by letting administrators answer the question: "What has this person done, what are they missing, and where do they stand?"

## Why this is valuable
The current admin views are strong for course-level reporting, but they do not provide a person-centric view. A user-level page adds operational value for:
- managers checking employee progress
- HR / onboarding review
- compliance tracking
- required-course completion verification
- troubleshooting a learner's status or missing coursework
- identifying employees who have started but not completed assignments

## Ideal user experience
From the admin user list or trainees table, click a user and open a detail page that shows:
- full employee name
- email
- role and department
- job title
- manager / location / phone if available
- employment status
- required course status summary
- total started / in progress / completed counts
- recent activity timeline
- detailed course completion list

## Core sections
### 1. Employee overview
- name
- email
- title / department
- status badge
- role badge
- last sign-in timestamp
- required course status summary

### 2. Completion snapshot
- total courses assigned
- total started
- total completed
- total in progress
- percentage completion
- required course completion count

### 3. Course activity table
Show each course with:
- course title
- status
- score
- started date
- completed date
- last updated timestamp
- required vs optional label

### 4. Required courses section
Highlight if the user is missing required training, including:
- required courses not started
- required courses in progress
- required courses completed
- due / overdue logic if added later

### 5. Recent activity
Optional lightweight feed showing:
- last completed course
- latest started course
- most recent activity date

## UX recommendations
- Use a clean layout similar to the current admin dashboard style
- Keep the page short and scannable
- Put the summary cards near the top
- Show missing required training prominently
- Use filters for status: All / In Progress / Completed / Not Started

## Data sources
This page should draw from:
- profiles table
- user_course_progress table
- courses table
- course requirement rules / required course mappings

## Future enhancement ideas
- compare this user to department completion rates
- show overdue requirement badges
- allow admin to trigger a training reminder email
- show completion trend over time
- allow export to CSV

## Priority
High value, high admin utility, and a natural next feature once the required-course flow is fully tightened up.
