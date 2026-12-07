# Training Platform CMS & Content Architecture Specification

## Project Goal

Build an internal learning/training platform for a wholesale plumbing supply company.

Current phase focuses on:

- Defining CMS architecture in Contentful
- Creating a scalable training content structure
- Supporting onboarding, product knowledge, software training, and process training
- No authentication, user management, progress tracking, or certifications yet
- Frontend already exists / is being built separately
- Content will be added incrementally

---

# Technology Decisions

## CMS
- Contentful

## Frontend
- Next.js
- Tailwind CSS
- Tailwind-only component styling
- Do not use shadcn/ui

---

# Core Content Model

## Category

Purpose:
Group courses into major training areas.

Examples:
- Water Treatment
- Plumbing Fundamentals
- ERP Training
- Sales Training
- Warehouse Operations

Fields:
- title
- slug
- description
- sortOrder

---

## Course

Purpose:
Top-level training topic.

Examples:
- Water Treatment Systems Fundamentals
- Introduction to ERP
- Order Entry Process

Fields:
- title
- slug
- description
- category (reference)
- difficulty
- estimatedTime
- featuredImage
- learningObjectives
- sortOrder
- isPublished

Relationships:
Category → Courses

---

## Module

Purpose:
Groups lessons within a course.

Examples:
Course:
Water Treatment Systems Fundamentals

Modules:
- Water Quality Problems & Why They Matter
- Core Water Treatment Technologies
- Residential Water Treatment Systems
- System Selection Logic

Fields:
- title
- slug
- description
- course (reference)
- sortOrder
- estimatedTime

Relationships:
Course → Modules

---

## Lesson

Purpose:
Primary learning content.

Examples:
- What is Hard Water?
- What is Reverse Osmosis?
- Matching Problems to Solutions

Fields:
- title
- slug
- module (reference)
- sortOrder
- lessonOverview
- keyIdea
- featuredImage
- estimatedTime

Relationships:
Module → Lessons

---

## Lesson Section

Purpose:
Reusable structured content blocks inside lessons.

Decision:
Use Lesson Sections instead of storing content as raw JSON.

Reason:
- Easier editing in Contentful
- Easier image support
- Easier future video support
- Easier reordering
- Better content management experience

Fields:
- sectionType
- title
- content
- image
- sortOrder

Relationship:
Lesson → Lesson Sections

---

# Standard Lesson Structure

Every lesson should use the same content pattern whenever possible.

Recommended section order:

1. Definition
2. Explanation
3. Real World Example
4. Customer / Sales Perspective
5. Common Mistakes

Example:

Definition
"What is hard water?"

Explanation
"Why it matters..."

Real World Example
"How it appears in the field..."

Customer Perspective
"How to explain it..."

Common Mistakes
"Misconceptions..."

This consistency allows all lessons to render with identical layouts.

---

# Quiz System

## Quiz

Purpose:
Assessment attached to lessons, modules, or courses.

Fields:
- title
- slug
- description
- passingScore
- sortOrder

Relationships:
Quiz → Questions

---

## Question

Fields:
- question
- answers
- correctAnswer
- explanation
- difficulty

---

# Not Included Yet

Do NOT build yet:

- Authentication
- User Accounts
- Learning Paths
- Certifications
- Progress Tracking
- Badges
- Role Permissions
- Reporting Dashboards

These can be added later.

---

# Content Philosophy

The platform should teach skills, not simply store documentation.

Content should be:

- Beginner friendly
- Structured consistently
- Useful for experienced employees as refreshers
- Broken into small lessons
- Practical and job-focused

Avoid:
- Massive walls of text
- Dumping SOP documents directly into lessons
- Inconsistent lesson structures

---

# Example Course Structure

Course:
Water Treatment Systems Fundamentals

Module 1:
Water Quality Problems & Why They Matter

Lessons:
- What is Hard Water?
- Effects of Hard Water on Plumbing Systems
- Chlorine, Taste, and Odor Issues
- Why Water Treatment is Needed

Module 2:
Core Water Treatment Technologies

Lessons:
- Water Softening
- Water Filtration
- Reverse Osmosis

Module 3:
Residential Water Treatment Systems

Lessons:
- Residential Water Softeners
- Residential Filtration Systems
- Residential RO Systems

Module 4:
System Selection Logic

Lessons:
- Matching Problems to Solutions
- Residential vs Commercial vs Industrial
- Basic System Selection Flow

---

# Future AI Content Generation Goal

Long-term vision:

Input:
Manufacturer website, documentation, PDF, SOP, or product catalog

Output:
Category → Course → Module → Lesson → Lesson Sections

Generated automatically and imported into Contentful.

The CMS architecture should support this future workflow.
